// Job Points (Q19; the spec's part 2, SP20, settling DN11): each win pays an Uma 1.5× her EXP as JP into her own pool. JP
// buys Class Rank in a class she holds (Rank r → r + 1 costs 120 + 16 × r, Ranks 10–50, 23,680 in all) and opens another
// class of her Way at Rank 10 for 3,600 (uma-rpg's Tier 0 ladder). All-in on her first class, Rank 20 lands at Lv 12, 30 at
// Lv 21, 40 at Lv 30 and 50 at Lv 39, within about three levels of Classes v3's curve, which the copied foes were built on.
import { expFromOne, LEVEL_MAX } from './exp'

export const JP_PER_EXP = 1.5
/** A class opens at this Class Rank (Classes v3: a Tier 1 class opens at Rank 10). */
export const RANK_OPEN = 10
export const RANK_MAX = 50
/** Opening another class of her Way (SP20). */
export const OPEN_CLASS_JP = 3_600

/** A win's JP from her EXP for it. */
export const fightJp = (exp: number): number => Math.round(JP_PER_EXP * exp)

/** JP from Class Rank `rank` to the next: 120 + 16 × rank; none at the top. */
export function rankCost(rank: number): number {
  if (!Number.isInteger(rank) || rank < RANK_OPEN || rank > RANK_MAX) throw new RangeError(`Class Rank must be ${RANK_OPEN}–${RANK_MAX}`)
  return rank >= RANK_MAX ? Infinity : 120 + 16 * rank
}

/** JP from Rank 10 to reach `rank`: 3,520 to 20, 8,640 to 30, 15,360 to 40, 23,680 to 50. */
export function jpToRank(rank: number): number {
  rankCost(rank)
  let total = 0
  for (let r = RANK_OPEN; r < rank; r++) total += 120 + 16 * r
  return total
}

/** The Class Rank her first class has on curve at a level (SP30's yardstick): every JP the climb has paid by then
 * (1.5 × her EXP from Lv 1) spent on it. */
export function onCurveRank(level: number): number {
  if (!Number.isInteger(level) || level < 1 || level > LEVEL_MAX) throw new RangeError(`level must be 1–${LEVEL_MAX}`)
  const budget = JP_PER_EXP * expFromOne(level)
  let rank = RANK_OPEN
  while (rank < RANK_MAX && jpToRank(rank + 1) <= budget) rank++
  return rank
}

export type RankError = 'jp' | 'max'
/** One Class Rank bought: her JP left and the new rank, or why not. */
export function raiseRank(state: { jp: number; rank: number }): { jp: number; rank: number } | { error: RankError } {
  if (state.rank >= RANK_MAX) return { error: 'max' }
  const cost = rankCost(state.rank)
  if (state.jp < cost) return { error: 'jp' }
  return { jp: state.jp - cost, rank: state.rank + 1 }
}
