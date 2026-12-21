import { readCanonCampaign, type ElarionFiles } from './pack'

// Dexie stores logical versions 1 and 2 as IndexedDB versions 10 and 20.
const RETIRED_VERSION = 30
const scopes = [
  {
    name: 'uma-quest',
    stores: ['save', 'safety'],
    schemas: { 0: [], 10: ['save', 'safety'], 20: ['measurements', 'save', 'safety'] },
    remaining: [[], ['measurements']],
  },
  {
    name: 'uma-quest-elarion',
    stores: ['expeditions', 'profiles', 'archives'],
    schemas: { 0: [], 10: ['expeditions'], 20: ['archives', 'expeditions', 'profiles'] },
    remaining: [[]],
  },
] as const

type Scope = typeof scopes[number]
type RetirementFailure = 'blocked' | 'schema' | 'unavailable'
type Retirement = { status: 'retired'; counts: Record<string, number> } | { status: RetirementFailure }
const pending = new WeakMap<IDBFactory, Map<string, Promise<Retirement>>>()

function matches(db: IDBDatabase, stores: readonly string[]) {
  return db.objectStoreNames.length === stores.length && stores.every(store => db.objectStoreNames.contains(store))
}

async function retireDatabase(factory: IDBFactory, scope: Scope): Promise<Retirement> {
  const operations = pending.get(factory) ?? new Map<string, Promise<Retirement>>()
  const existing = operations.get(scope.name)
  if (existing) return existing
  pending.set(factory, operations)

  const request = factory.open(scope.name, RETIRED_VERSION)
  const operation = new Promise<Retirement>(resolve => {
    let outcome: RetirementFailure = 'unavailable'
    const counts = Object.fromEntries(scope.stores.map(store => [store, 0]))
    request.onblocked = () => {
      // The request still queues in IndexedDB. When it is finally unblocked, abort that upgrade
      // so a new attempt can recheck the selection before any delete.
      outcome = 'blocked'
      resolve({ status: outcome })
    }
    request.onupgradeneeded = ({ oldVersion }) => {
      const db = request.result
      const transaction = request.transaction!
      if (outcome === 'blocked') {
        transaction.abort()
        return
      }
      const expected = (scope.schemas as Partial<Record<number, readonly string[]>>)[oldVersion]
      if (!expected || !matches(db, expected)) {
        outcome = 'schema'
        transaction.abort()
        return
      }
      for (const store of scope.stores) {
        if (!db.objectStoreNames.contains(store)) continue
        const count = transaction.objectStore(store).count()
        count.onsuccess = () => {
          counts[store] = count.result
          db.deleteObjectStore(store)
        }
      }
    }
    request.onerror = () => {
      operations.delete(scope.name)
      resolve({ status: request.error?.name === 'VersionError' ? 'schema' : outcome })
    }
    request.onsuccess = () => {
      const db = request.result
      const retired = scope.remaining.some(stores => matches(db, stores))
      db.close()
      operations.delete(scope.name)
      resolve(retired ? { status: 'retired', counts } : { status: 'schema' })
    }
  })
  operations.set(scope.name, operation)
  return operation
}

/** Called from an open Canon session. A pinned offline save alone cannot authorize retirement. */
export async function retireDeviceProgress(files?: ElarionFiles, factory = globalThis.indexedDB) {
  try {
    // Recheck the currently selected manifest, campaign and opening media via the normal signed reader.
    // Returning players may be playing a different exact saved pin.
    await readCanonCampaign(files)
    if (!factory) return null
    return await Promise.all(scopes.map(async scope => {
      const result = await retireDatabase(factory, scope).catch((): Retirement => ({ status: 'unavailable' }))
      return { database: scope.name, ...result }
    }))
  } catch {
    return null
  }
}
