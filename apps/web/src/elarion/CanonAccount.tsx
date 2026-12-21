import { useAuth } from '@luismlorenzana/uma-kit/auth'
import { TurnedStage } from '@luismlorenzana/uma-stage'
import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { loadCanonProfile, type Profile } from './save'
import { syncCanonProfile, type CanonSync } from './canon-cloud'
import './elarion.css'

export default function CanonAccount() {
  const auth = useAuth()
  const account = auth.user?.uid ?? 'local'
  const [profile, setProfile] = useState<Profile | null>()
  const [failed, setFailed] = useState(false)
  const [sync, setSync] = useState<CanonSync | 'checking'>()
  const retry = async () => {
    setSync('checking')
    try {
      setSync(await syncCanonProfile(account))
      setProfile(await loadCanonProfile(account))
    } catch { setSync('offline') }
  }
  useEffect(() => {
    let active = true
    void loadCanonProfile(account).then(value => { if (active) setProfile(value) }, () => { if (active) setFailed(true) })
    return () => { active = false }
  }, [account])
  return <TurnedStage>{({ insets }) => <main className="e-shell"
    style={{ paddingTop: insets.top, paddingRight: insets.right, paddingBottom: insets.bottom, paddingLeft: insets.left }}>
    <header className="e-header"><Link className="e-button" to="/">‹ Title</Link><h1>Profile and Settings</h1></header>
    <div className="e-content">
      <section className="e-panel">
        <h2>{profile?.crownbearer?.name ?? 'Crownbearer'}</h2>
        <p>{failed ? 'Save unavailable' : profile === undefined ? 'Checking save…' : profile ? 'Saved on this device' : 'No story started'}</p>
        {profile && account !== 'local' && <>
          <p role="status">{sync === 'checking' ? 'Syncing…' : sync === 'conflict' ? 'Another device saved newer progress. This device’s progress is still here.'
            : sync === 'offline' ? 'Could not reach cloud saves.' : profile.cloud?.campaignRevision === profile.campaign.revision
              ? 'Cloud save current' : 'Cloud update pending'}</p>
          <button type="button" className="e-button" onClick={() => void retry()} disabled={sync === 'checking'}>Sync save</button>
        </>}
        {profile?.crownbearer && <p>Pronouns {profile.crownbearer.pronouns}</p>}
      </section>
      <section className="e-panel">
        <p>{auth.user?.email ?? auth.user?.name ?? 'Local account'}</p>
        <Link className="e-button" to="/album">Wardrobes</Link>
        {auth.authRequired && <button type="button" className="e-button" onClick={() => void auth.signOut()}>Sign out</button>}
      </section>
    </div>
  </main>}</TurnedStage>
}
