
import { useAuth } from '@luismlorenzana/uma-kit/auth'
import { TurnedStage, type StageLayout } from '@luismlorenzana/uma-stage'
import {
  battleFor, canEditLoadouts, canStart, COMPANY_IDS, currentEncounter, districtOutcome, GIFT_LABEL, partyOf, PROJECT_IDS, readyChapters,
  sceneOf, TECHNIQUE_LABEL, TECHNIQUES, usesFord, WEAPON_LABEL, WEAPONS, type Campaign, type CampaignInput, type Command,
  type District as DistrictData, type EncounterChapter, type Technique, type Weapon,
} from '@quest/domain/elarion'
import { useRef, useState } from 'react'
import { BattleView } from './BattleView'
import { Conversation, ConversationReplay } from './Conversation'
import { ElarionEntry, releaseLabel, type ExpeditionSession } from './Entry'
import { saveExpeditionAction } from './save'
import './elarion.css'

export default function Elarion() {
  const account = useAuth().user?.uid ?? 'local'
  return <TurnedStage>{layout => <ElarionScreen key={account} account={account} layout={layout} />}</TurnedStage>
}

function ElarionScreen({ account, layout }: { account: string; layout: StageLayout }) {
  const [session, setSession] = useState<ExpeditionSession | null>(null)
  const insets = layout.insets
  return <main className="e-shell" style={{ paddingTop: insets.top, paddingRight: insets.right, paddingBottom: insets.bottom, paddingLeft: insets.left }}>
    {session ? <Expedition session={session} close={() => setSession(null)} /> : <ElarionEntry account={account} open={setSession} />}
  </main>
}

function Expedition({ session, close }: { session: ExpeditionSession; close: () => void }) {
  const [profile, setProfile] = useState(session.profile)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const pending = useRef(false)
  const [page, setPage] = useState<'campaign' | 'party' | 'journal'>('campaign')
  const [replay, setReplay] = useState<string | null>(null)
  const campaign = profile.campaign
  const { input } = session.release
  const chapter = campaign.chapter && input.chapters[campaign.chapter]
  const district = (chapter && input.districts[chapter.district]) || Object.values(input.districts)[0]!
  const mission = currentEncounter(input, campaign)

  function send(command: Command) {
    if (pending.current) return
    pending.current = true
    setBusy(true)
    setError('')
    void saveExpeditionAction(profile, session.release, command).then(
      setProfile,
      cause => setError(cause instanceof Error ? cause.message : 'Could not save. Try the action again.'),
    ).finally(() => { pending.current = false; setBusy(false) })
  }

  const panel = { input, campaign, send }
  return <>
    <header className="e-header">
      <button type="button" className="e-button" onClick={close} disabled={busy}>‹ Campaigns</button>
      <div><h1>{input.name}</h1><span>{releaseLabel(profile.ref)}</span></div>
      {campaign.phase !== 'battle' && <nav aria-label="Expedition views">
        <button type="button" className="e-button" aria-pressed={page === 'campaign'} onClick={() => setPage('campaign')}>Campaign</button>
        <button type="button" className="e-button" aria-pressed={page === 'party'} onClick={() => setPage('party')}>Party</button>
        <button type="button" className="e-button" aria-pressed={page === 'journal'} onClick={() => { setPage('journal'); setReplay(null) }}>Journal</button>
      </nav>}
    </header>
    {error && <p className="e-error" role="alert">{error}</p>}
    <fieldset className="e-content" aria-label="Expedition" disabled={busy}>
      {campaign.phase === 'battle' && campaign.battle ? <BattleView battle={campaign.battle} canFallBack={mission?.rule === 'defense'} send={send} />
        : page === 'party' ? <Party {...panel} district={district} />
        : page === 'journal' ? (
          replay ? <ConversationReplay key={replay} input={input} scene={sceneOf(input, replay)} choices={campaign.choices} close={() => setReplay(null)} />
            : <section><h2>Journal</h2>{!campaign.read.length ? <p>No chapters read.</p> : <div className="e-grid">
              {campaign.read.map(id => <button type="button" className="e-button" key={id} onClick={() => setReplay(id)}>{sceneOf(input, id).name}</button>)}
            </div>}</section>
        ) : campaign.phase === 'scene' && campaign.scene ? (
          <Conversation input={input} scene={sceneOf(input, campaign.scene)} cursor={campaign.cursor} choices={campaign.choices} send={send} />
        ) : campaign.phase === 'openings' || campaign.phase === 'chapters' ? <ChapterPicker {...panel} />
        : (
          <div className="e-district-layout">
            <District {...panel} district={district} />
            {campaign.phase === 'castle' && mission ? <Castle {...panel} mission={mission} />
              : campaign.phase === 'assault' && mission ? <Assault {...panel} mission={mission} />
              : campaign.phase === 'complete' ? <section className="e-panel"><h2>{district.completion.name}</h2><p>{district.completion.text}</p><button type="button" className="e-button" onClick={() => setPage('journal')}>Read the journal</button></section>
              : mission && <MissionCard mission={mission} send={send} />}
          </div>
        )}
    </fieldset>
  </>
}

type PanelProps = { input: CampaignInput; campaign: Campaign; send: (command: Command) => void }

function ChapterPicker({ input, campaign, send }: PanelProps) {
  return <section className="e-openings"><h2>{campaign.phase === 'openings' ? 'Openings' : 'Available chapters'}</h2><div className="e-grid">
    {readyChapters(input, campaign).map(id => {
      const chapter = input.chapters[id]!
      const name = chapter.kind === 'scene' ? sceneOf(input, id).name : chapter.name
      const seat = chapter.kind === 'scene' && chapter.opening ? input.seats[chapter.opening] : undefined
      const member = seat && input.actors[seat.actor]
      return <button type="button" className="e-button e-card" key={id} onClick={() => send({ kind: 'chapter', id })}>
        <strong>{member?.name ?? name}</strong><span>{member ? name : input.districts[chapter.district]!.name}</span>
      </button>
    })}
  </div></section>
}

function Party({ input, campaign, send, district }: PanelProps & { district: DistrictData }) {
  const editable = canEditLoadouts(input, campaign)
  return <section><h2>Party</h2><div className="e-party-loadout">
    {partyOf(input, district).map(a => {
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

function District({ input, campaign, district }: PanelProps & { district: DistrictData }) {
  const route = campaign.recovered ? 'Ford open' : campaign.defense === 'breached' ? 'Closed'
    : campaign.defense === 'evacuated' ? 'Convoy safe' : campaign.defense === 'held' ? 'Bridge held' : 'Threatened'
  return <aside className="e-district e-panel" aria-label="District map">
    <h2>{district.name}</h2>
    <ol>
      <li><strong>{district.places.village}</strong><span>{campaign.defense === 'evacuated' ? 'Evacuated' : districtOutcome(input, campaign) === 'stores' ? 'Stores saved' : 'Village'}</span></li>
      <li><strong>{district.places.crossing}</strong><span>{route}</span></li>
      <li><strong>{district.places.keep}</strong><span>{campaign.castle ? 'Crowned' : 'Unclaimed'}</span></li>
      <li><strong>{district.places.neighbor}</strong><span>{campaign.sourceStopped ? 'Road open' : 'Village'}</span></li>
      <li><strong>{district.places.source}</strong><span>{campaign.sourceStopped ? 'Threat ended' : campaign.castle ? 'Active' : 'Unmapped'}</span></li>
    </ol>
  </aside>
}

function MissionCard({ mission: copy, send }: { mission: EncounterChapter; send: PanelProps['send'] }) {
  return <section className="e-panel"><h2>{copy.name}</h2><p>{copy.text}</p>
    <button type="button" className="e-button e-primary" onClick={() => send({ kind: 'start' })}>{copy.action}</button></section>
}

function Castle({ input, campaign, send, mission }: PanelProps & { mission: EncounterChapter }) {
  const reserve = campaign.companies.find(id => id !== campaign.defenseCompany)
  const ready = canStart(input, campaign)
  const forecast = ready && campaign.chapter ? battleFor(input, campaign, campaign.chapter, mission).objective : null
  return <section className="e-castle">
    <div className="e-bar"><h2>Castle ledger</h2><strong>{campaign.provisions} provisions</strong></div>
    <h3>Build</h3>
    <div className="e-grid">{PROJECT_IDS.map(id => <button type="button" className="e-button e-card" key={id}
      aria-pressed={campaign.project === id} disabled={!!campaign.project || campaign.provisions < input.projects[id].cost}
      onClick={() => send({ kind: 'build', project: id })}><strong>{input.projects[id].name} · {input.projects[id].cost}</strong><span>{input.projects[id].text}</span></button>)}</div>
    <h3>Muster</h3>
    <div className="e-grid">{COMPANY_IDS.map(id => <button type="button" className="e-button e-card" key={id}
      aria-pressed={campaign.companies.includes(id)} disabled={campaign.companies.includes(id) || campaign.companies.length >= 2 || campaign.provisions < 2}
      onClick={() => send({ kind: 'muster', company: id })}><strong>{input.companies[id].name} · 2</strong><span>{input.companies[id].text}</span></button>)}</div>
    {campaign.companies.length === 2 && (
      <>
        <h3>Deploy</h3>
        <div className="e-grid">{campaign.companies.flatMap(company => (['hold', 'escort'] as const).map(order => (
          <button type="button" className="e-button" key={company + order} aria-pressed={campaign.defenseCompany === company && campaign.defenseOrder === order}
            onClick={() => send({ kind: 'defenseOrder', company, order })}>
            {input.companies[company].name} · {order === 'hold' ? 'Hold gate' : 'Escort convoy'}
          </button>
        )))}</div>
      </>
    )}
    <div className="e-bar e-launch">
      {forecast?.kind === 'hold' ? <p>{forecast.name} · {forecast.hp} strength · {forecast.rounds} rounds{reserve && ' · ' + input.companies[reserve].name + ' in reserve'}</p> : <p>Build one project and deploy two companies.</p>}
      <button type="button" className="e-button e-primary" disabled={!ready} onClick={() => send({ kind: 'start' })}>{mission.action}</button>
    </div>
  </section>
}

function Assault({ input, campaign, send, mission }: PanelProps & { mission: EncounterChapter }) {
  const reserve = campaign.companies.find(id => id !== campaign.assaultCompany)
  return <section className="e-panel e-assault">
    <h2>{mission.name}</h2>
    <p>{mission.text}</p>
    <h3>Send a company</h3>
    <div className="e-actions">{campaign.companies.map(company => <button type="button" key={company} className="e-button"
      aria-pressed={campaign.assaultCompany === company} onClick={() => send({ kind: 'assaultOrder', company })}>{input.companies[company].name}{campaign.spentCompany === company ? ' · Tired' : ''}</button>)}</div>
    {campaign.assaultCompany && reserve && <p>{usesFord(input, campaign) ? 'Ford approach · bypass the sentries' : 'Main road · expect sentries'} · {input.companies[reserve].name} guards the keep.</p>}
    <button type="button" className="e-button e-primary" disabled={!campaign.assaultCompany} onClick={() => send({ kind: 'start' })}>{mission.action}</button>
  </section>
}
