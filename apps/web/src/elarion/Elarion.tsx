
import { useAuth } from '@luismlorenzana/uma-kit/auth'
import { TurnedStage, type StageLayout } from '@luismlorenzana/uma-stage'
import {
  advancingDate, availableDistricts, kingdomOf, battleFor, campaignPosition, canEditLoadouts, canStart, COMPANY_IDS, currentEncounter, contactJournal, contactsOf, districtChapters, districtLedger, districtMap, districtOutcome, districtRoster, formationOf, GIFT_LABEL, PROJECT_IDS,
  rosterSeason, sceneArt, sceneOf, TECHNIQUE_LABEL, TECHNIQUES, usesFord, wardrobeLook, WEAPON_LABEL, WEAPONS, type Campaign, type CampaignInput, type Command,
  type District as DistrictData, type EncounterChapter, type Technique, type Weapon, type WorldEvidence,
} from '@quest/domain/elarion'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { ArtView, ElarionPresentation } from './ArtView'
import { DistrictMapView } from './DistrictMapView'
import { BattleView } from './BattleView'
import { ChapterReplay, Conversation, ConversationReplay } from './Conversation'
import { CrownwheelView } from './CrownwheelView'
import { ContactCard, ContactConversation, FormationPicker } from './ContactsView'
import { CanonEntry, type ExpeditionSession } from './CanonEntry'
import { Crownbearer } from './Crownbearer'
import { syncCanonProfile } from './canon-cloud'
import { adoptRelease, readWorldEvidence, saveExpeditionAction } from './save'
import { isCanonRelease, readCampaignRelease, readCanonCampaign } from './pack'
import { KingdomView } from './KingdomView'
import './elarion.css'

export default function Elarion() {
  const account = useAuth().user?.uid ?? 'local'
  return <TurnedStage>{layout => <ElarionScreen key={account} account={account} layout={layout} />}</TurnedStage>
}

function ElarionScreen({ account, layout }: { account: string; layout: StageLayout }) {
  const [session, setSession] = useState<ExpeditionSession | null>(null)
  const insets = layout.insets
  return <main className="e-shell" style={{ paddingTop: insets.top, paddingRight: insets.right, paddingBottom: insets.bottom, paddingLeft: insets.left }}>
    {session ? <Crownbearer identity={session.profile.crownbearer}>
      <ElarionPresentation release={session.release}>
        <Expedition key={session.release.ref.kind === 'authored' ? session.release.ref.manifest.sha256 : session.profile.id}
          session={session} update={setSession} />
      </ElarionPresentation>
    </Crownbearer> : <CanonEntry account={account} open={setSession} />}
  </main>
}

export function Expedition({ session, update }: { session: ExpeditionSession; update: (session: ExpeditionSession) => void }) {
  const [profile, setProfile] = useState(session.profile)
  const [error, setError] = useState('')
  useEffect(() => {
    const sync = () => { void syncCanonProfile(profile.account).catch(() => undefined) }
    sync()
    window.addEventListener('online', sync)
    return () => window.removeEventListener('online', sync)
  }, [profile.account, profile.campaign.revision])
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const pending = useRef(false)
  const [page, setPage] = useState<'hub' | 'campaign' | 'party' | 'journal' | 'wheel' | 'map' | 'kingdom'>(() => {
    const state = session.profile.campaign
    if (state.sister && advancingDate(state.sister.wheel)) return 'wheel'
    if (state.chapter || state.scene || state.battle || state.sister?.contacts?.active) return 'campaign'
    return 'hub'
  })
  const [venue, setVenue] = useState<string>()
  const [dateActor, setDateActor] = useState<string>()
  const [replay, setReplay] = useState<string | null>(null)
  const [mapFocus, setMapFocus] = useState(() => {
    const active = session.profile.campaign.sister?.contacts?.active
    return active ? contactsOf(session.release.input)[active.contact]?.place : undefined
  })
  const campaign = profile.campaign
  const { input } = session.release
  const canon = input.schema === 2 ? input.canon : undefined
  const hub = canon && input.presentation?.maps?.[canon.hub.district]
  const hubAnchor = campaign.sister?.hubPlace ?? canon?.hub.place
  const hubPlace = hubAnchor ? hub?.places[hubAnchor] : undefined
  const recommendation = canon?.recommendation
  const lead = recommendation && recommendation.destinations[campaign.choices[recommendation.choice] ?? '']
  const kingdom = kingdomOf(input)
  const [evidence, setEvidence] = useState<WorldEvidence>()
  const [evidenceRound, refreshEvidence] = useState(0)
  const [refreshing, setRefreshing] = useState(false)
  useEffect(() => {
    if (!kingdom?.finale) return
    let current = true
    setRefreshing(true)
    void readWorldEvidence(session.profile.account, session.release, session.profile.id).then(result => {
      if (current) setEvidence(result)
    }, () => {
      if (current) setError('Could not check realm progress.')
    }).finally(() => {
      if (current) setRefreshing(false)
    })
    return () => { current = false }
  }, [evidenceRound, kingdom?.finale, session.profile.account, session.profile.id, session.release])
  const position = campaignPosition(input, campaign)
  const district = input.districts[position.district]!
  const mission = currentEncounter(input, campaign)
  const activeContact = campaign.sister?.contacts?.active
  const journal = contactJournal(input, campaign)
  const contactReplay = journal.find(entry => entry.id === replay)
  const replayRef = profile.receipts.find(receipt => (receipt.kind === 'relationship' || receipt.kind === 'chapter') && receipt.chapter === replay)?.ref ?? session.release.ref

  async function checkChapters() {
    if (pending.current) return
    pending.current = true
    setBusy(true)
    setError('')
    setNotice('')
    try {
      const candidate = await readCanonCampaign()
      if (!isCanonRelease(session.release)) throw new Error('The saved story could not be opened.')
      if (candidate.ref.manifest.sha256 === session.release.ref.manifest.sha256) {
        setNotice('You have the current chapters.')
        return
      }
      update({ profile: await adoptRelease(profile, session.release, candidate), release: candidate })
    } catch {
      setError('Could not update chapters. Your current story is still available.')
    } finally {
      pending.current = false
      setBusy(false)
    }
  }

  function openCalendar(id?: string) {
    setVenue(canon?.hub.venue)
    setMapFocus(undefined)
    setDateActor(id)
    setPage('wheel')
  }

  function openChapters(followLead = false) {
    if (lead && followLead && !campaign.chapter) {
      setPage('map')
      send({ kind: 'select-district', district: lead.district })
      setMapFocus(lead.place)
      return
    }
    setPage(kingdom ? 'kingdom' : 'map')
    if (!kingdom && position.district === canon?.hub.district && !campaign.chapter) {
      const first = availableDistricts(input, campaign).find(id => id !== canon.hub.district)
      if (first) send({ kind: 'select-district', district: first })
    }
  }

  function send(command: Command) {
    if (pending.current) return
    pending.current = true
    setBusy(true)
    setError('')
    if (command.kind === 'chapter') setPage('campaign')
    if (command.kind === 'select-district' || command.kind === 'chapter' || command.kind === 'itinerary' || command.kind === 'resolve') {
      setMapFocus(undefined)
    }
    void saveExpeditionAction(profile, session.release, command, evidence).then(
      updated => {
        const prior = campaign.sister?.wheel.booking
        if (prior?.origin && !updated.campaign.sister?.wheel.booking) {
          setMapFocus(prior.origin.place)
          setPage('hub')
        }
        if (campaign.scene === canon?.opening && updated.campaign.read.includes(campaign.scene!)) setPage('hub')
        setProfile(updated)
      },
      cause => setError(cause instanceof Error ? cause.message : 'Could not save. Try the action again.'),
    ).finally(() => { pending.current = false; setBusy(false) })
  }

  const panel = { input, campaign, send }
  const map = (resumeBattle?: () => void) => <DistrictMapView key={position.district + ':' + position.place} {...panel} position={position} evidence={evidence}
    openVenue={id => { setVenue(id); setDateActor(undefined); setPage('wheel') }} resumeBattle={resumeBattle}
    openDates={id => { setVenue(undefined); setDateActor(id); setPage('wheel') }}
    initialSelection={resumeBattle ? undefined : mapFocus} onSelect={setMapFocus} />
  const battleArt = position.encounter ? input.presentation?.encounters?.[position.encounter] : undefined
  const districts = input.schema === 2 && input.waves ? input.waves.flatMap(wave => wave.districts) : Object.keys(input.districts)
  const unlocked = new Set(availableDistricts(input, campaign))
  return <>
    <header className="e-header">
      <Link to="/" className="e-button">‹ Title</Link>
      <div><h1>{page === 'hub' && hubPlace && input.schema === 2 ? input.crownwheel.venues[canon!.hub.venue]?.name ?? input.name : input.name}</h1>
        {profile.crownbearer && <span>{profile.crownbearer.name} · Crownbearer</span>}</div>
      {activeContact || campaign.scene ? null : campaign.battle ? <nav aria-label="Battle views">
        <button type="button" className="e-button" onClick={() => setPage(page === 'map' ? 'campaign' : 'map')}>
          {page === 'map' ? 'Resume battle' : 'District map'}
        </button>
      </nav> : <nav aria-label="Elarion">
        <button type="button" className="e-button" aria-pressed={page === 'hub'} onClick={() => setPage('hub')}>The Hub</button>
        <button type="button" className="e-button" aria-pressed={page === 'wheel'} onClick={() => openCalendar()}>Calendar</button>
        <button type="button" className="e-button" aria-pressed={page === 'party'} onClick={() => setPage('party')}>Heroines</button>
        <button type="button" className="e-button" aria-pressed={page === 'map' || page === 'kingdom'} onClick={() => openChapters()}>Chapters</button>
      </nav>}
    </header>
    {error && <p className="e-error" role="alert">{error}</p>}
    {notice && <p className="e-muted" role="status">{notice}</p>}
    <fieldset className="e-content" aria-label="Elarion story" disabled={busy}>
      {page !== 'hub' && campaign.sister && !activeContact && !campaign.scene && !campaign.battle && !advancingDate(campaign.sister.wheel) && <div className="e-actions">
        {districts.filter(id => id !== canon?.hub.district).map(id => <button key={id} type="button" className="e-button"
          aria-pressed={campaign.sister?.district === id} disabled={!unlocked.has(id)} onClick={() => send({ kind: 'select-district', district: id })}>{input.districts[id]!.name}</button>)}
        {campaign.chapter && page === 'campaign' && <button type="button" className="e-button" onClick={() => send({ kind: 'itinerary' })}>Itinerary</button>}
      </div>}
      {activeContact ? <ContactConversation {...panel} contact={contactsOf(input)[activeContact.contact]!} />
        : campaign.phase === 'battle' && campaign.battle ? (page === 'map' ? map(() => setPage('campaign'))
        : <BattleView battle={campaign.battle} textOnlyFoes={!!canon} canFallBack={mission?.rule === 'defense'} send={send}
          location={position.location} presentation={input.presentation} art={battleArt} />)
        : campaign.phase === 'scene' && campaign.scene ? (
          <Conversation input={input} scene={sceneOf(input, campaign.scene)} art={sceneArt(input, campaign.scene)} cursor={campaign.cursor} choices={campaign.choices} send={send} />
        ) : page === 'hub' && canon && hub && hubAnchor && hubPlace && !advancingDate(campaign.sister!.wheel) ? <section aria-label="The Hub">
          <DistrictMapView input={input} campaign={campaign} evidence={evidence} send={send}
            position={{ district: canon.hub.district, map: hub, place: hubAnchor, location: hubPlace.name, encounter: undefined }}
            onSelect={place => send({ kind: 'visit-hub', place })}
            openVenue={id => { openCalendar(); setVenue(id) }} openDates={openCalendar} />
          <div className="e-actions e-chapter-door">
            {(campaign.chapter || !canon.hub.road || hubAnchor === canon.hub.road) &&
              <div>
                {lead?.objective && !campaign.chapter && <p>{lead.objective}</p>}
                <button type="button" className="e-button e-primary" onClick={() => campaign.chapter ? setPage('campaign') : openChapters(true)}>
                  {campaign.chapter ? 'Continue chapter' : lead ? 'Set out for ' + districtMap(input, lead.district).places[lead.place]!.name : 'Take the road'}
                </button>
              </div>}
            <button type="button" className="e-button" onClick={() => { setReplay(null); setPage('journal') }}>Journal</button>
            {!campaign.chapter && <button type="button" className="e-button" onClick={() => void checkChapters()}>Check for chapters</button>}
          </div>
        </section> : (page === 'wheel' || !!campaign.sister && advancingDate(campaign.sister.wheel)) ? <CrownwheelView {...panel} venue={venue} actor={dateActor} from={mapFocus}
          loadReplay={async (outcome, i) => {
            const entries = profile.receipts.filter(receipt => receipt.kind === 'date' && receipt.result !== 'booked')
            const exact = outcome.instance === undefined ? entries[i] : entries.find(receipt => receipt.kind === 'date' && receipt.instance === outcome.instance)
            if (exact) return readCampaignRelease(exact.ref)
            if (profile.receipts.some(receipt => receipt.kind === 'adoption')) throw new Error('Original date release unavailable')
            return session.release
          }} />
        : page === 'kingdom' && kingdom ? <KingdomView {...panel} evidence={evidence}
          open={id => { setPage('campaign'); send({ kind: 'chapter', id }) }}
          refresh={() => refreshEvidence(n => n + 1)} refreshing={refreshing} />
        : page === 'map' ? map()
        : page === 'party' ? <>
          <Party {...panel} district={position.district} />
          {Object.entries(contactsOf(input)).filter(([, contact]) => contact.district === position.district).map(([id, contact]) =>
            <ContactCard key={id} {...panel} id={id} contact={contact} openDates={openCalendar} />)}
        </>
        : page === 'journal' ? (
          contactReplay ? <ConversationReplay key={contactReplay.id} input={input} scene={contactReplay.scene}
            art={input.presentation?.contacts?.[contactReplay.contact]?.[contactReplay.event]}
            choices={contactReplay.record.choices} outcome={contactReplay.record.outcome} close={() => setReplay(null)} />
            : replay ? <ChapterReplay key={replay} current={session.release} pinned={replayRef} chapter={replay}
              choices={campaign.choices} close={() => setReplay(null)} />
            : <section><h2>Journal</h2>{!campaign.read.length && !journal.length ? <p>No conversations yet.</p> : <div className="e-grid">
              {campaign.read.map(id => <button type="button" className="e-button e-card" key={id} onClick={() => setReplay(id)}>
                <strong>{sceneOf(input, id).name}</strong>{campaign.sister && <span>{kingdom?.routes[id]?.location ?? input.districts[input.chapters[id]!.district]!.name}</span>}
              </button>)}
              {journal.map(entry => <button type="button" className="e-button e-card" key={entry.id} onClick={() => setReplay(entry.id)}>
                <strong>{entry.scene.name}</strong><span>{entry.actor}</span>
              </button>)}
            </div>}</section>
        ) : campaign.sister && (campaign.phase === 'chapters' || campaign.phase === 'complete') ? <>
          {map()}
          {campaign.phase === 'complete' && <p className="e-place-tag">{district.completion.name}</p>}
        </> : campaign.phase === 'openings' || campaign.phase === 'chapters' ? <ChapterPicker {...panel} />
        : (<>
          {mission && campaign.chapter && campaign.sister && <FormationPicker {...panel} chapter={campaign.chapter} district={position.district} />}
          <div className="e-district-layout">
            <District {...panel} district={district} />
            {campaign.phase === 'castle' && mission ? <Castle {...panel} mission={mission} />
              : campaign.phase === 'assault' && mission ? <Assault {...panel} mission={mission} />
              : campaign.phase === 'complete' ? <section className="e-panel"><h2>{district.completion.name}</h2><p>{district.completion.text}</p><button type="button" className="e-button" onClick={() => setPage('journal')}>Read the journal</button></section>
              : mission && <MissionCard mission={mission} fighters={mission.rule === 'shared' && campaign.chapter
                ? formationOf(input, campaign, mission, position.district, campaign.chapter).map(actor => actor.name) : undefined}
                send={send} />}
          </div>
        </>)}
    </fieldset>
  </>
}

type PanelProps = { input: CampaignInput; campaign: Campaign; send: (command: Command) => void }

function ChapterPicker({ input, campaign, send }: PanelProps) {
  const ready = districtChapters(input, campaign)
  const district = campaign.sister?.district
  const checkpoint = district && campaign.sister?.ledgers[district]?.checkpoint
  const reached = checkpoint && input.chapters[checkpoint]
  const shared = Object.entries(input.chapters).filter(([, chapter]) => chapter.kind === 'encounter' && chapter.rule === 'shared')
  return <section className="e-openings"><h2>{district ? input.districts[district]!.name : campaign.phase === 'openings' ? 'Openings' : 'Available chapters'}</h2>
    {reached && <p>Checkpoint · {reached.kind === 'scene' ? sceneOf(input, checkpoint!).name : reached.name}</p>}
    {district && <p>{districtLedger(campaign).provisions} provisions</p>}
    <div className="e-grid">
    {ready.filter(id => !shared.some(([key]) => key === id)).map(id => {
      const chapter = input.chapters[id]!
      const name = chapter.kind === 'scene' ? sceneOf(input, id).name : chapter.name
      const seat = chapter.kind === 'scene' && chapter.opening ? input.seats[chapter.opening] : undefined
      const member = seat && input.actors[seat.actor]
      return <button type="button" className="e-button e-card" key={id} onClick={() => send({ kind: 'chapter', id })}>
        <strong>{member?.name ?? name}</strong><span>{member ? name : input.districts[chapter.district]!.name}</span>
      </button>
    })}
    </div>
    {campaign.sister && shared.map(([id, chapter]) => chapter.kind === 'encounter' && <section className="e-panel" key={id}>
      <h3>{chapter.name}</h3>
      {campaign.completed.includes(id) ? <p>Completed</p> : ready.includes(id)
        ? <button type="button" className="e-button e-primary" onClick={() => send({ kind: 'chapter', id })}>Prepare shared mission</button>
        : <p>Waiting for {chapter.requires.filter(need => !campaign.read.includes(need) && !campaign.completed.includes(need))
          .map(need => input.districts[input.chapters[need]!.district]!.name).filter((name, index, names) => names.indexOf(name) === index).join(' and ')}</p>}
    </section>)}
  </section>
}

function Party({ input, campaign, send, district }: PanelProps & { district: string }) {
  const editable = canEditLoadouts(input, campaign)
  return <section><h2>Heroines</h2><div className="e-party-loadout">
    {!districtRoster(input, campaign, district).length && <p>Meet the fives on the road.</p>}
    {districtRoster(input, campaign, district).map(a => {
      const loadout = campaign.loadouts[a.id] ?? a
      const bond = campaign.sister?.bonds[a.id]
      const look = wardrobeLook(input.presentation, a.id, undefined, rosterSeason(campaign))
      const route = input.schema === 2 && Object.values(input.crownwheel.dates).find(entry => input.seats[entry.seat]?.actor === a.id)
      return <section key={a.id} className="e-panel">
        <ArtView binding={look.portrait} backup={look.portraitBackup} className="e-portrait" fallback />
        <h3>{a.name}</h3><p className="e-muted">{GIFT_LABEL[a.gift]}</p>
        {campaign.sister && <p>Vow {bond?.vow ?? 0}/100{bond && ' · Rank ' + bond.rank}</p>}
        {bond && route && <p className="e-muted">{route.perks[bond.rank - 1]}</p>}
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
  const ledger = districtLedger(campaign)
  const route = ledger.recovered ? 'Ford open' : ledger.defense === 'breached' ? 'Closed'
    : ledger.defense === 'evacuated' ? 'Convoy safe' : ledger.defense === 'held' ? 'Bridge held' : 'Threatened'
  return <aside className="e-district e-panel" aria-label="District map">
    <h2>{district.name}</h2>
    <ol>
      <li><strong>{district.places.village}</strong><span>{ledger.defense === 'evacuated' ? 'Evacuated' : districtOutcome(input, campaign) === 'stores' ? 'Stores saved' : 'Village'}</span></li>
      <li><strong>{district.places.crossing}</strong><span>{route}</span></li>
      <li><strong>{district.places.keep}</strong><span>{ledger.castle ? 'Crowned' : 'Unclaimed'}</span></li>
      <li><strong>{district.places.neighbor}</strong><span>{ledger.sourceStopped ? 'Road open' : 'Village'}</span></li>
      <li><strong>{district.places.source}</strong><span>{ledger.sourceStopped ? 'Threat ended' : ledger.castle ? 'Active' : 'Unmapped'}</span></li>
    </ol>
  </aside>
}

function MissionCard({ mission, fighters, send }: { mission: EncounterChapter; fighters?: string[]; send: PanelProps['send'] }) {
  return <section className="e-panel"><h2>{mission.name}</h2><p>{mission.text}</p>
    {fighters && <p>Deploy · {fighters.join(', ')}</p>}
    <button type="button" className="e-button e-primary" onClick={() => send({ kind: 'start' })}>{mission.action}</button></section>
}

function Castle({ input, campaign, send, mission }: PanelProps & { mission: EncounterChapter }) {
  const ledger = districtLedger(campaign)
  const reserve = ledger.companies.find(id => id !== ledger.defenseCompany)
  const ready = canStart(input, campaign)
  const forecast = ready && campaign.chapter ? battleFor(input, campaign, campaign.chapter, mission).objective : null
  return <section className="e-castle">
    <div className="e-bar"><h2>Castle ledger</h2><strong>{ledger.provisions} provisions</strong></div>
    <h3>Build</h3>
    <div className="e-grid">{PROJECT_IDS.map(id => <button type="button" className="e-button e-card" key={id}
      aria-pressed={ledger.project === id} disabled={!!ledger.project || ledger.provisions < input.projects[id].cost}
      onClick={() => send({ kind: 'build', project: id })}><strong>{input.projects[id].name} · {input.projects[id].cost}</strong><span>{input.projects[id].text}</span></button>)}</div>
    <h3>Muster</h3>
    <div className="e-grid">{COMPANY_IDS.map(id => <button type="button" className="e-button e-card" key={id}
      aria-pressed={ledger.companies.includes(id)} disabled={ledger.companies.includes(id) || ledger.companies.length >= 2 || ledger.provisions < 2}
      onClick={() => send({ kind: 'muster', company: id })}><strong>{input.companies[id].name} · 2</strong><span>{input.companies[id].text}</span></button>)}</div>
    {ledger.companies.length === 2 && (
      <>
        <h3>Deploy</h3>
        <div className="e-grid">{ledger.companies.flatMap(company => (['hold', 'escort'] as const).map(order => (
          <button type="button" className="e-button" key={company + order} aria-pressed={ledger.defenseCompany === company && ledger.defenseOrder === order}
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
  const ledger = districtLedger(campaign)
  const reserve = ledger.companies.find(id => id !== ledger.assaultCompany)
  return <section className="e-panel e-assault">
    <h2>{mission.name}</h2>
    <p>{mission.text}</p>
    <h3>Send a company</h3>
    <div className="e-actions">{ledger.companies.map(company => <button type="button" key={company} className="e-button"
      aria-pressed={ledger.assaultCompany === company} onClick={() => send({ kind: 'assaultOrder', company })}>{input.companies[company].name}{ledger.spentCompany === company ? ' · Tired' : ''}</button>)}</div>
    {ledger.assaultCompany && reserve && <p>{usesFord(input, campaign) ? 'Ford approach · bypass the sentries' : 'Main road · expect sentries'} · {input.companies[reserve].name} guards the keep.</p>}
    <button type="button" className="e-button e-primary" disabled={!ledger.assaultCompany} onClick={() => send({ kind: 'start' })}>{mission.action}</button>
  </section>
}
