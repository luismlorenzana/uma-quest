import { heroineOpeningSeat } from './heroine-routes'
import type { Campaign } from './campaign'
import { advancingDate } from './crownwheel'
import { stepDialogue, type DialogueCommand, type DialogueCursor } from './dialogue'
import { availableDistricts, fighterAt, partyOf, type CampaignInput, type EncounterChapter, type Scene } from './input'

type Visit = Scene & { requires: readonly string[] }
export type Contact = {
  district: string
  place: string
  seat: string
  homeSeat?: string
  introduction: Visit
  recruitment: Visit & { invitedBy: 'contact' | 'player' }
  followups: readonly (Visit & { id: string })[]
  courtship?: Visit & { friendship: number }
  revisit?: Visit
  formations: Readonly<Record<string, string>>
}
export type ContactTable = Readonly<Record<string, Contact>>

type Outcome = 'read' | 'accepted' | 'declined'
export type ContactRecord = { outcome: Outcome; choices: DialogueCursor['choices'] }
export type ContactSession = DialogueCursor & { contact: string; event: string; awaitingDecision?: true }
export type ContactState = {
  active: ContactSession | null
  records: Record<string, Record<string, ContactRecord>>
  formations: Record<string, Record<string, Record<string, string>>>
}
export type ContactCommand =
  | { kind: 'begin-contact'; contact: string; event: string }
  | { kind: 'contact-decision'; accept: boolean }
  | { kind: 'contact-formation'; seat: string; contact: string | null }

const emptyContacts: ContactState = { active: null, records: {}, formations: {} }

export function contactsOf(input: CampaignInput): ContactTable {
  return input.schema === 2 ? input.contacts ?? {} : {}
}

export function contactActor(input: CampaignInput, contact: Contact) {
  return fighterAt(input, contact.seat)
}

export function contactScene(contact: Contact, event: string): Visit | undefined {
  switch (event) {
    case 'introduction': return contact.introduction
    case 'recruitment': return contact.recruitment
    case 'courtship': return contact.courtship
    case 'revisit': return contact.revisit
    default: return contact.followups.find(step => step.id === event)
  }
}

export function recruited(campaign: Campaign, id: string): boolean {
  return campaign.sister?.contacts?.records[id]?.recruitment?.outcome === 'accepted'
}

export function courtshipAccepted(contacts: ContactState | undefined, id: string): boolean {
  const records = contacts?.records[id]
  return records?.recruitment?.outcome === 'accepted' && records.courtship?.outcome === 'accepted'
}

export function friendship(campaign: Campaign, id: string, contact: Contact): number {
  const records = campaign.sister?.contacts?.records[id]
  return contact.followups.filter(step => records?.[step.id]?.outcome === 'read').length
}

export function contactAtHost(input: CampaignInput, campaign: Campaign, contact: Contact): boolean {
  const home = contact.homeSeat
  return !home || !availableDistricts(input, campaign).some(district => input.districts[district]!.seats.includes(home))
}

export function contactGoals(input: CampaignInput, campaign: Campaign, id: string) {
  const contact = contactsOf(input)[id]
  if (!contact || campaign.sister?.district !== contact.district || !contactAtHost(input, campaign, contact)) return []
  const records = campaign.sister.contacts?.records[id] ?? {}
  const options: { id: string; scene: Visit; missing: string[]; friendshipNeeded: number }[] = []
  const add = (id: string, scene: Visit | undefined, friendshipNeeded = 0) => {
    if (scene) options.push({ id, scene, friendshipNeeded,
      missing: scene.requires.filter(key => !campaign.read.includes(key) && !campaign.completed.includes(key)),
    })
  }
  if (!records.introduction) add('introduction', contact.introduction)
  else {
    if (!records.recruitment) add('recruitment', contact.recruitment)
    if (recruited(campaign, id)) {
      const next = contact.followups.find(step => !records[step.id])
      if (next) add(next.id, next)
      if (!records.courtship && contact.courtship) add('courtship', contact.courtship,
        Math.max(0, contact.courtship.friendship - friendship(campaign, id, contact)))
    }
    add('revisit', contact.revisit)
  }
  return options
}

export function contactVisits(input: CampaignInput, campaign: Campaign, id: string) {
  if (!campaign.sister || campaign.chapter || campaign.scene || campaign.battle
    || campaign.sister.contacts?.active || advancingDate(campaign.sister.wheel)) return []
  return contactGoals(input, campaign, id).filter(visit => !visit.missing.length && !visit.friendshipNeeded)
}

export function contactJournal(input: CampaignInput, campaign: Campaign) {
  const records = campaign.sister?.contacts?.records ?? {}
  return Object.entries(records).flatMap(([id, visits]) => {
    const contact = contactsOf(input)[id]
    if (!contact) return []
    return Object.entries(visits).flatMap(([event, record]) => {
      const scene = contactScene(contact, event)
      return scene ? [{ id: id + ':' + event, contact: id, event, scene, record, actor: contactActor(input, contact).name }] : []
    })
  })
}

function recruitsIn(input: CampaignInput, campaign: Campaign, district: string) {
  return Object.entries(contactsOf(input)).filter(([id, contact]) => contact.district === district && recruited(campaign, id) && contactAtHost(input, campaign, contact))
}

/** Story introductions and attended visits reveal the same person across guest and fixed seats. */
export function discoveredHeroines(input: CampaignInput, campaign: Campaign) {
  const known = new Set<string>()
  const hasOpening = new Set<string>()
  const read = new Set(campaign.read)
  for (const id of Object.keys(input.chapters)) {
    const seat = heroineOpeningSeat(input, id)
    if (!seat) continue
    const actor = input.seats[seat]!.actor
    hasOpening.add(actor)
    if (read.has(id)) known.add(actor)
  }
  for (const [id, contact] of Object.entries(contactsOf(input))) {
    if (campaign.sister?.contacts?.records[id]?.introduction?.outcome === 'read') {
      known.add(contactActor(input, contact).id)
    }
  }
  for (const outcome of campaign.sister?.wheel.history ?? []) {
    const route = input.schema === 2 ? input.crownwheel.dates[outcome.date] : undefined
    if (route && outcome.attended !== false) known.add(input.seats[route.seat]!.actor)
  }
  const district = campaign.sister?.district
  if (district) {
    for (const actor of partyOf(input, input.districts[district]!)) {
      if (!hasOpening.has(actor.id)) known.add(actor.id)
    }
  }
  return known
}

export function districtRoster(input: CampaignInput, campaign: Campaign, district: string) {
  return [...partyOf(input, input.districts[district]!), ...recruitsIn(input, campaign, district).map(([, contact]) => contactActor(input, contact))]
}

export function formationOptions(input: CampaignInput, campaign: Campaign, chapter: string, district: string) {
  const available = recruitsIn(input, campaign, district)
  const picked = campaign.sister?.contacts?.formations[district]?.[chapter]
  return available.flatMap(([id, contact]) => {
    const seat = contact.formations[chapter]
    return seat ? [{ contact: id, seat, actor: contactActor(input, contact), selected: picked?.[seat] === id }] : []
  })
}

export function formationOf(input: CampaignInput, campaign: Campaign, chapter: EncounterChapter, district: string, id: string) {
  const seats = chapter.rule === 'shared' ? chapter.departures[district]!.seats : input.districts[district]!.seats
  const picks = formationOptions(input, campaign, id, district)
  return seats.map(seat => picks.find(option => option.seat === seat && option.selected)?.actor ?? fighterAt(input, seat))
}

export function applyContact(input: CampaignInput, campaign: Campaign, command: ContactCommand | DialogueCommand): ContactState | null {
  const sister = campaign.sister
  if (!sister || !Object.keys(contactsOf(input)).length) return null
  const state = sister.contacts ?? emptyContacts
  if (command.kind === 'begin-contact') {
    const visit = contactVisits(input, campaign, command.contact).find(option => option.id === command.event)
    return visit ? { ...state, active: { contact: command.contact, event: visit.id, cursor: 0, choices: {} } } : null
  }
  if (command.kind === 'contact-formation') {
    const chapter = campaign.chapter
    const district = sister.district
    if (state.active || !chapter || campaign.battle || advancingDate(sister.wheel)) return null
    const options = formationOptions(input, campaign, chapter, district).filter(option => option.seat === command.seat)
    if (!options.length || (command.contact !== null && !options.some(option => option.contact === command.contact))) return null
    const current = state.formations[district]?.[chapter] ?? {}
    if ((current[command.seat] ?? null) === command.contact) return null
    const picked = { ...current }
    if (command.contact === null) delete picked[command.seat]
    else picked[command.seat] = command.contact
    return { ...state, formations: { ...state.formations, [district]: { ...state.formations[district], [chapter]: picked } } }
  }
  const active = state.active
  if (!active) return null
  const contact = contactsOf(input)[active.contact]!
  const scene = contactScene(contact, active.event)!
  const decision = active.event === 'recruitment' || active.event === 'courtship'
  const settle = (outcome: Outcome, choices: DialogueCursor['choices']): ContactState => {
    if (active.event === 'revisit') return { ...state, active: null }
    return { ...state, active: null, records: { ...state.records, [active.contact]: {
      ...state.records[active.contact], [active.event]: { outcome, choices },
    } } }
  }
  if (command.kind === 'contact-decision') {
    return decision && active.awaitingDecision ? settle(command.accept ? 'accepted' : 'declined', active.choices) : null
  }
  if (active.awaitingDecision) return null
  const next = stepDialogue(scene.steps, active, command)
  if (!next) return null
  if (!next.finished || decision) return { ...state, active: { ...active, ...next.progress, ...(next.finished && { awaitingDecision: true }) } }
  return settle('read', next.progress.choices)
}
