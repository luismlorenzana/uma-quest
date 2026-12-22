// The production store against an in-memory Firestore: the `quest` database by name, revisions checked in a transaction,
// the save stored as JSON text, a backup before a newer version replaces a stored one, and the rescue. Invented data only.
import { newSave, SAVE_VERSION, touched, type Save } from '@quest/domain'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { CANON_SAVE_FAMILY, CANON_SAVE_SCHEMA, canonSnapshot, newCampaign, TWO_BANKS_V1 } from '@quest/domain/elarion'
import { CanonSaveConflict, FirestoreCanonSaveRepository } from '../elarion/canon-save.repository'
import { FirestoreSaveRepository } from './firestore-save.repository'
import { RevisionConflict } from './save.repository'

type Doc = Record<string, unknown>
const store = new Map<string, Doc>()
const databases: string[] = []
const SERVER_TIME = { serverTimestamp: true }

vi.mock('firebase-admin/app', () => ({ getApps: () => [{ name: 'app' }], initializeApp: () => ({ name: 'app' }) }))
vi.mock('firebase-admin/firestore', () => {
  const snapshot = (path: string) => ({ exists: store.has(path), data: () => (store.has(path) ? structuredClone(store.get(path)) : undefined) })
  const ref = (path: string) => ({ path, get: async () => snapshot(path), set: async (data: Doc) => { store.set(path, structuredClone(data)) } })
  const db = {
    collection: (name: string) => ({ doc: (id: string) => ref(`${name}/${id}`) }),
    runTransaction: async <T>(fn: (tx: unknown) => Promise<T>): Promise<T> => {
      const writes: [string, Doc][] = []
      const result = await fn({ get: async (r: { path: string }) => snapshot(r.path), set: (r: { path: string }, data: Doc) => { writes.push([r.path, data]) } })
      for (const [path, data] of writes) store.set(path, structuredClone(data))
      return result
    },
  }
  return {
    getFirestore: (_app: unknown, database: string) => { databases.push(database); return db },
    FieldValue: { serverTimestamp: () => SERVER_TIME },
  }
})

describe('the canon Firestore namespace', () => {
  it('keeps canon uploads transactional and outside the retired saves collection', async () => {
    store.clear()
    databases.length = 0
    const retired = { revision: 12, save: '{ "retired": true }' }
    store.set('saves/u', retired)
    if (TWO_BANKS_V1.schema !== 2) throw new Error('Expected the invented sister pair')
    const sha256 = 'f'.repeat(64)
    const snapshot = canonSnapshot({
      schema: CANON_SAVE_SCHEMA, family: CANON_SAVE_FAMILY, crownbearer: { name: 'Aven', pronouns: 'they' },
      ref: { kind: 'authored', release: 'fixture-canon', manifest: { path: 'elarion/releases/fixture-canon.' + sha256 + '.json', sha256, bytes: 10 } },
      campaign: newCampaign({ ...TWO_BANKS_V1, canon: { opening: 'river-plan', hub: { district: 'river', place: 'village', venue: 'hub' } } }),
      receipts: [],
    })
    const first = new FirestoreCanonSaveRepository('quest')
    expect(await first.load('u')).toEqual({ revision: 0, snapshot: null })
    expect(await first.put('u', 0, snapshot)).toEqual({ revision: 1, snapshot })
    const second = new FirestoreCanonSaveRepository('quest')
    expect(await second.load('u')).toEqual({ revision: 1, snapshot })
    expect(await second.load('v')).toEqual({ revision: 0, snapshot: null })
    const advanced = { ...snapshot, campaign: { ...snapshot.campaign, revision: 1 } }
    await expect(second.put('u', 0, advanced)).rejects.toBeInstanceOf(CanonSaveConflict)
    expect(await second.put('u', 1, advanced)).toEqual({ revision: 2, snapshot: advanced })
    expect(store.get('saves/u')).toEqual(retired)
    expect([...store.keys()].sort()).toEqual(['canonSoulSaves/u', 'saves/u'])
    expect(databases).toEqual(['quest', 'quest'])
  })
})

const T0 = '2026-11-08T12:00:00.000Z'
const T1 = '2026-11-08T12:05:00.000Z'

describe('the Firestore save store', () => {
  beforeEach(() => { store.clear(); databases.length = 0 })

  it('opens the database it is given, never (default)', async () => {
    await new FirestoreSaveRepository('quest').load('u')
    expect(databases).toEqual(['quest'])
  })

  it('stores the save as JSON text with its revision, and never touches account.updatedAt', async () => {
    const repo = new FirestoreSaveRepository('quest')
    const save = touched(newSave('u', T0), T1)
    expect(await repo.put('u', 0, save, 1)).toEqual({ revision: 1, save })
    const doc = store.get('saves/u')!
    expect(doc).toEqual({ revision: 1, save: JSON.stringify(save), storedAt: SERVER_TIME })
    expect((JSON.parse(doc.save as string) as Save).account.updatedAt).toBe(T1)
    expect(await repo.load('u')).toEqual({ revision: 1, save })
  })

  it('refuses a stale revision with what is stored, writing nothing', async () => {
    const repo = new FirestoreSaveRepository('quest')
    await repo.put('u', 0, newSave('u', T0), SAVE_VERSION)
    const before = structuredClone(store.get('saves/u'))
    const error = await repo.put('u', 5, newSave('u', T1), SAVE_VERSION).catch((e: unknown) => e)
    expect(error).toBeInstanceOf(RevisionConflict)
    expect((error as RevisionConflict).current).toEqual({ revision: 1, save: newSave('u', T0) })
    expect(store.get('saves/u')).toEqual(before)
  })

  it('refuses an upload older than the stored version (uma-rpg D45)', async () => {
    store.set('saves/u', { revision: 2, save: JSON.stringify({ version: 1, account: newSave('u', T0).account }) })
    await expect(new FirestoreSaveRepository('quest').put('u', 2, newSave('u', T1), 0)).rejects.toBeInstanceOf(RevisionConflict)
  })

  it.each([
    ['v1', { version: 1, account: newSave('u', T0).account }],
    ['v2', { version: 2, account: newSave('u', T0).account, run: null }],
    ['v3', { version: 3, account: newSave('u', T0).account, run: null, gold: 340, bag: { tonic: 2, 'party-meal': 0, revive: 0 }, leader: 112901,
      story: { flags: ['stand-in.opened'], chapters: { 'stand-in': 'open' }, places: ['warrior-town', 'forest'] } }],
  ])('backs up a stored %s save when the newest version replaces it', async (name, stored) => {
    const old = JSON.stringify(stored)
    store.set('saves/u', { revision: 2, save: old })
    await new FirestoreSaveRepository('quest').put('u', 2, touched(newSave('u', T0), T1), SAVE_VERSION)
    expect(store.get(`saveBackups/u-${name}`)).toMatchObject({ save: old, revision: 2 })
    expect((JSON.parse(store.get('saves/u')!.save as string) as Save).version).toBe(SAVE_VERSION)
    expect(SAVE_VERSION).toBe(4)
  })

  it('makes no backup while the version stays the same', async () => {
    const repo = new FirestoreSaveRepository('quest')
    await repo.put('u', 0, newSave('u', T0), SAVE_VERSION)
    await repo.put('u', 1, touched(newSave('u', T0), T1), SAVE_VERSION)
    expect([...store.keys()].filter((k) => k.startsWith('saveBackups/'))).toEqual([])
  })

  it('keeps a refused upload in saveRescues, newest only', async () => {
    const repo = new FirestoreSaveRepository('quest')
    await repo.rescue('u', { first: true }, 'one')
    await repo.rescue('u', { second: true }, 'two')
    expect(store.get('saveRescues/u')).toEqual({ upload: JSON.stringify({ second: true }), reason: 'two', rescuedAt: SERVER_TIME })
  })
})
