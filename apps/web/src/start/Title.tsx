import { useAuth } from '@luismlorenzana/uma-kit/auth'
import { useEffect, useState } from 'react'
import { Link } from 'react-router'

export function Title() {
  const account = useAuth().user?.uid ?? 'local'
  const [saved, setSaved] = useState(false)
  useEffect(() => {
    let current = true
    void import('../elarion/canon-cloud').then(({ recoverCanonProfile }) => recoverCanonProfile(account)).then(profile => {
      if (current) setSaved(!!profile)
    }, () => { if (current) setSaved(false) })
    return () => { current = false }
  }, [account])
  return (
    <main className="relative flex h-dvh flex-col items-center justify-center gap-6 overflow-hidden px-6 text-white"
      style={{ background: 'linear-gradient(180deg, #20252a 0%, #30464d 58%, #614c40 100%)' }} data-testid="title">
      <h1 className="relative font-display text-5xl font-bold tracking-tight drop-shadow">Uma Quest</h1>
      <div className="relative flex w-64 flex-col gap-3">
        <Link className="flex min-h-12 items-center justify-center rounded-xl bg-accent px-4 font-bold text-accent-ink" to="/elarion">
          {saved ? 'Continue' : 'Play'}
        </Link>
        <Link className="flex min-h-12 items-center justify-center rounded-xl bg-white/12 px-4 font-semibold" to="/account">Profile and Settings</Link>
      </div>
    </main>
  )
}
