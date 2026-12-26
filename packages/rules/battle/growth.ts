// What she learns, and what a lost fight costs: nothing (docs/rpg/definition.md, "Growing, spending and resting" and "Losing").
import type { Way } from './kinds'
import { FIRST_SKILLS, skillsOf, type SkillId } from './skills'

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
