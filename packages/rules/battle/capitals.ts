// The capitals and their academies (docs/world.md, "The capitals and their academies"; docs/life.md, "Evenings in the capitals and at a
// castle's home"): one stop a kingdom, closed until one of its fives sets out on its road, with a castle home that opens when a castle
// there is crowned. Life keeps the areas and what's open (uma-life 5.10, `placeLife` and `life/open`); Quest says what they are, who
// lives there, and what the roads have opened, read from the trips, so an older save opens them too.
// It's read as the game starts, so it stands alone: nothing here may pull the road's rules into the first load.
import type { Kingdom } from './roads'
import type { Trip } from './trip'

/** The kingdoms in the realm's order (`REALM_ORDER`, which a test keeps it equal to). */
export const CAPITAL_ORDER: readonly Kingdom[] = ['aldenmark', 'corvenna', 'sunreach', 'northmarch', 'sylvane']
const kingdomOf = (trip: Pick<Trip, 'road'>): Kingdom => trip.road.kingdom ?? 'aldenmark'

export const CAPITAL = {
  /** Days a week each of a kingdom's Heroines is in its capital, once it's open. */
  days: 2,
} as const
export const capitalOf = (k: Kingdom): string => `capital-${k}`
export const castleHomeOf = (k: Kingdom): string => `castle-home-${k}`
/** A capital's four places: the academy's yard, the bath-house, the capital's inn and the castle home, closed until a crowning. */
export function capitalSpots(k: Kingdom) {
  return [
    { id: `academy-yard-${k}`, work: true as const },
    { id: `bath-house-${k}`, indoors: true as const },
    { id: `capital-inn-${k}`, indoors: true as const, table: true as const },
    { id: castleHomeOf(k), indoors: true as const, table: true as const, closed: true as const },
  ]
}
/** The kingdom a five's Heroines are from, by its number, as the canon lays the fives out (`games/quest/index.md`). */
export const kingdomOfFive = (party: number): Kingdom => CAPITAL_ORDER[Math.floor((((Math.max(1, party) - 1) % 10) + 10) % 10 / 2)]!
/** The five capitals as Life's own areas, each closed, with its kingdom's Heroines as residents. */
export const CAPITAL_AREAS = CAPITAL_ORDER.map((k) => ({
  id: capitalOf(k), spots: capitalSpots(k), closed: true as const, days: CAPITAL.days,
  residents: (heroine: { party?: number }) => heroine.party !== undefined && kingdomOfFive(heroine.party) === k,
}))
/** What the roads have opened: each kingdom's capital once one of its fives has set out, and its castle home once a castle there is
 * crowned. The app tells Life whatever it hasn't opened yet. */
export function placesOpen(trips: Readonly<Record<string, Trip>> = {}): string[] {
  const all = Object.values(trips)
  return [...new Set([...all.map((t) => capitalOf(kingdomOf(t))), ...all.filter((t) => t.beat === 'crowned').map((t) => castleHomeOf(kingdomOf(t)))])].sort()
}
