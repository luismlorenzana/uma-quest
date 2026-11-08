import { describe, expect, it } from 'vitest'
import { migrateV1, newSave, parseSave, parseSaveEnvelope, parseSavePut, resolveConflict, SAVE_VERSION, SaveParseError, touched, versionOf, type Run, type Save } from './save'

const T0 = '2026-11-08T12:00:00.000Z'
const T1 = '2026-11-08T12:05:00.000Z'

const RUN: Run = {
  dungeonId: 'forest', seed: 4_000_000_000, floor: 3, waystone: 3,
  party: [{ outfitId: 106801, hp: 120, mp: 10, down: false }, { outfitId: 106701, hp: 0, mp: 4, down: true }],
  chests: ['1.0', '2.1'], roomsSeen: ['1.0', '1.3', '3.2'], fightCount: 12, beaten: ['3.miniboss'], springs: { 1: T0 },
}
const withRun = (run: unknown): unknown => ({ ...newSave('u1', T0), run })

describe('save v2', () => {
  it('is version 2', () => expect(SAVE_VERSION).toBe(2))

  it('starts an account with both dates at now and no run', () => {
    expect(newSave('u1', T0)).toEqual({ version: 2, account: { uid: 'u1', createdAt: T0, updatedAt: T0 }, run: null })
  })

  it('moves only updatedAt on a change', () => {
    const save = newSave('u1', T0)
    expect(touched(save, T1)).toEqual({ version: 2, account: { uid: 'u1', createdAt: T0, updatedAt: T1 }, run: null })
    expect(save.account.updatedAt).toBe(T0)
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
    expect(() => parseSave({ version: 2, account: newSave('u1', T0).account })).toThrow('save.run')
  })
})

describe('migration', () => {
  const v1 = { version: 1, account: { uid: 'u1', createdAt: T0, updatedAt: T1 } }
  it('reads a v1 save as v2 with no run', () => {
    expect(parseSave(v1)).toEqual({ version: 2, account: v1.account, run: null })
    expect(migrateV1(v1 as never)).toEqual({ version: 2, account: v1.account, run: null })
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
    expect(() => parseSave({ ...newSave('u1', T0), gold: 5 })).toThrow(/unknown keys gold/)
    expect(() => parseSave({ version: 1, account: { ...newSave('u1', T0).account, name: 'x' } })).toThrow(/save\.account: unknown keys name/)
  })
  it('refuses a version newer than this app', () => {
    expect(() => parseSave({ version: 3, account: newSave('u1', T0).account, run: null })).toThrow(/newer than this app/)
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
    expect(put).toEqual({ baseRevision: 3, save: newSave('u1', T0), sentVersion: 2 })
    expect(() => parseSavePut({ baseRevision: -1, save: newSave('u1', T0) })).toThrow('body.baseRevision')
    expect(() => parseSavePut({ baseRevision: 0, save: newSave('u1', T0), extra: 1 })).toThrow(/unknown keys extra/)
  })
  it('parses the envelope the API returns, empty or full', () => {
    expect(parseSaveEnvelope({ revision: 0, save: null })).toEqual({ revision: 0, save: null })
    expect(parseSaveEnvelope({ revision: 2, save: newSave('u1', T0) })).toEqual({ revision: 2, save: newSave('u1', T0) })
  })
})
