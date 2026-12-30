// A road, from start to finish (docs/road.md, docs/siege.md): one five's trip to one castle. The road out of town, the town by the
// bridge, the dungeon under it, the castle's gate and its siege, and the crowning at its seal-stone. It keeps its own time:
// nothing here knows what day it is. Every fight on it is paid once in Vow, as any fight is, and trying again is free. Pure: a
// command it won't take returns the same.
import { cellarOrder, cellarRefusal, cellarStep, downAgain, startCellar, CELLAR_FIGHTS, type Below, type CellarCommand, type CellarFight } from './cellar'
import type { HeroineId } from './contracts'
import type { Opening } from './encounters'
import type { Sheet } from './kinds'
import { roadClear, roadOrder, roadRefusal, roadStep, startRoad, ROAD_FIGHTS, type Road, type RoadCommand, type RoadFight } from './road'
import { siegeRefusal, siegeStep, startSiege, type Siege, type SiegeCommand } from './siege'
import { partOf, type Kingdom, type Part } from './roads'
import { boutOrder, cracksIn, startTown, townRefusal, townStep, CRACKS, type CrackId, type TownCommand } from './town'
import type { QuestOrder, Vitals } from './types'

/** Where the five are on it. After the gate, the siege; after the siege, the seal-stone; and then the castle's crowned. */
export const BEATS = ['road', 'town', 'dungeon', 'gate', 'siege', 'crowning', 'crowned'] as const
export type Beat = typeof BEATS[number]
export type TripFight = RoadFight | 'bout' | CellarFight
/** Every crack a castle can have so far: the town's three, and the dungeon's way in from below, which every road has. */
export const ALL_CRACKS = [...CRACKS, 'below'] as const
export type Crack = CrackId | 'below'
/** What a crack does to the siege: eases a part of the castle, or lets you in from below. */
export type Breach = Part | 'below'

export interface Trip {
  /** Which road it is: one for each five, by its party (`party/1`). */
  id: string
  beat: Beat
  road: Road
  /** The town and the dungeon, once you're there. The town carries the gold and the bag from then on. */
  below: Below | null
  /** Who stepped up for the porter's bout, while it's on. */
  bout: HeroineId | null
  /** The siege, once it's begun (docs/siege.md). */
  siege?: Siege | null
  /** How the castle's defence went: held, or lost and let go while the story went on. */
  defence?: 'held' | 'let-go' | null
  /** The Law the five chose at the crowning, by the pack's id. The district's people live with it. */
  law?: string | null
}
export type TripCommand =
  | { do: 'road'; command: RoadCommand }
  | { do: 'town'; command: TownCommand }
  | { do: 'cellar'; command: CellarCommand }
  /** Into town, once the road's clear. */
  | { do: 'arrive' }
  /** Down the porter's hatch, with the key. */
  | { do: 'down' }
  /** Up the ladder to the inn: a night's sleep, and everybody's well. */
  | { do: 'up' }
  /** Out of the dungeon's far door, once its boss is settled, and round to the castle's gate. */
  | { do: 'out' }
  /** Whoever steps up for the porter's fair bout, or nobody after all. */
  | { do: 'step-up'; her: HeroineId | null }
  | { do: 'won'; fight: TripFight; vitals?: Record<HeroineId, Vitals> }
  | { do: 'lost'; fight: TripFight }
  /** At the gate: the siege begins, with every crack you opened. */
  | { do: 'besiege' }
  | { do: 'siege'; command: SiegeCommand }
  /** Held: up to the seal-stone. */
  | { do: 'to-the-stone' }
  /** Lost, and let go: the story goes on, and so does the crowning. */
  | { do: 'let-go' }
  /** At the seal-stone: the five have given their word and been sworn, and chosen a Law. */
  | { do: 'crown'; law: string }

export const isRoadFight = (f: string): f is RoadFight => (ROAD_FIGHTS as readonly string[]).includes(f)
export const isCellarFight = (f: string): f is CellarFight => (CELLAR_FIGHTS as readonly string[]).includes(f)
export const isTripFight = (f: string): f is TripFight => isRoadFight(f) || isCellarFight(f) || f === 'bout'

/** A five sets out on its own kingdom's road. */
export function startTrip(id: string, party: readonly HeroineId[], seed: number, sheets: readonly Sheet[] = [], kingdom: Kingdom = 'aldenmark'): Trip {
  return { id, beat: 'road', road: startRoad(party, seed, sheets.filter((s) => party.includes(s.id)), kingdom), below: null, bout: null }
}
/** Whose road it is. */
export const kingdomOfTrip = (trip: Pick<Trip, 'road'>): Kingdom => trip.road.kingdom ?? 'aldenmark'

/** The cracks opened so far, in the town's order, then the dungeon's way in from below. */
export function cracksOf(trip: Pick<Trip, 'below' | 'road'>): Crack[] {
  const town = trip.below?.town.cracks ?? [], below = trip.below?.cellar.won.includes('eel') ? ['below' as const] : []
  return [...cracksIn(kingdomOfTrip(trip)).filter((c) => town.includes(c)), ...below]
}
/** What each crack changes in the siege: a part of the castle, or the way in from below. */
export const partsOf = (trip: Pick<Trip, 'below' | 'road'>): Breach[] => cracksOf(trip).flatMap((c) => (c === 'below' ? ['below' as const] : partOf(kingdomOfTrip(trip), c) ?? []))
export const goldOf = (trip: Pick<Trip, 'road' | 'below'>): number => trip.below?.town.gold ?? trip.road.gold

export type TripWhy = 'not-now' | 'in-the-way' | 'no-key' | 'refused'
export function tripRefusal(trip: Trip, c: TripCommand): TripWhy | null {
  const { beat, below } = trip
  switch (c.do) {
    case 'road': return beat !== 'road' ? 'not-now' : roadRefusal(trip.road, c.command) ? 'refused' : null
    case 'town': return beat !== 'town' || !below ? 'not-now' : townRefusal(below.town, c.command) ? 'refused' : null
    case 'cellar': return beat !== 'dungeon' || !below ? 'not-now' : cellarRefusal(below, c.command) ? 'refused' : null
    case 'arrive': return beat !== 'road' ? 'not-now' : roadClear(trip.road) ? null : 'in-the-way'
    case 'down': return beat !== 'town' ? 'not-now' : below!.town.key ? null : 'no-key'
    case 'up': return beat !== 'dungeon' ? 'not-now' : null
    case 'out': return beat !== 'dungeon' || below!.cellar.floor !== 3 ? 'not-now' : below!.cellar.won.includes('eel') ? null : 'in-the-way'
    case 'step-up': return beat !== 'town' ? 'not-now' : c.her === null ? (trip.bout ? null : 'refused') : townRefusal(below!.town, { do: 'bout', her: c.her, won: true }) ? 'refused' : null
    case 'won': case 'lost': {
      if (isRoadFight(c.fight)) return beat === 'road' && !roadRefusal(trip.road, { do: c.do, fight: c.fight }) ? null : 'not-now'
      if (c.fight === 'bout') return beat === 'town' && trip.bout ? null : 'not-now'
      return beat === 'dungeon' && !cellarRefusal(below!, c.do === 'won' ? { do: 'won', fight: c.fight, vitals: c.vitals ?? {} } : { do: 'lost', fight: c.fight }) ? null : 'not-now'
    }
    case 'besiege': return beat === 'gate' ? null : 'not-now'
    case 'siege': return beat !== 'siege' || !trip.siege ? 'not-now' : siegeRefusal(trip.siege, c.command) ? 'refused' : null
    case 'to-the-stone': return beat === 'siege' && trip.siege?.over === 'held' ? null : 'not-now'
    case 'let-go': return beat === 'siege' && trip.siege?.over === 'lost' ? null : 'not-now'
    case 'crown': return beat === 'crowning' && c.law ? null : 'not-now'
  }
}

export function tripStep(trip: Trip, c: TripCommand): Trip {
  if (tripRefusal(trip, c)) return trip
  const { road, below } = trip
  switch (c.do) {
    case 'road': return { ...trip, road: roadStep(road, c.command) }
    case 'town': return { ...trip, below: { ...below!, town: townStep(below!.town, c.command) } }
    case 'cellar': return { ...trip, below: cellarStep(below!, c.command) }
    // The town remembers the pie, and the gold comes along. Coming back later finds it as you left it.
    case 'arrive': return { ...trip, beat: 'town', below: below ?? startCellarless(trip) }
    case 'down': return { ...trip, beat: 'dungeon', below: downAgain(below!, below!.town) }
    case 'up': return { ...trip, beat: 'town', below: downAgain(below!, below!.town) }
    case 'out': return { ...trip, beat: 'gate' }
    case 'step-up': return { ...trip, bout: c.her }
    case 'won': case 'lost': {
      if (isRoadFight(c.fight)) return { ...trip, road: roadStep(road, { do: c.do, fight: c.fight }) }
      if (c.fight === 'bout') return { ...trip, bout: null, below: { ...below!, town: townStep(below!.town, { do: 'bout', her: trip.bout!, won: c.do === 'won' }) } }
      return { ...trip, below: cellarStep(below!, c.do === 'won' ? { do: 'won', fight: c.fight, vitals: c.vitals ?? {} } : { do: 'lost', fight: c.fight }) }
    }
    case 'besiege': return { ...trip, beat: 'siege', siege: trip.siege ?? startSiege(road.party, road.seed + 86028121, partsOf(trip), { ...(road.sheets && { sheets: road.sheets }), guests: below?.town.guest ? 1 : 0 }) }
    case 'siege': return { ...trip, siege: siegeStep(trip.siege!, c.command) }
    case 'to-the-stone': return { ...trip, beat: 'crowning', defence: 'held' }
    case 'let-go': return { ...trip, beat: 'crowning', defence: 'let-go' }
    case 'crown': return { ...trip, beat: 'crowned', law: c.law }
  }
}
/** The siege's name in the save, the story and the record: one for each road, so it's paid once. */
export const siegeWord = (trip: Pick<Trip, 'id'>): string => `siege/${trip.id}`
/** The town before anybody's been down the hatch: the dungeon's there, untouched. */
function startCellarless(trip: Trip): Below {
  const { road } = trip
  return startCellar(startTown({ seed: road.seed, kingdom: kingdomOfTrip(trip), leader: road.party[0]!, party: road.party, gold: road.gold, pie: road.pie, sheets: road.sheets }))
}

/** The fight on this road, as the rules play it: who's in it, what they brought, and how it opened. */
export function tripOrder(trip: Trip, fight: TripFight, opening: Opening): QuestOrder | null {
  if (isRoadFight(fight)) return trip.beat === 'road' ? roadOrder(trip.road, fight, opening) : null
  if (fight === 'bout') return trip.beat === 'town' && trip.bout ? boutOrder(trip.below!.town, trip.bout) : null
  return trip.beat === 'dungeon' ? cellarOrder(trip.below!, fight, opening) : null
}
/** What a fight on this road is called in the save, the story and the record: one name for each, so it's paid once. */
export const tripWord = (trip: Pick<Trip, 'id'>, fight: TripFight): string => `road/${trip.id}/${fight}`
/** The other way round: which road and which fight a word means. */
export function tripFightOf(word: string): { id: string; fight: TripFight } | null {
  const m = /^road\/(.+)\/([a-z]+)$/.exec(word)
  return m && isTripFight(m[2]!) ? { id: m[1]!, fight: m[2]! } : null
}
