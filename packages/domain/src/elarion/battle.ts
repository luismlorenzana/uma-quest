import { vowPerks, type Bond } from './crownwheel'
import type { Company, Project } from './input'

export const FIGHT_VERSION = 1
export const WEAPONS = ['blade', 'bow', 'rite'] as const
export const TECHNIQUES = ['lunge', 'volley', 'mend', 'ward'] as const
export type Weapon = typeof WEAPONS[number]
export type Technique = typeof TECHNIQUES[number]
export type Gift = 'sweep' | 'pin' | 'light' | 'shelter' | 'aid'
export type Loadout = { weapon: Weapon; technique: Technique }
export type Ally = Loadout & { id: string; name: string; maxHp: number; gift: Gift }
export type Foe = { id: string; name: string; maxHp: number; shield: number; weak: Weapon; power: number; targets: readonly string[] }
export type Objective = { kind: 'defeat' } | { kind: 'hold'; name: string; hp: number; rounds: number }
export type BattleInput = {
  version: typeof FIGHT_VERSION
  id: string
  /** Immutable encounter variant. Older saves infer it from the pinned graph and orders. */
  encounter?: string
  allies: readonly Ally[]
  foes: readonly Foe[]
  objective: Objective
  focus: number
  cover?: { target: string; amount: number }
  preparation?: { district: string; project: Project | null; company: Company | null; vows: Record<string, Bond> }
}
export type Action = { actor: string; kind: 'strike' | 'guard' | 'gift' | 'technique'; target: string }
type Unit = { id: string; hp: number; cover: number }
type Enemy = { id: string; hp: number; shield: number }
export type Intent = { foe: string; target: string; power: number }
export type Battle = {
  input: BattleInput
  round: number
  focus: number
  focusEarned: boolean
  allies: Unit[]
  foes: Enemy[]
  objectiveHp: number
  objectiveCover: number
  acted: string[]
  intents: Intent[]
  actions: Action[]
  event: string
  result: 'victory' | 'defeat' | null
}

export const OBJECTIVE = 'objective'

export function startBattle(input: BattleInput): Battle {
  const battle: Battle = {
    input, round: 1, focus: input.focus, focusEarned: false,
    allies: input.allies.map(a => ({ id: a.id, hp: a.maxHp, cover: input.cover?.target === a.id ? input.cover.amount : 0 })),
    foes: input.foes.map(f => ({ id: f.id, hp: f.maxHp, shield: f.shield })),
    objectiveHp: input.objective.kind === 'hold' ? input.objective.hp : 0,
    objectiveCover: input.cover?.target === OBJECTIVE ? input.cover.amount : 0,
    acted: [], intents: [], actions: [], event: '', result: null,
  }
  battle.intents = intentsOf(battle)
  return battle
}

function intentsOf(battle: Battle): Intent[] {
  const living = battle.allies.filter(a => a.hp > 0)
  return battle.input.foes.flatMap((foe, i) => {
    const unit = battle.foes.find(f => f.id === foe.id)
    if (!unit?.hp) return []
    const preferred = foe.targets[(battle.round - 1) % foe.targets.length]
    const target = preferred === OBJECTIVE && battle.input.objective.kind === 'hold'
      ? OBJECTIVE : living.find(a => a.id === preferred)?.id ?? living[(battle.round + i - 1) % living.length]?.id
    return target ? [{ foe: foe.id, target, power: foe.power }] : []
  })
}

type Effect = { kind: 'hit'; weapon: Weapon; amount: number } | { kind: 'cover' | 'heal'; amount: number }
export function effectOf(ally: Ally, action: Action['kind']): Effect {
  if (action === 'strike') return { kind: 'hit', weapon: ally.weapon, amount: 3 }
  if (action === 'guard') return { kind: 'cover', amount: 4 }
  const skill = action === 'gift' ? ally.gift : ally.technique
  switch (skill) {
    case 'sweep': return { kind: 'hit', weapon: 'blade', amount: 4 }
    case 'pin': return { kind: 'hit', weapon: 'bow', amount: 4 }
    case 'light': return { kind: 'hit', weapon: 'rite', amount: 4 }
    case 'shelter': return { kind: 'cover', amount: 6 }
    case 'aid': return { kind: 'heal', amount: 4 }
    case 'lunge': return { kind: 'hit', weapon: 'blade', amount: 7 }
    case 'volley': return { kind: 'hit', weapon: 'bow', amount: 7 }
    case 'mend': return { kind: 'heal', amount: 8 }
    case 'ward': return { kind: 'cover', amount: 8 }
  }
}

export function targetsOf(battle: Battle, actor: string, kind: Action['kind']): string[] {
  const ally = battle.input.allies.find(a => a.id === actor)
  if (!ally || battle.result || battle.acted.includes(actor) || !battle.allies.find(a => a.id === actor)?.hp) return []
  if (kind === 'technique' && battle.focus < 1) return []
  const effect = effectOf(ally, kind)
  if (effect.kind === 'hit') return battle.foes.filter(f => f.hp > 0).map(f => f.id)
  if (effect.kind === 'heal') return battle.allies.filter(a => a.hp > 0 && a.hp < (battle.input.allies.find(x => x.id === a.id)?.maxHp ?? 0)).map(a => a.id)
  const targets = battle.allies.filter(a => a.hp > 0).map(a => a.id)
  return battle.input.objective.kind === 'hold' ? [...targets, OBJECTIVE] : targets
}

function attack(next: Battle, target: string, effect: Extract<Effect, { kind: 'hit' }>, perks: number) {
  const foe = next.foes.find(f => f.id === target)!
  const spec = next.input.foes.find(f => f.id === target)!
  const weak = effect.weapon === spec.weak
  const damage = effect.amount + (foe.shield === 0 ? 2 + (perks >= 2 ? 1 : 0) : 0)
  foe.hp = Math.max(0, foe.hp - damage)
  const before = foe.shield
  if (weak) {
    foe.shield = Math.max(0, foe.shield - 1)
    if (!next.focusEarned) next.focus = Math.min(3, next.focus + 1)
    next.focusEarned = true
  }
  return spec.name + ' −' + damage + (before > 0 && foe.shield === 0 ? ' · Break' : '')
}

function support(next: Battle, target: string, effect: Extract<Effect, { kind: 'cover' | 'heal' }>) {
  if (target === OBJECTIVE) {
    next.objectiveCover = Math.max(next.objectiveCover, effect.amount)
    return 'Objective guarded'
  }
  const ally = next.allies.find(a => a.id === target)!
  const spec = next.input.allies.find(a => a.id === target)!
  if (effect.kind === 'cover') {
    ally.cover = Math.max(ally.cover, effect.amount)
    return spec.name + ' guarded'
  }
  ally.hp = Math.min(spec.maxHp, ally.hp + effect.amount)
  return spec.name + ' healed'
}

function settleRound(next: Battle) {
  const events: string[] = []
  for (const intent of next.intents) {
    const foe = next.foes.find(f => f.id === intent.foe)!
    if (!foe.hp || foe.shield === 0) continue
    if (intent.target === OBJECTIVE) {
      const damage = Math.max(0, intent.power - next.objectiveCover)
      next.objectiveHp = Math.max(0, next.objectiveHp - damage)
      next.objectiveCover = Math.max(0, next.objectiveCover - intent.power)
      if (damage) events.push('Objective −' + damage)
      continue
    }
    const target = next.allies.find(a => a.id === intent.target)!
    if (!target.hp) continue
    const damage = Math.max(0, intent.power - target.cover)
    target.hp = Math.max(0, target.hp - damage)
    target.cover = Math.max(0, target.cover - intent.power)
    if (damage) events.push((next.input.allies.find(a => a.id === target.id)?.name ?? target.id) + ' −' + damage)
  }
  const objective = next.input.objective
  if (next.allies.every(a => a.hp === 0) || (objective.kind === 'hold' && next.objectiveHp === 0)) next.result = 'defeat'
  else if (objective.kind === 'hold' && next.round >= objective.rounds) next.result = 'victory'
  if (events.length) next.event += ' · ' + events.join(', ')
  if (next.result) return
  next.round += 1
  next.focusEarned = false
  next.acted = []
  for (const a of next.allies) a.cover = 0
  next.objectiveCover = 0
  for (const f of next.foes) if (f.shield === 0) f.shield = next.input.foes.find(x => x.id === f.id)!.shield
  next.intents = intentsOf(next)
}

export function applyAction(battle: Battle, action: Action): Battle {
  if (!targetsOf(battle, action.actor, action.kind).includes(action.target)) return battle
  const next: Battle = {
    ...battle, allies: battle.allies.map(a => ({ ...a })), foes: battle.foes.map(f => ({ ...f })),
    acted: [...battle.acted, action.actor], actions: [...battle.actions, action],
  }
  const actor = next.input.allies.find(a => a.id === action.actor)!
  if (action.kind === 'technique') next.focus -= 1
  const effect = effectOf(actor, action.kind)
  const perks = vowPerks(battle.input.preparation?.vows[actor.id])
  next.event = effect.kind === 'hit'
    ? attack(next, action.target, {
      ...effect, amount: effect.amount + (perks >= 3 ? 1 : 0) + (perks >= 4 && action.kind === 'technique' ? 2 : 0),
    }, perks)
    : support(next, action.target, { ...effect, amount: effect.amount + (perks >= 1 && effect.kind === 'cover' ? 1 : 0) })
  if (next.foes.every(f => f.hp === 0)) next.result = 'victory'
  else if (next.allies.every(a => a.hp === 0 || next.acted.includes(a.id))) settleRound(next)
  return next
}

export function replayBattle(input: BattleInput, actions: readonly Action[]) {
  return actions.reduce(applyAction, startBattle(input))
}
