import { describe, expect, it } from 'vitest'
import { jpToRank, onCurveRank, raiseRank, rankCost, RANK_MAX } from './jp'
import { depthsOpen, openClass, WAY_START, wayClasses, WAYS } from './ways'

describe('Class Rank (SP20, SP24)', () => {
  it('costs 120 + 16 × rank a rank, 23,680 from 10 to 50', () => {
    expect(rankCost(10)).toBe(280)
    expect(rankCost(RANK_MAX)).toBe(Infinity)
    expect([20, 30, 40, 50].map(jpToRank)).toEqual([3_520, 8_640, 15_360, 23_680])
  })
  it('on curve, all JP into her first class, reaches 20, 30, 40 and 50 at Lv 12, 21, 30 and 39', () => {
    const at = (rank: number) => Array.from({ length: 50 }, (_, i) => i + 1).find((lv) => onCurveRank(lv) >= rank)
    expect([20, 30, 40, 50].map(at)).toEqual([12, 21, 30, 39])
    expect(onCurveRank(1)).toBe(10)
  })
  it('is bought a rank at a time with JP', () => {
    expect(raiseRank({ jp: 300, rank: 10 })).toEqual({ jp: 20, rank: 11 })
    expect(raiseRank({ jp: 279, rank: 10 })).toEqual({ error: 'jp' })
    expect(raiseRank({ jp: 99_999, rank: 50 })).toEqual({ error: 'max' })
  })
  it("opens a class's trees' depths every ten ranks", () => expect([10, 19, 20, 30, 40, 50].map(depthsOpen)).toEqual([2, 2, 3, 4, 5, 5]))
})

describe('the Ways (SP21, SP22)', () => {
  it("start each traveler as her Way's Tier 1 class", () => {
    expect(WAY_START).toEqual({ warrior: 'brawler', spellblade: 'spellblade', mage: 'mage', summoner: 'summoner', healer: 'cleric' })
  })
  it("hold the classes reclass's map gives each Way, her start first", () => {
    expect(Object.fromEntries(WAYS.map((w) => [w, wayClasses(w)]))).toEqual({
      warrior: ['brawler', 'spellblade', 'armsummoner'],
      spellblade: ['spellblade', 'tomeblade', 'armsummoner', 'paladin'],
      mage: ['mage', 'tomeblade', 'summoner'],
      summoner: ['summoner', 'armsummoner', 'tomeblade', 'cleric'],
      healer: ['cleric', 'paladin', 'spellblade', 'summoner'],
    })
  })
  it('open another class of her Way at Rank 10 for 3,600 JP, and nothing else', () => {
    const state = { way: 'healer' as const, jp: 4_000, classes: { cleric: { rank: 14 } } }
    expect(openClass(state, 'paladin')).toEqual({ jp: 400, classes: { cleric: { rank: 14 }, paladin: { rank: 10 } } })
    expect(openClass(state, 'mage')).toEqual({ error: 'not-her-way' })
    expect(openClass(state, 'cleric')).toEqual({ error: 'held' })
    expect(openClass({ ...state, jp: 3_599 }, 'paladin')).toEqual({ error: 'jp' })
  })
})
