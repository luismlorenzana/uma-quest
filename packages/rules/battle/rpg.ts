// The fight in the save: Quest's slice of it. A fight is an order and its moves, so leaving halfway and coming back tomorrow opens
// the same turn, on the same dice. However many tries it takes, the rest of the game hears of it once, when it's done.
import { battleOrder, refuse, type Module } from '@luismlorenzana/uma-engine'
import { again, replay, result, step } from './battle'
import type { BattleReport, HeroineId, Moment } from './contracts'
import { encounterOf } from './encounters'
import type { Sheet } from './kinds'
import { refusal } from './moves'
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
}
export type RpgCommand =
  /** Opens a fight, or goes back to it when it's the one that's waiting. */
  | { type: 'rpg/begin'; word: string; encounter: string; party: readonly HeroineId[]; sheets?: readonly Sheet[] }
  | { type: 'rpg/move'; move: Move }
  | { type: 'rpg/again' }
  /** Walks away from it. Nothing's paid and nothing's told. */
  | { type: 'rpg/leave' }
  | { type: 'rpg/done' }
  | { type: 'rpg/taught'; what: readonly string[] }
  | { type: 'rpg/quick'; on: boolean }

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
        const order: QuestOrder = { ...battleOrder(party, encounter, Math.floor(world.random('fight')() * 0x7fffffff), world.bond), level: state.level, ...(mine.length && { sheets: mine }) }
        return { state: { ...state, fight: { word, order, moves: [], losses: 0, spent: null, moments: [] } } }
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
        return { state: { ...state, fight: { ...fight!, order: again(now), moves: [], losses: fight!.losses + 1, spent: fight!.spent ?? report!.barSpent, moments: [...fight!.moments, ...report!.moments] } } }
      }
      case 'rpg/leave': return { state: { ...state, fight: null } }
      case 'rpg/done': {
        const report = fight && reportOf(fight)
        if (!report) refuse('It isn’t over yet.', 'not-over')
        const next: RpgState = { ...state, fight: null }
        if (report!.won && !state.won?.includes(report!.encounter)) next.won = [...(state.won ?? []), report!.encounter]
        return { state: next, events: [{ type: 'battle/done', report: report! }] }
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
