import { describe, expect, it } from 'vitest'
import { HOME_TOWN, migrateV1, migrateV2, newSave, parseSave, parseSaveEnvelope, parseSavePut, resolveConflict, SAVE_VERSION, SaveParseError, touched, versionOf, type Run, type Save } from './save'

const T0 = '2026-11-08T12:00:00.000Z'
const T1 = '2026-11-08T12:05:00.000Z'

const RUN: Run = {
  dungeonId: 'forest', seed: 4_000_000_000, floor: 3, waystone: 3,
  party: [{ outfitId: 106801, hp: 120, mp: 10, down: false }, { outfitId: 106701, hp: 0, mp: 4, down: true }],
  chests: ['1.0', '2.1'], roomsSeen: ['1.0', '1.3', '3.2'], fightCount: 12, beaten: ['3.miniboss'], springs: { 1: T0 },
}
const withRun = (run: unknown): unknown => ({ ...newSave('u1', T0), run })
const v2 = (run: unknown = null): unknown => ({ version: 2, account: newSave('u1', T0).account, run })

const FRESH = { run: null, gold: 0, bag: { tonic: 0, 'party-meal': 0, revive: 0 }, leader: null, story: { flags: [], chapters: {}, places: [HOME_TOWN] } }

describe('save v3', () => {
  it('is version 3', () => expect(SAVE_VERSION).toBe(3))

  it('starts an account with both dates at now, no run, no gold and the story unstarted in the home town', () => {
    expect(newSave('u1', T0)).toEqual({ version: 3, account: { uid: 'u1', createdAt: T0, updatedAt: T0 }, ...FRESH })
  })

  it('moves only updatedAt on a change', () => {
    const save = newSave('u1', T0)
    expect(touched(save, T1)).toEqual({ version: 3, account: { uid: 'u1', createdAt: T0, updatedAt: T1 }, ...FRESH })
    expect(save.account.updatedAt).toBe(T0)
  })

  it('round-trips gold, the bag, the leader and the story', () => {
    const save: Save = { ...newSave('u1', T0), gold: 340, bag: { tonic: 2, 'party-meal': 1, revive: 0 }, leader: 112901,
      story: { flags: ['stand-in.opened', 'stand-in.boss'], chapters: { 'stand-in': 'open' }, places: [HOME_TOWN, 'forest'] } }
    expect(parseSave(JSON.parse(JSON.stringify(save)))).toEqual(save)
  })

  it('refuses a broken story, bag or leader, naming the path', () => {
    const base = newSave('u1', T0)
    expect(() => parseSave({ ...base, gold: -1 })).toThrow('save.gold')
    expect(() => parseSave({ ...base, bag: { tonic: 1 } })).toThrow('save.bag.party-meal')
    expect(() => parseSave({ ...base, bag: { ...base.bag, elixir: 1 } })).toThrow(/unknown keys elixir/)
    expect(() => parseSave({ ...base, leader: 0 })).toThrow('save.leader')
    expect(() => parseSave({ ...base, story: { ...base.story, flags: ['Opened!'] } })).toThrow('save.story.flags[0]')
    expect(() => parseSave({ ...base, story: { ...base.story, chapters: { 'stand-in': 'half' } } })).toThrow('save.story.chapters.stand-in')
    expect(() => parseSave({ ...base, story: { ...base.story, places: [HOME_TOWN, HOME_TOWN] } })).toThrow(/no repeats/)
    expect(() => parseSave({ ...base, story: { ...base.story, at: 'inn' } })).toThrow(/unknown keys at/)
  })

  it('round-trips a run through JSON', () => {
    const save: Save = { ...newSave('u1', T0), run: RUN }
    expect(parseSave(JSON.parse(JSON.stringify(save)))).toEqual(save)
  })

  it('never holds where the party stands', () => {
    expect(() => parseSave(withRun({ ...RUN, at: { x: 3, z: 4 } }))).toThrow(/save\.run: unknown keys at/)
  })

  it('refuses a broken run, naming the path', () => {
    expect(() => parseSave(withRun({ ...RUN, floor: 6 }))).toThrow('save.run.floor')
    expect(() => parseSave(withRun({ ...RUN, waystone: 0 }))).toThrow('save.run.waystone')
    expect(() => parseSave(withRun({ ...RUN, seed: -1 }))).toThrow('save.run.seed')
    expect(() => parseSave(withRun({ ...RUN, party: [] }))).toThrow('save.run.party')
    expect(() => parseSave(withRun({ ...RUN, party: [RUN.party[0], RUN.party[0]] }))).toThrow(/each Uma once/)
    expect(() => parseSave(withRun({ ...RUN, party: [{ ...RUN.party[0], down: true }] }))).toThrow('save.run.party[0].down')
    expect(() => parseSave(withRun({ ...RUN, chests: ['1.0', '1.0'] }))).toThrow(/no repeats/)
    expect(() => parseSave(withRun({ ...RUN, roomsSeen: ['Room 1'] }))).toThrow('save.run.roomsSeen[0]')
    expect(() => parseSave(withRun({ ...RUN, springs: { 6: T0 } }))).toThrow(/unknown keys 6/)
    expect(() => parseSave(withRun({ ...RUN, springs: { 1: 'later' } }))).toThrow('save.run.springs.1')
    expect(() => parseSave({ version: 3, account: newSave('u1', T0).account })).toThrow('save.run')
  })
})

describe('migration', () => {
  const v1 = { version: 1, account: { uid: 'u1', createdAt: T0, updatedAt: T1 } }
  it('reads a v1 save as v3 with no run', () => {
    expect(parseSave(v1)).toEqual({ version: 3, account: v1.account, ...FRESH })
    expect(migrateV1(v1 as never)).toEqual({ version: 2, account: v1.account, run: null })
  })
  it('reads a v2 save as v3, keeping its run', () => {
    expect(parseSave(v2(RUN))).toEqual({ version: 3, account: newSave('u1', T0).account, ...FRESH, run: RUN })
    expect(migrateV2({ version: 2, account: v1.account, run: null })).toEqual({ version: 3, account: v1.account, ...FRESH })
  })
  it('keeps v2 strict: a v2 save never carries gold', () => {
    expect(() => parseSave({ ...(v2() as object), gold: 1 })).toThrow(/unknown keys gold/)
  })
  it('never moves updatedAt migrating', () => expect(parseSave(v1).account.updatedAt).toBe(T1))
  it('keeps v1 strict: a v1 save never carries a run', () => {
    expect(() => parseSave({ ...v1, run: null })).toThrow(/unknown keys run/)
  })
  it('migrates an upload, keeping the version sent', () => {
    expect(parseSavePut({ baseRevision: 1, save: v1 })).toEqual({ baseRevision: 1, save: parseSave(v1), sentVersion: 1 })
  })

  it('round-trips through JSON', () => {
    const save = newSave('u1', T0)
    expect(parseSave(JSON.parse(JSON.stringify(save)))).toEqual(save)
  })

  it('never moves updatedAt while parsing', () => {
    expect(parseSave(touched(newSave('u1', T0), T1)).account.updatedAt).toBe(T1)
  })
})

describe('the conflict rule (uma-rpg D32)', () => {
  const older = newSave('u1', T0)
  const newer = touched(older, T1)
  it('keeps the save changed last, whole', () => {
    expect(resolveConflict(older, newer)).toBe(newer)
    expect(resolveConflict(newer, older)).toBe(newer)
  })
  it("keeps this device's on a tie", () => {
    const other = newSave('u1', T0)
    expect(resolveConflict(older, other)).toBe(older)
  })
})

describe('parsing', () => {
  it('refuses unknown keys, so an older client never half-writes a newer save', () => {
    expect(() => parseSave({ ...newSave('u1', T0), elixirs: 5 })).toThrow(/unknown keys elixirs/)
    expect(() => parseSave({ version: 1, account: { ...newSave('u1', T0).account, name: 'x' } })).toThrow(/save\.account: unknown keys name/)
  })
  it('refuses a version newer than this app', () => {
    expect(() => parseSave({ ...newSave('u1', T0), version: 4 })).toThrow(/newer than this app/)
  })
  it('refuses a missing or broken version', () => {
    expect(() => parseSave({ account: newSave('u1', T0).account })).toThrow(SaveParseError)
    expect(() => parseSave(null)).toThrow(SaveParseError)
  })
  it('refuses bad dates and an empty uid, naming the path', () => {
    expect(() => parseSave({ version: 1, account: { uid: 'u1', createdAt: 'soon', updatedAt: T0 } })).toThrow('save.account.createdAt')
    expect(() => parseSave({ version: 1, account: { uid: '', createdAt: T0, updatedAt: T0 } })).toThrow('save.account.uid')
  })
  it('reads the version a value claims', () => {
    expect(versionOf({ version: 1 })).toBe(1)
    expect(versionOf({ version: '1' })).toBe(0)
    expect(versionOf(null)).toBe(0)
  })
  it('parses an upload with the version sent', () => {
    const put = parseSavePut({ baseRevision: 3, save: newSave('u1', T0) })
    expect(put).toEqual({ baseRevision: 3, save: newSave('u1', T0), sentVersion: 3 })
    expect(() => parseSavePut({ baseRevision: -1, save: newSave('u1', T0) })).toThrow('body.baseRevision')
    expect(() => parseSavePut({ baseRevision: 0, save: newSave('u1', T0), extra: 1 })).toThrow(/unknown keys extra/)
  })
  it('parses the envelope the API returns, empty or full', () => {
    expect(parseSaveEnvelope({ revision: 0, save: null })).toEqual({ revision: 0, save: null })
    expect(parseSaveEnvelope({ revision: 2, save: newSave('u1', T0) })).toEqual({ revision: 2, save: newSave('u1', T0) })
  })
})
