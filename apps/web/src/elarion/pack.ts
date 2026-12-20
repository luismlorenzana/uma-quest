import {
  ELARION_POINTER, FLINTMERE_REF, kingdomOf, FLINTMERE_V1, JUNIPER_ROUTE_REF, MAX_CAMPAIGN_SELECTION_BYTES, parseCampaignInput,
  parseCampaignSelection, readAuthoredCampaign,
  sameContent, TWO_BANKS_REF, TWO_BANKS_V1, type Campaign, type CampaignAdoption, type CampaignInput, type CampaignWave, type ContentRef,
} from '@quest/domain/elarion'
import type { PackFile } from '@quest/domain'
import { CONTENT } from '../content/client'
import { TWO_BANKS_PRESENTATION } from './fixture-art'
import { JUNIPER_ROUTE_V1 } from './juniper-fixture'

export interface ElarionFiles { pack(path: string, file?: PackFile): Promise<Uint8Array> }
export type LoadedRelease = { ref: ContentRef; input: CampaignInput; adoptFrom?: CampaignAdoption }
export const FLINTMERE: LoadedRelease = { ref: FLINTMERE_REF, input: parseCampaignInput(FLINTMERE_V1) }

export const TWO_BANKS: LoadedRelease = { ref: TWO_BANKS_REF, input: parseCampaignInput({ ...TWO_BANKS_V1, presentation: TWO_BANKS_PRESENTATION }) }

export const JUNIPER_ROUTE: LoadedRelease = { ref: JUNIPER_ROUTE_REF, input: parseCampaignInput(JUNIPER_ROUTE_V1) }

const json = (bytes: Uint8Array, max: number): unknown => {
  if (bytes.byteLength > max) throw new Error('Elarion file exceeds its size limit')
  return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes))
}

export async function readCampaignRelease(ref: ContentRef, files: ElarionFiles = CONTENT): Promise<LoadedRelease> {
  if (sameContent(ref, FLINTMERE_REF)) return FLINTMERE
  if (sameContent(ref, TWO_BANKS_REF)) return TWO_BANKS
  if (sameContent(ref, JUNIPER_ROUTE_REF)) return JUNIPER_ROUTE
  const loaded = await readAuthoredCampaign(ref, async file => json(await files.pack(file.path, file), file.bytes))
  return { ref: loaded.ref, input: loaded.input, ...(loaded.manifest.adoptFrom && { adoptFrom: loaded.manifest.adoptFrom }) }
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
  return input.waves ?? [{ districts: [input.startDistrict, Object.keys(input.districts).find(id => id !== input.startDistrict)!], after: [] }]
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
  if (previous.schema === 2 && candidate.schema === 2 && (
    previous.startDistrict !== candidate.startDistrict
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
