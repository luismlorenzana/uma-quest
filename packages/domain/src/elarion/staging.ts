import type { PackFile } from '../story/pack'
import {
  parseAuthoredRef, parseCampaignManifest, parseCampaignPointer, readAuthoredCampaign, sameContent,
  type AuthoredRef, type CampaignAdoption,
} from './release'
import { parseCampaignInput } from './validate'

type Measure = (body: string) => Pick<PackFile, 'bytes' | 'sha256'>

function ordered(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(ordered)
  if (value === null || typeof value !== 'object') return value
  const row = value as Record<string, unknown>
  return Object.fromEntries(Object.keys(row).sort().map(key => [key, ordered(row[key])]))
}

function artifact(stem: string, value: unknown, measure: Measure) {
  const body = JSON.stringify(ordered(value)) + '\n'
  const { bytes, sha256 } = measure(body)
  return { file: { path: stem + '.' + sha256 + '.json', bytes, sha256 }, body }
}

/** Build the same immutable objects from the same campaign, independent of input object order. */
export function compileCampaignRelease(
  release: string, source: unknown, measure: Measure, adoptFrom?: CampaignAdoption,
) {
  const campaign = artifact('elarion/files/campaign', parseCampaignInput(source), measure)
  const envelope = { schema: 1, release, campaign: campaign.file, ...(adoptFrom && { adoptFrom }) }
  const manifest = artifact('elarion/releases/' + release, envelope, measure)
  const selected = parseAuthoredRef({ kind: 'authored', release, manifest: manifest.file })
  parseCampaignManifest(envelope, selected)
  return { pointer: { schema: 1, selected }, artifacts: [campaign, manifest] }
}

type ReadArtifact = (file: PackFile) => Promise<unknown>
type Readback = {
  candidate: AuthoredRef
  observedPointer: unknown
  expectedPrevious: AuthoredRef | null
  retained: readonly AuthoredRef[]
  readCandidate: ReadArtifact
  readRetained: ReadArtifact
}

/** Callers supply readers that verify the bytes in every PackFile before decoding it. */
export async function verifyCampaignStage(stage: Readback) {
  const previous = stage.observedPointer === undefined ? null : parseCampaignPointer(stage.observedPointer)
  if (previous ? !stage.expectedPrevious || !sameContent(previous, stage.expectedPrevious) : stage.expectedPrevious !== null) {
    throw new Error('Elarion previous selection changed')
  }
  const candidate = await readAuthoredCampaign(stage.candidate, stage.readCandidate)
  const references = [
    ...(previous ? [previous] : []), ...stage.retained, ...(candidate.manifest.adoptFrom ? [candidate.manifest.adoptFrom.ref] : []),
  ]
  const retained = []
  for (const [index, ref] of references.entries()) {
    if (references.slice(0, index).some(other => sameContent(ref, other))) continue
    const release = await readAuthoredCampaign(ref, stage.readRetained)
    retained.push({ ref: release.ref, campaign: release.manifest.campaign })
  }
  return { candidate: { ref: candidate.ref, campaign: candidate.manifest.campaign }, previous, retained }
}
