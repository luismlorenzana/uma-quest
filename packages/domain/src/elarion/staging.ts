import type { PackFile } from '../story/pack'
import {
  bindCampaignPresentation, campaignSelectionRefs, parseAuthoredRef, parseCampaignManifest, parseCampaignSelection, readAuthoredCampaign, sameCampaignSelection, sameContent,
  type AuthoredRef, type CampaignAdoption, type CampaignSelection,
} from './release'
import { isRetiredQuestArt } from '../quest-art'
import { artFiles, publishableArtFiles } from './presentation'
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
  const input = parseCampaignInput(source)
  const campaign = artifact('elarion/files/campaign', input, measure)
  const envelope = { schema: 1, release, campaign: campaign.file, ...(adoptFrom && { adoptFrom }) }
  const manifest = artifact('elarion/releases/' + release, envelope, measure)
  const selected = parseAuthoredRef({ kind: 'authored', release, manifest: manifest.file })
  parseCampaignManifest(envelope, selected)
  return { pointer: { schema: 1, selected }, artifacts: [campaign, manifest], media: artFiles(input) }
}

/** Attach Art without recompiling either of the accepted Story objects. */
export function compileCampaignPresentationRelease(
  release: string, story: Awaited<ReturnType<typeof readAuthoredCampaign>>, presentation: unknown,
  measure: Measure, adoptFrom?: CampaignAdoption,
) {
  if (story.manifest.schema !== 1) throw new Error('Use the independently accepted Elarion Story release')
  const input = bindCampaignPresentation(story.input, presentation)
  const art = artifact('elarion/files/presentation', input.presentation, measure)
  const envelope = { schema: 2, release, story: story.ref, presentation: art.file, ...(adoptFrom && { adoptFrom }) }
  const manifest = artifact('elarion/releases/' + release, envelope, measure)
  const selected = parseAuthoredRef({ kind: 'authored', release, manifest: manifest.file })
  parseCampaignManifest(envelope, selected)
  return { pointer: { schema: 1, selected }, artifacts: [art, manifest], media: artFiles(input), input, presentationFile: art.file }
}

type ReadArtifact = (file: PackFile) => Promise<unknown>
type Readback = {
  candidate: AuthoredRef
  observedPointer: unknown
  expectedPrevious: CampaignSelection | null
  retained: readonly AuthoredRef[]
  readCandidate: ReadArtifact
  readRetained: ReadArtifact
  verifyCandidateMedia?: (file: PackFile) => Promise<void>
  verifyRetainedMedia?: (file: PackFile) => Promise<void>
}

/** Callers supply readers that verify the bytes in every PackFile before decoding it. */
export async function verifyCampaignStage(stage: Readback) {
  const previous = stage.observedPointer === undefined ? null : parseCampaignSelection(stage.observedPointer)
  if (!sameCampaignSelection(previous, stage.expectedPrevious)) {
    throw new Error('Elarion previous selection changed')
  }
  const candidate = await readAuthoredCampaign(stage.candidate, stage.readCandidate)
  const verifyMedia = async (files: readonly PackFile[], verify: Readback['verifyCandidateMedia']) => {
    for (const file of files) {
      if (!verify) throw new Error('Elarion art needs readback: ' + file.path)
      await verify(file)
    }
  }
  await verifyMedia(publishableArtFiles(candidate.input), stage.verifyCandidateMedia)
  const references = [
    ...campaignSelectionRefs(previous), ...stage.retained, ...(candidate.manifest.adoptFrom ? [candidate.manifest.adoptFrom.ref] : []),
  ]
  const retained = []
  for (const [index, ref] of references.entries()) {
    if (references.slice(0, index).some(other => sameContent(ref, other))) continue
    const release = await readAuthoredCampaign(ref, stage.readRetained)
    await verifyMedia(artFiles(release.input).filter(file => !isRetiredQuestArt(file.sha256)), stage.verifyRetainedMedia)
    retained.push({ ref: release.ref, campaign: release.story.campaign })
  }
  return { candidate: { ref: candidate.ref, campaign: candidate.story.campaign,
    ...(candidate.presentationFile && { story: candidate.story.ref, presentation: candidate.presentationFile }) }, previous, retained }
}
