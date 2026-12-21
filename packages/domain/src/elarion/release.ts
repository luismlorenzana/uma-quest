import type { PackFile } from '../story/pack'
import type { CampaignInput } from './input'
import type { DistrictMap } from './presentation'
import { parseCampaignInput } from './validate'

export const ELARION_POINTER = 'elarion/index.json'
export const ELARION_CANON_POINTER = 'elarion/canon/index.json'
export const MAX_CAMPAIGN_SELECTION_BYTES = 16_384
export const FLINTMERE_REF = { kind: 'fixture', fixture: 'flintmere-v1' } as const
export const TWO_BANKS_REF = { kind: 'fixture', fixture: 'two-banks-v1' } as const
export const JUNIPER_ROUTE_REF = { kind: 'fixture', fixture: 'juniper-route-v1' } as const
export type AuthoredRef = { kind: 'authored'; release: string; manifest: PackFile }
export type ContentRef = typeof FLINTMERE_REF | typeof TWO_BANKS_REF | typeof JUNIPER_ROUTE_REF | AuthoredRef

export type CampaignCatalog = {
  schema: 2
  kingdoms: { kingdom: string; ref: AuthoredRef }[]
  legacy?: AuthoredRef
}
export type CampaignSelection = AuthoredRef | CampaignCatalog

export type CampaignAdoption = { ref: AuthoredRef; mapping: 'identity-v1' | 'append-only-v1' }

type Manifest = { release: string; adoptFrom?: CampaignAdoption } & (
  | { schema: 1; campaign: PackFile }
  | { schema: 2; story: AuthoredRef; presentation: PackFile }
)
const digest = /^[a-f0-9]{64}$/
const releaseId = /^[a-z][a-z0-9-]{0,63}$/

function invalid(part: string): never {
  throw new Error('Invalid Elarion ' + part)
}

function record(value: unknown, keys: readonly string[], part: string): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value) || Object.keys(value).some(key => !keys.includes(key))) invalid(part)
  return value as Record<string, unknown>
}

function file(value: unknown, stem: string, maxBytes: number): PackFile {
  const row = record(value, ['path', 'bytes', 'sha256'], 'file reference')
  if (typeof row.sha256 !== 'string' || !digest.test(row.sha256) || row.path !== stem + '.' + row.sha256 + '.json'
    || typeof row.bytes !== 'number' || !Number.isInteger(row.bytes) || row.bytes < 1 || row.bytes > maxBytes) invalid('file reference')
  return { path: row.path, bytes: row.bytes, sha256: row.sha256 }
}

export function parseAuthoredRef(value: unknown): AuthoredRef {
  const row = record(value, ['kind', 'release', 'manifest'], 'release reference')
  if (row.kind !== 'authored' || typeof row.release !== 'string' || !releaseId.test(row.release)) invalid('release reference')
  return { kind: 'authored', release: row.release, manifest: file(row.manifest, 'elarion/releases/' + row.release, 16_384) }
}

export function parseCampaignPointer(value: unknown): AuthoredRef {
  const row = record(value, ['schema', 'selected'], 'selection')
  if (row.schema !== 1) invalid('selection schema')
  return parseAuthoredRef(row.selected)
}

export function parseCampaignSelection(value: unknown): CampaignSelection {
  if (!value || typeof value !== 'object' || !('schema' in value) || value.schema !== 2) return parseCampaignPointer(value)
  const row = record(value, ['schema', 'kingdoms', 'legacy'], 'catalog')
  if (!Array.isArray(row.kingdoms) || row.kingdoms.length > 32) invalid('catalog kingdoms')
  const legacy = Object.hasOwn(row, 'legacy') ? parseAuthoredRef(row.legacy) : undefined
  const ids = new Set<string>()
  const releases = new Set(legacy ? [legacy.release] : [])
  const kingdoms = row.kingdoms.map(value => {
    const entry = record(value, ['kingdom', 'ref'], 'catalog kingdom')
    if (typeof entry.kingdom !== 'string' || !releaseId.test(entry.kingdom) || Object.hasOwn(Object.prototype, entry.kingdom)
      || ids.has(entry.kingdom)) invalid('catalog kingdom')
    const ref = parseAuthoredRef(entry.ref)
    if (releases.has(ref.release)) invalid('catalog release')
    ids.add(entry.kingdom)
    releases.add(ref.release)
    return { kingdom: entry.kingdom, ref }
  })
  if (!kingdoms.length && !legacy) invalid('empty catalog')
  return { schema: 2, kingdoms, ...(legacy && { legacy }) }
}

export function campaignSelectionRefs(selection: CampaignSelection | null): AuthoredRef[] {
  if (!selection) return []
  return 'kind' in selection ? [selection] : [
    ...(selection.legacy ? [selection.legacy] : []), ...selection.kingdoms.map(entry => entry.ref),
  ]
}

export function sameCampaignSelection(a: CampaignSelection | null, b: CampaignSelection | null): boolean {
  if (!a || !b) return a === b
  if ('kind' in a || 'kind' in b) return 'kind' in a && 'kind' in b && sameContent(a, b)
  return sameCampaignSelection(a.legacy ?? null, b.legacy ?? null) && a.kingdoms.length === b.kingdoms.length
    && a.kingdoms.every((entry, i) => entry.kingdom === b.kingdoms[i]!.kingdom && sameContent(entry.ref, b.kingdoms[i]!.ref))
}

function parseAdoption(value: unknown, release: string): CampaignAdoption {
  const migration = record(value, ['ref', 'mapping'], 'adoption mapping')
  if (migration.mapping !== 'identity-v1' && migration.mapping !== 'append-only-v1') invalid('adoption mapping')
  const prior = parseAuthoredRef(migration.ref)
  if (prior.release === release) invalid('adoption predecessor')
  return { ref: prior, mapping: migration.mapping }
}

export function parseCampaignManifest(value: unknown, ref: AuthoredRef): Manifest {
  const row = record(value, ['schema', 'release', 'campaign', 'story', 'presentation', 'adoptFrom'], 'manifest')
  if (row.release !== ref.release) invalid('manifest identity')
  const adoptFrom = Object.hasOwn(row, 'adoptFrom') ? { adoptFrom: parseAdoption(row.adoptFrom, ref.release) } : {}
  if (row.schema === 1 && !Object.hasOwn(row, 'story') && !Object.hasOwn(row, 'presentation')) {
    return { schema: 1, release: ref.release, campaign: file(row.campaign, 'elarion/files/campaign', 2_000_000), ...adoptFrom }
  }
  if (row.schema !== 2 || Object.hasOwn(row, 'campaign')) invalid('manifest identity')
  const story = parseAuthoredRef(row.story)
  if (story.release === ref.release) invalid('Story release reference')
  return { schema: 2, release: ref.release, story, presentation: file(row.presentation, 'elarion/files/presentation', 2_000_000), ...adoptFrom }
}

function sameLinks(before: Readonly<Record<string, string>> = {}, after: Readonly<Record<string, string>> = {}) {
  return Object.keys(before).length === Object.keys(after).length
    && Object.entries(before).every(([key, place]) => Object.hasOwn(after, key) && after[key] === place)
}

function keepsStoryMap(before: DistrictMap, after: DistrictMap | undefined) {
  return after && before.start === after.start
    && before.roads.length === after.roads.length
    && before.roads.every(([a, b], i) => after.roads[i]?.[0] === a && after.roads[i]?.[1] === b)
    && sameLinks(before.chapters, after.chapters) && sameLinks(before.encounters, after.encounters) && sameLinks(before.venues, after.venues)
    && sameLinks(Object.fromEntries(Object.entries(before.places).map(([id, place]) => [id, place.name])),
      Object.fromEntries(Object.entries(after.places).map(([id, place]) => [id, place.name])))
}

/** Art may place art and adjust coordinates without replacing routes declared by the accepted Story. */
export function bindCampaignPresentation(story: CampaignInput, presentation: unknown) {
  if (story.schema !== 2 || !story.canon || !presentation || typeof presentation !== 'object' || Array.isArray(presentation)) {
    invalid('canon presentation')
  }
  const input = parseCampaignInput({ ...story, presentation })
  for (const [district, map] of Object.entries(story.presentation?.maps ?? {})) {
    if (!keepsStoryMap(map, input.presentation?.maps?.[district])) invalid('presentation changes Story map routes')
  }
  return input
}

/** Shared by the authenticated app and local release readback. The reader verifies file bytes. */
export async function readAuthoredCampaign(value: unknown, read: (file: PackFile) => Promise<unknown>) {
  const ref = parseAuthoredRef(value)
  const manifest = parseCampaignManifest(await read(ref.manifest), ref)
  if (manifest.schema === 1) {
    const input = parseCampaignInput(await read(manifest.campaign))
    const story = { ref, campaign: manifest.campaign }
    return { ref, manifest, input, story, presentationFile: undefined, files: [ref.manifest, story.campaign] }
  }

  const storyRef = manifest.story
  const storyManifest = parseCampaignManifest(await read(storyRef.manifest), storyRef)
  if (storyManifest.schema !== 1) invalid('nested Story release')
  const story = { ref: storyRef, campaign: storyManifest.campaign }
  const source = parseCampaignInput(await read(story.campaign))
  const input = bindCampaignPresentation(source, await read(manifest.presentation))
  return { ref, manifest, input, story, presentationFile: manifest.presentation,
    files: [ref.manifest, story.ref.manifest, story.campaign, manifest.presentation] }
}

export function sameContent(a: ContentRef, b: ContentRef): boolean {
  if (a.kind === 'fixture' || b.kind === 'fixture') return a.kind === b.kind && 'fixture' in a && 'fixture' in b && a.fixture === b.fixture
  return a.release === b.release && a.manifest.sha256 === b.manifest.sha256 && a.manifest.bytes === b.manifest.bytes
    && a.manifest.path === b.manifest.path
}
