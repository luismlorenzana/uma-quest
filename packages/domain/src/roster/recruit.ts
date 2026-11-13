// Recruiting the cast (Q85; the design's new-game.md §3): the roster is the save's travelers, the five chosen and everyone
// recruited since. Every cast traveler not on it waits at a place (the cast's `waitsAt`, else her Way's band-1 town) and
// is recruited there by hand, free and at once, once that place is open (built and one tap from a reached place). She
// joins at Lv 1 in her starting class and rests at the Hub's lodge. Nobody is ever un-recruited. Pure.
import type { Way } from '../growth/ways'
import { newTraveler, type Save } from '../save/save'
import { startClassOf, type CastEntry } from '../story/pack'
import { canTravelTo } from '../world/places'
import type { Roster, RosterEntry } from './roster'

/** Where she waits to be recruited: the cast's place for her, else her Way's band-1 town. */
export const waitsAt = (e: Pick<CastEntry, 'way' | 'waitsAt'>): string => e.waitsAt ?? `${e.way}-1`

/** Whether her place is open to the save now: built, and one tap from a place it has reached (the Hub always is). */
export const canRecruit = (save: Pick<Save, 'story'>, e: Pick<CastEntry, 'way' | 'waitsAt'>): boolean => canTravelTo(waitsAt(e), save.story.places)

/** The cast travelers not on the roster yet, in the cast's order. */
export const candidates = (save: Pick<Save, 'travelers'>, cast: readonly CastEntry[]): CastEntry[] =>
  cast.filter((e) => !save.travelers[String(e.outfitId)])

/** How many wait at each place. */
export function waitingAt(save: Pick<Save, 'travelers'>, cast: readonly CastEntry[]): Map<string, number> {
  const out = new Map<string, number>()
  for (const e of candidates(save, cast)) out.set(waitsAt(e), (out.get(waitsAt(e)) ?? 0) + 1)
  return out
}

export type RecruitError = 'not-in-cast' | 'on-roster' | 'not-open'
export const RECRUIT_WORDS: Readonly<Record<RecruitError, string>> = {
  'not-in-cast': 'Not in the cast',
  'on-roster': 'Already on your roster',
  'not-open': 'Her place isn\'t open yet',
}

/** She joins the roster: her entry at Lv 1 in her starting class, resting at the lodge (in no party). */
export function recruit(save: Save, cast: readonly CastEntry[], outfitId: number): { save: Save } | { error: RecruitError } {
  const e = cast.find((x) => x.outfitId === outfitId)
  if (!e) return { error: 'not-in-cast' }
  if (save.travelers[String(outfitId)]) return { error: 'on-roster' }
  if (!canRecruit(save, e)) return { error: 'not-open' }
  return { save: { ...save, travelers: { ...save.travelers, [String(outfitId)]: newTraveler(e.way, startClassOf(e)) } } }
}

/** Each cast traveler's Uma: outfits the cast groups with `sameAs` share one id (the smallest outfit id among them). */
export function umaGroups(cast: readonly CastEntry[]): Map<number, number> {
  const parent = new Map<number, number>()
  const find = (x: number): number => { let r = x; while ((parent.get(r) ?? r) !== r) r = parent.get(r)!; parent.set(x, r); return r }
  for (const e of cast) parent.set(e.outfitId, parent.get(e.outfitId) ?? e.outfitId)
  for (const e of cast) if (e.sameAs !== undefined) {
    if (!parent.has(e.sameAs)) parent.set(e.sameAs, e.sameAs)
    const a = find(e.outfitId), b = find(e.sameAs)
    if (a !== b) parent.set(Math.max(a, b), Math.min(a, b))
  }
  return new Map(cast.map((e) => [e.outfitId, find(e.outfitId)]))
}

/**
 * The roster: the save's travelers, each with her Way and name from the cast when she's in it (and her Uma by the cast's
 * grouping, so sisters are their own Umas), else her Way from `fallbackWay` (the owner's board or her running style).
 * Cast travelers first, in the cast's order, then the rest by id; one with no Way to hand is left out.
 */
export function rosterFromSave(ids: readonly number[], cast: readonly CastEntry[], fallbackWay: (outfitId: number) => Way | null): Roster {
  const groups = umaGroups(cast)
  const inCast = new Map(cast.map((e, i) => [e.outfitId, { e, i }]))
  const out: (RosterEntry & { order: number })[] = []
  for (const id of new Set(ids)) {
    const c = inCast.get(id)
    if (c) { out.push({ outfitId: id, way: c.e.way, characterId: groups.get(id)!, ...(c.e.name ? { name: c.e.name } : {}), order: c.i }); continue }
    const way = fallbackWay(id)
    if (way) out.push({ outfitId: id, way, characterId: id, order: cast.length + id })
  }
  return out.sort((a, b) => a.order - b.order).map(({ order: _order, ...e }) => e)
}
