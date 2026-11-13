// The game store and its sync engine (copied from uma-rpg at 30a322a, its D32 and D260, cut to save v1): the save lives
// on the device (Dexie) and in a Zustand store; every change writes both and schedules a background sync. Play never
// waits on the network. From save v4 (Q20) a run belongs to the active party.
import { activeParty, freshSave, touched, withPartyRun, type PartyRun, type Save } from '@quest/domain'
import { create } from 'zustand'
import { conflictEnvelope, saveApi } from '../api/client'
import { addSafetyCopy, readSaveRow, writeSaveRow } from './db'
import { reconcile } from './reconcile'

export type GameStatus = 'idle' | 'booting' | 'ready'
export type SyncStatus = 'idle' | 'syncing' | 'synced' | 'offline' | 'error'

export interface GameState {
  uid: string | null
  status: GameStatus
  save: Save | null
  /** The server revision the save is based on (0 = never synced). */
  revision: number
  dirty: boolean
  sync: SyncStatus
  lastSyncedAt: string | null
  /** When a newer save last replaced this device's unsynced changes: a safety copy holds them. */
  replacedAt: string | null
}

const INITIAL: GameState = { uid: null, status: 'idle', save: null, revision: 0, dirty: false, sync: 'idle', lastSyncedAt: null, replacedAt: null }

export const useGame = create<GameState>(() => INITIAL)

const nowIso = () => new Date().toISOString()

function persist(): Promise<void> {
  const { uid, save, revision, dirty, lastSyncedAt } = useGame.getState()
  if (!uid || !save) return Promise.resolve()
  return writeSaveRow({ id: 'main', uid, revision, save, dirty, lastSyncedAt })
}

/**
 * Opens the device save, else the server's, else starts the account (save v1 needs no first-launch step). Safe to call
 * again for the same uid.
 */
export async function boot(uid: string): Promise<void> {
  const state = useGame.getState()
  if (state.uid === uid && state.status !== 'idle') return
  useGame.setState({ ...INITIAL, uid, status: 'booting' })
  const row = await readSaveRow(uid)
  if (row) {
    // A save an older app stored here was migrated as it was read (Q20: v3 → v4). It uploads once as it is, so the server
    // keeps its own backup of the older version; `updatedAt` stays where the player last left it.
    useGame.setState({ status: 'ready', save: row.save, revision: row.revision, dirty: row.dirty || row.migrated, lastSyncedAt: row.lastSyncedAt })
    if (row.migrated) await persist()
    void syncNow()
    return
  }
  try {
    const remote = await saveApi.load()
    if (remote.save) {
      useGame.setState({ status: 'ready', save: remote.save, revision: remote.revision, dirty: false, sync: 'synced', lastSyncedAt: nowIso() })
      await persist()
      return
    }
  } catch {
    // Offline on a fresh device: start the account here; sync adopts the server's if it turns out to hold one (D11).
  }
  useGame.setState({ status: 'ready' })
  // A new account starts empty (Q64): the title offers New game, the opening and Choose five.
  await commit(freshSave(uid, nowIso()))
}

export function resetGame(): void {
  useGame.setState(INITIAL)
}

/** Every change to the save goes through here: the store, the device, then a sync (soon, so a run's many small changes
 * share one upload). */
async function commit(save: Save, syncDelayMs = 0): Promise<void> {
  useGame.setState({ save, dirty: true })
  await persist()
  scheduleSync(syncDelayMs)
}

/** The active party's run changed (Q11, Q20): the save holds it at once on the device, and syncs a few seconds later.
 * Moves `account.updatedAt`, as the player's own change. `null` ends the run. */
export async function saveRun(run: PartyRun | null): Promise<void> {
  await changeSave((save) => {
    const party = activeParty(save)
    return party ? withPartyRun(save, party.id, run, Date.now()) : save
  })
}

/** Any other change the player makes (Q12: gold, the bag, the leader, the story): the same as a run's. A change that
 * returns the save as it was writes nothing. */
export async function changeSave(change: (save: Save) => Save): Promise<void> {
  const { save } = useGame.getState()
  if (!save) return
  const next = change(save)
  if (next === save) return
  await commit(touched(next, nowIso()), 3_000)
}

// --- Sync -------------------------------------------------------------------------------------------------------

let timer: ReturnType<typeof setTimeout> | null = null
let running: Promise<void> | null = null
let again = false

function scheduleSync(delayMs = 1500): void {
  if (timer) clearTimeout(timer)
  timer = setTimeout(() => {
    timer = null
    void syncNow()
  }, delayMs)
}

/** One sync pass: read the server, then adopt, push, or do nothing (reconcile.ts). Concurrent calls coalesce. */
export function syncNow(): Promise<void> {
  if (running) {
    again = true
    return running
  }
  running = (async () => {
    do {
      again = false
      await syncPass()
    } while (again)
  })().finally(() => {
    running = null
  })
  return running
}

async function syncPass(): Promise<void> {
  const start = useGame.getState()
  if (!start.uid || !start.save) return
  useGame.setState({ sync: 'syncing' })
  try {
    let remote = await saveApi.load()
    for (let attempt = 0; attempt < 3; attempt++) {
      const local = useGame.getState()
      const step = reconcile(local, remote)
      if (step.kind === 'none') break
      if (step.kind === 'adopt') {
        if (useGame.getState().save !== local.save) {
          again = true // changed meanwhile: decide again next pass
          break
        }
        // Unsynced changes are never replaced without a copy: no copy, no adopt.
        if (step.replacesUnsynced && local.save) {
          const kept = await addSafetyCopy({ uid: start.uid, reason: 'replaced', at: nowIso(), revision: local.revision, save: local.save })
          if (!kept) throw new Error('no safety copy')
          if (useGame.getState().save !== local.save) {
            again = true
            break
          }
        }
        useGame.setState({ save: step.envelope.save, revision: step.envelope.revision, dirty: false, ...(step.replacesUnsynced ? { replacedAt: nowIso() } : {}) })
        await persist()
        break
      }
      try {
        const stored = await saveApi.put(step.baseRevision, step.save)
        const changedSince = useGame.getState().save !== step.save
        useGame.setState({ revision: stored.revision, dirty: changedSince })
        await persist()
        if (changedSince) again = true
        break
      } catch (err) {
        const current = conflictEnvelope(err)
        if (!current) throw err
        remote = current // another device wrote first: reconcile against what's stored now
      }
    }
    const { dirty } = useGame.getState()
    if (dirty && !again) throw new Error('changes left unsent')
    useGame.setState({ sync: 'synced', ...(dirty ? {} : { lastSyncedAt: nowIso() }) })
    if (!dirty) await persist()
  } catch {
    useGame.setState({ sync: typeof navigator !== 'undefined' && navigator.onLine === false ? 'offline' : 'error' })
  }
}

/** Syncs when the app comes back to the foreground or the network returns. Returns a stop function. */
export function startSyncTriggers(): () => void {
  const onVisible = () => {
    if (document.visibilityState === 'visible') void syncNow()
  }
  const onOnline = () => void syncNow()
  document.addEventListener('visibilitychange', onVisible)
  window.addEventListener('online', onOnline)
  return () => {
    document.removeEventListener('visibilitychange', onVisible)
    window.removeEventListener('online', onOnline)
  }
}
