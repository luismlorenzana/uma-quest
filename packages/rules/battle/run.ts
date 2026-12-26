// The few things every part of the fight needs: who's standing, and the dice.
import { HIT } from './numbers'
import type { Fight } from './types'

export const up = (u: { hp: number }): boolean => u.hp > 0
/** Mulberry32, one step: the fight keeps the generator's state, so it replays. */
export function roll(s: Pick<Fight, 'dice'>): number {
  s.dice = (s.dice + 0x6d2b79f5) | 0
  let t = Math.imul(s.dice ^ (s.dice >>> 15), 1 | s.dice)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
export const spread = (s: Pick<Fight, 'dice'>): number => 1 - HIT.spread + roll(s) * 2 * HIT.spread
