import { canonEnvelope, type CanonSaveEnvelope, type CanonSnapshot } from '@quest/domain/elarion'
import { loadAuth } from '@luismlorenzana/uma-kit/auth'
import { ApiError, request } from '../api/client'
import { FIREBASE, signInEnabled } from '../app/firebase-config'
import { acknowledgeCanonCloud, loadCanonProfile, restoreCanonCloud, snapshotOf, type Profile } from './save'
import type { ElarionFiles } from './pack'

const PATH = '/api/elarion/save-souls'

export interface CanonCloud {
  load(): Promise<CanonSaveEnvelope>
  put(baseRevision: number, snapshot: CanonSnapshot): Promise<CanonSaveEnvelope>
}

function cloudFor(account: string): CanonCloud {
  async function headers(): Promise<Record<string, string>> {
    if (!signInEnabled) return {}
    const auth = await loadAuth(FIREBASE)
    const user = auth.currentUser
    if (user?.uid !== account) throw new Error('The Quest account changed.')
    const token = await user.getIdToken()
    if (auth.currentUser !== user) throw new Error('The Quest account changed.')
    return { Authorization: 'Bearer ' + token }
  }
  return {
    load: async () => canonEnvelope(await request(PATH, { headers: await headers(), cache: 'no-store', signal: AbortSignal.timeout(4000) })),
    put: async (baseRevision, snapshot) => canonEnvelope(await request(PATH, {
      headers: await headers(), method: 'PUT', body: JSON.stringify({ baseRevision, snapshot }), signal: AbortSignal.timeout(12000),
    })),
  }
}

export async function recoverCanonProfile(account: string, remote: CanonCloud = cloudFor(account), files?: ElarionFiles): Promise<Profile | null> {
  const local = await loadCanonProfile(account)
  if (account === 'local') return local
  try {
    const envelope = await remote.load()
    if (!envelope.snapshot || envelope.revision <= (local?.cloud?.revision ?? 0)) return local
    if (local && local.cloud?.campaignRevision !== local.campaign.revision) return local
    return await restoreCanonCloud(account, envelope, local, files)
  } catch (error) {
    // A pinned local story can resume offline. A new device retries the account lookup before choosing a name.
    if (local) return local
    throw error
  }
}

export type CanonSync = 'saved' | 'offline' | 'conflict' | 'device'

async function flush(account: string, remote: CanonCloud): Promise<CanonSync> {
  if (account === 'local') return 'device'
  for (;;) {
    const profile = await loadCanonProfile(account)
    if (!profile) return 'device'
    if (profile.cloud?.campaignRevision === profile.campaign.revision) return 'saved'
    const base = profile.cloud?.revision ?? 0
    const snapshot = snapshotOf(profile)
    let response: CanonSaveEnvelope
    try {
      response = await remote.put(base, snapshot)
    } catch (error) {
      return error instanceof ApiError && error.status === 409 ? 'conflict' : 'offline'
    }
    if (!response.snapshot || response.revision <= base || JSON.stringify(response.snapshot) !== JSON.stringify(snapshot)) {
      return 'conflict'
    }
    await acknowledgeCanonCloud(account, base, response.revision, snapshot)
  }
}

const syncing = new Map<string, Promise<CanonSync>>()

export function syncCanonProfile(account: string, remote: CanonCloud = cloudFor(account)) {
  const inFlight = syncing.get(account)
  if (inFlight) return inFlight
  const pending = flush(account, remote).finally(() => syncing.delete(account))
  syncing.set(account, pending)
  return pending
}
