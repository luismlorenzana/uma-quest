import { describe, expect, it } from 'vitest'
import { applyBattleAction, autoAction, battleActionsLeft, createBattle, type BattleState } from '../rpg/battle'
import { fightCarry } from '../rpg/battle/field'
import { FOREST_DUNGEON } from '../dungeon/dungeons'
import type { PartyBuilder } from '../growth/build'
import { withPartyRun, type PartyRun } from '../save/party'
import { parseSave } from '../save/save'
import { forestFight, type FightKind } from './foes'
import { SLICE_PARTY } from './party'
import { partyAt, T0 } from './party.fixture'
import {
  afterFight, beatFoe, castOnRun, changeFloor, chestReward, fillDanger, floorLevel, fullParty, isBeaten, newRun, nextFightSeed, openChest, partyLow,
  runAllies, runCarry, runCleared, runFieldSkills, runFound, runStatus, seeRoom, SPRING_RECHARGE_MS, springLeftMs, touchWaystone, drinkSpring, wiped,
} from './run'

const LEVEL = 1
const { save: SAVE, build: BUILD } = partyAt(LEVEL)
const run0 = (): PartyRun => newRun(SAVE, 'p1', FOREST_DUNGEON.id, BUILD)
const IDS = SLICE_PARTY.map((p) => p.outfitId as number)
const CLERIC = SLICE_PARTY[1].outfitId
const hurt = (run: PartyRun, share: number): PartyRun => ({ ...run, party: run.party.map((u) => { const hp = Math.floor(u.hp * share); return { ...u, hp, down: hp === 0 } }) })

/** A whole fight played by Auto for both sides of the party's turns. */
function autoFight(kind: FightKind, level: number, seed: number, run: PartyRun, build: PartyBuilder = BUILD): BattleState {
  let state = createBattle(forestFight(kind, level, seed, runAllies(run, build))).state
  for (let guard = 0; guard < 2_000 && state.outcome === 'active'; guard++) {
    const actor = state.units.find((u) => u.side === 'ally' && u.hp > 0 && battleActionsLeft(state, u.id) > 0)
    if (!actor) break
    state = applyBattleAction(state, autoAction(state, actor.id)).state
  }
  return state
}

describe('a new run', () => {
  it("starts on floor 1 at its waystone on the dungeon's own seed, the five full, nothing found", () => {
    const run = run0()
    expect(run).toMatchObject({ dungeonId: 'warrior-1a', seed: FOREST_DUNGEON.seed, ownSeed: false, floor: 1, waystone: 1, chests: [], roomsSeen: [],
      fightCount: 0, beaten: [], springs: {} })
    expect(run.party.map((u) => u.outfitId)).toEqual(IDS)
    expect(run.party.every((u) => !u.down && u.hp > 0 && u.mp >= 0)).toBe(true)
    expect(run.party).toEqual(fullParty(BUILD, IDS))
  })
  it('is a valid save v4', () => {
    const save = withPartyRun(SAVE, 'p1', run0())
    expect(parseSave(JSON.parse(JSON.stringify(save)))).toEqual(save)
  })
  it("stands its foes a level below the dungeon's on floors 1–2, at it on 3–4 and a level above on 5, never under 1 (SP32)", () => {
    expect([1, 2, 3, 4, 5].map((f) => floorLevel(LEVEL, f))).toEqual([1, 1, 1, 1, 2])
    expect([1, 2, 3, 4, 5].map((f) => floorLevel(25, f))).toEqual([24, 24, 25, 25, 26])
  })
})

describe('fights in a run', () => {
  it('seeds each fight from the run, the floor and the count (DN7)', () => {
    const run = run0()
    expect(nextFightSeed(run)).toBe(nextFightSeed({ ...run }))
    expect(nextFightSeed({ ...run, fightCount: 1 })).not.toBe(nextFightSeed(run))
    expect(nextFightSeed({ ...run, floor: 2 })).not.toBe(nextFightSeed(run))
  })
  it('carries HP and MP out of a fight and counts it (DN12)', () => {
    const run = run0()
    const carry = runCarry(run).map((c, i) => ({ ...c, hp: i === 2 ? 0 : c.hp - 5, mp: c.mp - 1 }))
    const after = afterFight(run, carry, 'victory', BUILD)
    expect(after.fightCount).toBe(1)
    expect(after.party[2]).toMatchObject({ hp: 0, down: true })
    expect(after.party[0]!.hp).toBe(run.party[0]!.hp - 5)
    expect(runCarry(after)).toEqual(carry)
  })
  it('counts a fled fight and keeps what she carries', () => {
    const after = afterFight(run0(), runCarry(hurt(run0(), 0.5)), 'fled', BUILD)
    expect(after.fightCount).toBe(1)
    expect(after.party[0]!.hp).toBe(hurt(run0(), 0.5).party[0]!.hp)
  })
  it('wipes on a loss: back at the waystone, restored, keeping what it found (DN16)', () => {
    let run = { ...run0(), floor: 4, waystone: 3, chests: ['1.0'], roomsSeen: ['4.2'], beaten: ['3.miniboss'] }
    run = afterFight(run, [], 'loss', BUILD)
    expect(run).toMatchObject({ floor: 3, waystone: 3, chests: ['1.0'], roomsSeen: ['4.2'], beaten: ['3.miniboss'], fightCount: 1 })
    expect(run.party).toEqual(fullParty(BUILD, IDS))
    expect(wiped(run, BUILD).floor).toBe(3)
  })
  it('wipes when a fight leaves everyone down', () => {
    const run = { ...run0(), floor: 2, waystone: 1 }
    expect(afterFight(run, runCarry(run).map((c) => ({ ...c, hp: 0 })), 'victory', BUILD).floor).toBe(1)
  })
  it.each([
    ['random', 1], ['random', 3], ['random', 5], ['miniboss', 3], ['boss', 5],
  ] as const)('a full party of new travelers (Lv 1, G0) beats the forest’s %s fight on floor %i on Auto (balance check)', (kind, floor) => {
    const run = changeFloor(run0(), floor)
    for (let n = 0; n < 4; n++) {
      const end = autoFight(kind, floorLevel(FOREST_DUNGEON.level, floor), nextFightSeed({ ...run, fightCount: n }), run)
      expect(end.outcome).toBe('victory')
      expect(afterFight(run, fightCarry(end), 'victory', BUILD).party.some((u) => !u.down)).toBe(true)
    }
  })
})

describe('Springs (DN15)', () => {
  it('restore HP and MP and revive, then recharge for 2 h, for the party', () => {
    const run = hurt(run0(), 0)
    const t0 = Date.parse(T0)
    const used = drinkSpring(run, 1, t0, BUILD)
    if ('error' in used) throw new Error(used.error)
    expect(used.run.party).toEqual(fullParty(BUILD, IDS))
    expect(used.run.springs).toEqual({ 1: t0 })
    expect(springLeftMs(used.run, 1, t0)).toBe(SPRING_RECHARGE_MS)
    expect(springLeftMs(used.run, 1, t0 + SPRING_RECHARGE_MS)).toBe(0)
    expect(springLeftMs(used.run, 3, t0)).toBe(0)
    expect(drinkSpring(hurt(used.run, 0.5), 1, t0 + 60_000, BUILD)).toEqual({ error: 'recharging' })
    expect('run' in drinkSpring(hurt(used.run, 0.5), 1, t0 + SPRING_RECHARGE_MS, BUILD)).toBe(true)
  })
  it('spend nothing on a full party', () => {
    expect(drinkSpring(run0(), 1, Date.parse(T0), BUILD)).toEqual({ error: 'full' })
  })
})

describe('waystones, chests, rooms and foes', () => {
  it('a waystone becomes the checkpoint', () => {
    const run = run0()
    expect(touchWaystone(run, 1)).toBe(run)
    expect(touchWaystone(run, 2).waystone).toBe(2)
  })
  it('a chest opens once, its reward the same for the same run (DN22)', () => {
    const opened = openChest(run0(), '2.1')!
    expect(opened.run.chests).toEqual(['2.1'])
    expect(opened.reward).toEqual(chestReward(run0(), '2.1'))
    expect(opened.reward.gold).toBe(25)
    expect(openChest(opened.run, '2.1')).toBeNull()
    expect(runFound(opened.run)).toEqual({ gold: opened.reward.gold, materials: opened.reward.material ? [opened.reward.material] : [] })
  })
  it('rooms are seen once', () => {
    const run = seeRoom(run0(), 2, 4)
    expect(run.roomsSeen).toEqual(['2.4'])
    expect(seeRoom(run, 2, 4)).toBe(run)
  })
  it('a beaten foe is gone for the run; the boss clears it', () => {
    let run = beatFoe(run0(), 3, 'miniboss')
    expect(isBeaten(run, 3, 'miniboss')).toBe(true)
    expect(runCleared(run)).toBe(false)
    run = beatFoe(run, 5, 'boss')
    expect(runCleared(run)).toBe(true)
  })
})

describe('floors', () => {
  it('stairs change the floor, each Uma keeping what she carries', () => {
    const deep = changeFloor(hurt(run0(), 0.5), 3)
    expect(deep.floor).toBe(3)
    expect(deep.party).toEqual(hurt(run0(), 0.5).party)
    expect(changeFloor(deep, 9).floor).toBe(5)
    expect(changeFloor(deep, 3)).toBe(deep)
  })
})

describe('the party between fights (DN13, DN26)', () => {
  it('is low when anyone is under a quarter of her HP, or down', () => {
    expect(partyLow(run0(), BUILD)).toBe(false)
    expect(partyLow(hurt(run0(), 0.2), BUILD)).toBe(true)
    const one = run0()
    expect(partyLow({ ...one, party: one.party.map((u, i) => (i === 3 ? { ...u, hp: 0, down: true } : u)) }, BUILD)).toBe(true)
  })
  it("lists the Cleric's heals and casts one through the engine", () => {
    const run = hurt(run0(), 0.5)
    const skills = runFieldSkills(run, BUILD)
    expect(skills.map((s) => s.outfitId)).toContain(CLERIC)
    const heal = skills.find((s) => s.outfitId === CLERIC)!.skills.find((s) => s.mends && s.affordable)!
    const cast = castOnRun(run, BUILD, CLERIC, heal.ref)
    if ('error' in cast) throw new Error(cast.error)
    expect(cast.healed.length).toBeGreaterThan(0)
    expect(cast.run.party.find((u) => u.outfitId === CLERIC)!.mp).toBe(run.party.find((u) => u.outfitId === CLERIC)!.mp - heal.mp)
    const before = runStatus(run, BUILD), after = runStatus(cast.run, BUILD)
    expect(after.reduce((s, u) => s + u.hp, 0)).toBeGreaterThan(before.reduce((s, u) => s + u.hp, 0))
  })
  it('refuses a cast that would change nothing', () => {
    const run = run0()
    const heal = runFieldSkills(run, BUILD).find((s) => s.outfitId === CLERIC)!.skills[0]!
    expect(castOnRun(run, BUILD, CLERIC, heal.ref)).toEqual({ error: 'nothing-to-heal' })
  })
})

describe('the danger meter (DN7, DN8)', () => {
  it('fills with distance, faster dashing, half as fast on Half, and starts a fight when full', () => {
    expect(fillDanger(0, 14, false, 'normal')).toEqual({ meter: 0.5, fight: false })
    expect(fillDanger(0, 14, true, 'normal').meter).toBeCloseTo(0.75)
    expect(fillDanger(0, 14, false, 'half').meter).toBeCloseTo(0.25)
    expect(fillDanger(0.9, 3, false, 'normal')).toEqual({ meter: 0, fight: true })
  })
})
