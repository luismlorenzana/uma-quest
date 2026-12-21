import type { PackFile } from '../story/pack'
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

type Manifest = {
  schema: 1
  release: string
  campaign: PackFile
  adoptFrom?: CampaignAdoption
}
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

export function parseCampaignManifest(value: unknown, ref: AuthoredRef): Manifest {
  const row = record(value, ['schema', 'release', 'campaign', 'adoptFrom'], 'manifest')
  if (row.schema !== 1 || row.release !== ref.release) invalid('manifest identity')
  const campaign = file(row.campaign, 'elarion/files/campaign', 2_000_000)
  if (!Object.hasOwn(row, 'adoptFrom')) return { schema: 1, release: ref.release, campaign }
  const migration = record(row.adoptFrom, ['ref', 'mapping'], 'adoption mapping')
  if (migration.mapping !== 'identity-v1' && migration.mapping !== 'append-only-v1') invalid('adoption mapping')
  const prior = parseAuthoredRef(migration.ref)
  if (prior.release === ref.release) invalid('adoption predecessor')
  return { schema: 1, release: ref.release, campaign, adoptFrom: { ref: prior, mapping: migration.mapping } }
}

/** Shared by the authenticated app and local release readback. The reader verifies file bytes. */
export async function readAuthoredCampaign(value: unknown, read: (file: PackFile) => Promise<unknown>) {
  const ref = parseAuthoredRef(value)
  const manifest = parseCampaignManifest(await read(ref.manifest), ref)
  const input = parseCampaignInput(await read(manifest.campaign))
  return { ref, manifest, input }
}

export function sameContent(a: ContentRef, b: ContentRef): boolean {
  if (a.kind === 'fixture' || b.kind === 'fixture') return a.kind === b.kind && 'fixture' in a && 'fixture' in b && a.fixture === b.fixture
  return a.release === b.release && a.manifest.sha256 === b.manifest.sha256 && a.manifest.bytes === b.manifest.bytes
    && a.manifest.path === b.manifest.path
}
