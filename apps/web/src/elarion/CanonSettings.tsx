import { useAuth } from '@luismlorenzana/uma-kit/auth'
import { setReducedMotion, useReducedMotionSetting } from '@luismlorenzana/uma-kit/ui'
import { useEffect, useState, type ReactNode } from 'react'
import { syncCanonProfile, type CanonSync } from './canon-cloud'
import type { Profile } from './save'

type SyncStatus = CanonSync | 'checking' | 'pending'

export function useCanonSaveSync(profile?: Profile, automatic = true) {
  const account = profile?.account
  const revision = profile?.campaign.revision
  const [result, setResult] = useState<{ account: string; revision: number; status: SyncStatus }>()
  const [attempt, retry] = useState(0)
  useEffect(() => {
    if (!account || account === 'local' || revision === undefined || (!automatic && !attempt)) return
    let active = true
    const run = () => {
      setResult({ account, revision, status: 'checking' })
      void syncCanonProfile(account).catch(() => 'offline' as const).then(status => {
        if (active) setResult({ account, revision, status })
      })
    }
    run()
    window.addEventListener('online', run)
    return () => {
      active = false
      window.removeEventListener('online', run)
    }
  }, [account, revision, automatic, attempt])

  const status = !profile ? undefined : account === 'local' ? 'device'
    : result && result.account === account && result.revision === revision ? result.status
      : profile.cloud?.campaignRevision === revision ? 'saved' : 'pending'
  return { status, retry: () => retry(value => value + 1) }
}

const saveMessages: Record<SyncStatus, string> = {
  checking: 'Syncing…',
  saved: 'Cloud save current',
  offline: 'Cloud unavailable. Your device save is still here.',
  conflict: 'Another device saved newer progress. This device’s progress is still here.',
  pending: 'Cloud update pending',
  device: 'Saved on this device',
}

export function CanonSettings({ status, retry, wardrobes, empty = 'No story started' }: {
  status?: SyncStatus; retry: () => void; wardrobes: ReactNode; empty?: string
}) {
  const auth = useAuth()
  const reduce = useReducedMotionSetting()
  return <>
    <section className="e-panel">
      <h3>Accessibility</h3>
      <label className="e-button"><input type="checkbox" checked={reduce} onChange={event => setReducedMotion(event.currentTarget.checked)} />
        Reduce motion
      </label>
    </section>
    <section className="e-panel">
      <h3>Save &amp; Sync</h3>
      <p role="status">{status ? saveMessages[status] : empty}</p>
      {status && status !== 'device' && <button type="button" className="e-button" onClick={retry} disabled={status === 'checking'}>Sync save</button>}
      <p>{auth.user?.email ?? auth.user?.name ?? 'Local account'}</p>
      {auth.authRequired && <button type="button" className="e-button" onClick={() => void auth.signOut()}>Sign out</button>}
    </section>
    {wardrobes}
  </>
}
