import { crownbearerIdentity, type CrownbearerIdentity } from '@quest/domain/elarion'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { isCanonRelease, readCampaignRelease, readCanonCampaign, type LoadedRelease } from './pack'
import { recoverCanonProfile } from './canon-cloud'
import { startCanonProfile, type Profile } from './save'
import { CrownbearerFields } from './CrownbearerFields'

export type ExpeditionSession = { profile: Profile; release: LoadedRelease }

export function CanonEntry({ account, open }: { account: string; open: (session: ExpeditionSession) => void }) {
  const [candidate, setCandidate] = useState<LoadedRelease>()
  const [name, setName] = useState('')
  const [pronouns, setPronouns] = useState<CrownbearerIdentity['pronouns']>('they')
  const [error, setError] = useState('')
  const [attempt, retry] = useState(0)
  const [busy, setBusy] = useState(false)
  const pending = useRef(false)

  useEffect(() => {
    let active = true
    async function check() {
      const saved = await recoverCanonProfile(account)
      if (!saved) {
        const release = await readCanonCampaign()
        if (active) setCandidate(release)
        return
      }
      const release = await readCampaignRelease(saved.ref)
      if (!isCanonRelease(release)) throw new Error('Cannot resume this story.')
      if (active) open({ profile: saved, release })
    }
    void check().catch(() => {
      if (active) setError('The story is unavailable. Try again.')
    })
    return () => { active = false }
  }, [account, attempt, open])

  async function start(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!candidate || pending.current) return
    pending.current = true
    setBusy(true)
    setError('')
    try {
      const identity = crownbearerIdentity(name, pronouns)
      open(await startCanonProfile(account, candidate.ref, identity))
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not begin the story.')
    } finally {
      pending.current = false
      setBusy(false)
    }
  }

  return <>
    <header className="e-header">
      <Link to="/" className="e-button">‹ Title</Link>
      <h1>Elarion</h1>
    </header>
    <div className="e-content">
      {error && <p role="alert" className="e-error">{error}</p>}
      {candidate ? <form className="e-panel e-canon-entry" onSubmit={event => void start(event)}>
        <h2>The Crownbearer</h2>
        <CrownbearerFields {...{ name, pronouns, setName, setPronouns, busy }} />
        <button className="e-button e-primary" type="submit" disabled={busy || !name.trim()}>Begin</button>
        {error && <button className="e-button" type="button" onClick={() => { setCandidate(undefined); setError(''); retry(n => n + 1) }}>Check story again</button>}
      </form> : error ? <button type="button" className="e-button" onClick={() => { setError(''); retry(n => n + 1) }}>Try again</button>
        : <p role="status">Opening Elarion…</p>}
    </div>
  </>
}
