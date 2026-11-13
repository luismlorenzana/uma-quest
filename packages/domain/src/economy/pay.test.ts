import { describe, expect, it } from 'vitest'
import { DUNGEONS } from '../dungeon/dungeons'
import { newSave } from '../save/save'
import { forestFight } from '../slice/foes'
import { sliceParty } from '../slice/party'
import { sweepFight, sweeps } from '../slice/sweep'
import { autoAction } from '../rpg/battle/auto'
import { applyBattleAction, battleActionsLeft, createBattle } from '../rpg/battle/engine'
import { fightCarry } from '../rpg/battle/field'
import { addMaterials, bandOf, bossDrop, chestFind, chestGold, clearDungeon, dropWords, fightGold, firstClearGold, goldUnit, MATERIAL_MAX } from './pay'

const forest = DUNGEONS['warrior-1a']!

describe('gold (Q26, SP47, SP48)', () => {
  it('pays g = 8 + 2 × the foes’ level for a random fight, 5g a mini-boss, 10g a boss, 2.5g a chest', () => {
    expect([1, 5, 10].map(goldUnit)).toEqual([10, 18, 28])
    expect([1, 5, 10].map((l) => fightGold('random', l))).toEqual([10, 18, 28])
    expect([1, 5, 10].map((l) => fightGold('miniboss', l))).toEqual([50, 90, 140])
    expect([1, 5, 10].map((l) => fightGold('boss', l))).toEqual([100, 180, 280])
    expect([1, 5, 10].map(chestGold)).toEqual([25, 45, 70])
    expect(firstClearGold(5)).toBe(180)
  })
  it('matches part 4’s band-1 first run on paper at Lv 5: 68.5g (SP49)', () => {
    const g = goldUnit(5)
    const total = 16 * fightGold('random', 5) + fightGold('miniboss', 5) + fightGold('boss', 5) + 11 * chestGold(5) + firstClearGold(5)
    expect(total).toBe(68.5 * g)
  })
})

describe('materials (Q26, SP52)', () => {
  it('drop 3 of the dungeon’s kind, the mini-boss at 2b − 1 and the boss at 2b, doubled before the first clear', () => {
    expect(bossDrop('miniboss', forest, true)).toEqual({ id: 'greatsword.1', count: 3 })
    expect(bossDrop('boss', forest, true)).toEqual({ id: 'greatsword.2', count: 3 })
    expect(bossDrop('boss', forest, false)).toEqual({ id: 'greatsword.2', count: 6 })
    expect(bossDrop('boss', { kind: 'lance', level: 15 }, true)).toEqual({ id: 'lance.4', count: 3 })
    expect(bandOf(10)).toBe(1)
    expect(bandOf(11)).toBe(2)
  })
  it('put one material in half the chests, the same ones every time, the grade by floor', () => {
    let with_ = 0
    for (let n = 0; n < 400; n++) {
      const id = `${1 + (n % 5)}.${n % 6}`
      const a = chestFind(1000 + n, id, 1, 1), b = chestFind(1000 + n, id, 1, 1)
      expect(a).toEqual(b)
      if (a.material) {
        with_++
        expect(a.material.id).toMatch(Number(id.split('.')[0]) <= 3 ? /\.1$/ : /\.2$/)
      }
    }
    expect(with_ / 400).toBeGreaterThan(0.4)
    expect(with_ / 400).toBeLessThan(0.6)
  })
  it('cap each material at 999 and name drops plainly', () => {
    expect(addMaterials({ 'axe.1': 998 }, [{ id: 'axe.1', count: 6 }, { id: 'bow.2', count: 1 }])).toEqual({ 'axe.1': MATERIAL_MAX, 'bow.2': 1 })
    expect(dropWords({ id: 'tome-fire.1', count: 3 })).toBe('3 fire tome G1')
  })
})

describe('clears and claims (Q26, SP39, SP40)', () => {
  const members = [106801, 106701, 112901, 111501, 113401]
  it('clear once, claim for the first party only, and register and path each member once', () => {
    const save = newSave('u', '2026-11-12T00:00:00.000Z')
    const one = clearDungeon(save, 'p1', 'warrior-1a', members)
    expect([one.firstClear, one.claimed]).toEqual([true, true])
    expect(one.save.parties[0]!.cleared).toEqual(['warrior-1a'])
    expect(one.save.dungeons['warrior-1a']).toMatchObject({ claimedBy: 'p1', register: members })
    expect(one.save.travelers['106801']!.path).toEqual(['warrior-1a'])
    const two = clearDungeon(one.save, 'p1', 'warrior-1a', members)
    expect([two.firstClear, two.claimed]).toEqual([false, false])
    expect(two.save.dungeons['warrior-1a']!.register).toEqual(members)
    expect(two.save.travelers['106801']!.path).toEqual(['warrior-1a'])
    const other = { ...two.save, parties: [...two.save.parties, { ...two.save.parties[0]!, id: 'p2', cleared: [] }] }
    const three = clearDungeon(other, 'p2', 'warrior-1a', members)
    expect([three.firstClear, three.claimed]).toEqual([true, false])
    expect(three.save.dungeons['warrior-1a']!.claimedBy).toBe('p1')
  })
})

describe('Sweeps (Q26, SP41)', () => {
  it('sweep only a cleared dungeon’s fights five levels under the party', () => {
    expect(sweeps({ on: true, cleared: true, foeLevel: 3, partyAverage: 8 })).toBe(true)
    expect(sweeps({ on: true, cleared: true, foeLevel: 4, partyAverage: 8 })).toBe(false)
    expect(sweeps({ on: true, cleared: false, foeLevel: 1, partyAverage: 20 })).toBe(false)
    expect(sweeps({ on: false, cleared: true, foeLevel: 1, partyAverage: 20 })).toBe(false)
  })
  it('end exactly as the screen’s Auto fight on the same seed', () => {
    const input = forestFight('random', 2, 4242, sliceParty(8))
    let s = createBattle(input).state
    for (let n = 0; n < 2_000 && s.outcome === 'active'; n++) {
      const a = s.units.find((u) => u.side === 'ally' && u.hp > 0 && battleActionsLeft(s, u.id) > 0)!
      s = applyBattleAction(s, autoAction(s, a.id)).state
    }
    const swept = sweepFight(input)!
    expect(swept.outcome).toBe('victory')
    expect(swept.carry).toEqual(fightCarry(s))
    expect(swept.foes).toBe(input.enemies.length)
  })
  it('refuse a fight that wouldn’t be won', () => {
    const weak = sliceParty(1).map((a) => ({ ...a, hp: 1 }))
    expect(sweepFight(forestFight('boss', 30, 7, weak))).toBeNull()
  })
})
