// Every number of the fight, in one place. Starting points from docs/rpg/definition.md, checked by battle.test.ts's bots.
import type { Way } from './kinds'

export const FOCUS = { start: 1, perTurn: 1, max: 5, spend: 3 } as const
export const HIT = {
  /** A hit she's weak to. */
  weak: 1.3,
  /** Any hit on a Broken foe. */
  broken: 2,
  /** What a guard lets through. */
  guard: 0.5,
  /** What Might adds. */
  might: 1.25,
  /** What a Heroine daring them all lets through. */
  dares: 0.7,
  /** What a jump of lightning does, beside a whole hit. */
  jump: 0.6,
  /** What the eel does to somebody dry, beside somebody Soaked. */
  dry: 0.35,
  /** Your guest's towel. */
  towel: 60,
  /** Each hit lands within this share of its number, either way. */
  spread: 0.05,
} as const
/** A Break takes the rest of this round and all of the next (QR4). */
export const BREAK_ROUNDS = 2
/** The dice added to Speed when a round's order is rolled. */
export const ORDER_DICE = 14
/** What a fight takes from each bar (QR22). Paid once for each encounter; trying again is free. */
export const VOW_COST = { fight: 1, hard: 2, boss: 4 } as const

export interface Stats { hp: number; sp: number; atk: number; mag: number; def: number; res: number; spd: number }
/** Each Way at level 1. */
const BASE: Readonly<Record<Way, Stats>> = {
  warrior: { hp: 460, sp: 46, atk: 96, mag: 60, def: 62, res: 44, spd: 40 },
  spellblade: { hp: 360, sp: 60, atk: 84, mag: 84, def: 44, res: 46, spd: 62 },
  mage: { hp: 300, sp: 84, atk: 62, mag: 102, def: 34, res: 60, spd: 48 },
  summoner: { hp: 330, sp: 74, atk: 78, mag: 86, def: 40, res: 52, spd: 54 },
  healer: { hp: 380, sp: 80, atk: 74, mag: 80, def: 48, res: 58, spd: 45 },
}
export function statsAt(way: Way, level: number): Stats {
  const b = BASE[way], grow = 1 + 0.06 * (level - 1)
  const up = (n: number) => Math.round(n * grow)
  return { hp: up(b.hp), sp: Math.round(b.sp * (1 + 0.02 * (level - 1))), atk: up(b.atk), mag: up(b.mag), def: up(b.def), res: up(b.res), spd: Math.round(b.spd * (1 + 0.01 * (level - 1))) }
}
