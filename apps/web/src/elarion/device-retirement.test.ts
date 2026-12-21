import 'fake-indexeddb/auto'
import { createHash } from 'node:crypto'
import { ELARION_CANON_POINTER, type AuthoredRef } from '@quest/domain/elarion'
import { IDBFactory } from 'fake-indexeddb'
import { describe, expect, it, vi } from 'vitest'
import { retireDeviceProgress } from './device-retirement'
import { readCampaignRelease, readCanonCampaign } from './pack'
import { adoptRelease, loadCanonProfile, saveExpeditionAction, startCanonProfile } from './save'
import { input, opening } from './test-canon-content'
import { contentSource } from './test-content'

const concord = 'uma-quest'
const elarion = 'uma-quest-elarion'
const canon = 'uma-quest-canon'
const concordSeed = { save: ['invented game'], safety: ['first copy', 'second copy'], measurements: ['sample timing'] }
const expeditionSeed = { expeditions: ['old expedition'], profiles: ['old profile'], archives: ['old archive'] }
const select = (source: ReturnType<typeof contentSource>, ref: AuthoredRef) =>
  source.objects.set(ELARION_CANON_POINTER, JSON.stringify({ schema: 1, selected: ref }))

function request<T>(result: IDBRequest<T>) {
  return new Promise<T>((resolve, reject) => {
    result.onsuccess = () => resolve(result.result)
    result.onerror = () => reject(result.error)
  })
}

async function seed(factory: IDBFactory, name: string, version: number, stores: Record<string, string[]>) {
  const open = factory.open(name, version)
  open.onupgradeneeded = () => {
    for (const [table, rows] of Object.entries(stores)) {
      const store = open.result.createObjectStore(table)
      rows.forEach((row, index) => store.add(row, index))
    }
  }
  const db = await request(open)
  db.close()
}

async function inspect(factory: IDBFactory, name: string) {
  const db = await request(factory.open(name))
  try {
    const tables = Array.from(db.objectStoreNames)
    const rows = tables.length ? await Promise.all(tables.map(table =>
      request(db.transaction(table).objectStore(table).getAll()))) : []
    return { version: db.version, stores: Object.fromEntries(tables.map((table, i) => [table, rows[i]])) }
  } finally {
    db.close()
  }
}

describe('retired Quest device progress', () => {
  it('checks the fresh canon selector and the exact opening image before opening any retired database', async () => {
    const factory = new IDBFactory()
    await seed(factory, concord, 20, concordSeed)
    const open = vi.spyOn(factory, 'open')
    const source = contentSource()
    const approvedBytes = 'invented approved stage picture'
    const sha256 = createHash('sha256').update(approvedBytes).digest('hex')
    const path = 'elarion/art/opening-picture.' + sha256 + '.png'
    const story = source.stage('retirement-story', input)
    const { ref, presentation } = source.stageDetached('retirement-scope', story, {
      ...input.presentation, scenes: { [opening]: { splash: 'hall-picture' } },
      files: { 'hall-picture': { path, bytes: Buffer.byteLength(approvedBytes), sha256, width: 32, height: 32 } },
    })

    expect(await retireDeviceProgress(source.client, factory)).toBeNull()
    select(source, ref)
    const presentationBody = source.objects.get(presentation.path)!
    source.objects.delete(presentation.path)
    expect(await retireDeviceProgress(source.client, factory)).toBeNull()
    expect(source.reads).toContain(story.manifest.path)
    expect(open).not.toHaveBeenCalled()
    source.objects.set(presentation.path, presentationBody)
    source.objects.set(path, 'invented tampered bytes')
    expect(await retireDeviceProgress(source.client, factory)).toBeNull()
    expect(source.reads).toContain(path)
    source.objects.set(path, approvedBytes)
    const differentRef = source.stage('retirement-scope-changed', input)
    let selectorReads = 0
    const changing = {
      pack: (key: string, pin?: Parameters<typeof source.client.pack>[1]) => {
        if (key === ELARION_CANON_POINTER && ++selectorReads === 2) {
          select(source, differentRef)
        }
        return source.client.pack(key, pin)
      },
    }
    expect(await retireDeviceProgress(changing, factory)).toBeNull()
    expect(open).not.toHaveBeenCalled()
    expect(await inspect(factory, concord)).toEqual({ version: 20, stores: concordSeed })

    select(source, ref)
    expect((await retireDeviceProgress(source.client, factory))?.[0]).toMatchObject({ status: 'retired' })
  })

  it('clears only audited progress, fences stale writers, and preserves a saved canon chapter and archive on repeat', async () => {
    const factory = indexedDB
    const otherOrigin = new IDBFactory()
    const privateStores = [
      ['firebaseLocalStorageDb', { firebaseLocalStorage: ['invented login'] }],
      ['uma-platform', { account: ['invented account'] }],
    ] as const
    await Promise.all([
      seed(factory, concord, 20, concordSeed), seed(factory, elarion, 20, expeditionSeed),
      seed(otherOrigin, concord, 20, concordSeed), seed(otherOrigin, elarion, 20, expeditionSeed),
      ...privateStores.map(([name, store]) => seed(factory, name, 1,
        Object.fromEntries(Object.entries(store).map(([key, rows]) => [key, [...rows]])))),
    ])
    const source = contentSource()
    const ref = source.stage('market-retirement-first', input)
    select(source, ref)
    const started = await startCanonProfile('retirement-test', ref, { name: 'Rowan', pronouns: 'she' }, source.client)
    const { release } = started
    let profile = started.profile
    expect(profile.campaign).toMatchObject({ scene: opening, cursor: 0 })
    profile = await saveExpeditionAction(profile, release, { kind: 'next' })
    profile = await saveExpeditionAction(profile, release, { kind: 'choose', id: 'cup', option: 'hold' })
    profile = await saveExpeditionAction(profile, release, { kind: 'next' })
    const next = source.stage('market-retirement-second', { ...input, name: 'The Market Returns' }, ref, 'append-only-v1')
    select(source, next)
    profile = await adoptRelease(profile, release, await readCanonCampaign(source.client))
    const savedCanon = await inspect(factory, canon)
    expect(savedCanon.stores.archives).toEqual([expect.objectContaining({ ref })])

    expect(await retireDeviceProgress(source.client, factory)).toEqual([
      { database: concord, status: 'retired', counts: { save: 1, safety: 2 } },
      { database: elarion, status: 'retired', counts: { expeditions: 1, profiles: 1, archives: 1 } },
    ])
    expect(await inspect(factory, concord)).toEqual({ version: 30, stores: { measurements: concordSeed.measurements } })
    expect(await inspect(factory, elarion)).toEqual({ version: 30, stores: {} })
    for (const name of [concord, elarion]) {
      await expect(request(factory.open(name, 20))).rejects.toMatchObject({ name: 'VersionError' })
    }
    expect(await retireDeviceProgress(source.client, factory)).toEqual([
      { database: concord, status: 'retired', counts: { save: 0, safety: 0 } },
      { database: elarion, status: 'retired', counts: { expeditions: 0, profiles: 0, archives: 0 } },
    ])
    expect(await inspect(factory, canon)).toEqual(savedCanon)
    expect(await loadCanonProfile('retirement-test')).toEqual(profile)
    expect(profile.receipts).toContainEqual(expect.objectContaining({ kind: 'chapter', chapter: opening, ref }))
    expect((await readCampaignRelease(ref, source.client)).input.scenes[opening]).toEqual(input.scenes[opening])
    for (const [name, stores] of privateStores) expect(await inspect(factory, name)).toEqual({ version: 1, stores })
    expect(await inspect(otherOrigin, concord)).toEqual({ version: 20, stores: concordSeed })
    expect(await inspect(otherOrigin, elarion)).toEqual({ version: 20, stores: expeditionSeed })
  })

  it('leaves a blocked old tab intact until a new verified attempt can retire its database', async () => {
    const factory = new IDBFactory()
    const source = contentSource()
    const ref = source.stage('market-blocked', input)
    select(source, ref)
    await seed(factory, concord, 20, concordSeed)
    await seed(factory, elarion, 10, { expeditions: expeditionSeed.expeditions })
    const tab = await request(factory.open(concord, 20))
    try {
      expect(await retireDeviceProgress(source.client, factory)).toEqual([
        { database: concord, status: 'blocked' },
        { database: elarion, status: 'retired', counts: { expeditions: 1, profiles: 0, archives: 0 } },
      ])
      expect(await request(tab.transaction('save').objectStore('save').getAll())).toEqual(concordSeed.save)
      expect((await retireDeviceProgress(source.client, factory))?.[0]?.status).toBe('blocked')
      source.objects.delete(ELARION_CANON_POINTER)
    } finally {
      tab.close()
    }

    expect(await inspect(factory, concord)).toEqual({ version: 20, stores: concordSeed })
    expect(await retireDeviceProgress(source.client, factory)).toBeNull()
    select(source, ref)
    expect((await retireDeviceProgress(source.client, factory))?.[0]).toEqual({
      database: concord, status: 'retired', counts: { save: 1, safety: 2 },
    })
  })

  it('fences absent retired progress and leaves an unexpected schema intact', async () => {
    const factory = new IDBFactory()
    const unknown = { ...expeditionSeed, future: ['unknown data'] }
    await seed(factory, elarion, 20, unknown)
    const source = contentSource()
    select(source, source.stage('market-schema', input))
    expect(await retireDeviceProgress(source.client, factory)).toEqual([
      { database: concord, status: 'retired', counts: { save: 0, safety: 0 } },
      { database: elarion, status: 'schema' },
    ])
    await expect(request(factory.open(concord, 10))).rejects.toMatchObject({ name: 'VersionError' })
    expect(await inspect(factory, elarion)).toEqual({ version: 20, stores: unknown })
  })
})
