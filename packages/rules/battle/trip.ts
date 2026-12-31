// A road, from start to finish (docs/road.md, docs/siege.md): one five's trip to one castle. The road out of town, the town by the
// bridge, the dungeon under it, the castle's gate and its siege, and the crowning at its seal-stone. It keeps its own time:
// nothing here knows what day it is. Every fight on it is paid once in Vow, as any fight is, and trying again is free. Pure: a
// command it won't take returns the same.
import { cellarOrder, cellarRefusal, cellarStep, downAgain, outfit, startCellar, CELLAR_FIGHTS, FLOORS, type Below, type CellarCommand, type CellarFight } from './cellar'
import type { HeroineId } from './contracts'
import type { Opening } from './encounters'
import type { Sheet } from './kinds'
import { rankOf, WAVED_AT } from './growth'
import { roadClear, roadOrder, roadRefusal, roadStep, settled, startRoad, ROAD_FIGHTS, type Road, type RoadCommand, type RoadFight } from './road'
import { siegeRefusal, siegeStep, startSiege, type Perks, type Siege, type SiegeCommand } from './siege'
import { dealOf, partOf, ROADS, type Kingdom, type Part } from './roads'
import { slotOf, SLOTS } from './powers'
import { LAW, type LawKind } from './laws'
import { boutOrder, cracksIn, startTown, townRefusal, townStep, CRACKS, type CrackId, type TownCommand } from './town'
import type { QuestOrder, Vitals } from './types'

/** Where the five are on it. At the gate, the drawbridge's boss; then the siege; then the throne room and its Lieutenant; then
 * the seal-stone, and the castle's crowned. */
export const BEATS = ['road', 'town', 'dungeon', 'gate', 'siege', 'throne', 'crowning', 'crowned'] as const
export type Beat = typeof BEATS[number]
/** The castle's two bosses (docs/siege.md, "The castle taken"): the bridge at its gate, and the five's Lieutenant on its throne. */
export const CASTLE_FIGHTS = ['bridge', 'lieutenant'] as const
export type CastleFight = typeof CASTLE_FIGHTS[number]
/** A crowned castle's defence (docs/rpg/definition.md, "Defended"): held on its wall, or its gate let go and won back. */
export const DEFENCE_FIGHTS = ['defend', 'winback'] as const
export type DefenceFight = typeof DEFENCE_FIGHTS[number]
export type TripFight = RoadFight | 'bout' | CellarFight | CastleFight | DefenceFight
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
  /** The five's own named foe, by her slot (the pack's party `foe`): the Lieutenant on the castle's throne. */
  foe?: string
  /** The castle's two bosses: which are beaten, and how often each has been lost. */
  castle?: { won: readonly CastleFight[]; losses: Partial<Record<CastleFight, number>> }
  /** The siege, once it's begun (docs/siege.md). */
  siege?: Siege | null
  /** How the castle's defence went: held, or lost and let go while the story went on. */
  defence?: 'held' | 'let-go' | null
  /** A won-over foe, by slot, come to the crowned castle's home in this kingdom as the road's guest: she's in the town from the start. */
  kitchen?: string
  /** A crowned castle, attacked once: the power's due back the next time the five are there, it's coming, the wall's held, or its gate
   * was let go and won back. */
  attack?: { now: 'due' | 'coming' | 'held' | 'let-go' | 'won-back'; losses: Partial<Record<DefenceFight, number>> }
  /** The castle defended, as a siege at its own posts (docs/siege.md, "The castle defended, as a siege"). */
  guard?: Siege | null
  /** A crowned five's party crown, used on this road: once a road (QR19). */
  crownUsed?: boolean
  /** The Law the five chose at the crowning, by the pack's id, and the kind it does. Its kingdom lives with it. */
  law?: string | null
  lawKind?: LawKind
  /** The kinds of Law in force in its kingdom when the five set out (docs/realm.md, "A castle's Law"). */
  laws?: readonly LawKind[]
  /** A court's granted claim: gold its town pays when the five arrive (docs/realm.md, "The courts"). */
  owes?: number
  /** The kingdom's upkeep on the road (docs/upkeep.md): rests in a row with nothing to eat, whether the five are at a rest now, and
   * the two who had supper there, for the next fight. */
  hungry?: number
  resting?: boolean
  supper?: readonly [HeroineId, HeroineId] | null
  /** The foes who waved the five through, come back far stronger (docs/road.md, "Waved through"): settled, never fought. */
  through?: readonly (RoadFight | CellarFight)[]
  /** Who leads the five as they walk, and whom people greet (docs/road.md, "Walking"): the first of the five until she's swapped. */
  leader?: HeroineId
}
export type TripCommand =
  | { do: 'road'; command: RoadCommand }
  | { do: 'town'; command: TownCommand }
  | { do: 'cellar'; command: CellarCommand }
  /** Into town, once the road's clear. */
  | { do: 'arrive' }
  /** Come back far stronger: a road or dungeon foe waves the five through (`wavesThrough`). */
  | { do: 'waved'; fight: RoadFight | CellarFight }
  /** A fight lost on the road or below: camp at the last fire (`campOf`), rested and free, with the fight waiting. */
  | { do: 'camp' }
  /** Swap who leads, with a tap: any of the five, wherever they're walking. */
  | { do: 'lead'; her: HeroineId }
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
  /** At the gate, once the drawbridge's boss is beaten: the siege begins, with every crack you opened. */
  | { do: 'besiege'; perks?: Readonly<Record<HeroineId, Perks>>; /** How many of the walls' stores were short (docs/upkeep.md). */ short?: number }
  | { do: 'siege'; command: SiegeCommand }
  /** Held: into the throne room, where the Lieutenant is. */
  | { do: 'to-the-throne' }
  /** Lost, and let go: the story goes on, into the throne room all the same. */
  | { do: 'let-go' }
  /** The Lieutenant beaten: up to the seal-stone. */
  | { do: 'to-the-stone' }
  /** At the seal-stone: the five have given their word and been sworn, and chosen a Law. */
  | { do: 'crown'; law: string; kind?: LawKind }
  /** The power's back, the wall's lost: let the gate go, and win it back in a short fight. */
  | { do: 'let-the-gate-go' }
  /** The power's come back for a crowned castle: the defence begins, at its posts, from its garrison's stores. */
  | { do: 'guard'; perks?: Readonly<Record<HeroineId, Perks>>; short?: number; steward?: boolean }
  | { do: 'guarding'; command: SiegeCommand }
  /** The defence held: the power goes home for good. */
  | { do: 'held-it' }
  /** The five are back at a crowned castle's town after leaving it: the power that was due comes (docs/siege.md, "The castle defended"). */
  | { do: 'come-back' }

export const isRoadFight = (f: string): f is RoadFight => (ROAD_FIGHTS as readonly string[]).includes(f)
export const isCellarFight = (f: string): f is CellarFight => (CELLAR_FIGHTS as readonly string[]).includes(f)
export const isCastleFight = (f: string): f is CastleFight => (CASTLE_FIGHTS as readonly string[]).includes(f)
export const isDefenceFight = (f: string): f is DefenceFight => (DEFENCE_FIGHTS as readonly string[]).includes(f)
export const isTripFight = (f: string): f is TripFight => isRoadFight(f) || isCellarFight(f) || isCastleFight(f) || isDefenceFight(f) || f === 'bout'

/** A five sets out on its own kingdom's road, with its own named foe waiting on the castle's throne. */
export function startTrip(id: string, party: readonly HeroineId[], seed: number, sheets: readonly Sheet[] = [], kingdom: Kingdom = 'aldenmark', foe?: string, laws: readonly LawKind[] = []): Trip {
  // No tolls: the toll gate's hands wave the five through.
  // Each five's own road, dealt by its side of the pair and its wave (docs/road.md, "Each five's own road").
  const deal = dealOf(Number(/party\/(\d+)$/.exec(id)?.[1]) || 1)
  return { id, beat: 'road', road: startRoad(party, seed, sheets.filter((s) => party.includes(s.id)), kingdom, laws.includes('tolls'), deal), below: null, bout: null, ...(foe && { foe }), ...(laws.length && { laws: [...laws] }) }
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

/** Whether this foe waves the five through rather than fight (docs/road.md, "Waved through"): one of the road's or the dungeon's, still
 * standing where the five are, with the Crown five levels or more above the road's rank. The castle's fights are its bosses, and
 * bosses never wave. */
export function wavesThrough(trip: Trip, fight: TripFight, level: number): boolean {
  if (level < rankOf(trip.id) + WAVED_AT) return false
  if (isRoadFight(fight)) return trip.beat === 'road' && !settled(trip.road, fight)
  if (isCellarFight(fight)) return trip.beat === 'dungeon' && !!trip.below && FLOORS[trip.below.cellar.floor].fights.includes(fight) && !trip.below.cellar.won.includes(fight)
  return false
}

/** Who leads the five as they walk: the one they swapped to, or the first of the five. */
export const leaderOf = (trip: Pick<Trip, 'leader' | 'road'>): HeroineId => (trip.leader && trip.road.party.includes(trip.leader) ? trip.leader : trip.road.party[0]!)
/** A free walk (docs/road.md, "Free roads"): a crowned castle's road walked again, keyed by the walk (`free/<n>/party/<k>`), so its
 * fights pay as a walk's, never into the story's record. */
export const isFree = (trip: Pick<Trip, 'id'>): boolean => trip.id.startsWith('free/')
export const freeId = (walk: number, road: string): string => `free/${walk}/${road}`

/** Where Camp takes the five after a loss (docs/road.md, "Losing on the road"): the last fire they sat at. On the road that's its campfire,
 * or before it the fire the five set out from at the road's start; below, the kettle, or before it the inn up the ladder. */
export function campOf(trip: Pick<Trip, 'beat' | 'road' | 'below'>): 'campfire' | 'start' | 'kettle' | 'inn' | null {
  if (trip.beat === 'road') return trip.road.opened.includes('fire') ? 'campfire' : 'start'
  if (trip.beat === 'dungeon') return trip.below?.cellar.kettle ? 'kettle' : 'inn'
  return null
}

export type TripWhy = 'not-now' | 'in-the-way' | 'no-key' | 'refused'
export function tripRefusal(trip: Trip, c: TripCommand, level = 1): TripWhy | null {
  const { beat, below } = trip
  switch (c.do) {
    case 'road': return beat !== 'road' ? 'not-now' : roadRefusal(trip.road, c.command) ? 'refused' : null
    // A crowned town's home shop still takes the town's gold and sells food for the road, and its inn still has the sashes.
    case 'town': return !below || (beat !== 'town' && !(beat === 'crowned' && (c.command.do === 'spend' || c.command.do === 'buy' || c.command.do === 'sash'))) ? 'not-now' : townRefusal(below.town, c.command) ? 'refused' : null
    case 'cellar': return beat !== 'dungeon' || !below ? 'not-now' : cellarRefusal(below, c.command, level) ? 'refused' : null
    case 'arrive': return beat !== 'road' ? 'not-now' : roadClear(trip.road) ? null : 'in-the-way'
    case 'waved': return wavesThrough(trip, c.fight, level) ? null : 'not-now'
    case 'camp': return campOf(trip) ? null : 'not-now'
    case 'lead': return !trip.road.party.includes(c.her) ? 'refused' : leaderOf(trip) === c.her ? 'refused' : null
    case 'down': return beat !== 'town' ? 'not-now' : below!.town.key ? null : 'no-key'
    case 'up': return beat !== 'dungeon' ? 'not-now' : null
    case 'out': return beat !== 'dungeon' || below!.cellar.floor !== 3 ? 'not-now' : below!.cellar.won.includes('eel') ? null : 'in-the-way'
    case 'step-up': return beat !== 'town' ? 'not-now' : c.her === null ? (trip.bout ? null : 'refused') : townRefusal(below!.town, { do: 'bout', her: c.her, won: true }) ? 'refused' : null
    case 'won': case 'lost': {
      if (isRoadFight(c.fight)) return beat === 'road' && !roadRefusal(trip.road, { do: c.do, fight: c.fight }) ? null : 'not-now'
      if (c.fight === 'bout') return beat === 'town' && trip.bout ? null : 'not-now'
      if (isCastleFight(c.fight)) return beat === CASTLE_BEAT[c.fight] && !beaten(trip, c.fight) && !isFree(trip) ? null : 'not-now'
      if (isDefenceFight(c.fight)) return beat === 'crowned' && trip.attack?.now === DEFENCE_WHEN[c.fight] ? null : 'not-now'
      return beat === 'dungeon' && !cellarRefusal(below!, c.do === 'won' ? { do: 'won', fight: c.fight, vitals: c.vitals ?? {} } : { do: 'lost', fight: c.fight }) ? null : 'not-now'
    }
    // A free walk ends at the dungeon's far door: the siege is the castle's once.
    case 'besiege': return beat !== 'gate' || isFree(trip) ? 'not-now' : beaten(trip, 'bridge') ? null : 'in-the-way'
    case 'siege': return beat !== 'siege' || !trip.siege ? 'not-now' : siegeRefusal(trip.siege, c.command) ? 'refused' : null
    case 'to-the-throne': return beat === 'siege' && trip.siege?.over === 'held' ? null : 'not-now'
    case 'let-go': return beat === 'siege' && trip.siege?.over === 'lost' ? null : 'not-now'
    case 'to-the-stone': return beat !== 'throne' ? 'not-now' : beaten(trip, 'lieutenant') ? null : 'in-the-way'
    case 'crown': return beat === 'crowning' && c.law ? null : 'not-now'
    case 'let-the-gate-go': return beat === 'crowned' && trip.attack?.now === 'coming' && (trip.attack.losses.defend || trip.guard?.over === 'lost') ? null : 'not-now'
    case 'guard': return beat === 'crowned' && trip.attack?.now === 'coming' ? null : 'not-now'
    case 'guarding': return beat !== 'crowned' || trip.attack?.now !== 'coming' || !trip.guard ? 'not-now' : siegeRefusal(trip.guard, c.command) ? 'refused' : null
    case 'held-it': return beat === 'crowned' && trip.attack?.now === 'coming' && trip.guard?.over === 'held' ? null : 'not-now'
    case 'come-back': return beat === 'crowned' && trip.attack?.now === 'due' ? null : 'not-now'
  }
}

/** `level` is the Crown's, which everybody's well at below (docs/road.md, "The dungeon"). */
export function tripStep(trip: Trip, c: TripCommand, level = 1): Trip {
  if (tripRefusal(trip, c, level)) return trip
  const { road, below } = trip
  switch (c.do) {
    case 'road': return { ...trip, road: roadStep(road, c.command) }
    case 'town': return { ...trip, below: { ...below!, town: townStep(below!.town, c.command) } }
    case 'cellar': return { ...trip, below: cellarStep(below!, c.command, level) }
    // The town remembers the pie, and the gold comes along. Coming back later finds it as you left it.
    case 'arrive': return { ...trip, beat: 'town', below: below ?? startCellarless(trip, level) }
    // Camp costs nothing and moves no day: below, everybody's well at the kettle, or up at the inn without a night's rations.
    case 'camp': {
      const at = campOf(trip)
      if (at === 'kettle') return { ...trip, below: { ...below!, cellar: { ...downAgain(below!, below!.town, level).cellar, floor: 3, kettle: true } } }
      if (at === 'inn') return { ...trip, beat: 'town', below: downAgain(below!, below!.town, level) }
      return trip
    }
    case 'lead': return { ...trip, leader: c.her }
    case 'waved': return {
      ...trip, through: [...(trip.through ?? []), c.fight],
      ...(isRoadFight(c.fight) ? { road: roadStep(road, { do: 'waved', fight: c.fight }) } : { below: { ...below!, cellar: { ...below!.cellar, won: [...below!.cellar.won, c.fight] } } }),
    }
    case 'down': return { ...trip, beat: 'dungeon', below: downAgain(below!, below!.town, level) }
    case 'up': return { ...trip, beat: 'town', below: downAgain(below!, below!.town, level) }
    case 'out': return { ...trip, beat: 'gate' }
    case 'step-up': return { ...trip, bout: c.her }
    case 'won': case 'lost': {
      if (isRoadFight(c.fight)) return { ...trip, road: roadStep(road, { do: c.do, fight: c.fight }) }
      if (c.fight === 'bout') return { ...trip, bout: null, below: { ...below!, town: townStep(below!.town, { do: 'bout', her: trip.bout!, won: c.do === 'won' }) } }
      if (isDefenceFight(c.fight)) {
        const attack = trip.attack!, f = c.fight
        return { ...trip, attack: c.do === 'won' ? { ...attack, now: f === 'defend' ? 'held' : 'won-back' } : { ...attack, losses: { ...attack.losses, [f]: (attack.losses[f] ?? 0) + 1 } } }
      }
      if (isCastleFight(c.fight)) {
        const castle = trip.castle ?? { won: [], losses: {} }, f = c.fight
        return { ...trip, castle: c.do === 'won' ? { ...castle, won: [...castle.won, f] } : { ...castle, losses: { ...castle.losses, [f]: (castle.losses[f] ?? 0) + 1 } } }
      }
      return { ...trip, below: cellarStep(below!, c.do === 'won' ? { do: 'won', fight: c.fight, vitals: c.vitals ?? {} } : { do: 'lost', fight: c.fight }, level) }
    }
    // The castle's power is the five's Lieutenant's, and comes at the walls by its own hook (docs/siege.md, "The power at the walls").
    case 'besiege': return {
      ...trip, beat: 'siege',
      siege: trip.siege ?? startSiege(road.party, road.seed + 86028121, partsOf(trip), {
        ...(road.sheets && { sheets: road.sheets }), guests: below?.town.guest ? 1 : 0, power: slotOf(lieutenantOf(trip))!.power, lunch: !!below?.town.bag.includes('packed-lunch'), levy: !!trip.laws?.includes('levy'), ...(c.perks && { perks: c.perks }), ...(c.short && { short: c.short }),
      }),
    }
    case 'siege': return { ...trip, siege: siegeStep(trip.siege!, c.command) }
    case 'to-the-throne': return { ...trip, beat: 'throne', defence: 'held' }
    case 'let-go': return { ...trip, beat: 'throne', defence: 'let-go' }
    case 'to-the-stone': return { ...trip, beat: 'crowning' }
    // Crowned, and the power's due back for it once: the next time the five are there, never on this visit and never while they're away.
    case 'crown': return { ...trip, beat: 'crowned', law: c.law, ...(c.kind && { lawKind: c.kind }), attack: { now: 'due', losses: {} } }
    case 'come-back': return { ...trip, attack: { ...trip.attack!, now: 'coming' } }
    case 'let-the-gate-go': return { ...trip, attack: { ...trip.attack!, now: 'let-go' } }
    // The castle defended, as a siege: its kingdom's outer power by its hook, no cracks (it's the five's own castle), the castle's own
    // levy, the steward and any guest on the walls, and its garrison's stores.
    case 'guard': return {
      ...trip,
      guard: trip.guard ?? startSiege(road.party, road.seed + DEFENCE_SEEDS.defend, [], {
        ...(road.sheets && { sheets: road.sheets }), guests: (below?.town.guest ? 1 : 0) + (c.steward ? 1 : 0), power: ROADS[kingdomOfTrip(trip)].outer,
        levy: trip.lawKind === 'levy' || !!trip.laws?.includes('levy'), ...(c.perks && { perks: c.perks }), ...(c.short && { short: c.short }),
      }),
    }
    case 'guarding': return { ...trip, guard: siegeStep(trip.guard!, c.command) }
    case 'held-it': return { ...trip, attack: { ...trip.attack!, now: 'held' } }
  }
}
/** The siege's name in the save, the story and the record: one for each road, so it's paid once. */
export const siegeWord = (trip: Pick<Trip, 'id'>): string => `siege/${trip.id}`
/** The castle defended's name in the save: one for each castle, so it's paid once. */
export const defendWord = (trip: Pick<Trip, 'id'>): string => `defend/${trip.id}`
/** The town before anybody's been down the hatch: the dungeon's there, untouched. */
function startCellarless(trip: Trip, level = 1): Below {
  const { road } = trip
  const town = startTown({ seed: road.seed, kingdom: kingdomOfTrip(trip), leader: road.party[0]!, party: road.party, gold: Math.max(0, road.gold - (trip.owes ?? 0)), pie: road.pie, sheets: road.sheets, ...(trip.laws?.length && { laws: trip.laws }), ...(road.wave && { wave: road.wave }) })
  // The sashes changed at the road's campfire come into town with the five, and a won-over foe come from the castle's kitchen is the
  // road's guest already. Paid or charmed, the talker told them the porter's type, so they know it (docs/road.md, "The talker").
  const told = road.talker === 'paid' || road.talker === 'charmed' ? { ...town, known: [...new Set([...town.known, 'porter' as const])] } : town
  const dressed = road.sashes ? { ...told, sashes: { ...road.sashes } } : told
  return startCellar(trip.kitchen ? { ...dressed, guest: true } : dressed, level)
}

/** Where each of the castle's bosses is fought. */
const CASTLE_BEAT: Readonly<Record<CastleFight, Beat>> = { bridge: 'gate', lieutenant: 'throne' }
export const beaten = (trip: Pick<Trip, 'castle'>, f: CastleFight): boolean => !!trip.castle?.won.includes(f)
/** The five's Lieutenant, by her slot: the pack's, or one of its kingdom's powers', dealt by the five's number. Odd fives get the
 * outer power's, even ones the inner's, so the first two are the Horde's first and the Covenant's first. */
export function lieutenantOf(trip: Pick<Trip, 'id' | 'foe' | 'road'>): string {
  if (trip.foe && slotOf(trip.foe)?.rank === 'lieutenant') return trip.foe
  const n = Math.max(1, Number(/party\/(\d+)$/.exec(trip.id)?.[1]) || 1), road = ROADS[kingdomOfTrip(trip)]
  const power = n % 2 ? road.outer : road.inner, nth = ((Math.ceil(n / 2) - 1) % 5) + 1
  return SLOTS.find((s) => s.rank === 'lieutenant' && s.power === power && s.n === nth)!.id
}
/** What the cracks you opened do to the castle's bosses: the gate's takes away her big move, the yard's has everybody with her
 * start Broken, and the throne's gives away her weaknesses (and sends a guard off for a drink). */
export function castleOrder(trip: Trip, fight: CastleFight, opening: Opening): QuestOrder {
  const { road, below } = trip, parts = partsOf(trip), kingdom = kingdomOfTrip(trip)
  const id = fight === 'bridge' ? (kingdom === 'aldenmark' ? 'boss.bridge' : `boss.bridge.${kingdom}`) : `boss.${lieutenantOf(trip)}`
  const tags = [
    ...(opening === 'face' ? [] : [opening]),
    ...(fight === 'bridge' && parts.includes('gate') ? ['unarmed'] : []), ...(fight === 'bridge' && parts.includes('yard') ? ['late'] : []),
    ...(parts.includes('throne') ? ['known', ...(fight === 'lieutenant' ? ['owed'] : [])] : []),
    // The clerk's Read: one of the bridge boss's weaknesses known from the start.
    ...(fight === 'bridge' && below?.town.weakness && !parts.includes('throne') ? ['read'] : []),
  ]
  return {
    party: [...road.party], bonds: [], ...(below && outfit(below.town)), ...(road.sheets?.length && { sheets: road.sheets }), encounter: [id, ...tags].join('+'),
    seed: (road.seed + CASTLE_SEEDS[fight] + (trip.castle?.losses[fight] ?? 0) * 104729) | 0,
  }
}
const CASTLE_SEEDS: Readonly<Record<CastleFight, number>> = { bridge: 86028157, lieutenant: 98473921 }
/** When each of the defence's fights is on: the wall while the power's coming, the short fight once the gate's been let go. */
const DEFENCE_WHEN: Readonly<Record<DefenceFight, NonNullable<Trip['attack']>['now']>> = { defend: 'coming', winback: 'let-go' }
const DEFENCE_SEEDS: Readonly<Record<DefenceFight, number>> = { defend: 15485863, winback: 32452867 }
/** The castle defended, on its own wall: the five, with whoever they invited on the road standing on it with them. */
export function defenceOrder(trip: Trip, fight: DefenceFight): QuestOrder {
  const { road, below } = trip
  return {
    party: [...road.party], bonds: [], ...(below && outfit(below.town)), ...(road.sheets?.length && { sheets: road.sheets }), encounter: `${fight}.${kingdomOfTrip(trip)}`,
    seed: (road.seed + DEFENCE_SEEDS[fight] + (trip.attack?.losses[fight] ?? 0) * 104729) | 0,
  }
}

/** The fight on this road, as the rules play it: who's in it, what they brought, and how it opened. */
export function tripOrder(trip: Trip, fight: TripFight, opening: Opening): QuestOrder | null {
  if (isRoadFight(fight)) return trip.beat === 'road' ? roadOrder(trip.road, fight, opening) : null
  if (fight === 'bout') return trip.beat === 'town' && trip.bout ? boutOrder(trip.below!.town, trip.bout) : null
  if (isCastleFight(fight)) return trip.beat === CASTLE_BEAT[fight] && !beaten(trip, fight) && !isFree(trip) ? castleOrder(trip, fight, opening) : null
  if (isDefenceFight(fight)) return trip.beat === 'crowned' && trip.attack?.now === DEFENCE_WHEN[fight] ? defenceOrder(trip, fight) : null
  // Lunch for all: everybody starts each fight below ground a little better.
  return trip.beat === 'dungeon' ? { ...cellarOrder(trip.below!, fight, opening), ...(trip.below!.town.laws?.includes('lunch') && { fed: LAW.lunch }) } : null
}
/** What a fight on this road is called in the save, the story and the record: one name for each, so it's paid once. */
export const tripWord = (trip: Pick<Trip, 'id'>, fight: TripFight): string => `road/${trip.id}/${fight}`
/** The other way round: which road and which fight a word means. */
export function tripFightOf(word: string): { id: string; fight: TripFight } | null {
  const m = /^road\/(.+)\/([a-z]+)$/.exec(word)
  return m && isTripFight(m[2]!) ? { id: m[1]!, fight: m[2]! } : null
}
