// docs/road.md, "Walking" (the definition's "Walking around"): one leads and the rest follow in line, saying something now and then as
// they go; get close to somebody worth talking to and it shows who in the five could help; one button says what it'll do; and a pin on
// the screen's edge and a road map that fills in find the way. These read the rules; uma-stage's place view draws them.
import {
  BEATS, roadClear, talks, volunteers, wavesThrough, wayOnFrom, type Beat, type HeroineId, type PersonId, type Town, type Trip, type Way,
} from '@quest/rules/battle'
import type { Standing } from './cast'
import { BUTTON, WALKING } from './words-road'

/** Tiles walked between one of the five's bubbles and the next. */
export const BUBBLE_EVERY = 7
/** How long a bubble stays, in milliseconds. It never takes a tap. */
export const BUBBLE_FOR = 3000

/** Who walks behind whoever leads, in the five's order. */
export const followersOf = (party: readonly HeroineId[], leader: HeroineId): HeroineId[] => party.filter((id) => id !== leader)
/** Who in the five could help this townswoman now, each once, in the five's order: whoever's Way, or sash, still has a deal with her. */
export function couldHelp(town: Town, who: PersonId): HeroineId[] {
  if (!talks(town, who)) return []
  const any = new Set(volunteers(town, who).map((o) => o.her))
  return town.party.filter((her) => any.has(her))
}
/** The `n`th bubble on a walk: the followers take turns, never whoever leads, each with her Way's next line. */
export function bubbleFor(party: readonly HeroineId[], leader: HeroineId, n: number, wayOf: (id: HeroineId) => Way): { who: HeroineId; text: string } | null {
  const followers = followersOf(party, leader)
  if (!followers.length) return null
  const who = followers[n % followers.length]!, lines = WALKING[wayOf(who)]
  return { who, text: lines[Math.floor(n / followers.length) % lines.length]! }
}

const past = (trip: Pick<Trip, 'beat'>, beat: Beat): boolean => BEATS.indexOf(trip.beat) >= BEATS.indexOf(beat)
/** Where the pin on the screen's edge points: the way on from here, toward wherever the five are headed. No arrows on the ground.
 * On the road it's the way on; in town, the cellar's hatch once the key's found (finding it is the town's to do); below, the way
 * down; at the gate, the gate. */
export function pinFor(trip: Pick<Trip, 'beat' | 'below'>, place: string): { door: string } | { spot: string } | undefined {
  if (place === 'road-1' || place === 'road-2') return { door: 'on' }
  if (place === 'road-3') return { door: 'town' }
  if (place === 'town') return trip.beat === 'crowned' ? { spot: 'inn' } : trip.below?.town.key ? { spot: 'hatch' } : undefined
  const floor = /^cellar-([123])$/.exec(place)?.[1]
  if (floor) return { door: floor === '3' ? 'out' : 'down' }
  if (place === 'gate') return { spot: 'gate' }
  return undefined
}
/** The places this walk has seen, for the road map: as far as the trip has got (so a reload keeps it), whatever's been walked into,
 * and here. */
export function seenOn(trip: Pick<Trip, 'beat' | 'road' | 'below'>, walked: Iterable<string>, here: string): string[] {
  const got = new Set<string>(['road-1', ...walked, here])
  if (wayOnFrom(trip.road, 1) || past(trip, 'town')) got.add('road-2')
  if (wayOnFrom(trip.road, 2) || past(trip, 'town')) got.add('road-3')
  if (roadClear(trip.road) && past(trip, 'town')) got.add('town')
  if (past(trip, 'dungeon')) got.add('cellar-1')
  const won = trip.below?.cellar.won ?? []
  if (won.includes('shift') || past(trip, 'gate')) got.add('cellar-2')
  if (won.includes('wade') || past(trip, 'gate')) got.add('cellar-3')
  if (past(trip, 'gate')) got.add('gate')
  return [...got]
}
/** What the one button says it'll do for whoever or whatever's within reach. */
export function buttonFor(s: Standing, trip: Trip, level: number): string {
  const { who } = s
  if (who.kind === 'person') return BUTTON.talk
  if (who.kind === 'foe') return who.fight === 'talker' && trip.road.talker === 'there' || wavesThrough(trip, who.fight, level) ? BUTTON.talk : BUTTON.fight
  switch (who.thing) {
    case 'chest': case 'hatch': return BUTTON.open
    case 'ladder': return BUTTON.climb
    case 'fire': case 'kettle': return BUTTON.sit
    case 'inn': return BUTTON.in
    case 'well': return BUTTON.dig
    case 'tap': return BUTTON.turn
    case 'law': return BUTTON.read
    case 'pie': case 'plug': case 'gate': return BUTTON.look
  }
}
