import { crownbearerIdentity, type CrownbearerIdentity } from '@quest/domain/elarion'
import { lazy, Suspense, useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import { Link } from 'react-router'
import type { ExpeditionSession } from './CanonEntry'
import { CanonJournal } from './CanonJournal'
import { CanonSettings, useCanonSaveSync } from './CanonSettings'
import { CrownbearerFields } from './CrownbearerFields'
import { editCrownbearer, type Profile } from './save'

const WardrobeContent = lazy(async () => ({ default: (await import('../wardrobe/Wardrobes')).WardrobeContent }))
const entries = ['Journal', 'Profile', 'Settings'] as const
type Pane = 'Menu' | 'Wardrobes' | typeof entries[number]

function CanonProfile({ profile, update }: { profile: Profile; update: (profile: Profile) => void }) {
  const [name, setName] = useState(profile.crownbearer?.name ?? '')
  const [pronouns, setPronouns] = useState<CrownbearerIdentity['pronouns']>(profile.crownbearer?.pronouns ?? 'they')
  const [busy, setBusy] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')
  const pending = useRef(false)
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending.current) return
    pending.current = true
    setBusy(true)
    setSaved(false)
    setError('')
    try {
      const next = await editCrownbearer(profile, crownbearerIdentity(name, pronouns))
      setName(next.crownbearer!.name)
      update(next)
      setSaved(true)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not save your profile.')
    } finally {
      pending.current = false
      setBusy(false)
    }
  }
  return <form className="e-canon-entry" onSubmit={event => void save(event)}>
    <CrownbearerFields {...{ name, pronouns, setName, setPronouns, busy }} />
    <button type="submit" className="e-button e-primary" disabled={busy || !name.trim()}>Save profile</button>
    {saved && <p role="status">Profile saved on this device.</p>}
    {error && <p role="alert" className="e-error">{error}</p>}
  </form>
}

export function CanonMenu({ session, initial, close, update, sync }: {
  session: ExpeditionSession; initial: 'Menu' | 'Journal'; close: () => void; update: (profile: Profile) => void
  sync: ReturnType<typeof useCanonSaveSync>
}) {
  const [pane, setPane] = useState<Pane>(initial)
  const sheet = useRef<HTMLElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    heading.current?.focus()
    if (sheet.current) sheet.current.scrollTop = 0
  }, [pane])

  function back() {
    if (pane === 'Wardrobes') setPane('Settings')
    else if (pane === 'Menu') close()
    else setPane('Menu')
  }

  function onKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.key === 'Escape') {
      event.preventDefault()
      back()
    }
    if (event.key !== 'Tab') return
    const items = Array.from(sheet.current?.querySelectorAll<HTMLElement>('button:not(:disabled), a[href], input:not(:disabled), select:not(:disabled)') ?? [])
      .filter(item => item.tabIndex >= 0 && item.getClientRects().length)
    const first = items[0]
    const last = items.at(-1)
    const focused = document.activeElement
    if (event.shiftKey && (focused === first || focused === heading.current)) {
      event.preventDefault()
      last?.focus()
    } else if (!event.shiftKey && focused === last) {
      event.preventDefault()
      first?.focus()
    }
  }

  return <div className="e-menu-layer">
    <section ref={sheet} className="e-menu-sheet e-panel" data-wardrobes={pane === 'Wardrobes'} role="dialog"
      aria-modal="true" aria-labelledby="e-menu-title" onKeyDown={onKeyDown}>
      <header className="e-bar">
        <h2 id="e-menu-title" ref={heading} tabIndex={-1}>{pane}</h2>
        {pane !== 'Menu' && <button className="e-button" type="button" onClick={back}>{pane === 'Wardrobes' ? 'Back to Settings' : 'Back to Menu'}</button>}
        <button type="button" className="e-button" onClick={close}>{pane === 'Menu' ? 'Close' : 'Resume play'}</button>
      </header>
      {pane === 'Menu' && <nav aria-label="Menu entries" className="e-menu-entries">
        {entries.map(entry => <button key={entry} className="e-button" type="button" onClick={() => setPane(entry)}>{entry}</button>)}
        <Link className="e-button" to="/">Title</Link>
      </nav>}
      {pane === 'Journal' && <CanonJournal {...session} />}
      {pane === 'Profile' && <CanonProfile profile={session.profile} update={update} />}
      {pane === 'Settings' && <CanonSettings {...sync} wardrobes={
        <button type="button" className="e-button" onClick={() => setPane('Wardrobes')}>Wardrobes</button>
      } />}
      {pane === 'Wardrobes' && <Suspense fallback={<p role="status">Loading wardrobes…</p>}><WardrobeContent /></Suspense>}
    </section>
  </div>
}
