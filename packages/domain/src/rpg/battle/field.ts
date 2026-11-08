// uma-quest's own (Q8): what a dungeon run needs from the fight engine between fights.
// - DN12: HP and MP carry from one fight to the next, and a downed Uma stays down until revived. A fight reads each Uma's
//   carried HP from `BattleAlly.hp` (engine.ts); `fightCarry` reads them back after it.
// - DN13: heals and revives can be cast outside a fight, for their MP (`castInField`).
// Pure: no I/O, no clock, the same answer for the same party.
import { BATTLE_ENGINE_VERSION } from './caps'
import { battleFieldSupport, createBattle } from './engine'
import { battleSkillFor } from './skills'
import type { RpgSupport } from '../catalog'
import type { RpgNodeRef } from '../rules'
import type { BattleAlly, BattleCue, BattleEnemy, BattleInput, BattleState } from './types'

/** What a Uma carries between fights: her HP (0: down) and MP. */
export interface FightCarry { id: string; hp: number; mp: number }

/** Each Uma's HP and MP when a fight ends (or at any point in it), in party order. */
export function fightCarry(state: BattleState): FightCarry[] {
  return state.input.allies.map((a) => {
    const u = state.units.find((x) => x.id === a.id)!
    return { id: a.id, hp: Math.max(0, u.hp), mp: Math.max(0, u.mp) }
  })
}

/** The party for the next fight, at what each Uma carries. One full of HP sends none, so she starts full as before. */
export function withCarry(allies: readonly BattleAlly[], carry: readonly FightCarry[]): BattleAlly[] {
  return allies.map((a) => {
    const c = carry.find((x) => x.id === a.id)
    if (!c) return { ...a }
    const hp = Math.min(Math.max(0, Math.round(c.hp)), a.stats.hp)
    const mp = Math.min(Math.max(0, Math.round(c.mp)), a.stats.mp)
    const { hp: _old, ...rest } = a
    return hp >= a.stats.hp ? { ...rest, mp } : { ...rest, hp, mp }
  })
}

/** True when every Uma is down: the party has wiped (DN16). */
export const partyWiped = (allies: readonly Pick<BattleAlly, 'hp'>[]): boolean => allies.length > 0 && allies.every((a) => a.hp === 0)

/** A skill's support in a fight of `version`: v12–v14's `support`, from v15 the healers' `support15` (as the engine reads it). */
const supportOf = (def: { support?: RpgSupport; support15?: RpgSupport }, version: number): RpgSupport | undefined =>
  version >= 15 ? def.support15 : def.support
const heals = (sup: RpgSupport | undefined): sup is RpgSupport => !!sup && (!!sup.mend || !!sup.revive)

/** A skill she can cast outside a fight: one in her loadout whose support mends or revives. */
export interface FieldSkill { ref: RpgNodeRef; label: string; mp: number; mends: boolean; revives: boolean }

/** The heals and revives in her loadout, at their MP cost in a fight of `version`. */
export function fieldSkills(ally: BattleAlly, version: BattleInput['version'] = BATTLE_ENGINE_VERSION): FieldSkill[] {
  return ally.loadout.flatMap((ref) => {
    const skill = battleSkillFor(ally, ref, version)
    const sup = skill ? supportOf(skill.def, version) : undefined
    return skill && heals(sup) ? [{ ref, label: skill.label, mp: skill.mp, mends: !!sup.mend, revives: !!sup.revive }] : []
  })
}

/** A foe the engine needs to build a state; it never acts, since no round is played. */
const STILL: BattleEnemy = {
  id: 'field', castId: 'field', element: 'fire', rank: 'regular', level: 1,
  stats: { hp: 1, atk: 0, matk: 0, pdef: 0, mdef: 0, initiative: 0 }, shield: 1,
  weaknesses: { weapons: [], elements: ['ice'] },
  moves: [{ id: 'still', kind: 'buff', channel: 'physical', element: null, power: 0, target: 'self', label: 'Still' }],
}

export type FieldCastError = 'invalid-party' | 'no-caster' | 'caster-down' | 'not-a-heal' | 'insufficient-mp' | 'nothing-to-heal'
export type FieldCast = { allies: BattleAlly[]; cues: BattleCue[]; error?: undefined } | { error: FieldCastError }

/**
 * Casts one of her heals or revives outside a fight (DN13): she pays its MP and its mend and revive land as they would in a
 * fight. `allies` is the party of five as it would enter a fight, each at the HP and MP she carries. A cast that would
 * change nothing is refused, so no MP is spent on it.
 */
export function castInField(allies: readonly BattleAlly[], casterId: string, ref: RpgNodeRef,
  version: BattleInput['version'] = BATTLE_ENGINE_VERSION): FieldCast {
  if (partyWiped(allies)) return { error: 'caster-down' }
  let state: BattleState
  try {
    state = createBattle({ version, seed: 0, allies: allies.map((a) => ({ ...a })), enemies: [STILL] }).state
  } catch {
    return { error: 'invalid-party' }
  }
  const ally = state.input.allies.find((a) => a.id === casterId)
  const caster = state.units.find((u) => u.id === casterId && u.side === 'ally')
  if (!ally || !caster) return { error: 'no-caster' }
  if (caster.hp <= 0) return { error: 'caster-down' }
  const skill = battleSkillFor(ally, ref, version)
  const sup = skill ? supportOf(skill.def, version) : undefined
  if (!skill || !heals(sup)) return { error: 'not-a-heal' }
  if (caster.mp < skill.mp) return { error: 'insufficient-mp' }
  const cues: BattleCue[] = []
  battleFieldSupport(state, casterId, sup, cues)
  if (cues.length === 0) return { error: 'nothing-to-heal' }
  caster.mp -= skill.mp
  return { allies: withCarry(allies, fightCarry(state)), cues }
}
