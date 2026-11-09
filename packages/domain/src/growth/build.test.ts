import { describe, expect, it } from 'vitest'
import { autoAction } from '../rpg/battle/auto'
import { applyBattleAction, battleActionsLeft, createBattle } from '../rpg/battle/engine'
import type { BattleInput, BattleState } from '../rpg/battle/types'
import { BALANCE_MEMBER_FIXTURE } from '../slice/balance-member.fixture'
import { forestFight } from '../slice/foes'
import { sliceParty } from '../slice/party'
import { floorLevel } from '../slice/run'
import { armorPoints, AVERAGE_OUTFIT, foldedPoints, onCurveAlly, onCurveGrade, travelerAlly } from './build'
import { onCurveRank } from './jp'

function auto(input: BattleInput): BattleState {
  let s = createBattle(input).state
  for (let n = 0; n < 3_000 && s.outcome === 'active'; n++) {
    const actor = s.units.find((u) => u.side === 'ally' && u.hp > 0 && battleActionsLeft(s, u.id) > 0)!
    const step = applyBattleAction(s, autoAction(s, actor.id))
    expect(step.error).toBeUndefined()
    s = step.state
  }
  return s
}

describe("the build (SP26–SP29)", () => {
  it("reproduces uma-rpg's balance member at Lv 1–10 exactly, Class Rank aside (the slice's frozen table, D20)", () => {
    for (let lv = 1; lv <= 10; lv++) {
      for (const frozen of BALANCE_MEMBER_FIXTURE[String(lv)]!) {
        const built = onCurveAlly(frozen.classId as never, lv, frozen.id)
        expect({ ...built, classRank: 0 }, `Lv ${lv} ${frozen.classId}`).toEqual({ ...frozen, classRank: 0 })
        expect(built.classRank).toBe(onCurveRank(lv))
      }
    }
  })
  it("folds Extra Stats in on uma-rpg's opening levels, to the Tier 1 totals at Lv 50", () => {
    expect(foldedPoints(1, 'brawler')).toEqual({ hp: 1, mp: 1, atk: 1, matk: 1, def: 1, mdef: 1, speed: 0 })
    expect(foldedPoints(50, 'brawler')).toEqual({ hp: 51, mp: 51, atk: 51, matk: 21, def: 51, mdef: 51, speed: 0 })
    expect(foldedPoints(50, 'mage')).toMatchObject({ atk: 21, matk: 51 })
    expect(foldedPoints(50, 'spellblade')).toMatchObject({ atk: 42, matk: 30 })
  })
  it("makes one armor suit uma-rpg's five pieces and two stat accessories at a grade", () => {
    expect(armorPoints(10, 'brawler')).toEqual({ hp: 30, mp: 30, atk: 45, matk: 0, def: 40, mdef: 40, speed: 20 })
    expect(armorPoints(3, 'cleric')).toMatchObject({ atk: 0, matk: 16 })
    expect([1, 5, 6, 10, 11, 50].map(onCurveGrade)).toEqual([1, 1, 2, 2, 3, 10])
  })
  it("builds a traveler on her own outfit's stats", () => {
    const strong = { baseStats: { speed: 130, stamina: 120, power: 110, guts: 100, wit: 90 }, growthRates: { speed: 0.2, stamina: 0, power: 0.1, guts: 0, wit: 0 } }
    const build = { id: '990001', level: 20, classId: 'brawler' as const, classRank: 25, grades: { greatsword: 4 }, armor: 4 }
    const mine = travelerAlly(strong, build), average = travelerAlly(AVERAGE_OUTFIT, build)
    expect(mine.stats.atk).toBeGreaterThan(average.stats.atk)
    expect(mine.might).toEqual({ greatsword: 12 })
    expect(mine.loadout.length).toBe(5)
    expect(mine.inherits?.[0]).toMatchObject({ limit: 'brawler-1', bond: 8 })
  })
  it('carries HP and MP in, never above her maximums (DN12)', () => {
    const a = onCurveAlly('cleric', 12, '106701', { hp: 50, mp: 9 })
    expect(a).toMatchObject({ hp: 50, mp: 9 })
    const full = onCurveAlly('cleric', 12, '106701', { hp: 99_999, mp: 99_999 })
    expect('hp' in full).toBe(false)
    expect(full.mp).toBe(full.stats.mp)
  })
})

describe('the balance bar (SP30)', () => {
  // Measured on the forest's bestiary standing in for every biome (Q19): an on-curve party of the five starting classes at a
  // dungeon's level against its floors' foes (SP32). Random fights won 100% at Lv 5, 25 and 45, in 2.7, 1.7 and 1.5 rounds
  // on average; the mini-boss in 4, 3 and 3 rounds and the boss in 6, 4 and 4 (the boss's HP grows with the party's reach,
  // uma-rpg's D282). Fights shorten as skills deepen: Phase 6's band bestiaries and the climb's balance (SP79) answer it.
  for (const L of [5, 25, 45]) {
    it(`holds at a Lv ${L} dungeon: 80% of random fights won on Auto, the mini-boss and the boss beaten`, () => {
      let wins = 0
      for (let seed = 1; seed <= 200; seed++) {
        const end = auto(forestFight('random', floorLevel(L, 1 + (seed % 5)), seed, sliceParty(L)))
        expect(end.outcome).not.toBe('active')
        if (end.outcome === 'victory') wins++
      }
      expect(wins / 200).toBeGreaterThanOrEqual(0.8)
      for (let seed = 1; seed <= 3; seed++) {
        expect(auto(forestFight('miniboss', floorLevel(L, 3), seed, sliceParty(L))).outcome).toBe('victory')
        expect(auto(forestFight('boss', floorLevel(L, 5), seed, sliceParty(L))).outcome).toBe('victory')
      }
    }, 120_000)
  }
})
