import type { PackFile } from '../story/pack'
import { parseCampaignInput } from './validate'

export const ELARION_POINTER = 'elarion/index.json'
export const FLINTMERE_REF = { kind: 'fixture', fixture: 'flintmere-v1' } as const
export const TWO_BANKS_REF = { kind: 'fixture', fixture: 'two-banks-v1' } as const
export const JUNIPER_ROUTE_REF = { kind: 'fixture', fixture: 'juniper-route-v1' } as const
export type AuthoredRef = { kind: 'authored'; release: string; manifest: PackFile }
export type ContentRef = typeof FLINTMERE_REF | typeof TWO_BANKS_REF | typeof JUNIPER_ROUTE_REF | AuthoredRef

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
