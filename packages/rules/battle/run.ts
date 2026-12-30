// The few things every part of the fight needs: who's standing, what's been taught, what to tell the screen, and the dice.
import { encounterOf } from './encounters'
import { taughtBy } from './lessons'
import { HIT, STAT } from './numbers'
import type { BattleEvent, Body, Fight, Foe, Heroine, Move, Stat, UnitId } from './types'

/** Standing, and in the fight: a Heroine on somebody's pile of treasure isn't. */
export const up = (u: { hp: number; away?: Heroine['away'] }): boolean => u.hp > 0 && !u.away
export const heroineIn = (s: Fight, id: UnitId): Heroine | undefined => s.heroines.find((h) => h.id === id)
export const foeIn = (s: Fight, id: UnitId): Foe | undefined => s.foes.find((f) => f.id === id)
export const unitIn = (s: Fight, id: UnitId): Heroine | Foe | undefined => heroineIn(s, id) ?? foeIn(s, id)
/** Whether the player's been taught this yet: the fight allows it, and she's that far along (QR33). What hasn't been isn't in the
 * fight at all. */
export const teaches = (s: Pick<Fight, 'order'>, what: Move['do']): boolean => encounterOf(s.order).allows.includes(what) && (!s.order.taught || taughtBy(s.order.taught).includes(what))
export const say = (s: Fight, e: BattleEvent): void => { s.events.push(e) }
/** Whether she still has a turn to come this round. */
export const toCome = (s: Pick<Fight, 'turns' | 'turn'>, id: UnitId): boolean => s.turns.slice(s.turn + 1).includes(id)

/** What more or less of a stat does to a number. */
export const share = (u: Pick<Body, Stat>, stat: Stat): number => (u[stat] > 0 ? STAT[stat].up : u[stat] < 0 ? STAT[stat].down : 1)
export const armour = (n: number): number => 100 / (100 + n)

/** Mulberry32, one step: the fight keeps the generator's state, so it replays. */
export function roll(s: Pick<Fight, 'dice'>): number {
  s.dice = (s.dice + 0x6d2b79f5) | 0
  let t = Math.imul(s.dice ^ (s.dice >>> 15), 1 | s.dice)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
export const spread = (s: Pick<Fight, 'dice'>): number => 1 - HIT.spread + roll(s) * 2 * HIT.spread
