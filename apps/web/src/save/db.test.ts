import 'fake-indexeddb/auto'
import { newSave } from '@quest/domain'
import { beforeEach, describe, expect, it } from 'vitest'
import { addSafetyCopy, clearDevice, readSaveRow, SAFETY_COPIES, safetyCopies, writeSaveRow } from './db'

const T0 = '2026-11-08T12:00:00.000Z'

describe('the device save', () => {
  beforeEach(() => clearDevice())

  it('round-trips the save row for its own account only', async () => {
    await writeSaveRow({ id: 'main', uid: 'a', revision: 2, save: newSave('a', T0), dirty: false, lastSyncedAt: T0 })
    expect(await readSaveRow('a')).toEqual({ id: 'main', uid: 'a', revision: 2, save: newSave('a', T0), dirty: false, lastSyncedAt: T0, migrated: false })
    expect(await readSaveRow('b')).toBeNull()
  })

  it('reads a row an older app stored, migrated, and says so (Q20: v3 → v4)', async () => {
    const v3 = { version: 3, account: { uid: 'a', createdAt: T0, updatedAt: T0 }, run: null, gold: 5, bag: { tonic: 0, 'party-meal': 0, revive: 0 }, leader: null,
      story: { flags: [], chapters: {}, places: ['warrior-town'] } }
    await writeSaveRow({ id: 'main', uid: 'a', revision: 3, save: v3 as never, dirty: false, lastSyncedAt: T0 })
    const row = await readSaveRow('a')
    expect(row).toMatchObject({ revision: 3, dirty: false, migrated: true, save: { version: 4, gold: 5, account: v3.account } })
  })

  it('keeps an unreadable row as a safety copy and reads as empty', async () => {
    await writeSaveRow({ id: 'main', uid: 'a', revision: 1, save: { version: 9 } as never, dirty: true, lastSyncedAt: null })
    expect(await readSaveRow('a')).toBeNull()
    expect((await safetyCopies('a')).map((c) => c.reason)).toEqual(['unreadable'])
  })

  it('keeps the newest five safety copies an account', async () => {
    for (let i = 0; i < SAFETY_COPIES + 2; i++) await addSafetyCopy({ uid: 'a', reason: 'replaced', at: T0, revision: i, save: newSave('a', T0) })
    await addSafetyCopy({ uid: 'b', reason: 'replaced', at: T0, revision: 99, save: newSave('b', T0) })
    expect((await safetyCopies('a')).map((c) => c.revision)).toEqual([6, 5, 4, 3, 2])
    expect((await safetyCopies('b')).map((c) => c.revision)).toEqual([99])
  })
})
