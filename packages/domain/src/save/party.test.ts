import { describe, expect, it } from 'vitest'
import { FOREST_DUNGEON } from '../dungeon/dungeons'
import { activeParty, fieldOrderOf, freshRun, partyRun, SPRING_RECHARGE_MS, withLeader, withPartyRun, type PartyRun } from './party'
import { chestBit, newSave, parseSave, type Save, type SaveV3 } from './save'

const T0 = '2026-11-08T12:00:00.000Z'
const F = FOREST_DUNGEON.id
const UMAS = [106801, 106701, 112901, 111501, 113401].map((outfitId) => ({ outfitId, hp: 100, mp: 20, down: false }))
const start = (save: Save = newSave('u', T0)): PartyRun => freshRun(save, 'p1', F, UMAS)
const json = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T

describe('a party’s run (SP36, SP38)', () => {
  it('starts on the dungeon’s own seed, floor 1, nothing found, as the active party’s', () => {
    const save = newSave('u', T0)
    expect(activeParty(save)?.id).toBe('p1')
    expect(start(save)).toEqual({ dungeonId: F, seed: FOREST_DUNGEON.seed, ownSeed: false, floor: 1, waystone: 1, party: UMAS, chests: [], roomsSeen: [],
      fightCount: 0, beaten: [], springs: {} })
  })

  it('splits into the save: the run on the party, chests on the party, rooms on the dungeon, Springs on the party', () => {
    const run = { ...start(), floor: 2, chests: ['1.0'], roomsSeen: ['1.0', '1.2'], springs: { 1: 1_000 }, beaten: ['3.miniboss'], fightCount: 4 }
    const save = withPartyRun(newSave('u', T0), 'p1', run)
    const p1 = save.parties[0]!
    expect(p1.run).toEqual({ dungeonId: F, floor: 2, waystone: 1, party: UMAS, beaten: ['3.miniboss'], fightCount: 4 })
    expect(p1).toMatchObject({ at: F, chests: { [F]: 1 << chestBit(1, 0) }, springs: { [`${F}.1`]: 1_000 } })
    expect(save.dungeons[F]).toEqual({ register: [], roomsSeen: ['1.0', '1.2'] })
    expect(partyRun(save, 'p1')).toEqual(run)
    expect(parseSave(json(save))).toEqual(save)
  })

  it('ends a run back in the dungeon’s town, keeping the party’s chests and Springs and the dungeon’s rooms', () => {
    const played = withPartyRun(newSave('u', T0), 'p1', { ...start(), chests: ['2.1'], roomsSeen: ['2.0'], springs: { 3: 5 } })
    const ended = withPartyRun(played, 'p1', null)
    expect(ended.parties[0]).toMatchObject({ run: null, at: FOREST_DUNGEON.town, chests: { [F]: 1 << chestBit(2, 1) }, springs: { [`${F}.3`]: 5 } })
    expect(ended.dungeons[F]!.roomsSeen).toEqual(['2.0'])
    expect(withPartyRun(ended, 'p1', null)).toBe(ended)
    // A new run finds the chests open for good and the rooms seen, and its Spring still recharging (SP34).
    expect(start(ended)).toMatchObject({ chests: ['2.1'], roomsSeen: ['2.0'], springs: { 3: 5 } })
  })

  it('keeps a migrated run’s own seed, chests and rooms on the run, and drops them when it ends (SP67)', () => {
    const v3: SaveV3 = { version: 3, account: { uid: 'u', createdAt: T0, updatedAt: T0 }, gold: 0, bag: { tonic: 0, 'party-meal': 0, revive: 0 }, leader: null,
      story: { flags: [], chapters: {}, places: ['warrior-town'] },
      run: { dungeonId: 'forest', seed: 77, floor: 2, waystone: 2, party: UMAS, chests: ['1.0'], roomsSeen: ['1.0'], fightCount: 3, beaten: [], springs: { 1: T0 } } }
    const save = parseSave(v3)
    const run = partyRun(save, 'p1')!
    expect(run).toEqual({ dungeonId: F, seed: 77, ownSeed: true, floor: 2, waystone: 2, party: UMAS, chests: ['1.0'], roomsSeen: ['1.0'], fightCount: 3,
      beaten: [], springs: { 1: Date.parse(T0) } })
    const played = withPartyRun(save, 'p1', { ...run, chests: ['1.0', '2.0'], roomsSeen: ['1.0', '2.1'], springs: { 1: 9 } })
    expect(played.parties[0]!.run).toMatchObject({ seed: 77, chests: ['1.0', '2.0'], roomsSeen: ['1.0', '2.1'] })
    expect(played.parties[0]!.chests).toEqual({})
    expect(played.parties[0]!.springs).toEqual({ [`${F}.1`]: 9 })
    expect(played.dungeons).toEqual({})
    const ended = withPartyRun(played, 'p1', null)
    expect(start(ended)).toMatchObject({ seed: FOREST_DUNGEON.seed, ownSeed: false, chests: [], roomsSeen: [], springs: { 1: 9 } })
  })

  it('keeps every chest of a floor in its bits, and drops a Spring from the save once it’s ready again', () => {
    const all = ['1.0', '1.1', '2.0', '2.1', '3.0', '3.1', '3.2', '4.0', '4.1', '4.2', '5.0']
    const save = withPartyRun(newSave('u', T0), 'p1', { ...start(), chests: all })
    expect(save.parties[0]!.chests[F]).toBe(all.reduce((m, id) => { const [f, n] = id.split('.').map(Number) as [number, number]; return m | (1 << chestBit(f, n)) }, 0))
    expect(start(save).chests).toEqual(all)
    const now = 10 * SPRING_RECHARGE_MS
    const kept = withPartyRun(newSave('u', T0), 'p1', { ...start(), springs: { 1: now - SPRING_RECHARGE_MS, 3: now - 60_000 } }, now)
    expect(kept.parties[0]!.springs).toEqual({ [`${F}.3`]: now - 60_000 })
  })

  it('sets who leads, and orders the field from her', () => {
    const save = newSave('u', T0)
    const led = withLeader(save, 'p1', 112901)
    expect(led.parties[0]!.leader).toBe(112901)
    expect(fieldOrderOf(led.parties[0]!)).toEqual([112901, 106801, 106701, 111501, 113401])
    expect(withLeader(led, 'p1', 112901)).toBe(led)
    expect(withLeader(led, 'p1', 100703)).toBe(led)
  })
})
