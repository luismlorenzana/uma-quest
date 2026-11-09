import { describe, expect, it } from 'vitest'
import { expFromOne, expToNext, fightExp, gainExp, levelGap, LEVEL_MAX, partyAverage } from './exp'
import { fightJp } from './jp'

describe('levels (SP17)', () => {
  it("follow uma-rpg's curve: 120 + 16 × level, 25,480 to Lv 50", () => {
    expect([1, 5, 10, 20, 30, 40, 49].map(expToNext)).toEqual([136, 200, 280, 440, 600, 760, 904])
    expect(expToNext(LEVEL_MAX)).toBe(Infinity)
    expect([1, 10, 20, 30, 40, 50].map(expFromOne)).toEqual([0, 1_800, 5_320, 10_440, 17_160, 25_480])
  })
  it('refuse levels off the climb', () => {
    expect(() => expToNext(0)).toThrow()
    expect(() => expToNext(51)).toThrow()
    expect(() => expToNext(2.5)).toThrow()
  })
})

describe("a fight's EXP (SP18)", () => {
  const at = (foeLevel: number, level: number, kind: 'random' | 'miniboss' | 'boss' = 'random', avg = level) =>
    fightExp({ foeLevel, kind, level, partyAverage: avg })
  it('is a tenth of the foes\' level\'s step for a random fight, ×1.5 a mini-boss, ×2.5 a boss', () => {
    expect(at(1, 1)).toBe(14)
    expect(at(10, 10)).toBe(28)
    expect(at(10, 10, 'miniboss')).toBe(42)
    expect(at(10, 10, 'boss')).toBe(70)
  })
  it('pays more for foes above her and almost nothing far below, between 0.2 and 1.5', () => {
    expect(levelGap(12, 10)).toBeCloseTo(1.2)
    expect(levelGap(30, 10)).toBe(1.5)
    expect(levelGap(1, 30)).toBe(0.2)
    expect(at(1, 30)).toBe(Math.round(13.6 * 0.2))
  })
  it('doubles below the party\'s average level, rounded down (CM6)', () => {
    expect(at(10, 8)).toBe(34)
    expect(at(10, 8, 'random', 10.8)).toBe(67)
    expect(at(10, 10, 'random', 10.8)).toBe(at(10, 10))
    expect(partyAverage([10, 10, 12, 8, 11])).toBeCloseTo(10.2)
  })
  it('stops at Lv 50', () => expect(at(50, 50, 'boss')).toBe(0))
  it('makes a run at the dungeon\'s level about two levels', () => {
    for (const L of [1, 5, 15, 25, 35, 45]) {
      let state = { level: L, exp: 0 }
      const fights: ('random' | 'miniboss' | 'boss')[] = [...Array(16).fill('random'), 'miniboss', 'boss']
      fights.forEach((kind, i) => {
        const floor = Math.min(5, 1 + Math.floor(i / 4))
        const foe = Math.max(1, L + (floor <= 2 ? -1 : floor <= 4 ? 0 : 1))
        state = (({ level, exp }) => ({ level, exp }))(gainExp(state, fightExp({ foeLevel: foe, kind, level: state.level, partyAverage: state.level })))
      })
      const levels = state.level - L + state.exp / expToNext(state.level)
      expect(levels, `a run at Lv ${L}`).toBeGreaterThan(1.6)
      expect(levels, `a run at Lv ${L}`).toBeLessThan(2.3)
    }
  })
})

describe('gaining EXP (SP19)', () => {
  it('crosses levels and keeps the rest toward the next', () => {
    expect(gainExp({ level: 1, exp: 100 }, 50)).toEqual({ level: 2, exp: 14, gained: 1 })
    expect(gainExp({ level: 1, exp: 0 }, 1_800)).toEqual({ level: 10, exp: 0, gained: 9 })
  })
  it('stops at Lv 50 with nothing banked', () => {
    expect(gainExp({ level: 49, exp: 900 }, 1_000)).toEqual({ level: 50, exp: 0, gained: 1 })
    expect(gainExp({ level: 50, exp: 0 }, 500)).toEqual({ level: 50, exp: 0, gained: 0 })
  })
  it('pays Job Points at 1.5× (SP20)', () => expect([14, 28, 70].map(fightJp)).toEqual([21, 42, 105]))
})
