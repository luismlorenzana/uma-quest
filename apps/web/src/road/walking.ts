// docs/road.md, "Walking" (the definition's "Walking around"): one leads and the rest follow, saying something now and then as they
// go; get close to somebody worth talking to and it shows who in the five could help. These read the rules; the screen draws them.
import { talks, volunteers, type HeroineId, type PersonId, type Town, type Way } from '@quest/rules/battle'
import { WALKING } from './words-road'

/** Tiles walked between one of the five's bubbles and the next. */
export const BUBBLE_EVERY = 7
/** How close is close enough to see who could help: within this many tiles of her spot's middle. */
export const REACH = 1.8
/** How long a bubble stays, in milliseconds. It never takes a tap. */
export const BUBBLE_FOR = 3000

/** Who in the five could help this townswoman now, each once, in the five's order: whoever's Way, or sash, still has a deal with her. */
export function couldHelp(town: Town, who: PersonId): HeroineId[] {
  if (!talks(town, who)) return []
  const any = new Set(volunteers(town, who).map((o) => o.her))
  return town.party.filter((her) => any.has(her))
}
/** The `n`th bubble on a walk: the followers take turns, never whoever leads, each with her Way's next line. */
export function bubbleFor(party: readonly HeroineId[], leader: HeroineId, n: number, wayOf: (id: HeroineId) => Way): { who: HeroineId; text: string } | null {
  const followers = party.filter((id) => id !== leader)
  if (!followers.length) return null
  const who = followers[n % followers.length]!, lines = WALKING[wayOf(who)]
  return { who, text: lines[Math.floor(n / followers.length) % lines.length]! }
}
/** The nearest of these within reach of where you stand, or none. */
export function nearest<T extends { x: number; z: number }>(spots: readonly T[], you: { x: number; z: number }, reach = REACH): T | undefined {
  let best: T | undefined, d = reach
  for (const s of spots) { const away = Math.hypot(you.x - (s.x + 0.5), you.z - (s.z + 0.5)); if (away <= d) { best = s; d = away } }
  return best
}
