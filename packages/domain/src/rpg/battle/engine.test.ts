import { describe, expect, it } from 'vitest'
import { learnRpgNode, projectRpgStats, rpgHand, type RpgClass, type RpgDamageKind, type RpgElement, type RpgProfile, type RpgWeapon, type RpgWeaponKind } from '../rules'
import { rpgFoe } from '../campaign/enemies'
import { BATTLE_LIMIT_MAX, applyBattleAction, battleActionsLeft, battleBroken, battleIntentDamage, battleLimitGain, battleStateHash, createBattle, replayBattle,
  type BattleAction } from './index'
import { BATTLE_UNBROKEN_FACTOR, BATTLE_WARD_FACTOR, BATTLE_WEAK, battleWeakness } from './skills'
import { battleDamage } from './engine'
import { battleHasLimit, battleLimitPlan } from './limit'
import { autoAction } from './auto'
import { RPG_AOE_SHARE, RPG_RANDOM_BONUS, rpgNode } from '../catalog'
import { ALL_HERO_LIMIT_IDS, HERO_LIMIT_POWER, heroLimitFor, heroLimitIds, heroLimitSkills, isHeroLimitId } from '../heroes'
import type { BattleAlly, BattleCue, BattleEnemy, BattleInput, BattleState, BattleStep } from './types'
import { frozenV14Stage } from './frozen-world.fixture'

// Invented outfits only; no private Uma or cast content. At Lv4 depth 1 is open, so every tree's depth-1 core is known.
// These fights are v6–v14's, so their allies are classes v1's (engine 14), whatever the live generation is (H61).
function profile(id: string, classId: RpgClass, weapons: RpgWeapon[], sides: string[] = [], level = 4): RpgProfile {
  const p: RpgProfile = { outfitId: id, baseStats: { speed: 110, stamina: 110, power: 110, guts: 110, wit: 110 },
    growthRates: { speed: 0.05, stamina: 0.05, power: 0.05, guts: 0.05, wit: 0.05 }, classId, weapons, tier: 1, level, exp: 0, tree: [], legacy: [], classRank: level }
  return sides.reduce(learnRpgNode, p)
}
function ally(p: RpgProfile, loadout: string[], mp?: number, orb?: RpgDamageKind): BattleAlly {
  const stats = projectRpgStats(p, 14)
  return { id: p.outfitId, classId: p.classId, weapons: p.weapons, tier: p.tier, level: p.level, stats, tree: p.tree, legacy: p.legacy,
    loadout: loadout.map((id) => ({ tier: 1, id })), mp: mp ?? stats.mp, ...(orb ? { orb } : {}) }
}
const ARMS: RpgWeapon[] = ['greatsword', 'axe', 'lance', 'bow', 'katana']
const TOMES: RpgWeapon[] = ['tome-fire', 'tome-ice', 'tome-lightning', 'tome-light', 'tome-dark']
const party = (mp?: number, orb?: RpgDamageKind) => [
  ally(profile('a1', 'brawler', ARMS), ['brawler-greatsword.1', 'brawler-axe.1', 'brawler-katana.1'], mp, orb),
  ally(profile('a2', 'mage', TOMES), ['mage-tome-fire.1', 'mage-tome-ice.1', 'mage-tome-light.1'], mp),
  ally(profile('a3', 'spellblade', ['greatsword', 'lance', 'katana', 'tome-fire', 'tome-lightning']),
    ['spellblade-greatsword.1', 'spellblade-tome-fire.1', 'spellblade-tome-lightning.1'], mp),
  ally(profile('a4', 'cleric', ['greatsword', 'axe', 'bow', 'tome-fire', 'tome-light']), ['cleric-greatsword.1', 'cleric-tome-fire.1', 'cleric-bow.1'], mp),
  ally(profile('a5', 'summoner', ['tome-fire', 'tome-ice', 'tome-lightning', 'greatsword', 'lance']),
    ['summoner-tome-fire.1', 'summoner-greatsword.1', 'summoner-tome-ice.1'], mp),
]
/** A foe for the older engines: without the charged moves v12 added to captains (D141), which they'd refuse. */
const legacy = (e: BattleEnemy): BattleEnemy => ({ ...e, moves: e.moves.filter((m) => !m.charge),
  ...(e.phaseTwo ? { phaseTwo: { ...e.phaseTwo, moves: e.phaseTwo.moves.filter((m) => !m.charge) } } : {}) })
const foe = (id: string, element: RpgElement, weapons: RpgWeaponKind[] = ['greatsword', 'axe'], elements: RpgElement[] = ['fire'], shield = 3,
  rank: BattleEnemy['rank'] = 'regular') =>
  legacy(rpgFoe({ id, castId: `cast-${id}`, element, role: rank === 'regular' ? 'striker' : 'captain', rank, level: 4, shield, weaknesses: { weapons, elements } }))
const input = (enemies: BattleEnemy[], mp?: number, orb?: RpgDamageKind): BattleInput => ({ version: 6, seed: 1234, allies: party(mp, orb), enemies })
const hits = (step: BattleStep, target: string) => step.cues.filter((c) => c.kind === 'hit' && c.targetId === target)
const shieldOf = (s: BattleState, id: string) => s.units.find((u) => u.id === id)!.shield
const unitOf = (s: BattleState, id: string) => s.units.find((u) => u.id === id)!
const skill = (id: string) => ({ tier: 1, id })
const act = (s: BattleState, action: BattleAction): BattleState => {
  const step = applyBattleAction(s, action)
  if (step.error) throw new Error(step.error)
  return step.state
}

describe('battle engine v6: one act a turn, ten kinds, Orbs (D86)', () => {
  it('a weak hit removes a shield point, and an Orb makes a hit weak too, without damage of its own', () => {
    let s = createBattle(input([foe('f1', 'ice')])).state
    s = act(s, { kind: 'attack', actorId: 'a1', targetId: 'f1', weapon: 'lance' }) // Lance: not on the list
    expect(shieldOf(s, 'f1')).toBe(3)
    s = act(createBattle(input([foe('f1', 'ice')])).state, { kind: 'attack', actorId: 'a1', targetId: 'f1', weapon: 'greatsword' })
    expect(shieldOf(s, 'f1')).toBe(2)
    // A Fire Orb: the Lance hit is weak through it, and still one hit.
    const step = applyBattleAction(createBattle(input([foe('f1', 'ice')], undefined, 'fire')).state, { kind: 'attack', actorId: 'a1', targetId: 'f1', weapon: 'lance' })
    expect(hits(step, 'f1').map((c) => c.kind === 'hit' && [c.element, c.weak])).toEqual([['lance', true]])
    expect(shieldOf(step.state, 'f1')).toBe(2)
    expect(applyBattleAction(createBattle(input([foe('f1', 'ice')])).state, { kind: 'attack', actorId: 'a2', targetId: 'f1', weapon: 'greatsword' }).error).toBe('invalid-skill')
  })

  it('unbroken foes take half damage; a Break doubles it back to full', () => {
    const s = createBattle(input([foe('f1', 'ice', ['greatsword'], ['fire'], 1)])).state
    const before = hits(applyBattleAction(s, { kind: 'attack', actorId: 'a1', targetId: 'f1', weapon: 'lance' }), 'f1')[0]!
    const broken = act(s, { kind: 'attack', actorId: 'a4', targetId: 'f1', weapon: 'greatsword' })
    expect(battleBroken(unitOf(broken, 'f1'))).toBe(true)
    const after = hits(applyBattleAction(broken, { kind: 'attack', actorId: 'a1', targetId: 'f1', weapon: 'lance' }), 'f1')[0]!
    expect(before.kind === 'hit' && after.kind === 'hit' && after.amount / before.amount).toBeCloseTo(1 / BATTLE_UNBROKEN_FACTOR, 0)
    expect(BATTLE_WEAK).toBeGreaterThan(1)
  })

  it('every class acts once a round, and the foes act after the last', () => {
    let s = createBattle(input([foe('f1', 'ice')])).state
    s = act(s, { kind: 'attack', actorId: 'a1', targetId: 'f1' })
    expect(battleActionsLeft(s, 'a1')).toBe(0)
    expect(applyBattleAction(s, { kind: 'attack', actorId: 'a1', targetId: 'f1' }).error).toBe('already-acted')
    for (const id of ['a2', 'a4', 'a5']) s = act(s, { kind: 'guard', actorId: id, targetId: 'a1' })
    expect(s.round).toBe(1)
    s = act(s, { kind: 'attack', actorId: 'a3', targetId: 'f1', weapon: 'katana', pair: { weapon: 'tome-fire' } })
    expect(s.round).toBe(2)
  })

  it('a Spell Blade’s act is an Arms half and a Tome half, each at 0.45', () => {
    const s = createBattle(input([foe('f1', 'dark', ['katana'], ['lightning'], 5)])).state
    expect(applyBattleAction(s, { kind: 'skill', actorId: 'a3', targetId: 'f1', skill: skill('spellblade-greatsword.1') }).error).toBe('invalid-skill')
    expect(applyBattleAction(s, { kind: 'skill', actorId: 'a3', targetId: 'f1', skill: skill('spellblade-greatsword.1'), pair: { weapon: 'katana' } }).error).toBe('invalid-skill')
    const step = applyBattleAction(s, { kind: 'skill', actorId: 'a3', targetId: 'f1', skill: skill('spellblade-greatsword.1'), pair: { skill: skill('spellblade-tome-lightning.1') } })
    expect(step.error).toBeUndefined()
    expect(hits(step, 'f1').map((c) => c.kind === 'hit' && c.element)).toEqual(['greatsword', 'lightning', 'lightning'])
    expect(shieldOf(step.state, 'f1')).toBe(3) // two weak Lightning hits
    expect(unitOf(s, 'a3').mp - unitOf(step.state, 'a3').mp).toBe(Math.round(10 * 0.5) * 2)
    expect(rpgHand({ classId: 'spellblade' }, 14).power).toBe(0.45)
  })

  it('a summon lingers, then acts again at 0.3 when she next summons, and leaves', () => {
    const one = (s: BattleState, action: BattleAction): BattleStep => {
      let step = applyBattleAction(s, action)
      for (const id of ['a1', 'a2', 'a3', 'a4']) step = applyBattleAction(step.state, { kind: 'guard', actorId: id, targetId: 'a5' })
      return step
    }
    const s = createBattle(input([foe('f1', 'dark', ['bow'], ['light'], 9)])).state
    const first = applyBattleAction(s, { kind: 'skill', actorId: 'a5', targetId: 'f1', skill: skill('summoner-tome-fire.1') })
    expect(first.state.summons).toEqual([{ allyId: 'a5', ref: skill('summoner-tome-fire.1'), scale: 0.3 }])
    const round2 = one(s, { kind: 'skill', actorId: 'a5', targetId: 'f1', skill: skill('summoner-tome-fire.1') }).state
    const second = applyBattleAction(round2, { kind: 'skill', actorId: 'a5', targetId: 'f1', skill: skill('summoner-greatsword.1') })
    expect(second.cues.find((c) => c.kind === 'summon')).toMatchObject({ label: rpgNode('summoner-tome-fire.1')!.name })
    expect(hits(second, 'f1').map((c) => c.kind === 'hit' && c.element)).toEqual(['fire', 'greatsword'])
    const [linger, summoned] = hits(second, 'f1').map((c) => (c.kind === 'hit' ? c.amount : 0))
    expect(linger! / summoned!).toBeCloseTo(0.3 / 0.6, 1)
    expect(second.state.summons).toEqual([{ allyId: 'a5', ref: skill('summoner-greatsword.1'), scale: 0.3 }])
  })

  it('a Cleric’s blow debuffs the foe it hits, her spell buffs every ally, and Shatter takes shield points', () => {
    const s = createBattle(input([foe('f1', 'dark', ['bow'], ['light'], 4)])).state
    const blow = act(s, { kind: 'skill', actorId: 'a4', targetId: 'f1', skill: skill('cleric-greatsword.1') })
    expect(unitOf(blow, 'f1').statuses).toContainEqual({ kind: 'armor-break', stacks: 1, turns: 2 })
    const spell = act(s, { kind: 'skill', actorId: 'a4', targetId: 'f1', skill: skill('cleric-tome-fire.1') })
    for (const id of ['a1', 'a2', 'a3', 'a4', 'a5']) expect(unitOf(spell, id).statuses).toContainEqual({ kind: 'brave', stacks: 1, turns: 2 })
    const shatter = act(s, { kind: 'skill', actorId: 'a4', targetId: 'f1', skill: skill('cleric-bow.1') })
    expect(shieldOf(shatter, 'f1')).toBe(2) // a weak Bow hit, then Shatter 1
  })

  it('scales MP by the hand and refuses a skill it cannot pay for', () => {
    const s = createBattle(input([foe('f1', 'ice')], 5)).state
    expect(applyBattleAction(s, { kind: 'skill', actorId: 'a1', targetId: 'f1', skill: skill('brawler-greatsword.1') }).error).toBe('insufficient-mp')
    const full = createBattle(input([foe('f1', 'ice')])).state
    const summoned = act(full, { kind: 'skill', actorId: 'a5', targetId: 'f1', skill: skill('summoner-tome-fire.1') })
    expect(unitOf(full, 'a5').mp - unitOf(summoned, 'a5').mp).toBe(Math.round(10 * 0.7))
  })

  it('a Broken foe loses this round and the next, then raises its shield', () => {
    let s = createBattle(input([foe('f1', 'ice', ['greatsword'], ['fire'], 1, 'sub-boss')])).state
    s = act(s, { kind: 'attack', actorId: 'a1', targetId: 'f1' })
    expect(battleBroken(unitOf(s, 'f1'))).toBe(true)
    const round = (state: BattleState): BattleStep => {
      let step: BattleStep = { state, cues: [], hash: '' }
      for (const id of ['a1', 'a2', 'a3', 'a4', 'a5']) {
        if (battleActionsLeft(step.state, id) <= 0) continue
        const next = applyBattleAction(step.state, { kind: 'guard', actorId: id, targetId: id === 'a1' ? 'a2' : 'a1' })
        step = { ...next, cues: [...step.cues, ...next.cues] }
      }
      return step
    }
    const first = round(s)
    expect(first.cues.some((c) => c.kind === 'skip')).toBe(true)
    const second = round(first.state)
    expect(second.cues.some((c) => c.kind === 'skip')).toBe(true)
    expect(second.cues.some((c) => c.kind === 'recover')).toBe(true)
    expect(shieldOf(second.state, 'f1')).toBe(1)
  })

  it('replays identically from the frozen input and refuses skills she hasn’t equipped', () => {
    const start = createBattle(input([foe('f1', 'ice'), foe('f2', 'dark')]))
    const actions: BattleAction[] = [
      { kind: 'skill', actorId: 'a1', targetId: 'f1', skill: skill('brawler-axe.1') },
      { kind: 'skill', actorId: 'a5', targetId: 'f2', skill: skill('summoner-tome-ice.1') },
    ]
    const a = replayBattle(start.state.input, actions)
    const b = replayBattle(start.state.input, actions)
    expect(a.hash).toBe(b.hash)
    expect(battleStateHash(a.state)).toMatch(/^rpg-battle-v6:/)
    expect(applyBattleAction(start.state, { kind: 'skill', actorId: 'a1', targetId: 'f1', skill: skill('brawler-bow.1') }).error).toBe('invalid-skill')
    expect(applyBattleAction(start.state, { kind: 'skill', actorId: 'a1', targetId: 'f1', skill: skill('brawler-greatsword.2') }).error).toBe('invalid-skill')
    expect(battleWeakness('fire')).toBe('lightning')
  })
})

describe('Limit Break (D311, D86)', () => {
  const ready = (s: BattleState, ...ids: string[]) => { for (const id of ids) unitOf(s, id).limit = BATTLE_LIMIT_MAX; return s }
  const kinds = (step: BattleStep, target: string) => hits(step, target).map((c) => c.kind === 'hit' && c.element)

  it('charges 2 an attack and 4 a skill, the same for every class, and stays full until used', () => {
    expect([battleLimitGain('attack'), battleLimitGain('skill')]).toEqual([2, 4])
    let s = createBattle(input([foe('f1', 'ice', [], ['fire'], 9)])).state
    s = act(s, { kind: 'attack', actorId: 'a1', targetId: 'f1' })
    s = act(s, { kind: 'skill', actorId: 'a2', targetId: 'f1', skill: skill('mage-tome-ice.1') })
    expect([unitOf(s, 'a1').limit, unitOf(s, 'a2').limit]).toEqual([2, 4])
  })

  it('needs a full bar and a fresh turn, costs no MP and empties the bar', () => {
    const s = createBattle(input([foe('f1', 'ice')])).state
    expect(applyBattleAction(s, { kind: 'limit', actorId: 'a2', targetId: 'f1' }).error).toBe('limit-not-ready')
    const step = applyBattleAction(ready(s, 'a2'), { kind: 'limit', actorId: 'a2', targetId: 'f1' })
    expect(step.cues.find((c) => c.kind === 'limit')).toMatchObject({ label: 'Prismatic Nova' })
    expect(kinds(step, 'f1')).toEqual(['fire', 'ice', 'lightning', 'light', 'dark'])
    expect(unitOf(step.state, 'a2')).toMatchObject({ limit: 0, mp: unitOf(s, 'a2').mp })
    expect(battleActionsLeft(step.state, 'a2')).toBe(0)
  })

  it('casts a Brawler’s skill twice, both Spell Blade halves at full, every Cleric status, and a Grand Summon that lingers at twice', () => {
    const base = () => ready(createBattle(input([foe('f1', 'dark', ['bow'], ['light'], 9)])).state, 'a1', 'a3', 'a4', 'a5')
    expect(kinds(applyBattleAction(base(), { kind: 'limit', actorId: 'a1', targetId: 'f1', skill: skill('brawler-katana.1') }), 'f1'))
      .toEqual(['katana', 'katana', 'katana', 'katana'])
    const arts = applyBattleAction(base(), { kind: 'limit', actorId: 'a3', targetId: 'f1', skills: [skill('spellblade-greatsword.1'), skill('spellblade-tome-fire.1')] })
    expect(kinds(arts, 'f1')).toEqual(['greatsword', 'fire'])
    expect(applyBattleAction(base(), { kind: 'limit', actorId: 'a3', targetId: 'f1', skills: [skill('spellblade-tome-fire.1'), skill('spellblade-tome-lightning.1')] }).error).toBe('invalid-skill')
    const patrons = applyBattleAction(base(), { kind: 'limit', actorId: 'a4', targetId: 'f1' })
    expect(kinds(patrons, 'f1')).toEqual(['greatsword', 'axe', 'bow', 'fire', 'light'])
    expect(unitOf(patrons.state, 'f1').statuses.map((x) => x.kind)).toEqual(expect.arrayContaining(['armor-break', 'enfeeble']))
    expect(unitOf(patrons.state, 'a1').statuses.map((x) => x.kind)).toEqual(expect.arrayContaining(['brave', 'faith']))
    const grand = applyBattleAction(base(), { kind: 'limit', actorId: 'a5', targetId: 'f1', skill: skill('summoner-tome-fire.1') })
    expect(grand.cues.find((c) => c.kind === 'limit')).toMatchObject({ label: 'Grand Summon' })
    expect(grand.state.summons).toEqual([{ allyId: 'a5', ref: skill('summoner-tome-fire.1'), scale: 0.6 }])
  })
})

describe('battle engine v7: eight foes, dual elements, twice-acting elites, waves (W3)', () => {
  const v7 = (enemies: BattleEnemy[], waves?: BattleEnemy[][]): BattleInput => ({ version: 7, seed: 1234, allies: party(), enemies, ...(waves ? { waves } : {}) })
  /** Every ready ally attacks the first living foe with her first weapon (a Spell Blade adds a Tome half). */
  const round = (s: BattleState): BattleState => {
    let state = s
    const start = state.round
    while (state.outcome === 'active' && state.round === start) {
      const a = state.units.find((u) => u.side === 'ally' && u.hp > 0 && battleActionsLeft(state, u.id) > 0)
      const target = state.units.find((u) => u.side === 'enemy' && u.hp > 0)
      if (!a || !target) break
      const source = state.input.allies.find((x) => x.id === a.id)!
      const pair = source.classId === 'spellblade' ? { pair: { weapon: source.weapons.find((w) => w.startsWith('tome-')) } } : {}
      state = act(state, { kind: 'attack', actorId: a.id, targetId: target.id, weapon: source.weapons.find((w) => !w.startsWith('tome-')) ?? source.weapons[0], ...pair })
    }
    return state
  }

  it('fields up to eight foes in v7 and five in v6; dual elements, twice and waves are v7 only', () => {
    const eight = Array.from({ length: 8 }, (_, i) => foe(`f${i + 1}`, 'fire'))
    expect(createBattle(v7(eight)).state.units.filter((u) => u.side === 'enemy')).toHaveLength(8)
    expect(() => createBattle(v7([...eight, foe('f9', 'fire')]))).toThrow(/header/)
    expect(() => createBattle(input(eight.slice(0, 6)))).toThrow(/header/)
    const dual = { ...foe('f1', 'fire'), element2: 'dark' as const }
    expect(() => createBattle(v7([dual]))).not.toThrow()
    expect(() => createBattle(input([dual]))).toThrow(/enemy/)
    expect(() => createBattle(v7([{ ...dual, element2: 'fire' }]))).toThrow(/enemy/)
    expect(() => createBattle({ ...input([foe('f1', 'fire')]), waves: [[foe('f2', 'ice')]] })).toThrow(/header/)
    expect(() => createBattle(v7([foe('f1', 'fire')], [[foe('f1', 'ice')]]))).toThrow(/Duplicate/)
    expect(() => createBattle(v7([foe('f1', 'fire')], [[foe('f2', 'ice')], [foe('f3', 'ice')], [foe('f4', 'ice')]]))).toThrow(/header/)
  })

  it('splits a dual foe’s elemental moves between her two elements', () => {
    const f = rpgFoe({ id: 'f1', castId: 'c', element: 'fire', element2: 'dark', role: 'champion', rank: 'boss', level: 10, shield: 6,
      weaknesses: { weapons: ['axe'], elements: ['lightning', 'light'] } })
    const elements = new Set([...f.moves, ...f.phaseTwo!.moves].map((m) => m.element).filter(Boolean))
    expect(elements).toEqual(new Set(['fire', 'dark']))
    expect(f.element2).toBe('dark')
  })

  it('lets a twice-acting foe move twice a round, both after everyone’s first', () => {
    const s = createBattle(v7([{ ...foe('f1', 'fire'), twice: true }, foe('f2', 'ice')])).state
    expect(s.intents.map((i) => i.enemyId).filter((id) => id === 'f1')).toHaveLength(2)
    expect(s.intents.at(-1)!.enemyId).toBe('f1')
    // Same input without the flag: one move each.
    expect(createBattle(v7([foe('f1', 'fire'), foe('f2', 'ice')])).state.intents).toHaveLength(2)
  })

  it('brings the next wave in a fresh round, keeping the party’s HP, MP and Limit charge', () => {
    const weak = (id: string) => ({ ...foe(id, 'ice'), stats: { ...foe(id, 'ice').stats, hp: 1 } })
    let s = createBattle(v7([weak('f1')], [[foe('f2', 'ice'), foe('f3', 'ice')], [foe('f4', 'ice')]])).state
    expect(s.wave).toBe(0)
    const before = s.units.filter((u) => u.side === 'ally').map((u) => ({ id: u.id, mp: u.mp }))
    const step = applyBattleAction(s, { kind: 'attack', actorId: 'a1', targetId: 'f1', weapon: 'greatsword' })
    expect(step.error).toBeUndefined()
    s = step.state
    expect(step.cues.some((c) => c.kind === 'wave' && c.label === 'Wave 2 of 3')).toBe(true)
    expect(s.outcome).toBe('active')
    expect(s.wave).toBe(1)
    expect(s.round).toBe(2)
    expect(s.acted).toEqual([])
    expect(s.units.filter((u) => u.side === 'enemy').map((u) => u.id)).toEqual(['f2', 'f3'])
    expect(s.intents.every((i) => ['f2', 'f3'].includes(i.enemyId))).toBe(true)
    expect(unitOf(s, 'a1').limit).toBe(battleLimitGain('attack'))
    expect(s.units.filter((u) => u.side === 'ally').map((u) => ({ id: u.id, mp: u.mp }))).toEqual(before)
    // Fight on to the end: the last wave's fall is the victory, and a replay lands the same state.
    const actions: BattleAction[] = []
    let state = s
    for (let n = 0; n < 60 && state.outcome === 'active'; n++) {
      const a = state.units.find((u) => u.side === 'ally' && u.hp > 0 && battleActionsLeft(state, u.id) > 0)!
      const t = state.units.find((u) => u.side === 'enemy' && u.hp > 0)!
      const source = state.input.allies.find((x) => x.id === a.id)!
      const action: BattleAction = { kind: 'attack', actorId: a.id, targetId: t.id, weapon: source.weapons.find((w) => !w.startsWith('tome-')) ?? source.weapons[0],
        ...(source.classId === 'spellblade' ? { pair: { weapon: source.weapons.find((w) => w.startsWith('tome-')) } } : {}) }
      actions.push(action)
      state = act(state, action)
    }
    expect(state.outcome).toBe('victory')
    expect(state.wave).toBe(2)
    const replayed = replayBattle(v7([weak('f1')], [[foe('f2', 'ice'), foe('f3', 'ice')], [foe('f4', 'ice')]]),
      [{ kind: 'attack', actorId: 'a1', targetId: 'f1', weapon: 'greatsword' }, ...actions])
    expect(battleStateHash(replayed.state)).toBe(battleStateHash(state))
  })

  it('keeps a v6 fight as it was: version 6 and no wave field, so its hash and replay don’t move', () => {
    const s = round(createBattle(input([foe('f1', 'ice'), foe('f2', 'fire')])).state)
    expect(s.engineVersion).toBe(6)
    expect(s.wave).toBeUndefined()
    expect('wave' in createBattle(input([foe('f1', 'ice')])).state).toBe(false)
  })
})

describe('battle engine v8: Class Ranks, Might, Barrier and Regen (D102, D104)', () => {
  const v8 = (allies: BattleAlly[], enemies: BattleEnemy[]): BattleInput => ({ version: 8, seed: 99, allies, enemies })
  const ranked = (a: BattleAlly, extra: Partial<BattleAlly> = {}): BattleAlly => ({ ...a, classRank: a.level, ...extra })

  it('adds a weapon\'s Might to the hits made with it, and only those', () => {
    const plain = party().map((a) => ranked(a))
    const strong = plain.map((a, i) => (i === 0 ? { ...a, might: { greatsword: 40 } } : a))
    const hit = (allies: BattleAlly[], weapon: RpgWeapon) => {
      const step = applyBattleAction(createBattle(v8(allies, [foe('f1', 'fire', ['greatsword', 'axe'], ['fire'], 9)])).state,
        { kind: 'attack', actorId: 'a1', targetId: 'f1', weapon })
      return hits(step, 'f1').reduce((n, c) => n + (c.kind === 'hit' ? c.amount : 0), 0)
    }
    expect(hit(strong, 'greatsword')).toBeGreaterThan(hit(plain, 'greatsword'))
    expect(hit(strong, 'axe')).toBe(hit(plain, 'axe'))
  })

  it('starts her with her armor\'s Barrier and heals her Regen at each round\'s end', () => {
    const allies = party().map((a, i) => ranked(a, i === 0 ? { barrier: 30, regen: 7 } : {}))
    const start = createBattle(v8(allies, [foe('f1', 'fire')])).state
    expect(unitOf(start, 'a1').barrier).toBe(30)
    const hurt = { ...start, units: start.units.map((u) => (u.id === 'a1' ? { ...u, hp: u.hp - 50 } : u)) }
    let s: BattleState = hurt
    allies.forEach((a, i) => { s = act(s, { kind: 'guard', actorId: a.id, targetId: allies[(i + 1) % allies.length]!.id }) })
    expect(unitOf(s, 'a1').hp).toBeGreaterThan(unitOf(hurt, 'a1').hp - 50)
    expect(s.round).toBe(2)
  })

  it('opens depths by Class Rank, not level: a Lv 50 Uma at Class Rank 9 has no depth-2 skill', () => {
    const a = ranked(party()[0]!, { level: 50, classRank: 9, loadout: [skill('brawler-greatsword.2')] })
    expect(() => createBattle(v8([a, ...party().slice(1).map((x) => ranked(x))], [foe('f1', 'fire')]))).toThrow(/Invalid battle ally/)
    const ok = ranked(party()[0]!, { level: 1, classRank: 10, loadout: [skill('brawler-greatsword.2')] })
    expect(() => createBattle(v8([ok, ...party().slice(1).map((x) => ranked(x))], [foe('f1', 'fire')]))).not.toThrow()
    // v6 and v7 allies never carry the new fields.
    expect(() => createBattle({ ...input([foe('f1', 'fire')]), allies: party().map((x) => ({ ...x, classRank: 4 })) })).toThrow(/Invalid battle ally/)
  })
})

describe('battle engine v9: Heroes and inherited Limit Breaks (D106, D107)', () => {
  const v9 = (allies: BattleAlly[], enemies: BattleEnemy[]): BattleInput => ({ version: 9, seed: 7, allies, enemies })
  const team = (first: Partial<BattleAlly> = {}) => party().map((a, i) => ({ ...a, classRank: a.level, ...(i === 0 ? first : {}) }))
  const ready = (s: BattleState, id = 'a1') => { unitOf(s, id).limit = BATTLE_LIMIT_MAX; return s }
  const tough = () => [foe('f1', 'dark', ['bow'], ['light'], 9), foe('f2', 'dark', ['bow'], ['light'], 9)]
  const dealt = (step: BattleStep) => step.cues.reduce((n, c) => n + (c.kind === 'hit' && c.actorId === 'a1' ? c.amount : 0), 0)

  it('gives a Hero only her seat’s Limit Break, at full strength', () => {
    const s = () => ready(createBattle(v9(team({ hero: 'brawler-1' }), tough())).state)
    const step = applyBattleAction(s(), { kind: 'limit', actorId: 'a1', targetId: 'f1' })
    expect(step.cues.find((c) => c.kind === 'limit')).toEqual({ kind: 'limit', actorId: 'a1', targetId: 'f1', label: 'Arsenal Rush' })
    expect(hits(step, 'f1').map((c) => c.kind === 'hit' && c.element)).toEqual(['greatsword', 'axe', 'lance', 'bow', 'katana'])
    expect(applyBattleAction(s(), { kind: 'limit', actorId: 'a1', targetId: 'f1', hero: 'brawler-1' }).error).toBeUndefined()
    expect(applyBattleAction(s(), { kind: 'limit', actorId: 'a1', targetId: 'f1', hero: 'mage-1' }).error).toBe('invalid-skill')
    expect(applyBattleAction(s(), { kind: 'limit', actorId: 'a1', targetId: 'f1', weapon: 'axe' }).error).toBe('invalid-skill')
    expect(battleLimitPlan({ ...team()[0]!, hero: 'brawler-1' }, {})).toMatchObject({ capacity: 1 })
  })

  it('lets a Learner pick an inherited one at 50% plus 5% a Bond Level, naming its Hero, or keep her own', () => {
    const learner = (bond: number) => team({ inherits: [{ limit: 'brawler-1', bond, from: 'h1' }, { limit: 'mage-2', bond: 0, from: 'h2' }] })
    const cast = (bond: number, hero?: 'brawler-1' | 'cleric-1') =>
      applyBattleAction(ready(createBattle(v9(learner(bond), tough())).state), { kind: 'limit', actorId: 'a1', targetId: 'f1', ...(hero ? { hero } : {}) })
    const hero = applyBattleAction(ready(createBattle(v9(team({ hero: 'brawler-1' }), tough())).state), { kind: 'limit', actorId: 'a1', targetId: 'f1' })
    expect(cast(0, 'brawler-1').cues.find((c) => c.kind === 'limit')).toMatchObject({ label: 'Arsenal Rush', from: 'h1' })
    expect(dealt(cast(0, 'brawler-1')) / dealt(hero)).toBeCloseTo(0.5, 1)
    expect(dealt(cast(4, 'brawler-1')) / dealt(hero)).toBeCloseTo(0.7, 1)
    expect(dealt(cast(10, 'brawler-1'))).toBe(dealt(hero))
    expect(battleLimitPlan(learner(6)[0]!, { hero: 'brawler-1' })).toMatchObject({ capacity: 0.8, from: 'h1' })
    // A Mage's spells from a Brawler: a fused Light-and-Dark hit, magic she has no Tome for.
    expect(battleLimitPlan(learner(0)[0]!, { hero: 'mage-2' })!.casts[0]!.def.hits[0]!.parts.map((p) => p.kind)).toEqual(['light', 'dark'])
    expect(cast(0, 'cleric-1').error).toBe('invalid-skill')
    expect(cast(0).cues.find((c) => c.kind === 'limit')).toMatchObject({ label: 'Twin Strike' })
  })

  it('casts every one of the twenty, statuses included', () => {
    const twenty = ALL_HERO_LIMIT_IDS.filter((id) => isHeroLimitId(id, 9))
    expect(twenty).toHaveLength(20)
    for (const id of twenty) {
      const step = applyBattleAction(ready(createBattle(v9(team({ hero: id }), tough())).state), { kind: 'limit', actorId: 'a1', targetId: 'f1' })
      expect(step.error, id).toBeUndefined()
      expect(dealt(step), id).toBeGreaterThan(0)
    }
    const demons = applyBattleAction(ready(createBattle(v9(team({ hero: 'cleric-2' }), tough())).state), { kind: 'limit', actorId: 'a1', targetId: 'f1' })
    // Hex first, so every Dark claw lands weak.
    expect(demons.cues.filter((c) => c.kind === 'hit' && c.actorId === 'a1').every((c) => c.kind === 'hit' && c.weak)).toBe(true)
    const choir = applyBattleAction(ready(createBattle(v9(team({ hero: 'cleric-1' }), tough())).state), { kind: 'limit', actorId: 'a1', targetId: 'f1' })
    expect(unitOf(choir.state, 'a3').statuses.map((x) => x.kind)).toContain('aegis')
  })

  it('keeps Heroes out of older fights and checks seats, Bonds and Heroes', () => {
    const bad = (first: Partial<BattleAlly>) => () => createBattle(v9(team(first), tough()))
    expect(() => createBattle({ ...v9(team({ hero: 'brawler-1' }), tough()), version: 8 })).toThrow(/Invalid battle ally/)
    expect(bad({ hero: 'brawler-9' as never })).toThrow(/Invalid battle ally/)
    expect(bad({ hero: 'brawler-1', inherits: [{ limit: 'mage-1', bond: 0, from: 'h1' }] })).toThrow(/Invalid battle ally/)
    expect(bad({ inherits: [{ limit: 'mage-1', bond: 11, from: 'h1' }] })).toThrow(/Invalid battle ally/)
    expect(bad({ inherits: [{ limit: 'mage-1', bond: 1, from: 'h1' }, { limit: 'mage-1', bond: 1, from: 'h2' }] })).toThrow(/Invalid battle ally/)
    expect(bad({ inherits: ['mage-1', 'mage-2', 'mage-3'].map((limit) => ({ limit: limit as 'mage-1', bond: 0, from: 'h1' })) })).toThrow(/Invalid battle ally/)
    expect(bad({ inherits: [{ limit: 'mage-1', bond: 3, from: 'h1' }] })).not.toThrow()
  })

  it('lets Auto fire a Hero’s Limit Break, and a Learner’s first Hero’s when she has none of her own', () => {
    const hero = ready(createBattle(v9(team({ hero: 'brawler-2' }), tough())).state)
    expect(autoAction(hero, 'a1')).toMatchObject({ kind: 'limit', hero: 'brawler-2' })
    // A Summoner with no summon equipped has no Limit Break of her own.
    const learner = team().map((a, i) => (i === 4 ? { ...a, loadout: [], inherits: [{ limit: 'mage-4' as const, bond: 2, from: 'h1' }] } : a))
    expect(autoAction(ready(createBattle(v9(learner, tough())).state, 'a5'), 'a5')).toMatchObject({ kind: 'limit', hero: 'mage-4' })
  })

  it('makes each Limit Break worth her class’s own at full strength (v15–v18’s 24; Halls v2’s own power: halls-v19.test.ts)', () => {
    const level = 1.6 // depth 1
    for (const limit of heroLimitIds(18).map((id) => heroLimitFor(id, 18)!)) {
      const total = heroLimitSkills(limit, 10).reduce((n, def) => {
        const factor = def.target === 'all' ? RPG_AOE_SHARE : def.target === 'random' ? RPG_RANDOM_BONUS : 1
        return n + def.hits.reduce((m, h) => m + h.power / factor, 0) + (def.splash ? def.splash.power / RPG_AOE_SHARE : 0)
      }, 0)
      expect(total, limit.id).toBeCloseTo(10, 1)
    }
    expect(battleLimitPlan({ ...team()[0]!, hero: 'mage-3' }, {})!.casts[0]!.def.hits.reduce((n, h) => n + h.power, 0)).toBeCloseTo(HERO_LIMIT_POWER.brawler * level, 2)
  })
})

describe('battle engine v10: Limit Breaks only from the Halls of Heroes (D112)', () => {
  const v10 = (allies: BattleAlly[], enemies: BattleEnemy[]): BattleInput => ({ version: 10, seed: 7, allies, enemies })
  const team = (first: Partial<BattleAlly> = {}) => party().map((a, i) => ({ ...a, classRank: a.level, ...(i === 0 ? first : {}) }))
  const ready = (s: BattleState, id = 'a1') => { unitOf(s, id).limit = BATTLE_LIMIT_MAX; return s }
  const foes = () => [foe('f1', 'dark', ['bow'], ['light'], 9)]

  it('gives an Uma with no Hero seat and no Heroes no Limit Break; class ones still replay in older fights', () => {
    const s = () => ready(createBattle(v10(team(), foes())).state)
    expect(applyBattleAction(s(), { kind: 'limit', actorId: 'a1', targetId: 'f1' }).error).toBe('invalid-skill')
    expect(applyBattleAction(s(), { kind: 'limit', actorId: 'a1', targetId: 'f1', weapon: 'axe' }).error).toBe('invalid-skill')
    expect(battleHasLimit(team()[0]!, 10)).toBe(false)
    expect(battleHasLimit(team()[0]!, 9)).toBe(true)
    const v9 = ready(createBattle({ ...v10(team(), foes()), version: 9 }).state)
    expect(applyBattleAction(v9, { kind: 'limit', actorId: 'a1', targetId: 'f1' }).cues.find((c) => c.kind === 'limit')).toMatchObject({ label: 'Twin Strike' })
  })

  it('keeps a Hero’s own and a Learner’s inherited ones, and Auto fires the strongest Bond', () => {
    const hero = ready(createBattle(v10(team({ hero: 'brawler-4' }), foes())).state)
    expect(applyBattleAction(hero, { kind: 'limit', actorId: 'a1', targetId: 'f1' }).cues.find((c) => c.kind === 'limit')).toMatchObject({ label: 'Earthsplitter' })
    const learner = team({ inherits: [{ limit: 'mage-1', bond: 2, from: 'h1' }, { limit: 'cleric-2', bond: 6, from: 'h2' }] })
    const s = ready(createBattle(v10(learner, foes())).state)
    expect(applyBattleAction(s, { kind: 'limit', actorId: 'a1', targetId: 'f1', hero: 'mage-1' }).error).toBeUndefined()
    expect(applyBattleAction(s, { kind: 'limit', actorId: 'a1', targetId: 'f1', skill: skill('brawler-greatsword.1') }).error).toBe('invalid-skill')
    expect(autoAction(s, 'a1')).toMatchObject({ kind: 'limit', hero: 'cleric-2' })
    // Auto never reaches for a Limit Break she doesn't have.
    expect(autoAction(ready(createBattle(v10(team(), foes())).state), 'a1').kind).not.toBe('limit')
  })
})

describe('battle engine v11: two accessories and their effects (D124)', () => {
  const team = (each: Partial<BattleAlly> = {}, first: Partial<BattleAlly> = {}) =>
    party().map((a, i) => ({ ...a, classRank: a.level, ...each, ...(i === 0 ? first : {}) }))
  const v11 = (allies: BattleAlly[], enemies: BattleEnemy[]): BattleInput => ({ version: 11, seed: 5, allies, enemies })
  /** A foe whose only move hits every ally on one channel. */
  const hitter = (channel: 'physical' | 'magical', power = 100): BattleEnemy => {
    const f = foe('f1', 'fire', ['greatsword'], ['fire'], 9)
    return { ...f, moves: [{ id: 'all', kind: 'damage', channel, element: channel === 'magical' ? 'fire' : null, power, target: 'all', label: 'Hit' }], phaseTwo: undefined }
  }
  /** Everyone guards, so the round ends and the foe acts. */
  const round = (s: BattleState): BattleState => {
    const ids = s.input.allies.map((a) => a.id)
    ids.forEach((id, i) => { s = act(s, { kind: 'guard', actorId: id, targetId: ids[(i + 1) % ids.length]! }) })
    return s
  }
  const hpOf = (s: BattleState, id = 'a1') => unitOf(s, id).hp

  it('shields physical damage with a Barrier and magical with a Veil, each only its own', () => {
    const shielded = team({ barrier: 1000 })
    expect(hpOf(round(createBattle(v11(shielded, [hitter('physical')])).state))).toBe(shielded[0]!.stats.hp)
    expect(hpOf(round(createBattle(v11(shielded, [hitter('magical')])).state))).toBeLessThan(shielded[0]!.stats.hp)
    const veiled = team({ veil: 1000 })
    expect(hpOf(round(createBattle(v11(veiled, [hitter('magical')])).state))).toBe(veiled[0]!.stats.hp)
    expect(unitOf(round(createBattle(v11(veiled, [hitter('magical')])).state), 'a1').veil).toBeLessThan(1000)
    // Before v11 a Barrier took any damage.
    const old = round(createBattle({ ...v11(team({ barrier: 1000 }), [hitter('magical')]), version: 10 }).state)
    expect(hpOf(old)).toBe(team()[0]!.stats.hp)
  })

  it('cuts damage taken with Iron and Ward, and returns a share with Thorn and Mirror', () => {
    const lost = (allies: BattleAlly[], channel: 'physical' | 'magical') => allies[0]!.stats.hp - hpOf(round(createBattle(v11(allies, [hitter(channel)])).state))
    expect(lost(team({ guard: 500 }), 'physical')).toBeLessThan(lost(team(), 'physical'))
    expect(lost(team({ guard: 500 }), 'magical')).toBe(lost(team(), 'magical'))
    expect(lost(team({ resist: 500 }), 'magical')).toBeLessThan(lost(team(), 'magical'))
    const s = round(createBattle(v11(team({}, { thorns: 1000 }), [hitter('physical')])).state)
    const foeHp = unitOf(s, 'f1').hp
    expect(foeHp).toBe(s.input.enemies[0]!.stats.hp - (team()[0]!.stats.hp - hpOf(s)))
    const m = round(createBattle(v11(team({}, { mirror: 1000 }), [hitter('physical')])).state)
    expect(unitOf(m, 'f1').hp).toBe(m.input.enemies[0]!.stats.hp)
  })

  it('heals from physical damage dealt (Vampire), restores MP from magical (Siphon) and each round (Spring)', () => {
    const hurt = (s: BattleState, id: string) => { unitOf(s, id).hp = 10; unitOf(s, id).mp = 0; return s }
    const swing = applyBattleAction(hurt(createBattle(v11(team({}, { lifesteal: 1000 }), [hitter('physical', 1)])).state, 'a1'), { kind: 'attack', actorId: 'a1', targetId: 'f1' })
    const dealt = hits(swing, 'f1').reduce((n, c) => n + (c.kind === 'hit' ? c.amount : 0), 0)
    expect(unitOf(swing.state, 'a1').hp).toBe(10 + dealt)
    const mage = team({}, {})
    mage[1] = { ...mage[1]!, mpSteal: 1000 }
    const spell = applyBattleAction(hurt(createBattle(v11(mage, [hitter('physical', 1)])).state, 'a2'), { kind: 'attack', actorId: 'a2', targetId: 'f1', weapon: 'tome-fire' })
    expect(unitOf(spell.state, 'a2').mp).toBe(hits(spell, 'f1').reduce((n, c) => n + (c.kind === 'hit' ? c.amount : 0), 0))
    const spring = round(hurt(createBattle(v11(team({}, { mpRegen: 7 }), [hitter('physical', 1)])).state, 'a1'))
    expect(unitOf(spring, 'a1').mp).toBe(7)
  })

  it('makes a hit weak through either of her two Orbs', () => {
    const lanceFoe = foe('f1', 'ice', ['bow'], ['light'], 3)
    const attack = (orbs: RpgDamageKind[]) => hits(applyBattleAction(createBattle(v11(team({}, { orbs }), [lanceFoe])).state,
      { kind: 'attack', actorId: 'a1', targetId: 'f1', weapon: 'lance' }), 'f1').map((c) => c.kind === 'hit' && c.weak)
    expect(attack(['axe'])).toEqual([false])
    expect(attack(['axe', 'light'])).toEqual([true])
  })

  it('predicts each shown move’s damage on its targets, as the hit would land before Barriers', () => {
    const s = createBattle(v11(team(), [hitter('physical')])).state
    const predicted = battleIntentDamage(s, s.intents[0]!)
    expect(predicted.map((d) => d.targetId)).toEqual(['a1', 'a2', 'a3', 'a4', 'a5'])
    const after = round(s)
    for (const d of predicted) expect(unitOf(s, d.targetId).hp - unitOf(after, d.targetId).hp).toBe(d.amount)
    expect(battleIntentDamage(s, { ...s.intents[0]!, moveId: 'nope' })).toEqual([])
  })

  it('takes the new fields only from v11, and Orbs as a list there', () => {
    expect(() => createBattle({ ...v11(team({ veil: 5 }), [hitter('physical')]), version: 10 })).toThrow(/Invalid battle ally/)
    expect(() => createBattle({ ...v11(team({ orbs: ['fire'] }), [hitter('physical')]), version: 10 })).toThrow(/Invalid battle ally/)
    expect(() => createBattle(v11(team({ orb: 'fire' }), [hitter('physical')]))).toThrow(/Invalid battle ally/)
    expect(() => createBattle(v11(team({ orbs: ['fire', 'fire'] }), [hitter('physical')]))).toThrow(/Invalid battle ally/)
    expect(() => createBattle(v11(team({ thorns: 1001 }), [hitter('physical')]))).toThrow(/Invalid battle ally/)
    expect(() => createBattle(v11(team({ orbs: ['fire', 'katana'], lifesteal: 50, mpRegen: 3 }), [hitter('physical')]))).not.toThrow()
  })
})

describe('battle engine v12: the combat balance rework (D141)', () => {
  /** A Lv 40 party (depths 1–5 open, sides to depth 4) with loadouts that reach every new support. */
  const lv = 40
  const p = (id: string, classId: RpgClass, weapons: RpgWeapon[], sides: string[] = []) => profile(id, classId, weapons, sides, lv)
  const crew = (loadouts: Partial<Record<string, string[]>> = {}): BattleAlly[] => [
    ally(p('a1', 'brawler', ARMS), loadouts.a1 ?? ['brawler-greatsword.1']),
    ally(p('a2', 'mage', TOMES), loadouts.a2 ?? ['mage-tome-fire.1']),
    ally(p('a3', 'spellblade', ['greatsword', 'lance', 'katana', 'tome-fire', 'tome-lightning']), loadouts.a3 ?? ['spellblade-greatsword.1']),
    ally(p('a4', 'cleric', ['greatsword', 'axe', 'bow', 'tome-fire', 'tome-light'], ['cleric-tome-light.3b']),
      loadouts.a4 ?? ['cleric-greatsword.1', 'cleric-tome-fire.1', 'cleric-tome-light.3b']),
    ally(p('a5', 'summoner', ['tome-light', 'tome-ice', 'tome-dark', 'greatsword', 'lance']),
      loadouts.a5 ?? ['summoner-tome-light.1', 'summoner-tome-ice.1', 'summoner-tome-dark.1', 'summoner-greatsword.1', 'summoner-lance.4']),
  ].map((a) => ({ ...a, classRank: lv }))
  /** A foe with one move (or a kit), weak to the Greatsword only, a shield of `shield`. */
  const brute = (id: string, moves: BattleEnemy['moves'], shield = 9, extra: Partial<BattleEnemy> = {}): BattleEnemy => {
    const base = rpgFoe({ id, castId: `cast-${id}`, element: 'fire', role: 'striker', rank: 'regular', level: lv, shield, weaknesses: { weapons: ['greatsword'], elements: [] } })
    return { ...base, moves, phaseTwo: undefined, ...extra }
  }
  const strike = (power = 100, target: BattleEnemy['moves'][number]['target'] = 'front'): BattleEnemy['moves'] =>
    [{ id: 'hit', kind: 'damage', channel: 'physical', element: null, power, target, label: 'Hit' }]
  const v12 = (enemies: BattleEnemy[], allies = crew(), waves?: BattleEnemy[][]): BattleInput =>
    ({ version: 12, seed: 77, allies, enemies, ...(waves ? { waves } : {}) })
  /** Everyone left this round guards the last Uma standing (she guards the one before), so the round ends and the foes
   * act, and the front Uma is never covered. */
  const endRound = (s: BattleState): BattleState => {
    const standing = s.input.allies.filter((a) => unitOf(s, a.id).hp > 0)
    const last = standing.at(-1)!, before = standing.at(-2)!
    for (const a of standing) {
      if (battleActionsLeft(s, a.id) <= 0) continue
      s = act(s, { kind: 'guard', actorId: a.id, targetId: a.id === last.id ? before.id : last.id })
    }
    return s
  }
  const cuesOf = (step: BattleStep, kind: BattleStep['cues'][number]['kind']) => step.cues.filter((c) => c.kind === kind)

  it('hits for offense² ÷ (offense + defense), Might added to offense on the weapon’s own hits (v13; a percent in v12)', () => {
    const allies = crew()
    const mightier = allies.map((a) => (a.id === 'a1' ? { ...a, might: { greatsword: 60 } } : a))
    const hit = (s: BattleState, kind: 'greatsword' | 'axe') => battleDamage(s, unitOf(s, 'a1'), unitOf(s, 'f1'), 'physical', 1, kind).amount
    const plain = createBattle(v12([brute('f1', strike())], allies)).state
    const atk = allies[0]!.stats.atk, def = plain.input.enemies[0]!.stats.pdef
    const ratio = (o: number) => (o * o) / (o + def) * BATTLE_WEAK * BATTLE_UNBROKEN_FACTOR
    expect(hit(plain, 'greatsword')).toBe(Math.round(ratio(atk)))
    // v13 (D142): Might is offense.
    const flat = createBattle({ ...v12([brute('f1', strike())], mightier), version: 13 }).state
    expect(hit(flat, 'greatsword')).toBe(Math.round(ratio(atk + 60)))
    expect(hit(flat, 'axe')).toBe(hit(plain, 'axe'))
    // v12 (D141) took it as a percent on the hit; its fights replay so.
    const percent = createBattle(v12([brute('f1', strike())], mightier)).state
    expect(hit(percent, 'greatsword') / hit(plain, 'greatsword')).toBeCloseTo(1.6, 1)
  })

  it('lets a Cleric’s spell mend the most hurt and cleanse, and her blow shield the Uma the moves threaten', () => {
    let s = createBattle(v12([brute('f1', strike(100, 'lowest-hp'))])).state
    unitOf(s, 'a2').hp = Math.round(s.input.allies[1]!.stats.hp / 2)
    unitOf(s, 'a3').statuses = [{ kind: 'burn', stacks: 1, turns: 2 }]
    const spell = applyBattleAction(s, { kind: 'skill', actorId: 'a4', targetId: 'f1', skill: skill('cleric-tome-fire.1') })
    const heal = cuesOf(spell, 'heal')[0]!
    const cleric = s.input.allies[3]!
    expect(heal).toMatchObject({ targetId: 'a2', amount: Math.round(s.input.allies[1]!.stats.hp * 0.14 * (1 + cleric.stats.dexterity / 300)) })
    expect(unitOf(spell.state, 'a3').statuses.map((x) => x.kind)).toEqual(['brave'])
    // The lowest-HP Uma is the one the foe aims at: the Cleric's blow shields her, until the round's end.
    s = createBattle(v12([brute('f1', strike(100, 'lowest-hp'))])).state
    unitOf(s, 'a2').hp = 10
    s = createBattle({ ...s.input }).state
    const before = createBattle(v12([brute('f1', strike(100, 'lowest-hp'))])).state
    unitOf(before, 'a2').hp = 10
    before.intents = [{ enemyId: 'f1', moveId: 'hit', targetId: 'a2' }]
    const blow = applyBattleAction(before, { kind: 'skill', actorId: 'a4', targetId: 'f1', skill: skill('cleric-greatsword.1') })
    expect(cuesOf(blow, 'cover')[0]).toMatchObject({ targetId: 'a2' })
    expect(unitOf(endRound(blow.state), 'a2').cover ?? 0).toBe(0)
    void s
  })

  it('makes a Barrier absorb any damage first, for the round it was raised in', () => {
    const s = createBattle(v12([brute('f1', strike(100, 'all'))])).state
    unitOf(s, 'a1').cover = 100000
    const after = endRound(s)
    expect(unitOf(after, 'a1').hp).toBe(s.input.allies[0]!.stats.hp)
    expect(unitOf(after, 'a2').hp).toBeLessThan(s.input.allies[1]!.stats.hp)
    expect(unitOf(after, 'a1').cover).toBe(0)
  })

  it('gives back a Rally when the foe who struck is Broken before she moves again', () => {
    let s = createBattle(v12([brute('f1', strike(100, 'front'), 1)])).state
    s = endRound(s)
    const hurt = unitOf(s, 'a1')
    expect(hurt.rally).toMatchObject({ from: 'f1' })
    const owed = hurt.rally!.amount
    const broke = applyBattleAction(s, { kind: 'attack', actorId: 'a1', targetId: 'f1', weapon: 'greatsword' })
    expect(cuesOf(broke, 'break')).toHaveLength(1)
    expect(cuesOf(broke, 'heal').find((c) => c.label === 'Rally')).toMatchObject({ targetId: 'a1', amount: owed })
    // Not Broken in time: her next move takes the Rally away.
    const late = endRound(createBattle(v12([brute('f1', [{ ...strike()[0]!, power: 1 }, { id: 'rally', kind: 'buff', channel: 'physical', element: null,
      power: 0, target: 'self', label: 'Rally', status: 'power-up' }], 9)])).state)
    const later = endRound(late)
    const moved = later.round > late.round
    expect(moved).toBe(true)
    // Whatever she did next, the Rally from her earlier hit is gone (a new hit may leave a new one).
    expect(unitOf(later, 'a1').rally === undefined || unitOf(later, 'a1').rally !== unitOf(late, 'a1').rally).toBe(true)
  })

  it('announces a charged move with locks a round early; its locks weaken it and breaking all cancels it', () => {
    const nuke: BattleEnemy['moves'] = [{ id: 'nuke', kind: 'damage', channel: 'physical', element: null, power: 200, target: 'all', label: 'Nuke', charge: 2 }]
    const start = createBattle(v12([brute('f1', nuke)]))
    expect(start.cues.find((c) => c.kind === 'intent')).toMatchObject({ label: 'Charging: Nuke' })
    expect(unitOf(start.state, 'f1').charging).toMatchObject({ moveId: 'nuke', locks: ['greatsword', 'greatsword'], total: 2, round: 1 })
    expect(battleIntentDamage(start.state, start.state.intents[0]!)).toEqual([])
    // Round 1 gathers; round 2 lands at full strength with no lock broken.
    const r2 = endRound(start.state)
    expect(unitOf(r2, 'a2').hp).toBe(r2.input.allies[1]!.stats.hp)
    const full = r2.input.allies[1]!.stats.hp - unitOf(endRound(r2), 'a2').hp
    expect(full).toBeGreaterThan(0)
    // One lock broken: half its power.
    const one = act(r2, { kind: 'attack', actorId: 'a1', targetId: 'f1', weapon: 'greatsword' })
    expect(unitOf(one, 'f1').charging!.locks).toEqual(['greatsword'])
    const half = one.input.allies[1]!.stats.hp - unitOf(endRound(one), 'a2').hp
    expect(half).toBeLessThan(full * 0.7)
    // Both broken: cancelled, and nothing lands.
    const both = applyBattleAction(one, { kind: 'attack', actorId: 'a3', targetId: 'f1', weapon: 'greatsword', pair: { weapon: 'tome-fire' } })
    expect(cuesOf(both, 'cancel')).toHaveLength(1)
    expect(unitOf(endRound(both.state), 'a2').hp).toBe(both.state.input.allies[1]!.stats.hp)
    // Older engines refuse a charged move.
    expect(() => createBattle({ ...v12([brute('f1', nuke)]), version: 11 })).toThrow(/Invalid battle enemy/)
  })

  it('makes a Break strip her buffs and cancel her charge, and Steels her until she moves', () => {
    let s = createBattle(v12([brute('f1', strike(), 1)])).state
    unitOf(s, 'f1').statuses = [{ kind: 'power-up', stacks: 1, turns: 2 }, { kind: 'ward', stacks: 1, turns: 2 }]
    s = act(s, { kind: 'attack', actorId: 'a1', targetId: 'f1', weapon: 'greatsword' })
    expect(unitOf(s, 'f1').statuses).toEqual([])
    s = endRound(s) // round 1 ends; round 2 she is still Broken
    s = endRound(s) // round 2 ends: she recovers, Steeled
    expect(unitOf(s, 'f1')).toMatchObject({ brokenAt: 0, steeled: true, shield: 1 })
    s = act(s, { kind: 'attack', actorId: 'a1', targetId: 'f1', weapon: 'greatsword' })
    expect(unitOf(s, 'f1').shield).toBe(1)
    s = endRound(s) // she moves, and her Steel ends
    expect(unitOf(s, 'f1').steeled).toBeUndefined()
    expect(unitOf(act(s, { kind: 'attack', actorId: 'a1', targetId: 'f1', weapon: 'greatsword' }), 'f1').shield).toBe(0)
  })

  it('gives every Uma a breather between waves', () => {
    const s = createBattle(v12([brute('f1', strike(), 9, { stats: { ...brute('f1', strike()).stats, hp: 1 } })], crew(), [[brute('f2', strike())]])).state
    unitOf(s, 'a2').hp = 10
    const next = applyBattleAction(s, { kind: 'attack', actorId: 'a1', targetId: 'f1', weapon: 'greatsword' })
    expect(next.cues.find((c) => c.kind === 'heal' && c.targetId === 'a2')).toMatchObject({ label: 'Breather', amount: Math.round(s.input.allies[1]!.stats.hp * 0.1) })
  })

  it('lets a Summoner’s summons mend, shield, drain, bless and raise the fallen', () => {
    const s = createBattle(v12([brute('f1', strike())])).state
    for (const id of ['a1', 'a2', 'a3']) unitOf(s, id).hp = 20
    const light = applyBattleAction(s, { kind: 'skill', actorId: 'a5', targetId: 'f1', skill: skill('summoner-tome-light.1') })
    expect(cuesOf(light, 'heal').map((c) => (c.kind === 'heal' ? c.targetId : ''))).toEqual(['a1', 'a2', 'a3'])
    const ice = applyBattleAction(s, { kind: 'skill', actorId: 'a5', targetId: 'f1', skill: skill('summoner-tome-ice.1') })
    expect(cuesOf(ice, 'cover')).toHaveLength(5)
    const dark = applyBattleAction(s, { kind: 'skill', actorId: 'a5', targetId: 'f1', skill: skill('summoner-tome-dark.1') })
    const dealt = hits(dark, 'f1').reduce((n, c) => n + (c.kind === 'hit' ? c.amount : 0), 0)
    expect(cuesOf(dark, 'heal')[0]).toMatchObject({ label: 'Drain', amount: Math.round(dealt * 0.3) })
    const knight = act(s, { kind: 'skill', actorId: 'a5', targetId: 'f1', skill: skill('summoner-greatsword.1') })
    expect(unitOf(knight, 'a1').statuses).toContainEqual({ kind: 'aegis', stacks: 1, turns: 2 })
    unitOf(s, 'a2').hp = 0
    const valkyrie = applyBattleAction(s, { kind: 'skill', actorId: 'a5', targetId: 'f1', skill: skill('summoner-lance.4') })
    expect(cuesOf(valkyrie, 'heal').find((c) => c.label === 'Revived')).toMatchObject({ targetId: 'a2' })
    expect(unitOf(valkyrie.state, 'a2')).toMatchObject({ revived: true })
    // A lingering Light summon mends again at the round's end (against a foe that only buffs).
    const calm = createBattle(v12([brute('f1', [{ id: 'rally', kind: 'buff', channel: 'physical', element: null, power: 0, target: 'self', label: 'Rally', status: 'power-up' }])])).state
    unitOf(calm, 'a1').hp = 20
    const summoned = act(calm, { kind: 'skill', actorId: 'a5', targetId: 'f1', skill: skill('summoner-tome-light.1') })
    expect(unitOf(endRound(summoned), 'a1').hp).toBeGreaterThan(unitOf(summoned, 'a1').hp)
  })

  it('lets Rebirth raise the first fallen Uma once a fight', () => {
    const s = createBattle(v12([brute('f1', strike())])).state
    unitOf(s, 'a1').hp = 0
    const rise = applyBattleAction(s, { kind: 'skill', actorId: 'a4', targetId: 'f1', skill: skill('cleric-tome-light.3b') })
    expect(unitOf(rise.state, 'a1').hp).toBeGreaterThan(0)
    unitOf(rise.state, 'a1').hp = 0
    const again = applyBattleAction(endRound(rise.state), { kind: 'skill', actorId: 'a4', targetId: 'f1', skill: skill('cleric-tome-light.3b') })
    expect(unitOf(again.state, 'a1').hp).toBe(0)
  })

  it('leaves older fights as they were: a Cleric’s spell neither mends nor cleanses before v12', () => {
    const s = createBattle({ ...v12([brute('f1', strike())]), version: 11 }).state
    unitOf(s, 'a2').hp = 10
    const spell = applyBattleAction(s, { kind: 'skill', actorId: 'a4', targetId: 'f1', skill: skill('cleric-tome-fire.1') })
    expect(cuesOf(spell, 'heal')).toEqual([])
    expect(unitOf(spell.state, 'a2').hp).toBe(10)
  })

  it('lets Auto mend a badly hurt Uma', () => {
    const buff: BattleEnemy['moves'] = [{ id: 'rally', kind: 'buff', channel: 'physical', element: null, power: 0, target: 'self', label: 'Rally', status: 'power-up' }]
    const s = createBattle(v12([brute('f1', buff)], crew({ a4: ['cleric-greatsword.1', 'cleric-tome-fire.1'] }))).state
    unitOf(s, 'a1').hp = 5
    const action = autoAction(s, 'a4')
    expect(action).toMatchObject({ kind: 'skill', skill: { id: 'cleric-tome-fire.1' } })
  })
})

describe('battle engine v14: the Rift’s ward, a third act and mixed locks (D169)', () => {
  const team = (allies = party()): BattleAlly[] => allies.map((a) => ({ ...a, classRank: a.level }))
  const v14 = (enemies: BattleEnemy[], allies = team(), seed = 4242): BattleInput => ({ version: 14, seed, allies, enemies })
  /** A foe weak to the Greatsword and Fire, with a deep shield, and any Rift trait. */
  const rift = (extra: Partial<BattleEnemy> = {}): BattleEnemy => ({ ...foe('f1', 'ice', ['greatsword'], ['fire'], 9), ...extra })
  const first = (step: BattleStep, target = 'f1') => hits(step, target)[0] as Extract<BattleCue, { kind: 'hit' }>
  /** Everyone guards, so the round ends and the foes act. */
  const endRound = (s: BattleState): BattleState => {
    const ids = s.input.allies.map((a) => a.id)
    ids.forEach((id, i) => { if (battleActionsLeft(s, id) > 0) s = act(s, { kind: 'guard', actorId: id, targetId: ids[(i + 1) % ids.length]! }) })
    return s
  }

  it('wards a channel: an ally’s hit of it deals half again, Broken or not, pierce or not; the other channel and foes’ hits are untouched', () => {
    // Strong hits on a deep pool of HP, so rounding stays small beside the amounts.
    const strong = (allies: BattleAlly[]) => allies.map((a) => ({ ...a, stats: { ...a.stats, atk: 400, matk: 400 } }))
    const start = (ward?: BattleEnemy['ward'], allies = team()) => {
      const f = rift(ward ? { ward } : {})
      return createBattle(v14([{ ...f, stats: { ...f.stats, hp: 100_000 } }], strong(allies))).state
    }
    const spell = (s: BattleState) => applyBattleAction(s, { kind: 'attack', actorId: 'a2', targetId: 'f1', weapon: 'tome-ice' })
    const halved = (warded: number, plain: number) => expect(Math.abs(warded - plain * BATTLE_WARD_FACTOR)).toBeLessThanOrEqual(1)
    // Unbroken: a magical hit on a magical ward deals half (a quarter of a Broken hit, with the unbroken halving).
    halved(first(spell(start('magical'))).amount, first(spell(start())).amount)
    expect(first(spell(start('magical'))).label).toBe('Warded')
    expect(first(spell(start())).label).toBeUndefined()
    // Broken: still half.
    const broken = (ward?: BattleEnemy['ward']) => { const s = start(ward); unitOf(s, 'f1').brokenAt = 1; unitOf(s, 'f1').shield = 0; return s }
    halved(first(spell(broken('magical'))).amount, first(spell(broken())).amount)
    expect(first(spell(broken())).amount).toBeGreaterThan(first(spell(start())).amount)
    // The other channel: a physical hit on a magical ward is unchanged, and on a physical ward it is halved.
    const swing = (s: BattleState) => first(applyBattleAction(s, { kind: 'attack', actorId: 'a1', targetId: 'f1', weapon: 'lance' }))
    expect(swing(start('magical'))).toEqual(swing(start()))
    halved(swing(start('physical')).amount, swing(start()).amount)
    // A pierce skill skips the unbroken halving, not the ward.
    const mage = team(party().map((a) => (a.id === 'a2' ? ally(profile('a2', 'mage', TOMES, ['mage-tome-dark.1a'], 5), ['mage-tome-dark.1a']) : a)))
    const pierce = (ward?: BattleEnemy['ward']) =>
      first(applyBattleAction(start(ward, mage), { kind: 'skill', actorId: 'a2', targetId: 'f1', skill: skill('mage-tome-dark.1a') }))
    expect(pierce().amount).toBeGreaterThan(first(spell(start())).amount)
    halved(pierce('magical').amount, pierce().amount)
    expect(pierce('magical').label).toBe('Warded')
    // A foe's hit on an Uma is never warded.
    const foeHit = (state: BattleState) => battleDamage(state, unitOf(state, 'f1'), unitOf(state, 'a2'), 'magical', 1, 'ice')
    expect(foeHit(start('magical'))).toEqual(foeHit(start()))
    expect(foeHit(start('magical')).warded).toBe(false)
  })

  it('takes the traits only from v14, a ward only as a channel, and never twice with thrice', () => {
    const v13 = (e: BattleEnemy): BattleInput => ({ ...v14([e]), version: 13 })
    expect(() => createBattle(v13(rift({ ward: 'magical' })))).toThrow(/Invalid battle enemy/)
    expect(() => createBattle(v13(rift({ thrice: true })))).toThrow(/Invalid battle enemy/)
    expect(() => createBattle(v13(rift({ mixedLocks: true })))).toThrow(/Invalid battle enemy/)
    expect(() => createBattle(v14([rift({ ward: 'fire' as never })]))).toThrow(/Invalid battle enemy/)
    expect(() => createBattle(v14([rift({ thrice: 1 as never })]))).toThrow(/Invalid battle enemy/)
    expect(() => createBattle(v14([rift({ twice: true, thrice: true })]))).toThrow(/Invalid battle enemy/)
    expect(() => createBattle(v14([rift({ ward: 'physical', thrice: true, mixedLocks: true })]))).not.toThrow()
    expect(() => createBattle(v13(rift()))).not.toThrow()
  })

  it('lets a thrice-acting foe move three times a round, her third after every second, never starting a charge after her first', () => {
    const s = createBattle(v14([rift({ thrice: true }), { ...foe('f2', 'fire'), twice: true }, foe('f3', 'dark')])).state
    const order = s.intents.map((i) => i.enemyId)
    expect(order.filter((id) => id === 'f1')).toHaveLength(3)
    expect(order).toHaveLength(6)
    // Everyone's first, then the seconds (hers among them), then her third.
    expect(new Set(order.slice(0, 3))).toEqual(new Set(['f1', 'f2', 'f3']))
    expect(new Set(order.slice(3, 5))).toEqual(new Set(['f1', 'f2']))
    expect(order[5]).toBe('f1')
    // Her second and third moves never start a charge, over many rounds and seeds.
    const moves: BattleEnemy['moves'] = [
      { id: 'nuke', kind: 'damage', channel: 'physical', element: null, power: 20, target: 'all', label: 'Nuke', charge: 2 },
      { id: 'hit', kind: 'damage', channel: 'physical', element: null, power: 5, target: 'front', label: 'Hit' },
    ]
    let charged = 0
    for (let seed = 1; seed <= 12; seed++) {
      let state = createBattle(v14([rift({ thrice: true, moves, phaseTwo: undefined })], team(), seed)).state
      for (let r = 0; r < 4 && state.outcome === 'active'; r++) {
        const mine = state.intents.filter((i) => i.enemyId === 'f1')
        expect(mine).toHaveLength(3)
        expect(mine.slice(1).every((i) => i.moveId !== 'nuke')).toBe(true)
        if (unitOf(state, 'f1').charging?.round === state.round) charged++
        state = endRound(state)
      }
    }
    expect(charged).toBeGreaterThan(0)
  })

  it('alternates a mixed lock set, an Arms kind first; weak to one channel, she draws as before', () => {
    const nuke = (charge: number): BattleEnemy['moves'] =>
      [{ id: 'nuke', kind: 'damage', channel: 'physical', element: null, power: 20, target: 'all', label: 'Nuke', charge }]
    const locks = (e: BattleEnemy, version: 13 | 14 = 14) => unitOf(createBattle({ ...v14([e]), version }).state, 'f1').charging?.locks
    const mixed = rift({ weaknesses: { weapons: ['axe'], elements: ['fire'] }, moves: nuke(3), phaseTwo: undefined })
    expect(locks({ ...mixed, mixedLocks: true })).toEqual(['axe', 'fire', 'axe'])
    // Without the trait, the draw is v13's.
    const wide = rift({ weaknesses: { weapons: ['axe', 'bow', 'katana'], elements: ['fire', 'ice'] }, moves: nuke(4), phaseTwo: undefined })
    expect(locks(wide)).toEqual(locks(wide, 13))
    const arms = (k: string) => (['axe', 'bow', 'katana'] as string[]).includes(k)
    expect(locks({ ...wide, mixedLocks: true })!.map(arms)).toEqual([true, false, true, false])
    // Weapons only: the same locks with or without the trait.
    const physical = rift({ weaknesses: { weapons: ['axe', 'bow'], elements: [] }, moves: nuke(4), phaseTwo: undefined })
    expect(locks({ ...physical, mixedLocks: true })).toEqual(locks(physical, 13))
  })

  it('lets Auto prefer the unwarded channel, and still act with only the warded one', () => {
    // A Cleric with no skills equipped: her five Attacks score the same on a foe weak to none of them.
    const allies = team(party().map((a) => (a.id === 'a4' ? { ...a, loadout: [] } : a)))
    const plain = rift({ weaknesses: { weapons: ['katana'], elements: ['ice'] } })
    const pick = (ward?: BattleEnemy['ward']) => autoAction(createBattle(v14([{ ...plain, ...(ward ? { ward } : {}) }], allies)).state, 'a4')
    expect(pick()).toMatchObject({ kind: 'attack', weapon: 'greatsword' })
    expect(pick('physical')).toMatchObject({ kind: 'attack', weapon: 'tome-fire' })
    expect(pick('magical')).toMatchObject({ kind: 'attack', weapon: 'greatsword' })
    // A Mage has only magic: on a magical ward she still acts.
    expect(autoAction(createBattle(v14([{ ...plain, ward: 'magical' }], allies)).state, 'a2').kind).not.toBe('guard')
  })

  it('plays a campaign stage on v14 exactly as on v13, on every continent', () => {
    const cast = Array.from({ length: 30 }, (_, i) => ({ id: `c${i}`, name: `Rival ${i}` }))
    const play = (input: BattleInput) => {
      let step = createBattle(input)
      const cues = [...step.cues]
      for (let n = 0; n < 800 && step.state.outcome === 'active'; n++) {
        const actor = step.state.units.find((u) => u.side === 'ally' && u.hp > 0 && battleActionsLeft(step.state, u.id) > 0)
        if (!actor) break
        step = applyBattleAction(step.state, autoAction(step.state, actor.id))
        expect(step.error).toBeUndefined()
        cues.push(...step.cues)
      }
      return { cues, units: step.state.units, outcome: step.state.outcome, round: step.state.round }
    }
    for (let order = 1; order <= 5; order++) {
      // uma-quest (Q8, D13): this input is frozen from uma-rpg's world (frozen-world.fixture.ts).
      const input = frozenV14Stage(order)
      expect(input.version).toBe(14)
      const now = play(input)
      expect(now).toEqual(play({ ...input, version: 13 }))
      expect(now.cues.some((c) => c.kind === 'hit' && c.label === 'Warded')).toBe(false)
    }
  })
})
