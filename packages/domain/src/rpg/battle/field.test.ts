// uma-quest's first rule changes to the copied engine (Q8): DN12, HP carried between a dungeon's fights with a downed Uma
// staying down; DN13, heals and revives cast outside a fight for their MP. Invented foes; the party is frozen from uma-rpg.
import { describe, expect, it } from 'vitest'
import { rpgFoe } from '../campaign/enemies'
import { autoAction } from './auto'
import { applyBattleAction, battleActionsLeft, battleStateHash, createBattle } from './engine'
import { castInField, fieldSkills, fightCarry, partyWiped, withCarry } from './field'
import type { BattleAlly, BattleCue, BattleEnemy, BattleState } from './types'
import { frozenV21Party } from './frozen-world.fixture'

const V = 21
const foe = (id: string, level = 40): BattleEnemy =>
  rpgFoe({ id, castId: `cast-${id}`, element: 'fire', role: 'striker', rank: 'regular', level, shield: 3, weaknesses: { weapons: ['bow'], elements: ['ice'] } }, V)
const party = (): BattleAlly[] => frozenV21Party(40)
const CLERIC = '104'
const at = (allies: BattleAlly[], id: string, patch: Partial<BattleAlly>): BattleAlly[] => allies.map((a) => (a.id === id ? { ...a, ...patch } : a))
const start = (allies: BattleAlly[], enemies = [foe('f1'), foe('f2')]): BattleState => createBattle({ version: V, seed: 11, allies, enemies }).state
const hpOf = (s: BattleState, id: string) => s.units.find((u) => u.id === id)!.hp
/** What a heal cue on her restored, or undefined with none. */
function healOn(cues: readonly BattleCue[], id: string): number | undefined {
  const cue = cues.find((c) => c.kind === 'heal' && c.targetId === id)
  return cue && 'amount' in cue ? cue.amount : undefined
}
/** Plays on Auto until the fight ends or `rounds` have passed. */
function auto(s: BattleState, rounds = 99): BattleState {
  for (let n = 0; n < 600 && s.outcome === 'active' && s.round <= rounds; n++) {
    const actor = s.units.find((u) => u.side === 'ally' && u.hp > 0 && battleActionsLeft(s, u.id) > 0)
    if (!actor) break
    const step = applyBattleAction(s, autoAction(s, actor.id))
    expect(step.error).toBeUndefined()
    s = step.state
  }
  return s
}

describe('DN12: HP carries into a fight', () => {
  it('starts each Uma at the HP she carries', () => {
    const s = start(at(party(), '100', { hp: 300 }))
    expect(hpOf(s, '100')).toBe(300)
    expect(hpOf(s, '101')).toBe(party()[1]!.stats.hp)
  })

  it("plays a fight with no carried HP exactly as uma-rpg's engine did", () => {
    const allies = party()
    const full = allies.map((a) => ({ ...a, hp: a.stats.hp }))
    expect(start(full).units.map((u) => u.hp)).toEqual(start(allies).units.map((u) => u.hp))
    expect('hp' in allies[0]!).toBe(false)
    expect(battleStateHash(start(allies))).toBe(battleStateHash(start(party())))
  })

  it("keeps a downed Uma down: she can't act and no foe aims at her", () => {
    let s = start(at(party(), '100', { hp: 0 }))
    expect(applyBattleAction(s, { kind: 'attack', actorId: '100', targetId: 'f1' }).error).toBe('invalid-actor')
    s = auto(s, 3)
    expect(hpOf(s, '100')).toBe(0)
  })

  it('refuses HP outside 0 to her max, and a party with everyone down', () => {
    expect(() => start(at(party(), '100', { hp: 99_999 }))).toThrow('Invalid battle ally')
    expect(() => start(at(party(), '100', { hp: -1 }))).toThrow('Invalid battle ally')
    expect(() => start(party().map((a) => ({ ...a, hp: 0 })))).toThrow('Invalid battle party')
    expect(partyWiped(party().map((a) => ({ ...a, hp: 0 })))).toBe(true)
    expect(partyWiped(party())).toBe(false)
  })

  it('carries HP and MP from one fight into the next', () => {
    const after = auto(start(party(), [foe('f1', 45), foe('f2', 45), foe('f3', 45)]))
    const carry = fightCarry(after)
    expect(carry.map((c) => c.id)).toEqual(party().map((a) => a.id))
    const next = start(withCarry(party(), carry))
    for (const c of carry) {
      expect(hpOf(next, c.id), c.id).toBe(c.hp)
      expect(next.units.find((u) => u.id === c.id)!.mp, c.id).toBe(c.mp)
    }
  })

  it('sends no HP for a Uma at full, so she starts full as before', () => {
    const allies = withCarry(party(), [{ id: '100', hp: 1_000_000, mp: 5 }, { id: '101', hp: 10, mp: 0 }])
    expect('hp' in allies[0]!).toBe(false)
    expect(allies[0]!.mp).toBe(5)
    expect(allies[1]!).toMatchObject({ hp: 10, mp: 0 })
  })
})

describe('DN13: heals and revives outside a fight', () => {
  it("lists only her loadout's heals, at their MP", () => {
    const skills = fieldSkills(party().find((a) => a.id === CLERIC)!, V)
    expect(skills.length).toBeGreaterThan(0)
    expect(skills.every((s) => s.mends && s.mp > 0)).toBe(true)
    expect(fieldSkills(party()[0]!, V)).toEqual([])
  })

  it('mends the most hurt for its MP, as the same cast would in a fight', () => {
    const hurt = at(party(), '100', { hp: 200 })
    const ref = { tier: 1, id: 'cleric-tome-fire.4' }
    const out = castInField(hurt, CLERIC, ref, V)
    if (out.error) throw new Error(out.error)
    const mp = fieldSkills(hurt.find((a) => a.id === CLERIC)!, V).find((s) => s.ref.id === ref.id)!.mp
    expect(out.allies.find((a) => a.id === CLERIC)!.mp).toBe(hurt.find((a) => a.id === CLERIC)!.mp - mp)
    const healed = healOn(out.cues, '100')!
    expect(healed).toBeGreaterThan(0)
    expect(out.allies[0]!.hp).toBe(200 + healed)
    // In a fight, the same skill on a foe mends her by the same amount (its hits land on the foe, not her).
    const inFight = applyBattleAction(start(hurt), { kind: 'skill', actorId: CLERIC, targetId: 'f1', skill: ref })
    expect(healOn(inFight.cues, '100')).toBe(healed)
  })

  it('raises the first downed Uma with a revive', () => {
    const cleric = { lines: { 'tome-light': 'B' as const }, loadout: [{ tier: 1, id: 'cleric-tome-light.3b' }] }
    const allies = at(at(party(), CLERIC, cleric), '101', { hp: 0 })
    expect(fieldSkills(allies.find((a) => a.id === CLERIC)!, V).some((s) => s.revives)).toBe(true)
    const out = castInField(allies, CLERIC, { tier: 1, id: 'cleric-tome-light.3b' }, V)
    if (out.error) throw new Error(out.error)
    expect(out.allies[1]!.hp).toBeGreaterThan(0)
    expect(out.cues.some((c) => c.label === 'Revived' && c.targetId === '101')).toBe(true)
  })

  it('refuses what it cannot cast, spending nothing', () => {
    const allies = at(party(), '100', { hp: 200 })
    expect(castInField(party(), CLERIC, { tier: 1, id: 'cleric-tome-fire.4' }, V)).toEqual({ error: 'nothing-to-heal' })
    expect(castInField(allies, '100', { tier: 1, id: 'brawler-axe.4' }, V)).toEqual({ error: 'not-a-heal' })
    expect(castInField(at(allies, CLERIC, { mp: 0 }), CLERIC, { tier: 1, id: 'cleric-tome-fire.4' }, V)).toEqual({ error: 'insufficient-mp' })
    expect(castInField(at(allies, CLERIC, { hp: 0 }), CLERIC, { tier: 1, id: 'cleric-tome-fire.4' }, V)).toEqual({ error: 'caster-down' })
    expect(castInField(allies, 'nobody', { tier: 1, id: 'cleric-tome-fire.4' }, V)).toEqual({ error: 'no-caster' })
  })

  it('is pure: the party it was given is unchanged', () => {
    const allies = at(party(), '100', { hp: 200 })
    const before = structuredClone(allies)
    castInField(allies, CLERIC, { tier: 1, id: 'cleric-tome-fire.4' }, V)
    expect(allies).toEqual(before)
  })
})
