// The fight in the save: Quest's slice of it. A fight is an order and its moves, so leaving halfway and coming back tomorrow opens
// the same turn, on the same dice. However many tries it takes, the rest of the game hears of it once, when it's done.
import { battleOrder, refuse, type Module } from '@luismlorenzana/uma-engine'
import { again, replay, result, step, vitalsAfter } from './battle'
import type { BattleReport, HeroineId, Moment } from './contracts'
import { encounterOf, type Opening } from './encounters'
import type { Sheet } from './kinds'
import { furthest, type Lesson } from './lessons'
import { refusal } from './moves'
import { TELLINGS, VOW_COST, type Telling } from './numbers'
import { siegeWord, startTrip, tripFightOf, tripOrder, tripRefusal, tripStep, tripWord, type Trip, type TripCommand, type TripFight } from './trip'
import type { Fight, Move, QuestOrder } from './types'

export interface Running {
  /** What opened it: the story's own word for it, or the road's. The report goes back under this name. */
  word: string
  order: QuestOrder
  moves: readonly Move[]
  losses: number
  /** What the first try took from each bar, and what's come of every try so far. */
  spent: Readonly<Record<HeroineId, number>> | null
  moments: readonly Moment[]
}
export interface RpgState {
  /** Distinct victory receipts for the shared record. Earlier saves have no ledger. */
  won?: readonly string[]
  /** The Crown's level, which is everybody's. */
  level: number
  fight: Running | null
  /** What the storyteller has explained: each new idea holds the screen once, and never again. */
  taught: readonly string[]
  /** Fights at twice the speed. */
  quick: boolean
  /** Each five's road, by its id (docs/road.md). It keeps its own time, so nothing in it says what day it is. Earlier saves have
   * none. */
  trips?: Readonly<Record<string, Trip>>
  /** How far the player's been taught (QR33), the furthest lesson of any fight they've finished. Earlier saves have none. */
  lesson?: Lesson
  /** How the fights are told (QR27), picked at a campfire. Left out, as it happened. */
  telling?: Telling
}
export type RpgCommand =
  /** Opens a fight, or goes back to it when it's the one that's waiting. */
  | { type: 'rpg/begin'; word: string; encounter: string; party: readonly HeroineId[]; sheets?: readonly Sheet[] }
  /** A five sets out on its road. If it's already on it, it carries on from where it was. */
  | { type: 'rpg/set-out'; road: string; party: readonly HeroineId[]; sheets?: readonly Sheet[] }
  | { type: 'rpg/trip'; road: string; command: TripCommand }
  /** Opens a fight on a road, as the road has it, or goes back to it when it's the one that's waiting. */
  | { type: 'rpg/road-fight'; road: string; fight: TripFight; opening: Opening }
  | { type: 'rpg/move'; move: Move }
  | { type: 'rpg/again' }
  /** Walks away from it. Nothing's paid and nothing's told. */
  | { type: 'rpg/leave' }
  | { type: 'rpg/done' }
  | { type: 'rpg/taught'; what: readonly string[] }
  | { type: 'rpg/quick'; on: boolean }
  /** How the fights are told from now on: Kindly, As It Happened, or How She Tells It. */
  | { type: 'rpg/telling'; telling: Telling }

/** A fight as far as it's been fought. The state never changes under its moves, so it's worked out once for each list of them. */
const played = new WeakMap<readonly Move[], Fight>()
export function fightOf({ order, moves }: Pick<Running, 'order' | 'moves'>): Fight {
  const kept = played.get(moves)
  if (kept) return kept
  const fight = replay(order, moves)
  played.set(moves, fight)
  return fight
}
/** What the rest of the game hears: how it ended, what the first try cost, and everything worth talking about from all of them. */
export function reportOf(running: Running): BattleReport | null {
  const last = result(fightOf(running))
  return last && { ...last, encounter: running.word, barSpent: { ...(running.spent ?? last.barSpent) }, moments: [...running.moments, ...last.moments] }
}

const known = (encounter: string): boolean => { try { encounterOf({ encounter }); return true } catch { return false } }
const NOTHING = 'There’s nobody to fight here.'
const NO_ROAD = 'That five isn’t on a road.'
const everybodyWell = (order: QuestOrder): QuestOrder => { const { vitals, ...well } = order; void vitals; return well }
/** How a fight is told, and how far the player's been taught: as far as the save says, or as far as this fight teaches. A fight
 * opened only to look at (`look:`) has everything. */
function told(state: RpgState, word: string, encounter: string): Pick<QuestOrder, 'taught' | 'telling'> {
  const taught = word.startsWith('look:') ? undefined : furthest(state.lesson, encounterOf({ encounter }).lesson)
  return { ...(taught && { taught }), ...(state.telling && { telling: state.telling }) }
}
const withTrip = (state: RpgState, trip: Trip): RpgState => ({ ...state, trips: { ...state.trips, [trip.id]: trip } })
/** The road a running fight belongs to, and which fight on it, if it's one of the road's. */
function onTheRoad(state: RpgState, word: string): { trip: Trip; fight: TripFight } | null {
  const of = tripFightOf(word), trip = of && state.trips?.[of.id]
  return trip ? { trip, fight: of.fight } : null
}
export const rpg: Module<RpgState, RpgCommand> = {
  id: 'rpg',
  version: 1,
  start: () => ({ level: 1, fight: null, taught: [], quick: false }),
  apply(state, command, world) {
    const { fight } = state
    switch (command.type) {
      case 'rpg/begin': {
        const { word, encounter, party, sheets = [] } = command
        if (fight?.word === word) return { state }
        if (!known(encounter) || !party.length || new Set(party).size !== party.length) refuse(NOTHING, 'no-fight')
        const mine = sheets.filter((s) => party.includes(s.id))
        const order: QuestOrder = { ...battleOrder(party, encounter, Math.floor(world.random('fight')() * 0x7fffffff), world.bond), level: state.level, ...(mine.length && { sheets: mine }), ...told(state, word, encounter) }
        return { state: { ...state, fight: { word, order, moves: [], losses: 0, spent: null, moments: [] } } }
      }
      case 'rpg/set-out': {
        const { road, party, sheets = [] } = command
        if (state.trips?.[road]) return { state }
        if (party.length !== 5 || new Set(party).size !== 5) refuse('A road takes five.', 'not-five')
        return { state: withTrip(state, startTrip(road, party, Math.floor(world.random('road')() * 0x7fffffff), sheets)) }
      }
      case 'rpg/trip': {
        const trip = state.trips?.[command.road] ?? refuse(NO_ROAD, 'no-road')
        const why = tripRefusal(trip, command.command)
        if (why) refuse(why === 'in-the-way' ? 'Somebody’s in the way.' : why === 'no-key' ? 'It’s locked.' : 'Not now.', why)
        const after = withTrip(state, tripStep(trip, command.command)), { do: did } = command.command
        if (did !== 'to-the-stone' && did !== 'let-go') return { state: after }
        // The siege is a fight like any other to the rest of the game: told once, when it's over, and paid once, as a boss is.
        const word = siegeWord(trip), held = did === 'to-the-stone', party = trip.road.party
        const report: BattleReport = { encounter: word, won: held, fought: [...party], barSpent: Object.fromEntries(party.map((id) => [id, VOW_COST.boss])), moments: [] }
        return { state: held && !after.won?.includes(word) ? { ...after, won: [...(after.won ?? []), word] } : after, events: [{ type: 'battle/done', report }] }
      }
      case 'rpg/road-fight': {
        const trip = state.trips?.[command.road] ?? refuse(NO_ROAD, 'no-road'), word = tripWord(trip, command.fight)
        if (fight?.word === word) return { state }
        const order = tripOrder(trip, command.fight, command.opening) ?? refuse(NOTHING, 'no-fight')
        const { bonds } = battleOrder(order.party, order.encounter, order.seed, world.bond)
        return { state: { ...state, fight: { word, order: { ...order, bonds, level: state.level, ...told(state, word, order.encounter) }, moves: [], losses: 0, spent: null, moments: [] } } }
      }
      case 'rpg/move': {
        const now = fight ? fightOf(fight) : refuse(NOTHING, 'no-fight')
        if (refusal(now, command.move)) refuse('She can’t do that now.', 'not-now')
        const moves = [...fight!.moves, command.move]
        played.set(moves, step(now, command.move))
        return { state: { ...state, fight: { ...fight!, moves } } }
      }
      case 'rpg/again': {
        const now = fight ? fightOf(fight) : refuse(NOTHING, 'no-fight'), report = result(now)
        if (!report || report.won) refuse('It isn’t lost.', 'not-lost')
        // A lost fight on a road starts again with everybody well (QR40), and the road knows it was lost.
        const road = onTheRoad(state, fight!.word), next = again(now)
        const after = road ? withTrip(state, tripStep(road.trip, { do: 'lost', fight: road.fight })) : state
        return { state: { ...after, fight: { ...fight!, order: road ? everybodyWell(next) : next, moves: [], losses: fight!.losses + 1, spent: fight!.spent ?? report!.barSpent, moments: [...fight!.moments, ...report!.moments] } } }
      }
      case 'rpg/leave': {
        // Whoever stepped up for a bout steps down again.
        const road = fight && onTheRoad(state, fight.word)
        return { state: { ...(road?.fight === 'bout' ? withTrip(state, tripStep(road.trip, { do: 'step-up', her: null })) : state), fight: null } }
      }
      case 'rpg/done': {
        const report = fight && reportOf(fight)
        if (!report) refuse('It isn’t over yet.', 'not-over')
        // What it taught stays taught.
        const learnt = furthest(state.lesson, fight!.order.taught)
        let next: RpgState = { ...state, fight: null, ...(learnt && { lesson: learnt }) }
        if (report!.won && !state.won?.includes(report!.encounter)) next.won = [...(state.won ?? []), report!.encounter]
        // The road hears how it went, and how everybody is after it.
        const road = onTheRoad(state, fight!.word)
        if (road) next = withTrip(next, tripStep(road.trip, report!.won ? { do: 'won', fight: road.fight, vitals: vitalsAfter(fightOf(fight!)) } : { do: 'lost', fight: road.fight }))
        return { state: next, events: [{ type: 'battle/done', report: report! }] }
      }
      case 'rpg/telling': {
        if (!Object.hasOwn(TELLINGS, command.telling)) refuse('That isn’t a way to tell it.', 'no-telling')
        return { state: { ...state, telling: command.telling } }
      }
      case 'rpg/taught': {
        const taught = [...new Set([...state.taught, ...command.what])]
        return { state: taught.length === state.taught.length ? state : { ...state, taught } }
      }
      case 'rpg/quick': return { state: { ...state, quick: command.on } }
    }
  },
}

/** The first foe on the street is her own kingdom's (docs/rpg/definition.md, "The first fight"). */
export const KINGDOMS = ['aldenmark', 'sunreach', 'sylvane', 'northmarch', 'corvenna'] as const
export type Kingdom = typeof KINGDOMS[number]
/** Which fight a story means. `opening` is her own street's. One nobody's made yet is a fight on her street too, with the Crown
 * there from the start, so no scene ever stops at a fight that isn't there. */
export function encounterFor(word: string, home: string | undefined): string {
  if (known(word)) return word
  const kingdom = KINGDOMS.find((k) => k === home) ?? 'aldenmark'
  return word === 'opening' ? `first.${kingdom}` : `first.${kingdom}.again`
}
