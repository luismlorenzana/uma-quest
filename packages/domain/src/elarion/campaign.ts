import { chapterGateOpen, chapterNeeds, type WorldEvidence } from './kingdom'
import { applyAction, FIGHT_VERSION, OBJECTIVE, startBattle, TECHNIQUES, WEAPONS, type Action, type Battle, type BattleInput, type Loadout } from './battle'
import { advancingDate, applySocial, spendVow, VOW_MAX, type Bonds, type Crownwheel, type SocialCommand } from './crownwheel'
import { campaignPosition, districtMap } from './presentation'
import { dailyDateConsent, heroineChapterReady, heroineDateProgress, heroineRouteFor, heroineTier } from './heroine-routes'
import { resolveDialogue, stepDialogue, type DialogueCommand } from './dialogue'
import { applyContact, contactAtHost, courtshipAccepted, districtRoster, formationOf, type ContactCommand, type ContactState } from './contacts'
import { availableDistricts, relationshipOf, sceneOf, type CampaignInput, type Company, type EncounterChapter, type Project, type RelationshipAccess } from './input'

export const SAVE_VERSION = 2
export const SISTER_SAVE_VERSION = 3
type Phase = 'openings' | 'chapters' | 'scene' | 'road' | 'district' | 'claim' | 'castle' | 'battle' | 'recovery' | 'assault' | 'expedition' | 'shared' | 'complete'
export type DefenseOrder = 'hold' | 'escort'
export type DefenseResult = 'held' | 'evacuated' | 'breached'

export type CastleLedger = {
  castle: boolean
  provisions: number
  project: Project | null
  companies: Company[]
  defenseOrder: DefenseOrder | null
  defenseCompany: Company | null
  assaultCompany: Company | null
  spentCompany: Company | null
  defense: DefenseResult | null
  recovered: boolean
  sourceStopped: boolean
}

type DistrictLedger = CastleLedger & { checkpoint: string | null }
export type SisterProgress = {
  district: string
  hubPlace?: string
  ledgers: Record<string, DistrictLedger>
  wheel: Crownwheel
  bonds: Bonds
  contacts?: ContactState
}

export type Campaign = CastleLedger & {
  revision: number
  phase: Phase
  chapter: string | null
  scene: string | null
  cursor: number
  read: string[]
  completed: string[]
  choices: Record<string, string>
  loadouts: Record<string, Loadout>
  battle: Battle | null
} & ({ version: typeof SAVE_VERSION; sister?: undefined } | { version: typeof SISTER_SAVE_VERSION; sister: SisterProgress })

export type LegacyCampaign = Omit<Campaign, 'version' | 'chapter' | 'completed' | 'sister'> & { version: 1 }

function emptyLedger(): CastleLedger {
  return { castle: false, provisions: 0, project: null, companies: [], defenseOrder: null, defenseCompany: null,
    assaultCompany: null, spentCompany: null, defense: null, recovered: false, sourceStopped: false }
}

export function districtLedger(c: Campaign, district = c.sister?.district): CastleLedger {
  return (district && c.sister?.ledgers[district]) || c
}

function updateLedger(c: Campaign, district: string, patch: Partial<DistrictLedger>): Campaign {
  if (!c.sister) return { ...c, ...patch }
  const ledger = c.sister.ledgers[district]!
  return { ...c, sister: { ...c.sister, ledgers: { ...c.sister.ledgers, [district]: { ...ledger, ...patch } } } }
}

export function socialContext(input: CampaignInput, c: Campaign) {
  if (input.schema !== 2 || !c.sister) return null
  const contacts = c.sister.contacts
  const contactCourtships = new Set(Object.keys(contacts?.records ?? {}).filter(id => courtshipAccepted(contacts, id)))
  const position = campaignPosition(input, c)
  const hubPlace = position.district === input.canon?.hub.district && c.sister.hubPlace
  return { ...c.sister, seatActors: input.seats, choices: c.choices, done: [...c.read, ...c.completed], contactCourtships,
    districts: availableDistricts(input, c), location: { place: hubPlace || position.place, places: Object.keys(position.map.places) },
    revision: c.revision, restDaysOnly: !!input.canon, dailyDates: dailyDateConsent(input, c), busy: c.battle ? 'Resume the battle' : c.scene || contacts?.active ? 'Finish the conversation'
      : c.chapter ? 'Return to the itinerary' : undefined }
}


export type Command =
  | SocialCommand
  | { kind: 'select-district'; district: string }
  | { kind: 'visit-hub'; place: string }
  | { kind: 'itinerary' }
  | { kind: 'opening' | 'chapter' | 'revisit-courtship'; id: string }
  | DialogueCommand
  | ContactCommand
  | { kind: 'loadout'; id: string; loadout: Loadout }
  | { kind: 'build'; project: Project }
  | { kind: 'muster'; company: Company }
  | { kind: 'defenseOrder'; order: DefenseOrder; company: Company }
  | { kind: 'assaultOrder'; company: Company }
  | { kind: 'start' | 'retry' | 'resolve' }
  | { kind: 'fight'; action: Action }

/** Translate the shipped save shape without recomputing its paused conversation or frozen battle. */
export function fromFlintmereV1(old: LegacyCampaign): Campaign {
  const chapter = old.scene ?? old.battle?.input.id ??
    (old.phase === 'castle' ? 'defense' : ['road', 'district', 'claim', 'recovery', 'assault'].includes(old.phase) ? old.phase : null)
  const completed = [
    ...(old.read.includes('academy') || old.scene === 'academy' ? ['road'] : []),
    ...(old.read.includes('reckon') || old.scene === 'reckon' ? ['district'] : []),
    ...(old.castle ? ['claim'] : []),
    ...(old.defense ? ['defense'] : []),
    ...(old.recovered ? ['recovery'] : []),
    ...(old.sourceStopped ? ['assault'] : []),
  ]
  return { ...old, version: SAVE_VERSION, chapter, completed }
}

export function newCampaign(input: CampaignInput): Campaign {
  const fresh = advance(input, {
    ...(input.schema === 1 ? { version: SAVE_VERSION } : {
      version: SISTER_SAVE_VERSION,
      sister: { district: input.startDistrict, ...(input.canon && { hubPlace: input.canon.hub.place }), ledgers: Object.fromEntries(
        Object.keys(input.districts).map(id => [id, { ...emptyLedger(), checkpoint: null }]),
      ), wheel: { day: 1, bell: 'Dawnbell', booking: null, history: [] }, bonds: {} },
    }),
    revision: 0, phase: 'openings', chapter: null, scene: null, cursor: 0, read: [], completed: [], choices: {},
    loadouts: {}, ...emptyLedger(), battle: null,
  })
  return input.schema === 2 && input.canon ? openChapter(input, fresh, input.canon.opening) : fresh
}

function chapterCandidates(input: CampaignInput, c: Campaign): string[] {
  const districts = new Set(availableDistricts(input, c))
  return Object.entries(input.chapters).filter(([id, chapter]) => {
    if (!districts.has(chapter.district) || c.read.includes(id) || c.completed.includes(id)) return false
    if (chapter.kind === 'encounter') {
      const ledger = districtLedger(c, chapter.district)
      if (chapter.rule === 'recovery' && ledger.defense !== 'breached') return false
      if (chapter.rule === 'assault' && ledger.defense === 'breached' && !ledger.recovered) return false
    }
    return chapterNeeds(input, id).every(key => c.read.includes(key) || c.completed.includes(key))
  }).map(([id]) => id)
}

function relationshipAccess(c: Campaign, gate: RelationshipAccess) {
  if ('choice' in gate) return (!gate.chapter || c.read.includes(gate.chapter)) && c.choices[gate.choice] === gate.option
  const contacts = c.sister?.contacts
  if (gate.outcome === 'courting') return courtshipAccepted(contacts, gate.contact)
  const record = contacts?.records[gate.contact]
  return record?.introduction?.outcome === 'read'
    && (gate.outcome === 'recruitment-declined' ? record.recruitment?.outcome : record.courtship?.outcome) === 'declined'
}

function relationshipReady(input: CampaignInput, c: Campaign, chapter: string) {
  const scene = relationshipOf(input, chapter)
  if (!scene) return true
  const sister = c.sister
  if (!sister || input.schema !== 2 || (sister.bonds[scene.actor]?.rank ?? 0) < (scene.rank ?? 0)) return false
  const route = heroineRouteFor(input, scene.actor)
  if (scene.kind === 'ending' && route?.ending === chapter && heroineTier(c, route) !== 'True Love') return false
  const dateProgress = !!route && heroineDateProgress(c, route, chapter)
  const earlier = route?.priorCourtship
  if (scene.anyOf && !scene.anyOf.some(gate => relationshipAccess(c, gate) || (dateProgress && earlier && 'choice' in gate
    && gate.choice === earlier.choice && gate.option === earlier.option && (!gate.chapter || gate.chapter === earlier.chapter)))) return false
  const district = input.chapters[chapter]!.district
  const inParty = districtRoster(input, c, district).some(actor => actor.id === scene.actor)
  const atHost = scene.kind === 'friendship' && Object.values(input.contacts ?? {}).some(contact =>
    contact.district === district && input.seats[contact.seat]!.actor === scene.actor && contactAtHost(input, c, contact))
  if (!inParty && !atHost) return false
  const required = scene.afterDate
  const dates = Array.isArray(required) ? required : required ? [required] : []
  if (dates.length && !dateProgress && !sister.wheel.history.some(record => record.result === 'completed'
    && dates.some(date => record.date === date.date && (!date.venue || record.venue === date.venue)))) return false
  return (scene.kind !== 'ending' && scene.kind !== 'friendship') || !c.read.some(id => {
    const read = relationshipOf(input, id)
    return read?.kind === scene.kind && read.actor === scene.actor
  })
}

export function readyChapters(input: CampaignInput, c: Campaign, evidence?: WorldEvidence): string[] {
  return chapterCandidates(input, c).filter(chapter => heroineChapterReady(input, c, chapter)
    && relationshipReady(input, c, chapter) && chapterGateOpen(input, c, chapter, evidence))
}

export function districtChapters(input: CampaignInput, c: Campaign, evidence?: WorldEvidence) {
  return readyChapters(input, c, evidence).filter(id => {
    const chapter = input.chapters[id]!
    return !c.sister || chapter.district === c.sister.district || (chapter.kind === 'encounter' && chapter.rule === 'shared' && Object.hasOwn(chapter.departures, c.sister.district))
  })
}

/** A read chapter can reopen only its terminal, explicitly deferred date-consent choice. */
export function deferredCourtship(input: CampaignInput, campaign: Campaign, id: string) {
  if (input.schema !== 2 || !input.canon || !campaign.sister || !campaign.read.includes(id)
    || campaign.chapter || campaign.scene || campaign.battle || campaign.sister.contacts?.active
    || advancingDate(campaign.sister.wheel)) return
  const chapter = input.chapters[id]
  if (chapter?.kind !== 'scene' || chapter.district !== campaign.sister.district
    || !availableDistricts(input, campaign).includes(chapter.district)
    || !chapterNeeds(input, id).every(need => campaign.read.includes(need) || campaign.completed.includes(need))) return
  // The completed invitation supplies eligibility for the retry after release adoption.
  const steps = sceneOf(input, id).steps
  const invitation = steps.at(-1)
  if (!invitation || !('choice' in invitation) || campaign.choices[invitation.choice] !== 'later'
    || !invitation.options.some(option => option.id === 'later')
    || !invitation.options.every(option => option.then.every(page => 'text' in page))) return
  const fixed = input.districts[chapter.district]!.seats
  const partners = new Set(Object.values(input.crownwheel.dates)
    .filter(({ seat, consent, requires }) => fixed.includes(seat) && requires.includes(id)
      && 'choice' in consent && consent.choice === invitation.choice && consent.option !== 'later'
      && invitation.options.some(option => option.id === consent.option))
    .map(route => input.seats[route.seat]!.actor))
  const actor = partners.values().next().value
  if (!actor || partners.size !== 1) return
  const cursor = resolveDialogue(steps, campaign.choices).findIndex(beat => 'choice' in beat && beat.choice === invitation.choice)
  if (cursor >= 0) return { actor, cursor }
}

function openChapter(input: CampaignInput, c: Campaign, id: string): Campaign {
  const chapter = input.chapters[id]!
  if (chapter.kind === 'scene') return { ...c, phase: 'scene', chapter: id, scene: id, cursor: 0 }
  return { ...c, phase: chapter.rule === 'defense' ? 'castle' : chapter.rule, chapter: id }
}

function advance(input: CampaignInput, c: Campaign): Campaign {
  const ready = chapterCandidates(input, c).filter(chapter => !relationshipOf(input, chapter))
  const idle = { ...c, chapter: null, scene: null, cursor: 0, battle: null }
  if (ready.length === 0) return { ...idle, phase: 'complete' }
  if (c.sister) return { ...idle, phase: 'chapters' }
  if (ready.every(id => {
    const chapter = input.chapters[id]
    return chapter?.kind === 'scene' && chapter.opening
  })) return { ...idle, phase: 'openings' }
  return ready.length === 1 ? openChapter(input, idle, ready[0]!) : { ...idle, phase: 'chapters' }
}

/** Reopen the itinerary after an additive release, preserving a selected encounter. */
export function resumeCampaign(input: CampaignInput, campaign: Campaign): Campaign {
  let restored = campaign
  if (campaign.sister) {
    const added = Object.keys(input.districts).filter(id => !Object.hasOwn(campaign.sister!.ledgers, id))
    if (added.length) {
      const ledgers = { ...campaign.sister.ledgers }
      for (const id of added) ledgers[id] = { ...emptyLedger(), checkpoint: null }
      restored = { ...campaign, sister: { ...campaign.sister, ledgers } }
    }
  }
  return restored.chapter ? restored : advance(input, restored)
}

function play(input: CampaignInput, c: Campaign, command: DialogueCommand): Campaign {
  if (c.phase !== 'scene' || !c.scene) return c
  const scene = c.scene
  const next = stepDialogue(sceneOf(input, scene).steps, c, command)
  if (!next) return c
  const progress = { ...c, ...next.progress }
  if (!next.finished) return progress
  if (c.read.includes(scene)) return advance(input, progress)
  const read = { ...progress, read: [...progress.read, scene] }
  return advance(input, c.sister && !relationshipOf(input, scene)
    ? updateLedger(read, input.chapters[scene]!.district, { checkpoint: scene }) : read)
}

export function districtOutcome(input: CampaignInput, c: Campaign, district = c.sister?.district) {
  const chapter = Object.values(input.chapters).find(entry => entry.kind === 'encounter' && entry.rule === 'district'
    && (!c.sister || entry.district === district))
  if (chapter?.kind !== 'encounter' || chapter.rule !== 'district') return undefined
  return chapter.outcomes[c.choices[chapter.choice] ?? '']
}

export function usesFord(input: CampaignInput, c: Campaign, district = c.sister?.district) {
  const ledger = districtLedger(c, district)
  return ledger.recovered || ledger.project === 'scouts'
    || (ledger.assaultCompany === 'riders' && (districtOutcome(input, c, district) === 'ford' || ledger.defense === 'evacuated'))
}

export function encounterSelection(input: CampaignInput, c: Campaign, chapter: EncounterChapter, district: string): string {
  const ledger = districtLedger(c, district)
  switch (chapter.rule) {
    case 'district': return districtOutcome(input, c, district) === 'stores' ? chapter.stores : chapter.ford
    case 'defense': return ledger.defenseOrder === 'hold' ? chapter.hold : chapter.escort
    case 'assault': return usesFord(input, c, district) ? chapter.ford : chapter.road
    case 'shared': return chapter.departures[district]!.encounter
    default: return chapter.encounter
  }
}

export function battleFor(input: CampaignInput, c: Campaign, id: string, chapter: EncounterChapter): BattleInput {
  const district = chapter.rule === 'shared' ? c.sister!.district : chapter.district
  const ledger = districtLedger(c, district)
  const encounterId = encounterSelection(input, c, chapter, district)
  const spec = input.encounters[encounterId]!
  const deployed = formationOf(input, c, chapter, district, id)
  const allies = deployed.map(a => {
    const bond = c.sister?.bonds[a.id]
    return { ...a, ...c.loadouts[a.id], maxHp: a.maxHp + (bond?.vow === VOW_MAX ? bond.rank : 0) }
  })
  const battle: BattleInput = { version: FIGHT_VERSION, id, encounter: encounterId, allies, foes: spec.foes, focus: 1, objective: spec.objective }
  if (chapter.rule === 'defense' && battle.objective.kind === 'hold') {
    const hold = ledger.defenseOrder === 'hold'
    const works = ledger.project === 'bridge' && !hold ? 7 : ledger.project === 'infirmary' && hold ? 5 : 0
    const support = ledger.defenseCompany === 'watch' ? 5 : ledger.defenseCompany === 'riders' && !hold ? 4 : 0
    if (support) battle.cover = { target: OBJECTIVE, amount: support }
    if (ledger.defenseCompany === 'wardens') battle.focus = 2
    battle.objective = { ...battle.objective, hp: battle.objective.hp + works }
  }
  if (chapter.rule === 'assault') {
    const fresh = ledger.assaultCompany !== ledger.spentCompany
    if (ledger.assaultCompany === 'watch') battle.cover = { target: input.seats[chapter.watchSeat]!.actor, amount: fresh ? 5 : 2 }
    if (ledger.assaultCompany === 'wardens') battle.focus = fresh ? 3 : 2
  }
  const sister = c.sister
  if (sister) {
    const company = chapter.rule === 'defense' ? ledger.defenseCompany
      : chapter.rule === 'assault' || chapter.rule === 'shared' ? ledger.assaultCompany ?? ledger.defenseCompany : null
    battle.preparation = { district, project: ledger.project, company, vows: Object.fromEntries(
      allies.flatMap(a => {
        const bond = sister.bonds[a.id]
        return bond ? [[a.id, { ...bond }]] : []
      }),
    ) }
    if (chapter.rule === 'shared') {
      battle.focus = 1 + Number(ledger.project === 'scouts') + Number(company === 'wardens')
      if (company === 'watch') battle.cover = { target: allies[0]!.id, amount: company === ledger.spentCompany ? 2 : 5 }
      if (company === 'riders' && battle.objective.kind === 'hold') battle.cover = { target: OBJECTIVE, amount: 4 }
    }
  }
  return battle
}

export function currentEncounter(input: CampaignInput, c: Campaign): EncounterChapter | null {
  const chapter = c.chapter && input.chapters[c.chapter]
  return chapter && chapter.kind === 'encounter' ? chapter : null
}

export function canStart(input: CampaignInput, c: Campaign) {
  if (c.phase === 'battle' || c.sister?.contacts?.active || !currentEncounter(input, c) || (c.sister && advancingDate(c.sister.wheel))) return false
  const ledger = districtLedger(c)
  if (c.phase === 'castle') return !!(ledger.project && ledger.companies.length === 2 && ledger.defenseCompany && ledger.defenseOrder)
  if (c.phase === 'assault') return !!ledger.assaultCompany
  return true
}

export function canEditLoadouts(input: CampaignInput, c: Campaign) {
  return c.phase !== 'battle' && c.phase !== 'complete' && (!c.sister || (!c.sister.contacts?.active && !advancingDate(c.sister.wheel)))
    && c.read.some(id => {
      const chapter = input.chapters[id]
      return chapter?.kind === 'scene' && chapter.unlockLoadouts && (!c.sister || chapter.district === c.sister.district)
    })
}

function resolveBattle(input: CampaignInput, c: Campaign): Campaign {
  const chapter = currentEncounter(input, c)
  if (c.phase !== 'battle' || !c.chapter || !chapter || !c.battle?.result) return c
  if (c.battle.result === 'defeat' && chapter.rule !== 'defense') return c
  const next: Campaign = { ...c, completed: [...c.completed, c.chapter] }
  const district = chapter.district
  const ledger = districtLedger(c, district)
  const settle = (patch: Partial<DistrictLedger> = {}) => advance(input, updateLedger(next, district,
    c.sister ? { ...patch, checkpoint: c.chapter } : patch))
  switch (chapter.rule) {
    case 'claim':
      return settle({ castle: true, provisions: districtOutcome(input, c, district) === 'stores' ? 9 : 7 })
    case 'defense':
      return settle({ defense: c.battle.result === 'defeat' ? 'breached' : ledger.defenseOrder === 'hold' ? 'held' : 'evacuated',
        spentCompany: ledger.defenseCompany })
    case 'recovery': return settle({ recovered: true, spentCompany: null })
    case 'assault': return settle({ sourceStopped: true })
    case 'shared':
      return advance(input, Object.entries(chapter.departures).reduce((progress, [key, departure]) =>
        updateLedger(progress, key, { checkpoint: departure.returnChapter,
          provisions: districtLedger(progress, key).provisions + chapter.provisions }), next))
    default: return settle()
  }
}

function transition(input: CampaignInput, c: Campaign, command: Command, evidence?: WorldEvidence): Campaign {
  if (input.schema === 2 && input.canon && !c.read.includes(input.canon.opening)
    && command.kind !== 'next' && command.kind !== 'choose' && command.kind !== 'skip') return c
  if (c.sister?.contacts?.active || command.kind === 'begin-contact' || command.kind === 'contact-decision' || command.kind === 'contact-formation') {
    if (!c.sister) return c
    switch (command.kind) {
      case 'begin-contact': case 'contact-decision': case 'contact-formation': case 'next': case 'skip': case 'choose': {
        const contacts = applyContact(input, c, command)
        return contacts ? { ...c, sister: { ...c.sister, contacts } } : c
      }
      default: return c
    }
  }
  const district = c.sister?.district ?? currentEncounter(input, c)?.district ?? ''
  const ledger = districtLedger(c, district)
  const idle = !c.scene && !c.battle
  const socialIdle = !c.sister || !advancingDate(c.sister.wheel)
  switch (command.kind) {
    case 'next-rest': case 'next-day': case 'book-date': case 'start-date': case 'attend-date': case 'date-next': case 'stay-the-night': case 'decline-date': {
      const context = socialContext(input, c)
      if (!idle || !c.sister || input.schema !== 2 || !context) return c
      const next = applySocial(input.crownwheel, context, command)
      if (!next) return c
      const booking = c.sister.wheel.booking
      const origin = input.canon && booking?.phase !== 'booked' && !next.wheel.booking ? booking?.origin : undefined
      const returnTo = origin && context.districts.includes(origin.district)
        && Object.hasOwn(districtMap(input, origin.district).places, origin.place) ? origin : undefined
      return { ...c, sister: { ...c.sister, ...next, ...(returnTo && {
        district: returnTo.district,
        ...(returnTo.district === input.canon?.hub.district && { hubPlace: returnTo.place }),
      }) } }
    }
    case 'visit-hub': {
      if (!c.sister || !idle || !socialIdle || input.schema !== 2 || !input.canon) return c
      const places = input.presentation?.maps?.[input.canon.hub.district]?.places
      if (!places || !Object.hasOwn(places, command.place) || c.sister.hubPlace === command.place) return c
      return { ...c, sister: { ...c.sister, hubPlace: command.place } }
    }
    case 'select-district':
      return c.sister && idle && socialIdle && command.district !== district && availableDistricts(input, c).includes(command.district)
        ? advance(input, { ...c, sister: { ...c.sister, district: command.district } }) : c
    case 'itinerary': return c.sister && idle && c.chapter ? advance(input, c) : c
    case 'revisit-courtship': {
      const invitation = deferredCourtship(input, c, command.id)
      return invitation ? { ...openChapter(input, c, command.id), cursor: invitation.cursor } : c
    }
    case 'opening': case 'chapter':
      return socialIdle && (c.phase === 'openings' || c.phase === 'chapters' || (c.phase === 'complete' && relationshipOf(input, command.id)))
        && districtChapters(input, c, evidence).includes(command.id)
        ? openChapter(input, c, command.id) : c
    case 'next': case 'skip': case 'choose': return play(input, c, command)
    case 'loadout':
      if (!canEditLoadouts(input, c) || !Object.hasOwn(input.actors, command.id)
        || !WEAPONS.includes(command.loadout.weapon) || !TECHNIQUES.includes(command.loadout.technique)) return c
      if (c.sister && !districtRoster(input, c, district).some(actor => actor.id === command.id)) return c
      return { ...c, loadouts: { ...c.loadouts, [command.id]: command.loadout } }
    case 'build': {
      const project = input.projects[command.project]
      return socialIdle && c.phase === 'castle' && !ledger.project && Object.hasOwn(input.projects, command.project) && ledger.provisions >= project.cost
        ? updateLedger(c, district, { project: command.project, provisions: ledger.provisions - project.cost }) : c
    }
    case 'muster':
      return socialIdle && c.phase === 'castle' && Object.hasOwn(input.companies, command.company)
        && ledger.companies.length < 2 && !ledger.companies.includes(command.company) && ledger.provisions >= 2
        ? updateLedger(c, district, { companies: [...ledger.companies, command.company], provisions: ledger.provisions - 2 }) : c
    case 'defenseOrder':
      return socialIdle && c.phase === 'castle' && ledger.companies.includes(command.company) && (command.order === 'hold' || command.order === 'escort')
        ? updateLedger(c, district, { defenseOrder: command.order, defenseCompany: command.company }) : c
    case 'assaultOrder':
      return socialIdle && c.phase === 'assault' && ledger.companies.includes(command.company)
        ? updateLedger(c, district, { assaultCompany: command.company }) : c
    case 'start': {
      const encounter = currentEncounter(input, c)
      if (!c.chapter || !encounter || !canStart(input, c)) return c
      const battle = startBattle(battleFor(input, c, c.chapter, encounter))
      return c.sister
        ? { ...c, phase: 'battle', battle, sister: { ...c.sister, bonds: spendVow(c.sister.bonds, battle.input.allies) } }
        : { ...c, phase: 'battle', battle }
    }
    case 'fight': {
      if (c.phase !== 'battle' || !c.battle) return c
      const battle = applyAction(c.battle, command.action)
      return battle === c.battle ? c : { ...c, battle }
    }
    case 'retry':
      return c.phase === 'battle' && c.battle?.result === 'defeat'
        ? { ...c, battle: startBattle(c.battle.input) } : c
    case 'resolve': return resolveBattle(input, c)
  }
}

export function applyCommand(
  input: CampaignInput, campaign: Campaign, command: Command, expectedRevision = campaign.revision, evidence?: WorldEvidence,
): Campaign {
  if (campaign.revision !== expectedRevision) return campaign
  const next = transition(input, campaign, command, evidence)
  return next === campaign ? campaign : { ...next, revision: campaign.revision + 1 }
}
