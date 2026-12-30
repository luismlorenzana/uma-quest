// The seat and the realm (docs/realm.md; canon `games/quest/player.md`, `homes.md` and `index.md`): the place you run. The Crown's
// table in the hall at the hub shows the realm as the save has it: five kingdoms, fifty castles, which fives are on their roads, which
// castles are crowned and with what Law, and how many crowns still wait in the Empty Crown. Read from the trips only: no save field.
import { kingdomOfTrip, type Beat, type Trip } from './trip'
import { ROADS, type Kingdom } from './roads'
import type { Power } from './powers'
import { OWN_LAW_KINDS, type LawKind } from './laws'

/** The kingdoms in the canon's order round the Mirror Sea, which is how the table and the map list them. */
export const REALM_ORDER: readonly Kingdom[] = ['aldenmark', 'corvenna', 'sunreach', 'northmarch', 'sylvane']
/** Ten districts a kingdom: eight castles for its fives, then the border keep and the court keep, the powers' strongholds. */
export const SEATS = 8
export const CASTLES = REALM_ORDER.length * 10
/** The strongholds' crowns stay in the Empty Crown to the end (the canon's "the ten that wait"). */
export const STRONGHOLDS = REALM_ORDER.length * 2

/** A five the table knows: by its number, and its kingdom (its home in the pack). */
export interface RealmFive { number: number; kingdom: Kingdom }
export type SeatState =
  /** Its five hasn't set out: no party chat yet, or no road. */
  | { is: 'waiting' }
  /** On its road, with how far it's got. */
  | { is: 'road'; beat: Exclude<Beat, 'crowned'> }
  /** Crowned, with its Law, how its siege went, and its defence. */
  | { is: 'crowned'; law: string | null; kind: LawKind | null; siege: 'held' | 'let-go'; defence: 'coming' | 'held' | 'won-back' }
export type RealmSeat = { district: number; five: number | null } & SeatState
export interface RealmKeep { district: 9 | 10; power: Power; side: 'outer' | 'inner' }
export interface RealmKingdom { kingdom: Kingdom; seats: RealmSeat[]; keeps: readonly [RealmKeep, RealmKeep] }
export interface Realm {
  kingdoms: RealmKingdom[]
  /** How many castles are crowned, and how many crowns are still in the Empty Crown. */
  crowned: number
  crowns: number
}

/** The fives' kingdoms as the canon lays them out (`games/quest/index.md`): fives 1 and 2 the first kingdom's, 3 and 4 the second's, and
 * so on, again each wave of ten. For a table with no pack to ask. */
export const dealtFives = (): RealmFive[] => Array.from({ length: 40 }, (_, i) => ({ number: i + 1, kingdom: REALM_ORDER[Math.floor((i % 10) / 2)]! }))
const numberOf = (trip: Pick<Trip, 'id'>): number => Number(/party\/(\d+)$/.exec(trip.id)?.[1]) || 0

/** A seat as its trip has it. */
function stateOf(trip: Trip | undefined): SeatState {
  if (!trip) return { is: 'waiting' }
  if (trip.beat !== 'crowned') return { is: 'road', beat: trip.beat }
  const now = trip.attack?.now
  return { is: 'crowned', law: trip.law ?? null, kind: lawKindOf(trip) ?? null, siege: trip.defence === 'let-go' ? 'let-go' : 'held', defence: now === 'held' ? 'held' : now === 'won-back' ? 'won-back' : 'coming' }
}

/** The realm, from the save's trips and the fives the pack has. A kingdom's fives take its seats 1 to 8 in number order; a five that's set
 * out is on the table even if the list doesn't have it. */
export function realmOf(trips: Readonly<Record<string, Trip>> = {}, fives: readonly RealmFive[] = dealtFives()): Realm {
  const byNumber = new Map<number, Trip>()
  for (const trip of Object.values(trips)) if (numberOf(trip)) byNumber.set(numberOf(trip), trip)
  const kingdomOf = new Map<number, Kingdom>(fives.map((f) => [f.number, f.kingdom]))
  // A road's own kingdom is the one it's on.
  for (const [n, trip] of byNumber) kingdomOf.set(n, kingdomOfTrip(trip))
  const kingdoms = REALM_ORDER.map((kingdom): RealmKingdom => {
    const mine = [...kingdomOf].filter(([, k]) => k === kingdom).map(([n]) => n).sort((a, b) => a - b).slice(0, SEATS)
    const seats = Array.from({ length: SEATS }, (_, i): RealmSeat => {
      const five = mine[i] ?? null
      return { district: i + 1, five, ...stateOf(five === null ? undefined : byNumber.get(five)) }
    })
    const road = ROADS[kingdom]
    return { kingdom, seats, keeps: [{ district: 9, power: road.outer, side: 'outer' }, { district: 10, power: road.inner, side: 'inner' }] }
  })
  const crowned = kingdoms.reduce((n, k) => n + k.seats.filter((s) => s.is === 'crowned').length, 0)
  return { kingdoms, crowned, crowns: CASTLES - crowned }
}
/** A district's id on the menu's map: the kingdom's ten, in the canon's order. */
export const districtId = (kingdom: Kingdom, district: number): string => `district-${REALM_ORDER.indexOf(kingdom) * 10 + district}`

/** The kind of Law a crowned castle has: kept with it at its crowning, or read from the definition's own by its id. */
export const lawKindOf = (trip: Pick<Trip, 'law' | 'lawKind'>): LawKind | undefined => trip.lawKind ?? (trip.law ? OWN_LAW_KINDS[trip.law] : undefined)
/** The kinds of Law in force in a kingdom: every crowned castle's there, each kind once. */
export function lawsInForce(trips: Readonly<Record<string, Trip>> = {}, kingdom: Kingdom): LawKind[] {
  const kinds = Object.values(trips).filter((t) => t.beat === 'crowned' && kingdomOfTrip(t) === kingdom).map(lawKindOf).filter((k): k is LawKind => !!k)
  return [...new Set(kinds)]
}
/** A five's seat in its kingdom, 1 to 8, or null when it hasn't one. */
export function seatOf(realm: Realm, five: number): { kingdom: Kingdom; seat: number } | null {
  for (const k of realm.kingdoms) { const at = k.seats.find((s) => s.five === five); if (at) return { kingdom: k.kingdom, seat: at.district } }
  return null
}
