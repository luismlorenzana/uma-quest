import { useAuth } from '@luismlorenzana/uma-kit/auth'
import { TurnedStage } from '@luismlorenzana/uma-stage'
import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { loadCanonProfile, type Profile } from './save'
import { CanonSettings, useCanonSaveSync } from './CanonSettings'
import './elarion.css'

export default function CanonAccount() {
  const account = useAuth().user?.uid ?? 'local'
  return <AccountSettings key={account} account={account} />
}

function AccountSettings({ account }: { account: string }) {
  const [profile, setProfile] = useState<Profile | null>()
  const [failed, setFailed] = useState(false)
  const sync = useCanonSaveSync(profile ?? undefined, false)
  useEffect(() => {
    let active = true
    void loadCanonProfile(account).then(value => { if (active) setProfile(value) }, () => { if (active) setFailed(true) })
    return () => { active = false }
  }, [account])
  return <TurnedStage>{({ insets }) => <main className="e-shell"
    style={{ paddingTop: insets.top, paddingRight: insets.right, paddingBottom: insets.bottom, paddingLeft: insets.left }}>
    <header className="e-header"><Link className="e-button" to="/">Title</Link><h1>Settings</h1></header>
    <div className="e-content">
      <CanonSettings {...sync} empty={failed ? 'Save unavailable' : profile === undefined ? 'Checking save…' : 'No story started'}
        wardrobes={<Link className="e-button" to="/album">Wardrobes</Link>} />
    </div>
  </main>}</TurnedStage>
}
