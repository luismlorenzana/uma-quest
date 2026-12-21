import { useAuth } from '@luismlorenzana/uma-kit/auth'
import { TurnedStage } from '@luismlorenzana/uma-stage'
import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { loadCanonProfile, type Profile } from './save'
import './elarion.css'

export default function CanonAccount() {
  const auth = useAuth()
  const account = auth.user?.uid ?? 'local'
  const [profile, setProfile] = useState<Profile | null>()
  const [failed, setFailed] = useState(false)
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
        {profile?.crownbearer && <p>Pronouns {profile.crownbearer.pronouns}</p>}
      </section>
      <section className="e-panel">
        <p>{auth.user?.email ?? auth.user?.name ?? 'Local account'}</p>
        {auth.authRequired && <button type="button" className="e-button" onClick={() => void auth.signOut()}>Sign out</button>}
      </section>
    </div>
  </main>}</TurnedStage>
}
