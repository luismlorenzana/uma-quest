// The device save (copied from uma-rpg at 30a322a, its D32 and D260): one Dexie row holding the whole save, its last
// synced revision and a dirty flag. Safety copies sit beside it: a save kept on this device before anything replaced it,
// the newest five for each account.
import type { Dexie, Table } from 'dexie'
import { parseSave, SAVE_VERSION, versionOf, type Save } from '@quest/domain'

export interface SaveRow {
  id: 'main'
  /** Whose save this is; a different signed-in uid never reads it. */
  uid: string
  /** The server revision this save is based on (0 = never synced). */
  revision: number
  save: Save
  /** Changed since the last successful sync. */
  dirty: boolean
  /** When the server last held everything here, so "synced at" survives a restart. */
  lastSyncedAt: string | null
}

/** Why a safety copy exists: a newer save replaced unsynced changes, or this device's save couldn't be read (kept as it
 * was, for a later build that can). */
export type SafetyReason = 'replaced' | 'unreadable'
export interface SafetyCopy {
  id?: number
  uid: string
  reason: SafetyReason
  at: string
  revision: number
  save: unknown
}
/** The safety copies an account keeps on a device. */
export const SAFETY_COPIES = 5

let databasePromise: Promise<Dexie> | null = null
function database(): Promise<Dexie> {
  databasePromise ??= (async () => {
    const { default: DexieDb } = await import('dexie')
    const opened = new DexieDb('uma-quest')
    opened.version(1).stores({ save: 'id', safety: '++id, uid' })
    // Q4: measured plays waiting to sync (never part of the save).
    opened.version(2).stores({ save: 'id', safety: '++id, uid', measurements: 'id' })
    return opened
  })().catch((error: unknown) => {
    databasePromise = null
    throw error
  })
  return databasePromise
}
const saveTable = async (): Promise<Table<SaveRow, string>> => (await database()).table<SaveRow, string>('save')
const safetyTable = async (): Promise<Table<SafetyCopy, number>> => (await database()).table<SafetyCopy, number>('safety')

/** The account's safety copies, newest first. */
export async function safetyCopies(uid: string): Promise<SafetyCopy[]> {
  try {
    return (await (await safetyTable()).where('uid').equals(uid).sortBy('id')).reverse()
  } catch {
    return []
  }
}

/** Keeps a save, dropping the account's oldest past `SAFETY_COPIES`. False when it couldn't be kept: nothing may then
 * replace it. */
export async function addSafetyCopy(copy: Omit<SafetyCopy, 'id'>): Promise<boolean> {
  try {
    const table = await safetyTable()
    await table.add(copy)
    const stale = (await safetyCopies(copy.uid)).slice(SAFETY_COPIES).flatMap((c) => (c.id === undefined ? [] : [c.id]))
    await table.bulkDelete(stale)
    return true
  } catch {
    return false
  }
}

/** The device's save, migrated to the current version as it's read; `migrated` when it was stored at an older one. */
export async function readSaveRow(uid: string): Promise<(SaveRow & { migrated: boolean }) | null> {
  let row: SaveRow | undefined
  try {
    row = await (await saveTable()).get('main')
    if (!row || row.uid !== uid) return null
    // Older app versions stored older save versions: parse migrates them. An unreadable row is kept as a safety copy,
    // since boot then falls back to the server's save and writes over it.
    return { ...row, lastSyncedAt: row.lastSyncedAt ?? null, save: parseSave(row.save), migrated: versionOf(row.save) < SAVE_VERSION }
  } catch {
    if (row?.uid === uid) await addSafetyCopy({ uid, reason: 'unreadable', at: new Date().toISOString(), revision: row.revision, save: row.save })
    return null
  }
}

export async function writeSaveRow(row: SaveRow): Promise<void> {
  try {
    await (await saveTable()).put(row)
  } catch {
    // IndexedDB unavailable (private mode): the store still holds the save and sync still backs it up.
  }
}

// --- Measured plays waiting to sync (Q4) ---------------------------------------------------------------------------

const measurementTable = async (): Promise<Table<{ id: string; play: unknown }, string>> => (await database()).table('measurements')

/** Keeps a measured play on this device until it syncs. False when IndexedDB is unavailable. */
export async function queueMeasurement(id: string, play: unknown): Promise<boolean> {
  try {
    await (await measurementTable()).put({ id, play })
    return true
  } catch {
    return false
  }
}
export async function queuedMeasurements(): Promise<{ id: string; play: unknown }[]> {
  try {
    return await (await measurementTable()).toArray()
  } catch {
    return []
  }
}
export async function dropMeasurement(id: string): Promise<void> {
  try {
    await (await measurementTable()).delete(id)
  } catch {
    // Nothing to drop.
  }
}

/** For tests: empties every table. */
export async function clearDevice(): Promise<void> {
  await (await saveTable()).clear()
  await (await safetyTable()).clear()
  await (await measurementTable()).clear()
}
