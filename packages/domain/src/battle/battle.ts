// The fight (docs/rpg/definition.md): a turn order you can see, shields that Break, and Focus each Heroine saves for one big
// turn. Pure and seeded: an order and a list of moves always make the same fight. A move the rules won't take returns the
// same state, untouched.
import type { Battle, BattleOrder, BattleReport } from './contracts'
import { encounterOf, DOOR } from './encounters'
import { isArm, sheetOf } from './kinds'
import { BREAK_ROUNDS, FOCUS, HIT, ORDER_DICE, statsAt, VOW_COST } from './numbers'
import type { Fight, Foe, FoeId, Heroine, Intent, Move, UnitId } from './types'

/** A deep copy. A fight is plain data, so this is all it takes. */
const copy = <T>(value: T): T => {
  if (Array.isArray(value)) return value.map(copy) as T
  return value && typeof value === 'object' ? (Object.fromEntries(Object.entries(value).map(([k, v]) => [k, copy(v)])) as T) : value
}
const up = (u: { hp: number }): boolean => u.hp > 0
/** Mulberry32, one step: the fight keeps the generator's state, so it replays. */
function roll(s: Fight): number {
  s.dice = (s.dice + 0x6d2b79f5) | 0
  let t = Math.imul(s.dice ^ (s.dice >>> 15), 1 | s.dice)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
const spread = (s: Fight): number => 1 - HIT.spread + roll(s) * 2 * HIT.spread
const armour = (n: number): number => 100 / (100 + n)

export const heroineIn = (s: Fight, id: UnitId): Heroine | undefined => s.heroines.find((h) => h.id === id)
export const foeIn = (s: Fight, id: UnitId): Foe | undefined => s.foes.find((f) => f.id === id)

/** The Heroine whose turn it is; null once it's over. */
export const actorOf = (s: Fight): Heroine | null => (s.over ? null : heroineIn(s, s.turns[s.turn] ?? '') ?? null)

/** Why a move can't be made, in a word for the screen; null when it can. */
export type Why = 'over' | 'not-yet-taught' | 'no-target' | 'not-her-kind' | 'focus'
export function refusal(s: Fight, move: Move): Why | null {
  const her = actorOf(s)
  if (!her) return 'over'
  if (!encounterOf(s.order).allows.includes(move.do)) return 'not-yet-taught'
  if (move.do === 'guard') return null
  const foe = foeIn(s, move.target)
  if (!foe || !up(foe)) return 'no-target'
  if (move.kind !== her.arm && move.kind !== her.art) return 'not-her-kind'
  if (!Number.isInteger(move.focus) || move.focus < 0 || move.focus > Math.min(FOCUS.spend, her.focus)) return 'focus'
  return null
}

export function prepare(order: BattleOrder, level = 1): Fight {
  const encounter = encounterOf(order)
  if (!order.party.length || new Set(order.party).size !== order.party.length) throw new RangeError('A fight needs different Heroines, and at least one')
  const crown = encounter.crownAt <= 1
  const heroines = order.party.map((id): Heroine => {
    const sheet = sheetOf(id), stats = statsAt(sheet.way, level)
    // She starts a turn short, so her first turn's Focus brings her to the start (QR2).
    return { ...sheet, ...stats, maxHp: stats.hp, maxSp: stats.sp, focus: crown ? FOCUS.start - FOCUS.perTurn : 0, spent: false, ready: false, guard: false }
  })
  const s: Fight = { order, dice: order.seed | 0, round: 0, turn: 0, turns: [], upcoming: [], heroines, foes: encounter.foes(heroines), crown, moves: [], events: [], moments: [], over: null }
  nextRound(s)
  return settle(s)
}

const rollOrder = (s: Fight): UnitId[] => [...s.heroines, ...s.foes].map((u) => ({ id: u.id, at: u.spd + roll(s) * ORDER_DICE })).sort((a, b) => b.at - a.at).map((u) => u.id)

function nextRound(s: Fight): void {
  s.round++
  s.turn = 0
  s.events.push({ kind: 'round', round: s.round })
  const rolled = s.upcoming.length ? s.upcoming : rollOrder(s)
  for (const f of s.foes) {
    f.back = false
    if (f.broken && --f.broken === 0 && up(f)) { f.shield = f.maxShield; f.back = true; s.events.push({ kind: 'back', id: f.id }) }
  }
  // Whoever's just back goes first, then whoever guarded, then by Speed.
  const rank = (id: UnitId) => (foeIn(s, id)?.back ? 0 : heroineIn(s, id)?.guard ? 1 : 2)
  s.turns = rolled.map((id, i) => ({ id, i })).sort((a, b) => rank(a.id) - rank(b.id) || a.i - b.i).map((x) => x.id)
  s.upcoming = rollOrder(s)
  if (!s.crown && s.round >= encounterOf(s.order).crownAt) {
    s.crown = true
    for (const h of s.heroines) h.focus = FOCUS.start - FOCUS.perTurn
    s.events.push({ kind: 'crown' })
  }
  for (const f of s.foes) f.intent = up(f) && !f.broken ? think(s, f) : null
}

/** What a foe means to do this round. */
function think(s: Fight, f: Foe): Intent {
  const target = s.heroines.filter(up)[0]!.id
  if (f.raised === 1) return { move: 'trough', target, share: DOOR.trough }
  if (f.raised > 1) return { move: 'hold', rounds: f.raised - 1 }
  if (s.round % 4 === 2) return { move: 'lift', rounds: DOOR.warning }
  return { move: 'shove', target, share: DOOR.shove }
}

/** Plays foes' turns until a Heroine must choose or it's over. */
function settle(s: Fight): Fight {
  while (!s.over) {
    if (s.turn >= s.turns.length) { nextRound(s); continue }
    const id = s.turns[s.turn]!, her = heroineIn(s, id)
    if (her) {
      if (!up(her)) { s.turn++; continue }
      if (!her.ready) {
        her.ready = true
        her.guard = false
        if (s.crown && !her.spent) her.focus = Math.min(FOCUS.max, her.focus + FOCUS.perTurn)
        her.spent = false
        s.events.push({ kind: 'turn', id, focus: her.focus })
      }
      return s
    }
    const foe = foeIn(s, id)!
    if (up(foe)) { if (foe.broken) s.events.push({ kind: 'skip', id }); else foeActs(s, foe) }
    s.turn++
  }
  return s
}

function foeActs(s: Fight, f: Foe): void {
  const intent = f.intent
  if (!intent) return
  s.events.push({ kind: 'move', id: f.id, intent })
  if (intent.move === 'lift') { f.raised = intent.rounds; return }
  if (intent.move === 'hold') { f.raised--; return }
  if (intent.move === 'trough') f.raised = 0
  const her = heroineIn(s, intent.target)
  if (!her || !up(her)) return
  const amount = Math.round(her.maxHp * intent.share * spread(s) * (her.guard ? HIT.guard : 1))
  her.hp = Math.max(0, her.hp - amount)
  s.events.push({ kind: 'hurt', id: her.id, by: f.id, amount, guarded: her.guard })
  if (up(her)) return
  Object.assign(her, { focus: 0, ready: false, guard: false })
  s.events.push({ kind: 'kneel', id: her.id })
  if (!s.heroines.some(up)) finish(s, false)
}

function finish(s: Fight, won: boolean): void {
  s.over = won ? 'won' : 'lost'
  s.events.push({ kind: 'over', won })
}

export function step(state: Fight, move: Move): Fight {
  if (refusal(state, move)) return state
  const s: Fight = copy(state)
  s.events = []
  s.moves.push(copy(move))
  const her = actorOf(s)!
  if (move.do === 'guard') { her.guard = true; s.events.push({ kind: 'act', id: her.id, do: 'guard', focus: 0 }) }
  else {
    s.events.push({ kind: 'act', id: her.id, do: 'attack', with: move.kind, focus: move.focus })
    if (move.focus) { her.focus -= move.focus; her.spent = true }
    for (let i = 0; i <= move.focus; i++) hit(s, her, move.target, move)
  }
  her.ready = false
  s.turn++
  if (!s.foes.some(up)) finish(s, true)
  return settle(s)
}

function hit(s: Fight, her: Heroine, target: FoeId, move: Extract<Move, { do: 'attack' }>): void {
  const foe = foeIn(s, target)!
  if (!up(foe)) return
  const arm = isArm(move.kind), weak = foe.weak.includes(move.kind), broken = foe.broken > 0
  if (weak && !foe.known.includes(move.kind)) foe.known.push(move.kind)
  const amount = Math.round((arm ? her.atk : her.mag) * armour(arm ? foe.def : foe.res) * spread(s) * (weak ? HIT.weak : 1) * (broken ? HIT.broken : 1))
  foe.hp = Math.max(0, foe.hp - amount)
  const breaks = weak && foe.shield === 1
  if (weak && foe.shield) foe.shield--
  s.events.push({ kind: 'hit', id: foe.id, by: her.id, amount, with: move.kind, weak, broken, shield: foe.shield })
  if (breaks && up(foe)) {
    const raised = foe.raised > 0
    Object.assign(foe, { broken: BREAK_ROUNDS, raised: 0, intent: null })
    s.events.push({ kind: 'break', id: foe.id, by: her.id, raised })
    if (raised) s.moments.push({ kind: 'stopped-it-in-time', by: her.id, foe: foe.id })
  }
  if (!up(foe)) s.events.push({ kind: 'beaten', id: foe.id, by: her.id })
}

export function result(s: Fight): BattleReport | null {
  if (!s.over) return null
  const cost = VOW_COST[encounterOf(s.order).weight]
  const barSpent = Object.fromEntries(s.order.bonds.filter((b) => s.order.party.includes(b.heroine)).map((b) => [b.heroine, Math.min(cost, b.bar)]))
  return { encounter: s.order.encounter, won: s.over === 'won', fought: [...s.order.party], barSpent, moments: s.moments }
}

/** Quest's battle, in the shape the three games share. */
export const questBattle: Battle<Fight, Move> = { prepare: (order) => prepare(order), step, result }
/** The same order and moves, played again. */
export const replay = (order: BattleOrder, moves: readonly Move[]): Fight => moves.reduce(step, prepare(order))
