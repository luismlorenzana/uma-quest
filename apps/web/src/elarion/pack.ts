import {
  ELARION_CANON_POINTER, ELARION_POINTER, kingdomOf, MAX_CAMPAIGN_SELECTION_BYTES,
  parseCampaignPointer, parseCampaignSelection, readAuthoredCampaign,
  sameContent, type AuthoredRef, type Campaign, type CampaignAdoption, type CampaignInput, type CampaignWave, type ContentRef,
} from '@quest/domain/elarion'
import type { PackFile } from '@quest/domain'
import { CONTENT } from '../content/client'
import { CANON_ROSTER_PACK, readEditionRoster, type CanonIdentity } from './canon-roster'
export interface ElarionFiles { pack(path: string, file?: PackFile): Promise<Uint8Array> }
export type LoadedRelease = { ref: ContentRef; input: CampaignInput; adoptFrom?: CampaignAdoption; canonRoster?: ReadonlyMap<string, CanonIdentity> }

const json = (bytes: Uint8Array, max: number): unknown => {
  if (bytes.byteLength > max) throw new Error('Elarion file exceeds its size limit')
  return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes))
}

export async function readCampaignRelease(ref: ContentRef, files: ElarionFiles = CONTENT): Promise<LoadedRelease> {
  if (ref.kind !== 'authored') throw new Error('This is not an authored story release.')
  const loaded = await readAuthoredCampaign(ref, async file => json(await files.pack(file.path, file), file.bytes))
  const feed = await files.pack('elarion/' + CANON_ROSTER_PACK).then(body => json(body, 262_144)).catch(() => undefined)
  const keys = Object.keys(loaded.input.actors)
  const roster = readEditionRoster(feed, 'uma-quest', loaded.ref.manifest.sha256)
  const slots = roster?.locate(roster.edition.slots, keys.length)
  const canonRoster = slots && new Map(keys.flatMap((key, i) => slots[i] ? [[key, slots[i]!] as const] : []))
  return { ref: loaded.ref, input: loaded.input, ...(canonRoster && { canonRoster }),
    ...(loaded.manifest.adoptFrom && { adoptFrom: loaded.manifest.adoptFrom }) }
}

export function isCanonRelease(release: LoadedRelease): release is LoadedRelease & {
  ref: AuthoredRef; input: Extract<CampaignInput, { schema: 2 }> & { canon: NonNullable<Extract<CampaignInput, { schema: 2 }>['canon']> }
} {
  return release.ref.kind === 'authored' && release.input.schema === 2 && !!release.input.canon
}

export async function readCanonCampaign(files: ElarionFiles = CONTENT) {
  const pointer = async () => parseCampaignPointer(json(await files.pack(ELARION_CANON_POINTER), MAX_CAMPAIGN_SELECTION_BYTES))
  const ref = await pointer()
  const release = await readCampaignRelease(ref, files)
  if (!isCanonRelease(release)) throw new Error('This release is missing its canon opening.')
  const { input } = release
  const { district, place, venue } = input.canon.hub
  const map = input.presentation?.maps?.[district]
  const art = new Set([map?.backdrop, map?.places[place]?.image, input.presentation?.venues?.[venue]])
  await Promise.all([...art].flatMap(id => {
    const file = id ? input.presentation?.files?.[id] : undefined
    return file ? [files.pack(file.path, file)] : []
  }))
  if (!sameContent(ref, await pointer())) throw new Error('The story release changed. Try again.')
  return release
}

async function readSelection(files: ElarionFiles) {
  let bytes: Uint8Array
  try {
    bytes = await files.pack(ELARION_POINTER)
  } catch (error) {
    if (error && typeof error === 'object' && 'status' in error && error.status === 404) return null
    throw error
  }
  return parseCampaignSelection(json(bytes, MAX_CAMPAIGN_SELECTION_BYTES))
}

export async function readSelectedCampaign(files: ElarionFiles = CONTENT): Promise<LoadedRelease | null> {
  const selected = await readSelection(files)
  if (!selected) return null
  if ('schema' in selected) throw new Error('Elarion selection contains a catalog')
  return readCampaignRelease(selected, files)
}

/** A damaged entry is retriable without preventing starts from the rest of the catalog. */
export async function readCampaignMenu(files: ElarionFiles = CONTENT) {
  const selected = await readSelection(files)
  if (!selected) return { releases: [], unavailable: false }
  if ('kind' in selected) return { releases: [await readCampaignRelease(selected, files)], unavailable: false }
  const entries = selected.legacy ? [{ kingdom: undefined, ref: selected.legacy }, ...selected.kingdoms] : selected.kingdoms
  const verified = await Promise.allSettled(entries.map(async ({ kingdom, ref }) => {
    const release = await readCampaignRelease(ref, files)
    if (kingdomOf(release.input)?.id !== kingdom) throw new Error('Elarion catalog kingdom does not match the campaign')
    return release
  }))
  const releases = verified.flatMap(result => result.status === 'fulfilled' ? [result.value] : [])
  return { releases, unavailable: releases.length < entries.length }
}

function equal(a: unknown, b: unknown): boolean {
  if (a === b) return true
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b)) return false
  const left = Object.entries(a)
  const right = b as Record<string, unknown>
  return left.length === Object.keys(right).length
    && left.every(([key, value]) => Object.hasOwn(right, key) && equal(value, right[key]))
}

function rulesOf({ name: _name, scenes: _scenes, presentation: _presentation, ...rules }: CampaignInput) {
  return rules
}

const appendableTables = ['actors', 'speakers', 'seats', 'districts', 'chapters', 'encounters'] as const

function includesTable(previous: object, candidate: Readonly<Record<string, unknown>>) {
  return Object.entries(previous).every(([id, value]) => Object.hasOwn(candidate, id) && equal(value, candidate[id]))
}

function wavesFor(input: Extract<CampaignInput, { schema: 2 }>): readonly CampaignWave[] {
  if (input.waves) return input.waves
  const districts = Object.keys(input.districts).filter(id => id !== input.canon?.hub.district)
  const start = input.canon ? districts[0]! : input.startDistrict
  return [{ districts: [start, districts.find(id => id !== start)!], after: [] }]
}

function compatibleKingdom(previous: CampaignInput, candidate: CampaignInput) {
  const before = kingdomOf(previous)
  const after = kingdomOf(candidate)
  if (before && (!after || before.id !== after.id
    || !includesTable(before.routes, after.routes)
    || !includesTable(before.crowns ?? {}, after.crowns ?? {})
    || !includesTable(before.strongholds ?? {}, after.strongholds ?? {})
    || !includesTable(before.rescues ?? {}, after.rescues ?? {})
    || (before.approach && before.approach !== after.approach)
    || (before.finale && !equal(before.finale, after.finale)))) return false

  // New personal openings can precede an earlier plan without rewriting its receipt or pages.
  return Object.entries(after?.routes ?? {}).every(([id, route]) => {
    const first = previous.chapters[id]
    return !first || !!before?.routes[id] || (route.after ?? []).every(key => {
      const opening = candidate.chapters[key]
      return !Object.hasOwn(previous.chapters, key) && opening?.kind === 'scene' && !!opening.opening && opening.district === first.district
    })
  })
}

function appendOnly(previous: CampaignInput, candidate: CampaignInput) {
  if (previous.schema !== candidate.schema) return false
  if (previous.schema === 2 && candidate.schema === 2 && !equal(previous.canon, candidate.canon)) return false
  if (previous.schema === 2 && candidate.schema === 2 && (
    previous.startDistrict !== candidate.startDistrict
    || !includesTable(previous.heroineRoutes ?? {}, candidate.heroineRoutes ?? {})
    || !includesTable(previous.crownwheel.venues, candidate.crownwheel.venues)
    || !includesTable(previous.crownwheel.dates, candidate.crownwheel.dates)
    || !wavesFor(previous).every((wave, i) => {
      const next = wavesFor(candidate)[i]
      return next && equal(wave.after, next.after) && wave.districts.every(id => next.districts.includes(id))
    })
    || !Object.entries(previous.contacts ?? {}).every(([id, old]) => {
      const next = candidate.contacts?.[id]
      if (!next) return false
      return equal(old, next) || (!old.homeSeat && !!next.homeSeat && equal({ ...old, homeSeat: next.homeSeat }, next))
    })
  )) return false
  return compatibleKingdom(previous, candidate) && equal(previous.projects, candidate.projects) && equal(previous.companies, candidate.companies)
    && appendableTables.every(table => includesTable(previous[table], candidate[table]))
}

export type Adoption = 'compatible' | 'busy' | 'incompatible'

/** Both mappings preserve every prior rule and every page already written in the journal. */
export function adoptionOf(c: Campaign, previous: LoadedRelease, candidate: LoadedRelease): Adoption {
  if (previous.ref.kind !== 'authored' || candidate.ref.kind !== 'authored'
    || !candidate.adoptFrom || !sameContent(previous.ref, candidate.adoptFrom.ref)) return 'incompatible'
  if (c.scene || c.battle || c.sister?.wheel.booking || c.sister?.contacts?.active) return 'busy'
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
