import { sameContent, type ContentRef } from '@quest/domain/elarion'
import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { readCampaignMenu, readCampaignRelease, type LoadedRelease } from './pack'
import { FLINTMERE, JUNIPER_ROUTE, TWO_BANKS, openFlintmere, openJuniperRoute, openTwoBanks, readFixtureOrAuthored } from './fixture-releases'
import {
  adoptRelease, expeditionProfiles, loadProfile, openAuthored, resumeArchive, type Profile,
} from './save'

export type ExpeditionSession = { profile: Profile; release: LoadedRelease }
type Entries = Awaited<ReturnType<typeof expeditionProfiles>>

export function releaseLabel(ref: ContentRef) {
  return ref.kind === 'authored' ? 'Authored · ' + ref.release : 'Fixture · v1'
}

export function CampaignButton({ name, content, detail, enter }: { name: string; content: ContentRef; detail?: string; enter: () => void }) {
  return <button type="button" className="e-button e-card" onClick={enter}>
    <strong>{name}</strong><span>{releaseLabel(content)}{detail && ' · ' + detail}</span>
  </button>
}

export function ElarionEntry({ account, open }: { account: string; open: (session: ExpeditionSession) => void }) {
  const [entries, setEntries] = useState<Entries>({ profiles: [], archives: [] })
  const [candidates, setCandidates] = useState<LoadedRelease[]>([])
  const [status, setStatus] = useState<'checking' | 'missing' | 'invalid' | 'ready'>('checking')
  const [attempt, setAttempt] = useState(0)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let active = true
    void expeditionProfiles(account).then(result => {
      if (active) setEntries(result)
    }, () => { if (active) setError('The saved expeditions could not be listed.') })
    return () => { active = false }
  }, [account])

  useEffect(() => {
    let active = true
    void readCampaignMenu().then(({ releases, unavailable }) => {
      if (active) {
        setCandidates(releases)
        setStatus(unavailable ? 'invalid' : releases.length ? 'ready' : 'missing')
      }
    }, () => {
      if (active) {
        setCandidates([])
        setStatus('invalid')
      }
    })
    return () => { active = false }
  }, [attempt])

  async function enter(action: () => Promise<ExpeditionSession>) {
    setBusy(true)
    setError('')
    try {
      open(await action())
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'The expedition could not open.')
    } finally {
      setBusy(false)
    }
  }

  const authored = entries.profiles.filter(profile => profile.ref.kind === 'authored')
  const resumeLabel = (profile?: Profile) => profile?.campaign.battle ? 'Resume battle'
    : profile?.campaign.sister?.contacts?.active ? 'Resume conversation' : undefined
  const fixtureDetail = (ref: ContentRef) => resumeLabel(entries.profiles.find(p => sameContent(ref, p.ref)))
  return <>
    <header className="e-header">
      <Link to="/" aria-label="Back to title" className="e-button">‹ Title</Link>
      <h1>Elarion</h1>
    </header>
    <fieldset className="e-content" aria-label="Choose an Elarion expedition" disabled={busy}>
      {error && <p className="e-error" role="alert">{error}</p>}
      <h2>Campaigns</h2>
      <div className="e-grid">
        <CampaignButton name="Flintmere" content={FLINTMERE.ref} detail={fixtureDetail(FLINTMERE.ref)} enter={() => void enter(async () => ({
          profile: await openFlintmere(account), release: FLINTMERE,
        }))} />
        <CampaignButton name={TWO_BANKS.input.name} content={TWO_BANKS.ref} detail={fixtureDetail(TWO_BANKS.ref)} enter={() => void enter(async () => ({
          profile: await openTwoBanks(account), release: TWO_BANKS,
        }))} />
        <CampaignButton name={JUNIPER_ROUTE.input.name} content={JUNIPER_ROUTE.ref} detail={fixtureDetail(JUNIPER_ROUTE.ref)} enter={() => void enter(async () => ({
          profile: await openJuniperRoute(account), release: JUNIPER_ROUTE,
        }))} />
        {candidates.filter(candidate => !authored.some(profile => sameContent(profile.ref, candidate.ref))).map(candidate =>
          <CampaignButton key={candidate.ref.kind === 'authored' ? candidate.ref.manifest.path : candidate.ref.fixture}
            name={candidate.input.name} content={candidate.ref} detail="New expedition" enter={() => void enter(async () => ({
              profile: await openAuthored(account, candidate), release: candidate,
            }))} />)}
        {authored.map(profile => <div className="e-actions" key={profile.id}>
          <CampaignButton name={profile.name} content={profile.ref} detail={resumeLabel(profile) ?? "Continue"} enter={() => void enter(async () => {
            const current = await loadProfile(account, profile.id)
            return { profile: current, release: await readCampaignRelease(current.ref) }
          })} />
          {candidates.flatMap(candidate => candidate.adoptFrom && sameContent(candidate.adoptFrom.ref, profile.ref) ? [
            <button key={releaseLabel(candidate.ref)} type="button" className="e-button" onClick={() => void enter(async () => ({
              profile: await adoptRelease(profile, await readCampaignRelease(profile.ref), candidate), release: candidate,
            }))}>Update to {candidate.input.name}</button>,
          ] : [])}
        </div>)}
      </div>
      {status === 'checking' && <p role="status">Checking for authored content…</p>}
      {(status === 'missing' || status === 'invalid') && <div className="e-actions">
        <p role={status === 'invalid' ? 'alert' : 'status'}>{status === 'invalid'
          ? 'Some authored content is unavailable.' : 'No authored release selected.'}</p>
        <button type="button" className="e-button" onClick={() => { setStatus('checking'); setAttempt(n => n + 1) }}>Check again</button>
      </div>}
      {entries.archives.length > 0 && <section>
        <h3>Archived expeditions</h3>
        <div className="e-grid">{entries.archives.map(archive =>
          <CampaignButton key={archive.id + ':' + archive.archivedRevision} name={archive.name} content={archive.ref} detail="Resume archive" enter={() => void enter(async () => {
            const release = await readFixtureOrAuthored(archive.ref)
            return { release, profile: await resumeArchive(account, archive.id, archive.archivedRevision, release) }
          })} />)}</div>
      </section>}
    </fieldset>
  </>
}
