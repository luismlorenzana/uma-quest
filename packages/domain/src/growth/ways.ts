// The Ways and their classes (Q19; the spec's part 2, SP21–SP24). A traveler's Way is her outfit's calling (CM3), and she
// starts as her Way's Tier 1 class at Class Rank 10, as the slice does (no Tier 0, SP21). She can open the other classes
// reclass's map gives her Way's Tier 0 (uma-rpg D290, D291; the copied `RPG_CLASS_CHILDREN`), each for 3,600 JP (SP22).
// A class's ladder opens its trees' depths every ten ranks (the copied `RPG_DEPTH_GATES`); its branch, branch skills,
// capstone and mastery are Phase 6's (SP25).
import { RPG_CLASS_CHILDREN } from '../rpg/class-tree'
import type { RpgTier0Class, RpgTier1Class } from '../rpg/kinds'
import { OPEN_CLASS_JP, RANK_OPEN } from './jp'

export const WAYS = ['warrior', 'spellblade', 'mage', 'summoner', 'healer'] as const
export type Way = typeof WAYS[number]
export const isWay = (w: unknown): w is Way => WAYS.includes(w as Way)

/** Each Way's Tier 0 in Classes v3 (the calling as a class), whose promotions are her Way's classes. */
export const WAY_TIER0: Readonly<Record<Way, RpgTier0Class>> = {
  warrior: 'recruit', spellblade: 'duelist', mage: 'apprentice', summoner: 'caller', healer: 'acolyte',
}
/** The class she starts as (SP21): the Brawler, the Arms Spellblade, the Sorcerer, the Tome Summoner, the Cleric. */
export const WAY_START: Readonly<Record<Way, RpgTier1Class>> = {
  warrior: 'brawler', spellblade: 'spellblade', mage: 'mage', summoner: 'summoner', healer: 'cleric',
}
/** Each class's name as players see it (Classes v3's, `rpgClassName` from v19), small enough for the main entry. */
export const CLASS_NAME: Readonly<Record<RpgTier1Class, string>> = {
  brawler: 'Brawler', spellblade: 'Arms Spellblade', mage: 'Sorcerer', summoner: 'Tome Summoner', cleric: 'Cleric', paladin: 'Paladin',
  armsummoner: 'Arms Summoner', tomeblade: 'Tome Spellblade',
}
/** Each Way's name. */
export const WAY_NAME: Readonly<Record<Way, string>> = { warrior: 'Warrior', spellblade: 'Spellblade', mage: 'Mage', summoner: 'Summoner', healer: 'Healer' }

/** Every class her Way can hold, her starting class first (SP22). */
export const wayClasses = (way: Way): readonly RpgTier1Class[] => {
  const start = WAY_START[way]
  return [start, ...RPG_CLASS_CHILDREN[WAY_TIER0[way]].filter((c) => c !== start)]
}

/** The Class Rank at which each of a class's trees' depths opens (uma-rpg's `RPG_DEPTH_GATES` from a Tier 1 class's Rank
 * 10): depths 1 and 2 at 10, 3 at 20, 4 at 30, 5 at 40. */
export const depthsOpen = (rank: number): number => [1, 10, 20, 30, 40].filter((gate) => rank >= gate).length

export type OpenError = 'not-her-way' | 'held' | 'jp'
/** Opening another class of her Way (SP20, SP22): 3,600 JP, and it opens at Rank 10; her classes and JP after, or why not. */
export function openClass(state: { way: Way; jp: number; classes: Readonly<Partial<Record<RpgTier1Class, { rank: number }>>> }, classId: RpgTier1Class):
  { jp: number; classes: Partial<Record<RpgTier1Class, { rank: number }>> } | { error: OpenError } {
  if (!wayClasses(state.way).includes(classId)) return { error: 'not-her-way' }
  if (state.classes[classId]) return { error: 'held' }
  if (state.jp < OPEN_CLASS_JP) return { error: 'jp' }
  return { jp: state.jp - OPEN_CLASS_JP, classes: { ...state.classes, [classId]: { rank: RANK_OPEN } } }
}
