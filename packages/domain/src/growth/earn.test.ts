import { describe, expect, it } from 'vitest'
import { FOREST_DUNGEON } from '../dungeon/dungeons'
import type { PartyRun } from '../save/party'
import { partyAt } from '../slice/party.fixture'
import { newRun, runStatus } from '../slice/run'
import { AVERAGE_OUTFIT, partyBuilder } from './build'
import { earnFight } from './earn'
import { expToNext, fightExp } from './exp'

const outfits = () => AVERAGE_OUTFIT
const W = 106801, H = 106701, M = 112901
const setup = (level = 1) => {
  const { save, build } = partyAt(level)
  return { save, build, run: newRun(save, 'p1', FOREST_DUNGEON.id, build) }
}
const hurt = (run: PartyRun, share: number): PartyRun => ({ ...run, party: run.party.map((u) => ({ ...u, hp: Math.max(1, Math.floor(u.hp * share)) })) })

describe('growth after a won fight (SP18–SP20)', () => {
  it('pays each standing Uma the fight’s EXP and 1.5× it as JP, at the party’s level', () => {
    const { save, run } = setup(5)
    const won = earnFight({ travelers: save.travelers, run, foeLevel: 5, kind: 'random', outfits })
    const exp = fightExp({ foeLevel: 5, kind: 'random', level: 5, partyAverage: 5 })
    expect(exp).toBe(20)
    expect(won.gains).toEqual(run.party.map((u) => ({ outfitId: u.outfitId, exp, jp: 30, level: 5, levels: 0 })))
    expect(won.travelers[String(W)]).toMatchObject({ level: 5, exp: 20, jp: 30 })
    expect(won.run).toBe(run)
    expect(save.travelers[String(W)]!.exp).toBe(0)
  })

  it('pays a mini-boss ×1.5 and a boss ×2.5', () => {
    const { save, run } = setup(5)
    const pay = (kind: 'miniboss' | 'boss') => earnFight({ travelers: save.travelers, run, foeLevel: 5, kind, outfits }).gains[0]!.exp
    expect([pay('miniboss'), pay('boss')]).toEqual([30, 50])
  })

  it('doubles it while she is below her party’s average level (the catch-up, CM6)', () => {
    const { save, run } = setup(10)
    const travelers = { ...save.travelers, [M]: { ...save.travelers[String(M)]!, level: 2 } }
    const won = earnFight({ travelers, run, foeLevel: 10, kind: 'random', outfits })
    const of = (id: number) => won.gains.find((g) => g.outfitId === id)!
    expect(of(M).exp).toBe(fightExp({ foeLevel: 10, kind: 'random', level: 2, partyAverage: 8.4 }))
    expect(of(M).exp).toBe(2 * Math.round((120 + 160) / 10 * 1.5))
    expect(of(W).exp).toBe(28)
  })

  it('pays the downed nothing', () => {
    const { save, run } = setup(1)
    const downed = { ...run, party: run.party.map((u) => (u.outfitId === H ? { ...u, hp: 0, down: true } : u)) }
    const won = earnFight({ travelers: save.travelers, run: downed, foeLevel: 1, kind: 'random', outfits })
    expect(won.gains.map((g) => g.outfitId)).not.toContain(H)
    expect(won.travelers[String(H)]).toBe(save.travelers[String(H)])
    expect(won.gains).toHaveLength(4)
  })

  it('raises current HP and MP by a level’s gain mid-run, no free heal (SP19)', () => {
    const { save, run } = setup(1)
    const nearly = Object.fromEntries(Object.entries(save.travelers).map(([id, t]) => [id, { ...t, exp: expToNext(1) - 1 }]))
    const half = hurt(run, 0.5)
    const won = earnFight({ travelers: nearly, run: half, foeLevel: 1, kind: 'random', outfits })
    expect(won.gains.every((g) => g.levels === 1 && g.level === 2)).toBe(true)
    const before = runStatus(half, partyBuilder(nearly, outfits)), after = runStatus(won.run, partyBuilder(won.travelers, outfits))
    after.forEach((u, i) => {
      const b = before[i]!
      expect(u.maxHp).toBeGreaterThan(b.maxHp)
      expect(u.hp - b.hp).toBe(u.maxHp - b.maxHp)
      expect(u.mp - b.mp).toBe(u.maxMp - b.maxMp)
      expect(u.hp).toBeLessThan(u.maxHp)
    })
  })

  it('stops at Lv 50: no EXP, no JP', () => {
    const { save, run } = setup(50)
    const won = earnFight({ travelers: save.travelers, run, foeLevel: 50, kind: 'boss', outfits })
    expect(won.gains).toEqual([])
    expect(won.travelers).toEqual(save.travelers)
  })
})
