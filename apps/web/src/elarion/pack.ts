import {
  ELARION_POINTER, FLINTMERE_REF, FLINTMERE_V1, parseAuthoredRef, parseCampaignInput, parseCampaignManifest, parseCampaignPointer,
  sameContent, type Campaign, type CampaignAdoption, type CampaignInput, type ContentRef,
} from '@quest/domain/elarion'
import type { PackFile } from '@quest/domain'
import { CONTENT } from '../content/client'

export interface ElarionFiles { pack(path: string, file?: PackFile): Promise<Uint8Array> }
export type LoadedRelease = { ref: ContentRef; input: CampaignInput; adoptFrom?: CampaignAdoption }
export const FLINTMERE: LoadedRelease = { ref: FLINTMERE_REF, input: parseCampaignInput(FLINTMERE_V1) }

const json = (bytes: Uint8Array, max: number): unknown => {
  if (bytes.byteLength > max) throw new Error('Elarion file exceeds its size limit')
  return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes))
}

export async function readCampaignRelease(ref: ContentRef, files: ElarionFiles = CONTENT): Promise<LoadedRelease> {
  if (sameContent(ref, FLINTMERE_REF)) return FLINTMERE
  const authored = parseAuthoredRef(ref)
  const manifest = parseCampaignManifest(json(await files.pack(authored.manifest.path, authored.manifest), authored.manifest.bytes), authored)
  const input = parseCampaignInput(json(await files.pack(manifest.campaign.path, manifest.campaign), manifest.campaign.bytes))
  return { ref: authored, input, ...(manifest.adoptFrom && { adoptFrom: manifest.adoptFrom }) }
}

export async function readSelectedCampaign(files: ElarionFiles = CONTENT): Promise<LoadedRelease | null> {
  let bytes: Uint8Array
  try {
    bytes = await files.pack(ELARION_POINTER)
  } catch (error) {
    if (error && typeof error === 'object' && 'status' in error && error.status === 404) return null
    throw error
  }
  return readCampaignRelease(parseCampaignPointer(json(bytes, 16_384)), files)
}

function equal(a: unknown, b: unknown): boolean {
  if (a === b) return true
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b)) return false
  const left = Object.entries(a)
  const right = b as Record<string, unknown>
  return left.length === Object.keys(right).length
    && left.every(([key, value]) => Object.hasOwn(right, key) && equal(value, right[key]))
}

function rulesOf({ name: _name, scenes: _scenes, ...rules }: CampaignInput) {
  return rules
}

const appendableTables = ['actors', 'speakers', 'seats', 'districts', 'chapters', 'encounters'] as const

function appendOnly(previous: CampaignInput, candidate: CampaignInput) {
  return previous.schema === candidate.schema
    && equal(previous.projects, candidate.projects) && equal(previous.companies, candidate.companies)
    && appendableTables.every(table => Object.entries(previous[table]).every(([id, value]) =>
      Object.hasOwn(candidate[table], id) && equal(value, candidate[table][id])))
}

export type Adoption = 'compatible' | 'busy' | 'incompatible'

/** Both mappings preserve every prior rule and every page already written in the journal. */
export function adoptionOf(c: Campaign, previous: LoadedRelease, candidate: LoadedRelease): Adoption {
  if (previous.ref.kind !== 'authored' || candidate.ref.kind !== 'authored'
    || !candidate.adoptFrom || !sameContent(previous.ref, candidate.adoptFrom.ref)) return 'incompatible'
  if (c.scene || c.battle) return 'busy'
  const matches = candidate.adoptFrom.mapping === 'append-only-v1'
    ? appendOnly(previous.input, candidate.input)
    : equal(rulesOf(previous.input), rulesOf(candidate.input))
  if (!matches) return 'incompatible'
  for (const id of c.read) {
    const chapter = previous.input.chapters[id]
    if (chapter?.kind !== 'scene' || !equal(previous.input.scenes[chapter.scene], candidate.input.scenes[chapter.scene])) return 'incompatible'
  }
  return 'compatible'
}
