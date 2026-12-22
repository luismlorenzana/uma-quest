// The fight (docs/rpg/definition.md): a turn order you can see, shields that Break, and Focus each Heroine saves for one big
// turn. Pure and seeded: an order and a list of moves always make the same fight. A move the rules won't take returns the
// same state, untouched.
import type { Battle, BattleReport } from './contracts'
import { encounterOf } from './encounters'
import { think } from './foes'
import { handsOf, isArm, sheetOf, type Kind, type Way } from './kinds'
import { BREAK_ROUNDS, FOCUS, HIT, ORDER_DICE, statsAt, VOW_COST } from './numbers'
import { roll, spread, up } from './run'
import { BOOST, FIRST_SKILLS, HEAL_BOOST, SKILLS, type SkillId } from './skills'
import type { Fight, Foe, Heroine, Move, QuestOrder, UnitId, Vitals } from './types'

/** A deep copy. A fight is plain data, so this is all it takes. */
const copy = <T>(value: T): T => {
  if (Array.isArray(value)) return value.map(copy) as T
  return value && typeof value === 'object' ? (Object.fromEntries(Object.entries(value).map(([k, v]) => [k, copy(v)])) as T) : value
}
const armour = (n: number): number => 100 / (100 + n)

export const heroineIn = (s: Fight, id: UnitId): Heroine | undefined => s.heroines.find((h) => h.id === id)
export const foeIn = (s: Fight, id: UnitId): Foe | undefined => s.foes.find((f) => f.id === id)

/** The Heroine whose turn it is; null once it's over. */
export const actorOf = (s: Fight): Heroine | null => (s.over ? null : heroineIn(s, s.turns[s.turn] ?? '') ?? null)

/** The kinds a skill hits with, in her hands. */
export const kindsOf = (id: SkillId, her: Pick<Heroine, 'arm' | 'art'>): Kind[] => {
  const w = SKILLS[id].with
  return !w ? [] : w === 'both' ? [her.arm, her.art] : [her[w]]
}

/** Whether you can be sure this kind counts on her: it's been found, or she's Soaked and it's ice or lightning. */
export const counts = (f: Pick<Foe, 'known' | 'soaked'>, kind: Kind): boolean => f.known.includes(kind) || (f.soaked && (kind === 'ice' || kind === 'lightning'))

/** Why a move can't be made, in a word for the screen; null when it can. */
export type Why = 'over' | 'not-yet-taught' | 'no-target' | 'not-hers' | 'focus' | 'sp'
export function refusal(s: Fight, move: Move): Why | null {
  const her = actorOf(s)
  if (!her) return 'over'
  if (!encounterOf(s.order).allows.includes(move.do)) return 'not-yet-taught'
  if (move.do === 'guard') return null
  if (!Number.isInteger(move.focus) || move.focus < 0 || move.focus > Math.min(FOCUS.spend, her.focus)) return 'focus'
  const standing = (id: UnitId | undefined, side: readonly (Heroine | Foe)[]) => side.some((u) => u.id === id && up(u))
  if (move.do === 'attack') {
    if (!handsOf(her).includes(move.kind)) return 'not-hers'
    return standing(move.target, s.foes) ? null : 'no-target'
  }
  if (!her.skills.includes(move.skill)) return 'not-hers'
  const skill = SKILLS[move.skill]
  if (skill.guest && s.guest) return 'no-target'
  if (skill.sp > her.sp) return 'sp'
  if (skill.to === 'foe') return standing(move.target, s.foes) ? null : 'no-target'
  if (skill.to === 'friend') return standing(move.target, s.heroines) ? null : 'no-target'
  return null
}

/** What she knows: her Way's first skills, her sash's, and your guest's name if she's the one who invites people. */
const knows = (way: Way, sash: Way | null, guest: boolean): SkillId[] => [...FIRST_SKILLS[way], ...(sash ? FIRST_SKILLS[sash] : []), ...(guest && [way, sash].includes('summoner') ? ['call-a-friend' as const] : [])]

export function prepare(order: QuestOrder, level = 1): Fight {
  const encounter = encounterOf(order)
  if (!order.party.length || new Set(order.party).size !== order.party.length) throw new RangeError('A fight needs different Heroines, and at least one')
  const crown = encounter.crownAt <= 1
  const heroines = order.party.map((id, i): Heroine => {
    const sheet = sheetOf(id), stats = statsAt(sheet.way, level), sash = order.sashes?.[id] ?? null, is = order.vitals?.[id]
    // She starts a turn short, so her first turn's Focus brings her to the start (QR2).
    return { ...sheet, ...stats, maxHp: stats.hp, maxSp: stats.sp, focus: crown ? FOCUS.start - FOCUS.perTurn + (i === 0 && order.charms?.includes('garter') ? 1 : 0) : 0, spent: false, ready: false, guard: false, skills: knows(sheet.way, sash, !!order.guest), might: 0, dares: 0, sash, soaked: false,
      ...(is && { hp: Math.max(1, Math.min(stats.hp, is.hp)), sp: Math.max(0, Math.min(stats.sp, is.sp)) }) }
  })
  const foes = encounter.foes(heroines)
  if (order.charms?.includes('wet-towel')) foes[0]!.soaked = true
  const s: Fight = { order, guest: 0, dice: order.seed | 0, round: 0, turn: 0, turns: [], upcoming: [], heroines, foes, crown, moves: [], events: [], moments: [], over: null }
  nextRound(s)
  return settle(s)
}

const rollOrder = (s: Fight): UnitId[] => [...s.heroines, ...s.foes].map((u) => ({ id: u.id, at: u.spd + roll(s) * ORDER_DICE })).sort((a, b) => b.at - a.at).map((u) => u.id)

function nextRound(s: Fight): void {
  s.round++
  s.turn = 0
  s.events.push({ kind: 'round', round: s.round })
  const rolled = s.upcoming.length ? s.upcoming : rollOrder(s), encounter = encounterOf(s.order)
  if (s.round > 1) for (const h of s.heroines) { h.might = Math.max(0, h.might - 1); h.dares = Math.max(0, h.dares - 1) }
  for (const f of s.foes) {
    f.back = false
    if (f.broken && --f.broken === 0 && up(f)) { f.shield = f.maxShield; f.back = true; s.events.push({ kind: 'back', id: f.id }) }
  }
  // Whoever's just back goes first, then whoever guarded, then by Speed. In round one, whoever surprised the other.
  const first = s.round === 1 ? encounter.opening : 'face'
  const rank = (id: UnitId) => {
    const foe = foeIn(s, id)
    if (first !== 'face') return (first === 'behind') === !foe ? 0 : 3
    return foe?.back ? 0 : heroineIn(s, id)?.guard ? 1 : 2
  }
  s.turns = rolled.map((id, i) => ({ id, i })).sort((a, b) => rank(a.id) - rank(b.id) || a.i - b.i).map((x) => x.id)
  s.upcoming = rollOrder(s)
  if (!s.crown && s.round >= encounter.crownAt) {
    s.crown = true
    for (const h of s.heroines) h.focus = FOCUS.start - FOCUS.perTurn
    s.events.push({ kind: 'crown' })
  }
  // Whoever's standing in it is wet again.
  if (encounter.floor !== 'dry') {
    const wet = [...s.foes, ...(encounter.floor === 'everybody' ? s.heroines : [])].filter((u) => up(u) && !u.soaked)
    for (const u of wet) u.soaked = true
    if (wet.length) s.events.push({ kind: 'soaked', ids: wet.map((u) => u.id), by: 'floor' })
  }
  for (const f of s.foes) f.intent = up(f) && !f.broken && !f.eating ? think(s, f) : null
}

/** Plays foes' turns until a Heroine must choose or it's over. */
function settle(s: Fight): Fight {
  while (!s.over) {
    if (s.turn >= s.turns.length) { helps(s); if (!s.over) nextRound(s); continue }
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
    if (up(foe)) {
      if (foe.broken) s.events.push({ kind: 'skip', id, why: 'broken' })
      else if (foe.eating) { foe.eating--; s.events.push({ kind: 'skip', id, why: 'eating' }) } else foeActs(s, foe)
    }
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
  if (intent.move === 'fish') { f.raised = 1; return }
  if (intent.move === 'eel') {
    f.raised = 0
    for (const her of s.heroines.filter(up)) { hurt(s, f, her, f.atk * intent.power * armour(her.res) * (her.soaked ? 1 : HIT.dry)); her.soaked = false }
    // It isn't on anybody's side.
    for (const mate of s.foes) if (mate !== f && up(mate) && mate.soaked && !mate.broken) { mate.soaked = false; mate.shield--; s.events.push({ kind: 'zapped', id: mate.id, shield: mate.shield }); if (!mate.shield) breaks(s, mate, f.id) }
    return
  }
  if (intent.move === 'heave') { f.raised = 1; f.aim = intent.target; return }
  if (intent.move === 'trough' || intent.move === 'barrel') { f.raised = 0; f.aim = null }
  const her = heroineIn(s, intent.target)
  if (!her || !up(her)) return
  hurt(s, f, her, 'share' in intent ? her.maxHp * intent.share : f.atk * intent.power * armour(her.def))
}

/** A blow lands on her. */
function hurt(s: Fight, f: Foe, her: Heroine, raw: number): void {
  const amount = Math.round(raw * spread(s) * (her.guard ? HIT.guard : 1) * (her.dares ? HIT.dares : 1))
  her.hp = Math.max(0, her.hp - amount)
  s.events.push({ kind: 'hurt', id: her.id, by: f.id, amount, guarded: her.guard })
  if (up(her)) return
  Object.assign(her, { focus: 0, ready: false, guard: false, might: 0, dares: 0 })
  s.events.push({ kind: 'kneel', id: her.id })
  // Whoever was after her looks for somebody else.
  for (const other of s.foes) if (other.intent && 'target' in other.intent && other.intent.target === her.id && other !== f) retarget(s, other)
  if (!s.heroines.some(up)) finish(s, false)
}
function retarget(s: Fight, f: Foe): void {
  const next = s.heroines.filter(up)[0]
  if (next && f.intent && 'target' in f.intent) { f.intent = { ...f.intent, target: next.id }; if (f.aim) f.aim = next.id }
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
  if (move.do !== 'guard' && move.focus) { her.focus -= move.focus; her.spent = true }
  if (move.do === 'guard') { her.guard = true; s.events.push({ kind: 'act', id: her.id, do: 'guard', focus: 0 }) }
  else if (move.do === 'attack') {
    s.events.push({ kind: 'act', id: her.id, do: 'attack', with: move.kind, focus: move.focus })
    for (let i = 0; i <= move.focus; i++) hit(s, her, foeIn(s, move.target)!, move.kind, 1)
  } else uses(s, her, move)
  her.ready = false
  s.turn++
  if (!s.foes.some(up)) finish(s, true)
  return settle(s)
}

function uses(s: Fight, her: Heroine, move: Extract<Move, { do: 'skill' }>): void {
  const skill = SKILLS[move.skill], kinds = kindsOf(move.skill, her)
  her.sp -= skill.sp
  s.events.push({ kind: 'act', id: her.id, do: 'skill', skill: move.skill, sp: skill.sp, focus: move.focus, ...(kinds[0] && { with: kinds[0] }) })
  if (skill.power) {
    const at = skill.to === 'foes' ? s.foes.filter(up) : [foeIn(s, move.target!)!]
    for (const foe of at) for (let i = 0; i < (skill.hits ?? 1); i++) for (const kind of kinds) hit(s, her, foe, kind, skill.power * BOOST[move.focus]!)
  }
  const friends = skill.to === 'friends' ? s.heroines.filter(up) : skill.to === 'friend' ? [heroineIn(s, move.target!)!] : []
  for (const friend of friends) {
    if (skill.heals) {
      const amount = Math.min(friend.maxHp - friend.hp, Math.round(friend.maxHp * skill.heals * (1 + HEAL_BOOST * move.focus)))
      friend.hp += amount
      s.events.push({ kind: 'heal', id: friend.id, by: her.id, amount })
    }
    if (skill.might) { friend.might = Math.max(friend.might, skill.might + move.focus); s.events.push({ kind: 'might', id: friend.id, by: her.id, rounds: friend.might }) }
  }
  if (skill.guest) { s.guest = skill.guest + move.focus; s.events.push({ kind: 'guest', by: her.id, rounds: s.guest }) }
  if (skill.dares) {
    her.dares = skill.dares + move.focus
    const foes = s.foes.filter((f) => f.intent && 'target' in f.intent && f.intent.target !== her.id)
    for (const f of foes) { f.intent = { ...(f.intent as Extract<Foe['intent'], { target: string }>), target: her.id }; if (f.aim) f.aim = her.id }
    s.events.push({ kind: 'dares', id: her.id, rounds: her.dares, foes: foes.map((f) => f.id) })
    if (foes.length) s.moments.push({ kind: 'stood-in-front', by: her.id })
  }
}

/** At the end of a round your guest throws a wet towel at whoever's driest. */
function helps(s: Fight): void {
  if (!s.guest) return
  const standing = s.foes.filter(up), foe = standing.find((f) => !f.soaked) ?? standing[0]
  s.guest--
  if (!foe) return
  const amount = Math.min(foe.hp - 1, Math.round(HIT.towel * spread(s)))
  foe.hp -= amount; foe.soaked = true
  s.events.push({ kind: 'towel', id: foe.id, amount, left: s.guest }, { kind: 'soaked', ids: [foe.id], by: 'towel' })
}

/** Down she sits. Says whether she was in the middle of something. */
function breaks(s: Fight, foe: Foe, by: UnitId): boolean {
  const raised = foe.raised > 0
  Object.assign(foe, { broken: BREAK_ROUNDS, raised: 0, aim: null, eating: 0, intent: null })
  s.events.push({ kind: 'break', id: foe.id, by, raised })
  return raised
}

function hit(s: Fight, her: Heroine, foe: Foe, kind: Kind, power: number, jumped = false): void {
  if (!up(foe)) return
  const arm = isArm(kind), found = foe.weak.includes(kind), wet = foe.soaked && (kind === 'ice' || kind === 'lightning'), weak = found || wet, broken = foe.broken > 0
  if (wet) foe.soaked = false
  if (found && !foe.known.includes(kind)) foe.known.push(kind)
  const amount = Math.round((arm ? her.atk : her.mag) * power * armour(arm ? foe.def : foe.res) * spread(s) * (weak ? HIT.weak : 1) * (broken ? HIT.broken : 1) * (her.might ? HIT.might : 1))
  foe.hp = Math.max(0, foe.hp - amount)
  const last = weak && foe.shield === 1
  if (weak && foe.shield) foe.shield--
  s.events.push({ kind: 'hit', id: foe.id, by: her.id, amount, with: kind, weak, broken, shield: foe.shield, ...(wet && { soaked: true as const }), ...(jumped && { jumped: true as const }) })
  if (last && up(foe) && breaks(s, foe, her.id)) s.moments.push({ kind: 'stopped-it-in-time', by: her.id, foe: foe.id })
  if (!up(foe)) s.events.push({ kind: 'beaten', id: foe.id, by: her.id })
  // Lightning goes looking for everybody else who's wet.
  if (wet && kind === 'lightning' && !jumped) for (const other of s.foes) if (other !== foe && other.soaked) hit(s, her, other, kind, power * HIT.jump, true)
}

export function result(s: Fight): BattleReport | null {
  if (!s.over) return null
  const cost = VOW_COST[encounterOf(s.order).weight]
  const barSpent = Object.fromEntries(s.order.bonds.filter((b) => s.order.party.includes(b.heroine)).map((b) => [b.heroine, Math.min(cost, b.bar)]))
  return { encounter: s.order.encounter, won: s.over === 'won', fought: [...s.order.party], barSpent, moments: s.moments }
}

/** Quest's battle, in the shape the three games share. */
export const questBattle: Battle<Fight, Move> = { prepare: (order) => prepare(order), step, result }
/** How everybody is when it's over. Whoever knelt gets up again, a bit bruised. */
export const vitalsAfter = (s: Fight): Record<string, Vitals> => Object.fromEntries(s.heroines.map((h) => [h.id, { hp: Math.max(h.hp, Math.round(h.maxHp * 0.2)), sp: h.sp }]))
/** The same order and moves, played again. */
export const replay = (order: QuestOrder, moves: readonly Move[]): Fight => moves.reduce(step, prepare(order))
