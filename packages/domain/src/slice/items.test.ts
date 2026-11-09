import { describe, expect, it } from 'vitest'
import { FOREST_DUNGEON } from '../dungeon/dungeons'
import type { PartyRun } from '../save/party'
import type { Bag } from '../save/save'
import { buyItem, ITEMS, restAtInn, applyItem } from './items'
import { partyAt } from './party.fixture'
import { fullParty, newRun, runStatus } from './run'

const { save: SAVE, build: L } = partyAt(1)
const bag = (b: Partial<Bag> = {}): Bag => ({ tonic: 0, 'party-meal': 0, revive: 0, ...b })
const run0 = (): PartyRun => newRun(SAVE, 'p1', FOREST_DUNGEON.id, L)
const IDS = run0().party.map((u) => u.outfitId)
const hurt = (run: PartyRun, share: number, downIndex = -1): PartyRun => ({
  ...run, party: run.party.map((u, i) => { const hp = i === downIndex ? 0 : Math.floor(u.hp * share); return { ...u, hp, down: hp === 0 } }),
})
const W = run0().party[0]!.outfitId, H = run0().party[1]!.outfitId

describe('the shop (R13, DN14)', () => {
  it('sells the three field items for gold', () => {
    expect(Object.keys(ITEMS)).toEqual(['tonic', 'party-meal', 'revive'])
    expect(buyItem({ gold: 100, bag: bag() }, 'tonic')).toEqual({ gold: 70, bag: bag({ tonic: 1 }) })
    expect(buyItem({ gold: 10, bag: bag() }, 'revive')).toEqual({ error: 'gold' })
    expect(buyItem({ gold: 999, bag: bag({ tonic: 99 }) }, 'tonic')).toEqual({ error: 'full' })
  })
})

describe('items between fights', () => {
  it('a tonic heals one standing Uma by half her HP', () => {
    const run = hurt(run0(), 0.2)
    const used = applyItem(run, L, bag({ tonic: 2 }), 'tonic', W)
    if ('error' in used) throw new Error(used.error)
    const max = runStatus(run, L)[0]!.maxHp
    expect(used.run.party[0]!.hp).toBe(run.party[0]!.hp + Math.floor(max * 0.5))
    expect(used.bag.tonic).toBe(1)
    expect(used.helped).toEqual([W])
  })
  it('a party meal heals everyone standing who is hurt', () => {
    const run = hurt(run0(), 0.5, 2)
    const used = applyItem(run, L, bag({ 'party-meal': 1 }), 'party-meal')
    if ('error' in used) throw new Error(used.error)
    expect(used.helped).toHaveLength(4)
    expect(used.run.party[2]).toMatchObject({ hp: 0, down: true })
  })
  it('a revive raises a fallen Uma at half her HP', () => {
    const run = hurt(run0(), 1, 1)
    const used = applyItem(run, L, bag({ revive: 1 }), 'revive', H)
    if ('error' in used) throw new Error(used.error)
    expect(used.run.party[1]).toMatchObject({ down: false, hp: Math.floor(fullParty(L, IDS)[1]!.hp * 0.5) })
  })
  it('spends nothing when it would do nothing, or when none are left', () => {
    expect(applyItem(run0(), L, bag({ tonic: 1 }), 'tonic', W)).toEqual({ error: 'nothing-to-do' })
    expect(applyItem(run0(), L, bag({ revive: 1 }), 'revive', W)).toEqual({ error: 'nothing-to-do' })
    expect(applyItem(run0(), L, bag({ 'party-meal': 1 }), 'party-meal')).toEqual({ error: 'nothing-to-do' })
    expect(applyItem(hurt(run0(), 0.5), L, bag(), 'tonic', W)).toEqual({ error: 'none-left' })
    expect(applyItem(hurt(run0(), 0.5), L, bag({ tonic: 1 }), 'tonic', 1)).toEqual({ error: 'no-target' })
  })
})

describe('the inn (R13)', () => {
  it("rests the run's party full and revived, spending nothing when it's already well", () => {
    const rested = restAtInn(hurt(run0(), 0.3, 4), L)!
    expect(rested.party).toEqual(fullParty(L, IDS))
    expect(restAtInn(run0(), L)).toBeNull()
  })
})
