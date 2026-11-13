// Choose five (Q64; the design's new-game.md §2): the first party, picked from the cast. Exactly five; one healer class a
// party (a Cleric or Paladin start), as everywhere; one Uma a place by the cast's own grouping (`sameAs`, none by
// default); no healer only warns. Setting out makes the five's entries and party `p1` standing at the Hub. Pure.
import type { Way } from '../growth/ways'
import { rng } from '../dungeon/rng'
import { newTraveler, PARTY_SIZE, type Save } from '../save/save'
import { sameUma, startClassOf, type CastEntry } from '../story/pack'
import { isHealerClass } from './parties'

/** Where the first party stands. */
export const START_PLACE = 'hub'
/** The order Suggest fills Ways in (the party menu's): the Warrior first, so she leads. */
export const SUGGEST_ORDER: readonly Way[] = ['warrior', 'healer', 'mage', 'summoner', 'spellblade']

export type PickBlock = 'picked' | 'full' | 'second-healer' | 'same-uma' | 'not-in-cast'

/** What Choose five's line says for each. */
export const PICK_WORDS: Readonly<Record<PickBlock, string>> = {
  picked: 'Already in your five',
  full: 'Five already: swap one out',
  'second-healer': 'One healer a party',
  'same-uma': 'She is already in your five, in another outfit',
  'not-in-cast': 'Not in the cast',
}

const entry = (cast: readonly CastEntry[], id: number) => cast.find((e) => e.outfitId === id)
/** Whether a cast traveler starts in a healer class. */
export const startsHealing = (e: CastEntry): boolean => isHealerClass(startClassOf(e))

/** Why she can't join these picks now, or null. */
export function pickBlock(cast: readonly CastEntry[], picks: readonly number[], outfitId: number): PickBlock | null {
  const e = entry(cast, outfitId)
  if (!e) return 'not-in-cast'
  if (picks.includes(outfitId)) return 'picked'
  if (picks.length >= PARTY_SIZE) return 'full'
  if (picks.some((p) => sameUma(cast, p, outfitId))) return 'same-uma'
  if (startsHealing(e) && picks.some((p) => { const x = entry(cast, p); return !!x && startsHealing(x) })) return 'second-healer'
  return null
}

/** The picks with `outfitId` in `slot`'s place (Swap): refused when she'd break a rule among the others. */
export function swapIn(cast: readonly CastEntry[], picks: readonly number[], slot: number, outfitId: number): number[] | null {
  if (slot < 0 || slot >= picks.length) return null
  const others = picks.filter((_, i) => i !== slot)
  const block = pickBlock(cast, others, outfitId)
  if (block) return null
  return picks.map((p, i) => (i === slot ? outfitId : p))
}

/** The warning (never a block): none of the picks starts as a healer. */
export const noHealer = (cast: readonly CastEntry[], picks: readonly number[]): boolean =>
  picks.length > 0 && !picks.some((p) => { const e = entry(cast, p); return !!e && startsHealing(e) })

/**
 * Suggest: the picks, then each empty place filled with a traveler of a Way the five don't have yet (SUGGEST_ORDER), then
 * any Way, each picked at random among those who can join, by `seed` (tapping again with a new seed re-rolls).
 */
export function suggest(cast: readonly CastEntry[], picks: readonly number[], seed: number): number[] {
  const out = [...picks]
  const r = rng(seed)
  const pickFrom = (pool: CastEntry[]) => pool[r.int(pool.length)]
  for (const way of SUGGEST_ORDER) {
    if (out.length >= PARTY_SIZE) break
    if (out.some((p) => entry(cast, p)?.way === way)) continue
    const pool = cast.filter((e) => e.way === way && !pickBlock(cast, out, e.outfitId))
    if (pool.length) out.push(pickFrom(pool)!.outfitId)
  }
  // Any Way for what's still empty (a cast with too few of some Ways).
  while (out.length < PARTY_SIZE) {
    const pool = cast.filter((e) => !pickBlock(cast, out, e.outfitId))
    if (!pool.length) break
    out.push(pickFrom(pool)!.outfitId)
  }
  return out
}

export type StartError = 'has-party' | 'not-five' | PickBlock
/**
 * Set out: the five's entries (Lv 1, each in her starting class), party `p1` at the Hub led by the first, active, and the
 * Hub reached. Only for a save with no party yet; never touches anything else in it.
 */
export function startParty(save: Save, cast: readonly CastEntry[], picks: readonly number[]): { save: Save } | { error: StartError } {
  if (save.parties.length) return { error: 'has-party' }
  if (picks.length !== PARTY_SIZE) return { error: 'not-five' }
  for (let i = 0; i < picks.length; i++) {
    const block = pickBlock(cast, picks.slice(0, i), picks[i]!)
    if (block) return { error: block }
  }
  const travelers = { ...save.travelers }
  for (const id of picks) { const e = entry(cast, id)!; travelers[String(id)] = save.travelers[String(id)] ?? newTraveler(e.way, startClassOf(e)) }
  return { save: {
    ...save, travelers, active: 'p1',
    parties: [{ id: 'p1', members: [...picks], leader: picks[0]!, at: START_PLACE, run: null, springs: {}, chests: {}, cleared: [] }],
    story: { ...save.story, places: save.story.places.includes(START_PLACE) ? save.story.places : [...save.story.places, START_PLACE] },
  } }
}
