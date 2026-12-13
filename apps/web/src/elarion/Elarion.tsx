import { useAuth } from '@luismlorenzana/uma-kit/auth'
import { TurnedStage, type StageLayout } from '@luismlorenzana/uma-stage'
import {
  battleFor, COMPANIES, FIVE, GIFT_LABEL, nextMission, OPENINGS, PROJECTS, SCENES, TECHNIQUE_LABEL, TECHNIQUES,
  usesFord, WEAPON_LABEL, WEAPONS, type Campaign, type Command, type Company, type Mission, type Project, type SceneId,
  type Technique, type Weapon,
} from '@quest/domain/elarion'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { BattleView } from './BattleView'
import { Conversation, ConversationReplay } from './Conversation'
import { loadExpedition, saveExpeditionAction } from './save'
import './elarion.css'

const companyIds = Object.keys(COMPANIES) as Company[]
const projectIds = Object.keys(PROJECTS) as Project[]
const missionCopy: Record<Mission, { name: string; action: string; text: string }> = {
  road: { name: 'Threatened road', action: 'Escort the cart', text: 'Get the cart past the road guard and reach the academy.' },
  district: { name: 'The district road', action: 'Return to the district', text: 'Lead the academy field mission and make good on your promise.' },
  claim: { name: 'Flintmere Keep', action: 'Take the keep', text: 'Clear the gate and reopen the keep to both villages.' },
  defense: { name: 'The incursion', action: 'Begin defense', text: 'Hold while the companies cover their orders.' },
  recovery: { name: 'The closed crossing', action: 'Reopen the ford', text: 'The keep held, but the river road is lost. Clear the ford and bring the company back.' },
  assault: { name: 'Old signal camp', action: 'Attack the source', text: 'The signal camp is keeping the breach open. Break the call at its source.' },
}

export default function Elarion() {
  const profile = useAuth().user?.uid ?? 'local'
  return <TurnedStage>{layout => <Expedition key={profile} layout={layout} profile={profile} />}</TurnedStage>
}

function Expedition({ layout, profile }: { layout: StageLayout; profile: string }) {
  const [campaign, setCampaign] = useState<Campaign | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const pending = useRef(false)
  const [page, setPage] = useState<'campaign' | 'party' | 'journal'>('campaign')
  const [replay, setReplay] = useState<SceneId | null>(null)
  const [readAttempt, setReadAttempt] = useState(0)
  useEffect(() => {
    let active = true
    void loadExpedition(profile).then(save => {
      if (active) { setCampaign(save); setError('') }
    }, cause => { if (active) setError(cause instanceof Error ? cause.message : 'The expedition could not load.') })
    return () => { active = false }
  }, [profile, readAttempt])

  function send(command: Command) {
    if (pending.current || !campaign) return
    pending.current = true
    setBusy(true)
    setError('')
    void saveExpeditionAction(profile, campaign.revision, command).then(
      next => setCampaign(next),
      () => setError('Could not save. Try the action again.'),
    ).finally(() => { pending.current = false; setBusy(false) })
  }

  const insets = layout.insets
  const mission = campaign ? nextMission(campaign) : null
  const label = campaign ? actLabel(campaign) : ''
  return (
    <main className="e-shell" style={{ paddingTop: insets.top, paddingRight: insets.right, paddingBottom: insets.bottom, paddingLeft: insets.left }}>
      <header className="e-header">
        <Link to="/" aria-label="Back to title" className="e-button">‹ Title</Link>
        <div><h1>Elarion</h1><span>{label}</span></div>
        {campaign && campaign.phase !== 'battle' && <nav aria-label="Expedition views">
          <button type="button" className="e-button" aria-pressed={page === 'campaign'} onClick={() => setPage('campaign')}>Campaign</button>
          <button type="button" className="e-button" aria-pressed={page === 'party'} onClick={() => setPage('party')}>The five</button>
          <button type="button" className="e-button" aria-pressed={page === 'journal'} onClick={() => { setPage('journal'); setReplay(null) }}>Journal</button>
        </nav>}
      </header>
      {error && <p className="e-error" role="alert">{error} {!campaign && <button type="button" className="e-button" onClick={() => setReadAttempt(n => n + 1)}>Try again</button>}</p>}
      {campaign ? (
        <fieldset className="e-content" aria-label="Expedition" disabled={busy}>
          {campaign.phase === 'battle' && campaign.battle ? <BattleView battle={campaign.battle} send={send} />
            : page === 'party' ? <Party campaign={campaign} send={send} />
            : page === 'journal' ? (
              replay ? <ConversationReplay key={replay} scene={replay} choices={campaign.choices} close={() => setReplay(null)} />
                : <section><h2>Journal</h2>{!campaign.read.length ? <p>No chapters read.</p> : <div className="e-grid">
                  {campaign.read.map(id => <button type="button" className="e-button" key={id} onClick={() => setReplay(id)}>{SCENES[id].name}</button>)}
                </div>}</section>
            ) : campaign.phase === 'scene' && campaign.scene ? (
              <Conversation scene={campaign.scene} cursor={campaign.cursor} choices={campaign.choices} send={send} />
            ) : campaign.phase === 'openings' ? <Openings campaign={campaign} send={send} />
            : (
              <div className="e-district-layout">
                <District campaign={campaign} />
                {campaign.phase === 'castle' ? <Castle campaign={campaign} send={send} />
                  : campaign.phase === 'assault' ? <Assault campaign={campaign} send={send} />
                  : campaign.phase === 'complete' ? <section className="e-panel"><h2>Flintmere stands</h2><p>The signal camp is quiet and both villages can return to the keep.</p><button type="button" className="e-button" onClick={() => setPage('journal')}>Read the journal</button></section>
                  : mission && <MissionCard mission={mission} send={send} />}
              </div>
            )}
        </fieldset>
      ) : !error && <p role="status">Opening the expedition…</p>}
    </main>
  )
}

function actLabel(c: Campaign) {
  if (c.phase === 'scene' && c.scene) return ['Openings', 'Act I · The road', 'Act II · Academy', 'Act III · The crown', 'Act IV · The defense'][SCENES[c.scene].act]
  if (c.phase === 'battle') return missionCopy[c.battle?.input.id as Mission]?.name ?? 'Battle'
  if (c.phase === 'openings') return 'Openings'
  if (c.phase === 'road') return 'Act I · The road'
  if (c.phase === 'district') return 'Act II · Academy'
  if (c.phase === 'claim') return 'Act III · The crown'
  return 'Act IV · The defense'
}

type PanelProps = { campaign: Campaign; send: (command: Command) => void }

function Openings({ campaign, send }: PanelProps) {
  return <section className="e-openings"><h2>Five travelers</h2><div className="e-grid">
    {OPENINGS.map(id => {
      const member = FIVE.find(a => a.id === id)!
      const read = campaign.read.includes(id)
      return <button type="button" className="e-button e-card" key={id} disabled={read} onClick={() => send({ kind: 'opening', id })}>
        <strong>{member.name}</strong><span>{read ? 'Ready to meet' : SCENES[id].name}</span>
      </button>
    })}
  </div></section>
}

function Party({ campaign, send }: PanelProps) {
  const editable = campaign.read.includes('academy') && campaign.phase !== 'complete'
  return <section><h2>The five</h2><div className="e-party-loadout">
    {FIVE.map(a => {
      const loadout = campaign.loadouts[a.id] ?? a
      return <section key={a.id} className="e-panel">
        <h3>{a.name}</h3><p className="e-muted">{GIFT_LABEL[a.gift]}</p>
        <label>Weapon<select className="e-button" disabled={!editable} value={loadout.weapon} onChange={event => send({ kind: 'loadout', id: a.id, loadout: { weapon: event.currentTarget.value as Weapon, technique: loadout.technique } })}>
          {WEAPONS.map(weapon => <option key={weapon} value={weapon}>{WEAPON_LABEL[weapon]}</option>)}
        </select></label>
        <label>Technique<select className="e-button" disabled={!editable} value={loadout.technique} onChange={event => send({ kind: 'loadout', id: a.id, loadout: { weapon: loadout.weapon, technique: event.currentTarget.value as Technique } })}>
          {TECHNIQUES.map(technique => <option key={technique} value={technique}>{TECHNIQUE_LABEL[technique]}</option>)}
        </select></label>
      </section>
    })}
  </div></section>
}

function District({ campaign }: { campaign: Campaign }) {
  const route = campaign.recovered ? 'Ford open' : campaign.defense === 'breached' ? 'Closed'
    : campaign.defense === 'evacuated' ? 'Convoy safe' : campaign.defense === 'held' ? 'Bridge held' : 'Threatened'
  return <aside className="e-district e-panel" aria-label="District map">
    <h2>Flintmere</h2>
    <ol>
      <li><strong>Willowbank</strong><span>{campaign.defense === 'evacuated' ? 'Evacuated' : campaign.choices.district === 'stores' ? 'Stores saved' : 'Village'}</span></li>
      <li><strong>Bridge &amp; ford</strong><span>{route}</span></li>
      <li><strong>Keep</strong><span>{campaign.castle ? 'Crowned' : 'Unclaimed'}</span></li>
      <li><strong>Eastbank</strong><span>{campaign.sourceStopped ? 'Road open' : 'Village'}</span></li>
      <li><strong>Signal camp</strong><span>{campaign.sourceStopped ? 'Threat ended' : campaign.castle ? 'Active' : 'Unmapped'}</span></li>
    </ol>
  </aside>
}

function MissionCard({ mission, send }: { mission: Mission; send: PanelProps['send'] }) {
  const copy = missionCopy[mission]
  return <section className="e-panel"><h2>{copy.name}</h2><p>{copy.text}</p>
    <button type="button" className="e-button e-primary" onClick={() => send({ kind: 'start' })}>{copy.action}</button></section>
}

function Castle({ campaign, send }: PanelProps) {
  const reserve = campaign.companies.find(id => id !== campaign.defenseCompany)
  const ready = nextMission(campaign) === 'defense'
  const forecast = ready ? battleFor(campaign, 'defense').objective : null
  return <section className="e-castle">
    <div className="e-bar"><h2>Castle ledger</h2><strong>{campaign.provisions} provisions</strong></div>
    <h3>Build</h3>
    <div className="e-grid">{projectIds.map(id => <button type="button" className="e-button e-card" key={id}
      aria-pressed={campaign.project === id} disabled={!!campaign.project || campaign.provisions < PROJECTS[id].cost}
      onClick={() => send({ kind: 'build', project: id })}><strong>{PROJECTS[id].name} · {PROJECTS[id].cost}</strong><span>{PROJECTS[id].text}</span></button>)}</div>
    <h3>Muster</h3>
    <div className="e-grid">{companyIds.map(id => <button type="button" className="e-button e-card" key={id}
      aria-pressed={campaign.companies.includes(id)} disabled={campaign.companies.includes(id) || campaign.companies.length >= 2 || campaign.provisions < 2}
      onClick={() => send({ kind: 'muster', company: id })}><strong>{COMPANIES[id].name} · 2</strong><span>{COMPANIES[id].text}</span></button>)}</div>
    {campaign.companies.length === 2 && (
      <>
        <h3>Deploy</h3>
        <div className="e-grid">{campaign.companies.flatMap(company => (['hold', 'escort'] as const).map(order => (
          <button type="button" className="e-button" key={company + order} aria-pressed={campaign.defenseCompany === company && campaign.defenseOrder === order}
            onClick={() => send({ kind: 'defenseOrder', company, order })}>
            {COMPANIES[company].name} · {order === 'hold' ? 'Hold gate' : 'Escort convoy'}
          </button>
        )))}</div>
      </>
    )}
    <div className="e-bar e-launch">
      {forecast?.kind === 'hold' ? <p>{forecast.name} · {forecast.hp} strength · {forecast.rounds} rounds{reserve && ' · ' + COMPANIES[reserve].name + ' in reserve'}</p> : <p>Build one project and deploy two companies.</p>}
      <button type="button" className="e-button e-primary" disabled={!ready} onClick={() => send({ kind: 'start' })}>Begin defense</button>
    </div>
  </section>
}

function Assault({ campaign, send }: PanelProps) {
  const reserve = campaign.companies.find(id => id !== campaign.assaultCompany)
  return <section className="e-panel e-assault">
    <h2>Old signal camp</h2>
    <p>{missionCopy.assault.text}</p>
    <h3>Send a company</h3>
    <div className="e-actions">{campaign.companies.map(company => <button type="button" key={company} className="e-button"
      aria-pressed={campaign.assaultCompany === company} onClick={() => send({ kind: 'assaultOrder', company })}>{COMPANIES[company].name}{campaign.spentCompany === company ? ' · Tired' : ''}</button>)}</div>
    {campaign.assaultCompany && reserve && <p>{usesFord(campaign) ? 'Ford approach · bypass the sentries' : 'Main road · expect sentries'} · {COMPANIES[reserve].name} guards the keep.</p>}
    <button type="button" className="e-button e-primary" disabled={!campaign.assaultCompany} onClick={() => send({ kind: 'start' })}>Attack the source</button>
  </section>
}
