// Growing (docs/rpg/definition.md, "Growing, spending and resting"): the Crown's level, which is everybody's; skill points, which are
// each woman's own; what she learns with them, and what a lost fight costs: nothing.
import { earnedHabits, HABITS, WORN, type HabitId } from './habits'
import type { Way } from './kinds'
import { LEVELS, VOW_COST } from './numbers'
import { FIRST_SKILLS, SKILLS, skillsOf, type SkillId } from './skills'

/** Skill points for a Way's first skill to its eighth, in whatever order she likes. The first two come with the Way. */
export const LEARNING = [10, 20, 40, 70, 110, 160, 220, 300] as const
/** What the next one costs her; null when she knows it, or it's the last and she's still short of the other seven. */
export function lessonPrice(id: SkillId, way: Way, learned: readonly SkillId[]): number | null {
  const all = skillsOf(way), known = all.filter((k) => FIRST_SKILLS[way].includes(k) || learned.includes(k))
  if (!all.includes(id) || known.includes(id) || (id === all.at(-1) && known.length < all.length - 1)) return null
  return LEARNING[known.length]!
}
/** After this many losses in a row, the right move glows (`advise`). */
export const HINT_AFTER = 2

/** What a won fight pays, by its weight. Skill points go to whoever fought it, and half to the rest of the five, at camp. A road pays
 * about 230 to each of its five: five skills by the end of her first road, and her last one by the fourth. The Crown gets points
 * toward its next level, as many as the fight cost in Vow. */
export const PAY = { points: { fight: 20, hard: 30, boss: 40 }, crown: VOW_COST } as const satisfies Record<string, Record<keyof typeof VOW_COST, number>>
/** Points to each of the Crown's levels: what a first road costs in Vow (four fights, the dungeon's boss, the bridge, the siege and the
 * Lieutenant), so it's one level. */
export const PER_LEVEL = 18
/** A road's rank: the level it's pitched at, by its five's wave. Ten fives a wave, a wave every twelve levels. */
export function rankOf(road: string): number {
  const n = Number(/party\/(\d+)$/.exec(road)?.[1])
  return Number.isFinite(n) && n > 0 ? 1 + 12 * Math.floor((n - 1) / 10) : 1
}
/** Come back this many levels above a road's rank, and its foes wave you through (docs/road.md, "Waved through"). */
export const WAVED_AT = 5
/** How much a fight teaches the Crown: more on a road ahead of its level, less on one it's outgrown, and never nothing. */
export const catchUp = (rank: number, level: number): number => (rank >= level ? 1 + (rank - level) / 4 : Math.max(0.25, 1 - (level - rank) / 8))
/** The Crown after it's earned this many points: its level, and what's left toward the next. */
export function grown(level: number, toward: number, earned: number): { level: number; toward: number } {
  let l = level, t = toward + earned
  while (t >= PER_LEVEL && l < LEVELS) { t -= PER_LEVEL; l++ }
  return { level: l, toward: l >= LEVELS ? 0 : t }
}
/** The Habits she may wear: her own Way's and her sash's, each earned by what she knows of it (docs/rpg/definition.md, "Habits"). */
export const wearable = (way: Way, learned: readonly SkillId[], sash: Way | null = null): HabitId[] =>
  [...new Set([way, ...(sash && sash !== way ? [sash] : [])].flatMap((w) => earnedHabits([...FIRST_SKILLS[w], ...learned.filter((id) => SKILLS[id].way === w)])))]
/** Why she can't wear these, or null when she can: three at most, each one earned. */
export function wearRefusal(way: Way, learned: readonly SkillId[], habits: readonly HabitId[], sash: Way | null = null): 'too-many' | 'not-earned' | null {
  if (new Set(habits).size > WORN) return 'too-many'
  const may = wearable(way, learned, sash)
  return habits.every((h) => Object.hasOwn(HABITS, h) && may.includes(h)) ? null : 'not-earned'
}
