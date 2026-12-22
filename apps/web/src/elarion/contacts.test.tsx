import 'fake-indexeddb/auto'
import {
  campaignPosition, contactJournal, contactVisits, courtshipAccepted, dateAvailable, districtRoster, formationOf,
  friendship, parseCampaignInput, replayBattle, resolveDialogue, socialContext, type Campaign, type Command,
} from '@quest/domain/elarion'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { ContactCard, ContactConversation, FormationPicker } from './ContactsView'
import { ConversationReplay } from './Conversation'
import { CrownwheelView } from './CrownwheelView'
import { DistrictMapView } from './DistrictMapView'
import { readFixtureOrAuthored as readCampaignRelease, JUNIPER_ROUTE, openFlintmere, openJuniperRoute, openTwoBanks } from './fixture-releases'
import { readSelectedCampaign } from './pack'
import { adoptRelease, loadProfile, openAuthored, resumeArchive, saveExpeditionAction } from './save'
import { contentSource } from './test-content'

const input = JUNIPER_ROUTE.input
if (input.schema !== 2) throw new Error('Expected the Juniper route')
const juniper = input.contacts!.juniper!
const noAction = () => {}
const card = (campaign: Campaign) => renderToStaticMarkup(<ContactCard input={input} campaign={campaign}
  id="juniper" contact={juniper} send={noAction} openDates={noAction} />)
const contact = (event: string) => ({ kind: 'begin-contact', contact: 'juniper', event } as const)
const formation = (seat: string, contact: string | null = 'juniper') => ({ kind: 'contact-formation', seat, contact } as const)

async function route(account: string, release = JUNIPER_ROUTE) {
  let profile = await (release.ref.kind === 'fixture' ? openJuniperRoute(account) : openAuthored(account, release))
  const next = (command: Command) => saveExpeditionAction(profile, release, command)
  const act = async (command: Command) => {
    const previous = profile.campaign.revision
    profile = await next(command)
    expect(profile.campaign.revision, command.kind === 'begin-contact' ? command.event : command.kind).toBe(previous + 1)
  }
  return {
    get profile() { return profile },
    get campaign() { return profile.campaign },
    act,
    async reject(command: Command) { expect(await next(command)).toEqual(profile) },
    async twice(command: Command) {
      const previous = profile.campaign.revision
      const [a, b] = await Promise.all([next(command), next(command)])
      expect(a).toEqual(b)
      profile = a
      expect(profile.campaign.revision).toBe(previous + 1)
    },
    async reopen() {
      const saved = profile
      profile = await loadProfile(account, profile.id)
      expect(profile).toEqual(saved)
    },
  }
}

type Route = Awaited<ReturnType<typeof route>>

async function finishIntro(at: Route) {
  await at.act(contact('introduction'))
  await at.act({ kind: 'next' })
  await at.act({ kind: 'choose', id: 'trail-question', option: 'ford' })
  await at.twice({ kind: 'next' })
}

async function districtPlan(at: Route, district: 'river' | 'ridge') {
  const id = district + '-plan'
  await at.act({ kind: 'chapter', id })
  await at.act({ kind: 'choose', id, option: district === 'river' ? 'supplies' : 'crossing' })
  await at.act({ kind: 'skip' })
  for (const actor of district === 'river' ? ['fern', 'lark', 'mica'] : ['tansy', 'clover', 'loam']) {
    await at.act({ kind: 'choose', id: actor + '-court', option: 'later' })
    await at.act({ kind: 'skip' })
  }
}

async function finishFight(at: Route, chapter: string, actor: string) {
  if (at.campaign.chapter !== chapter) await at.act({ kind: 'chapter', id: chapter })
  await at.act({ kind: 'start' })
  await at.act({ kind: 'fight', action: { actor, kind: 'strike', target: 'patrol' } })
  expect(at.campaign.battle?.result).toBe('victory')
  await at.act({ kind: 'resolve' })
}

async function leadToRecruitment(at: Route) {
  await districtPlan(at, 'river')
  await finishFight(at, 'river-field', 'fern')
  await at.act(contact('recruitment'))
  await at.reject({ kind: 'contact-decision', accept: true })
  await at.act({ kind: 'next' })
}

async function firstFollowup(at: Route) {
  await finishFight(at, 'river-claim', 'fern')
  await at.reject(contact('bell-rope'))
  await at.act(contact('trail-notes'))
  await at.twice({ kind: 'next' })
}

async function defend(at: Route, district: 'river' | 'ridge') {
  const id = district + '-defense'
  await at.act({ kind: 'chapter', id })
  await at.act({ kind: 'build', project: district === 'river' ? 'scouts' : 'bridge' })
  await at.act({ kind: 'muster', company: 'watch' })
  await at.act({ kind: 'muster', company: district === 'river' ? 'wardens' : 'riders' })
  if (district === 'river') {
    await at.reject(formation('fern'))
    await at.act(formation('briar'))
  }
  await at.act({ kind: 'defenseOrder', company: district === 'river' ? 'watch' : 'riders', order: district === 'river' ? 'hold' : 'escort' })
  await finishFight(at, id, district === 'river' ? 'fern' : 'tansy')
}

async function assault(at: Route, district: 'river' | 'ridge') {
  const id = district + '-assault'
  await at.act({ kind: 'chapter', id })
  await at.act({ kind: 'assaultOrder', company: district === 'river' ? 'wardens' : 'watch' })
  await finishFight(at, id, district === 'river' ? 'fern' : 'tansy')
}

async function earnCourtship(at: Route) {
  await firstFollowup(at)
  await at.reject(contact('courtship'))
  await defend(at, 'river')
  await at.act(contact('bell-rope'))
  await at.act({ kind: 'skip' })
  expect(friendship(at.campaign, 'juniper', juniper)).toBe(2)
  await at.act(contact('courtship'))
  await at.act({ kind: 'next' })
}

const booking = { kind: 'book-date', date: 'juniper', venue: 'river-inn' } as const
const archivedScene = { kind: 'chapter', id: 'juniper-archived-scene' } as const

async function withArchivedScene(account: string) {
  const source = contentSource()
  const maps = input.presentation!.maps!
  const campaign: typeof input = { ...input,
    presentation: { ...input.presentation,
      maps: { ...maps, river: { ...maps.river!, chapters: { ...maps.river!.chapters, 'juniper-archived-scene': 'mill-green' } } } },
    chapters: { ...input.chapters, 'juniper-archived-scene': { kind: 'scene', district: 'river', requires: ['river-field'],
      scene: 'juniper-archived-scene', relationship: { kind: 'friendship', actor: 'juniper', anyOf: [
        { contact: 'juniper', outcome: 'recruitment-declined' }, { contact: 'juniper', outcome: 'courtship-declined' },
      ] } } },
    scenes: { ...input.scenes, 'juniper-archived-scene': { name: 'The trail stays open',
      steps: [{ speaker: 'juniper', text: 'Leave me a place by the fire when you come back.' }] } },
  }
  source.select(source.stage('juniper-archived-scene-fixture', campaign))
  return { at: await route(account, (await readSelectedCampaign(source.client))!), campaignInput: campaign }
}

describe('Juniper of Alder Ford from the Elarion picker', () => {
  it('chooses either authored date today, resumes the exact overnight and caps repeat grants at rank four', async () => {
    const at = await route('selectable-dates')
    await finishIntro(at)
    await leadToRecruitment(at)
    await at.act({ kind: 'contact-decision', accept: true })
    await earnCourtship(at)
    await at.act({ kind: 'contact-decision', accept: true })
    const before = at.campaign
    const start = { kind: 'start-date', date: 'commons-tea', venue: 'hub', from: 'mill-green' } as const
    const picker = renderToStaticMarkup(<CrownwheelView input={input} campaign={before} send={noAction} venue="river-inn" actor="juniper" />)
    expect(picker).toContain('Tea at Alder Inn')
    expect(picker).toContain('Lanterns at the commons')
    await at.reject({ ...start, venue: 'ridge-inn' })
    await at.twice(start)
    expect(at.campaign.sister?.wheel.booking).toMatchObject({ date: 'commons-tea', venue: 'hub', phase: 'visit',
      day: before.sister?.wheel.day, origin: { place: 'mill-green', district: 'river' } })
    await at.act({ kind: 'date-next' })
    await at.reopen()
    expect(at.campaign.sister?.wheel.booking?.phase).toBe('invitation')
    await at.act({ kind: 'stay-the-night' })
    await at.act({ kind: 'date-next' })
    await at.reopen()
    expect(at.campaign.sister?.wheel.booking).toMatchObject({ phase: 'night', cursor: 1 })
    expect(at.campaign.sister?.wheel.day).toBe(before.sister?.wheel.day)
    await at.twice({ kind: 'date-next' })
    expect(at.campaign.sister?.bonds.juniper).toEqual({ rank: 1, vow: 100 })
    await at.act({ ...start, date: 'juniper', venue: 'river-inn' })
    await at.act({ kind: 'date-next' })
    await at.twice({ kind: 'decline-date' })
    await at.act(start)
    await at.act({ kind: 'date-next' })
    await at.act({ kind: 'decline-date' })
    expect(at.campaign.sister?.wheel.booking?.phase).toBe('farewell')
    await at.reopen()
    await at.twice({ kind: 'date-next' })
    const history = at.campaign.sister!.wheel.history
    expect(new Set(history.map(record => record.instance)).size).toBe(3)
    expect(history.map(record => record.result)).toEqual(['completed', 'declined', 'declined'])
    expect(at.campaign.sister?.bonds.juniper).toEqual({ rank: 1, vow: 100 })
    expect(at.campaign.sister?.ledgers).toEqual(before.sister?.ledgers)
    expect(at.campaign.completed).toEqual(before.completed)
    expect(at.campaign.choices).toEqual(before.choices)
    expect(at.profile.receipts.filter(receipt => receipt.kind === 'date')).toHaveLength(3)

    for (const rank of [2, 3, 4, 4]) {
      const checkpoint = at.campaign.sister!
      await at.act(start)
      await at.act({ kind: 'date-next' })
      await at.act({ kind: 'stay-the-night' })
      await at.act({ kind: 'date-next' })
      expect(at.campaign.sister?.bonds.juniper).toEqual(checkpoint.bonds.juniper)
      await at.reopen()
      await at.twice({ kind: 'date-next' })
      expect(at.campaign.sister?.bonds.juniper).toEqual({ rank, vow: 100 })
      expect(at.campaign.sister?.wheel.day).toBe(checkpoint.wheel.day + 1)
      expect(at.campaign.sister?.wheel.history).toHaveLength(checkpoint.wheel.history.length + 1)
    }
    expect(at.campaign.sister?.ledgers).toEqual(before.sister?.ledgers)
    expect(at.campaign.completed).toEqual(before.completed)
    expect(at.profile.receipts.filter(receipt => receipt.kind === 'date')).toHaveLength(7)
  })

  it('records the contact, earns a booking and settles the frozen shared fight once', async () => {
    const at = await route('juniper-full')
    const titlePin = at.profile.ref
    expect((await readCampaignRelease(titlePin)).input).toEqual(input)
    const map = renderToStaticMarkup(<DistrictMapView input={input} campaign={at.campaign}
      position={campaignPosition(input, at.campaign)} send={noAction} openVenue={noAction} />)
    expect(map).toContain('Mill Green')
    expect(map).toContain('Meet Juniper')
    expect(map).not.toContain('Hear invitation')

    await at.act({ kind: 'next-rest' })
    const originalWheel = structuredClone(at.campaign.sister!.wheel)
    const originalLedgers = structuredClone(at.campaign.sister!.ledgers)
    await at.reject(contact('recruitment'))
    await at.act(contact('introduction'))
    await at.act({ kind: 'next' })
    await at.reopen()
    expect(at.campaign.sister?.contacts?.active).toMatchObject({ event: 'introduction', cursor: 1 })
    expect(renderToStaticMarkup(<ContactConversation input={input} contact={juniper} campaign={at.campaign} send={noAction} />))
      .toContain('Which landmark are you looking for?')
    await at.reject({ kind: 'next-rest' })
    await at.reject({ kind: 'select-district', district: 'ridge' })
    await at.reject({ kind: 'chapter', id: 'river-plan' })
    await at.act({ kind: 'choose', id: 'trail-question', option: 'ford' })
    await at.twice({ kind: 'next' })
    expect(at.campaign.choices).toEqual({})
    expect(at.campaign.sister?.ledgers).toEqual(originalLedgers)
    expect(at.campaign.sister?.wheel).toEqual(originalWheel)
    await at.reject(contact('introduction'))
    expect(card(at.campaign)).toContain('Complete The district road')

    const intro = contactJournal(input, at.campaign)[0]!
    expect(intro.record.choices).toEqual({ 'trail-question': 'ford' })
    expect(resolveDialogue(intro.scene.steps, intro.record.choices).at(-1)).toMatchObject({ text: expect.stringContaining('white stones') })
    const savedBeforeReplay = at.profile
    expect(renderToStaticMarkup(<ConversationReplay input={input} scene={intro.scene} choices={intro.record.choices} close={noAction} />))
      .toContain('I mend the waymarks')
    expect(await loadProfile(at.profile.account, at.profile.id)).toEqual(savedBeforeReplay)

    await leadToRecruitment(at)
    await at.reopen()
    expect(renderToStaticMarkup(<ContactConversation input={input} contact={juniper} campaign={at.campaign} send={noAction} />))
      .toContain('Accept invitation')
    await at.twice({ kind: 'contact-decision', accept: true })
    await at.reject({ kind: 'contact-decision', accept: true })
    expect(districtRoster(input, at.campaign, 'river').map(member => member.id)).toContain('juniper')
    expect(districtRoster(input, at.campaign, 'ridge').map(member => member.id)).not.toContain('juniper')
    expect(at.campaign.sister?.bonds).toEqual({})
    expect(card(at.campaign)).toContain('Complete Claim the watchtower')
    expect(card(at.campaign)).toContain('2 more friendship visits')
    await at.reject(booking)
    await earnCourtship(at)
    await at.reject(booking)
    await at.twice({ kind: 'contact-decision', accept: true })
    expect(courtshipAccepted(at.campaign.sister?.contacts, 'juniper')).toBe(true)
    await at.reject(contact('courtship'))

    const visits = contactJournal(input, at.campaign)
    for (let i = 0; i < 2; i++) {
      await at.act(contact('revisit'))
      await at.act({ kind: 'next' })
    }
    expect(contactJournal(input, at.campaign)).toEqual(visits)
    expect(friendship(at.campaign, 'juniper', juniper)).toBe(2)
    expect(at.campaign.sister?.wheel).toEqual(originalWheel)
    expect(dateAvailable(input.crownwheel, socialContext(input, at.campaign)!, 'juniper', 'river-inn')).toBe(true)
    expect(renderToStaticMarkup(<CrownwheelView input={input} campaign={at.campaign} send={noAction} venue="river-inn" />))
      .toContain('Juniper · Alder Inn')

    const beforeDates = { ledgers: at.campaign.sister?.ledgers, choices: at.campaign.choices, completed: at.campaign.completed }
    await at.act(booking)
    await at.act({ kind: 'attend-date' })
    expect(card(at.campaign)).toContain('Finish the date')
    await at.act({ kind: 'date-next' })
    await at.twice({ kind: 'decline-date' })
    expect(at.campaign.sister?.bonds).toEqual({})
    expect(at.campaign.sister?.wheel.history).toEqual([{ date: 'juniper', venue: 'river-inn', day: 6, result: 'declined' }])
    await at.reject(booking)
    await at.act({ kind: 'next-rest' })
    await at.act(booking)
    await at.act({ kind: 'attend-date' })
    await at.act({ kind: 'date-next' })
    await at.act({ kind: 'stay-the-night' })
    await at.act({ kind: 'date-next' })
    await at.reopen()
    expect(at.campaign.sister?.wheel.booking).toMatchObject({ phase: 'night', cursor: 1 })
    expect(renderToStaticMarkup(<CrownwheelView input={input} campaign={at.campaign} send={noAction} />)).toContain('Good morning')
    expect(at.campaign.sister?.bonds).toEqual({})
    await at.twice({ kind: 'date-next' })
    expect(at.campaign.sister?.bonds.juniper).toEqual({ rank: 1, vow: 100 })

    expect({ ledgers: at.campaign.sister?.ledgers, choices: at.campaign.choices, completed: at.campaign.completed }).toEqual(beforeDates)
    const calendar = structuredClone(at.campaign.sister!.wheel)
    await assault(at, 'river')
    await at.act({ kind: 'select-district', district: 'ridge' })
    expect(contactVisits(input, at.campaign, 'juniper')).toEqual([])
    await at.reject(contact('revisit'))
    await districtPlan(at, 'ridge')
    await finishFight(at, 'ridge-field', 'tansy')
    await finishFight(at, 'ridge-claim', 'tansy')
    await defend(at, 'ridge')
    await assault(at, 'ridge')
    await at.act({ kind: 'chapter', id: 'lock' })
    await at.reject(formation('loam'))
    await at.act({ kind: 'select-district', district: 'river' })
    await at.act({ kind: 'chapter', id: 'lock' })
    const chapter = input.chapters.lock!
    if (chapter.kind !== 'encounter') throw new Error('Expected the shared district fight')
    expect(formationOf(input, at.campaign, chapter, 'river', 'lock').map(actor => actor.id)).toEqual(['fern', 'mica', 'opal'])
    expect(renderToStaticMarkup(<FormationPicker input={input} campaign={at.campaign} chapter="lock" district="river" send={noAction} />))
      .toContain('Opal’s slot')
    await at.act(formation('opal'))
    await at.act(formation('opal', null))
    expect(formationOf(input, at.campaign, chapter, 'river', 'lock').at(-1)?.id).toBe('opal')
    await at.act(formation('opal'))
    await at.reopen()
    await at.reject(formation('opal'))
    await at.act({ kind: 'start' })
    const frozen = at.campaign.battle!.input
    expect(frozen.allies.map(actor => [actor.id, actor.maxHp])).toEqual([['fern', 20], ['mica', 20], ['juniper', 21]])
    expect(frozen.preparation?.vows).toEqual({ juniper: { rank: 1, vow: 100 } })
    expect(at.campaign.sister?.bonds.juniper?.vow).toBe(75)
    expect(campaignPosition(input, at.campaign)).toMatchObject({ district: 'river', place: 'west-lock', encounter: 'river-lock' })
    await at.reject(formation('opal', null))
    await at.act({ kind: 'fight', action: { actor: 'fern', kind: 'guard', target: 'fern' } })
    await at.reopen()
    expect(at.campaign.battle?.input).toEqual(frozen)
    for (const actor of ['mica', 'juniper']) await at.act({ kind: 'fight', action: { actor, kind: 'guard', target: actor } })
    expect(at.campaign.battle?.result).toBe('defeat')
    await at.act({ kind: 'retry' })
    expect(at.campaign.battle?.input).toEqual(frozen)
    await at.act({ kind: 'fight', action: { actor: 'juniper', kind: 'guard', target: 'objective' } })
    expect(at.campaign.battle?.objectiveCover).toBe(5)
    for (const actor of ['mica', 'fern', 'juniper', 'mica']) await at.act({ kind: 'fight', action: { actor, kind: 'strike', target: 'patrol' } })
    const victory = at.campaign.battle!
    expect(victory.result).toBe('victory')
    expect(replayBattle(frozen, victory.actions)).toEqual(victory)
    await at.reopen()
    await at.twice({ kind: 'resolve' })
    expect(at.campaign.sister?.bonds.juniper).toEqual({ rank: 1, vow: 75 })
    expect(at.campaign.sister?.wheel).toEqual(calendar)
    expect(at.campaign.sister?.ledgers).toMatchObject({ river: { checkpoint: 'river-return' }, ridge: { checkpoint: 'ridge-return' } })
    expect(campaignPosition(input, at.campaign)).toMatchObject({ district: 'river', place: 'mill-green' })
    await at.act({ kind: 'chapter', id: 'river-return' })
    await at.act({ kind: 'skip' })
    await at.act({ kind: 'select-district', district: 'ridge' })
    expect(campaignPosition(input, at.campaign)).toMatchObject({ district: 'ridge', place: 'quarry-green' })
    await at.act({ kind: 'chapter', id: 'ridge-return' })
    await at.act({ kind: 'skip' })
    expect(at.campaign.phase).toBe('complete')
    expect(at.profile.receipts.flatMap(receipt => receipt.kind === 'contact' ? [[receipt.event, receipt.outcome]] : [])).toEqual([
      ['introduction', 'read'], ['recruitment', 'accepted'], ['trail-notes', 'read'], ['bell-rope', 'read'], ['courtship', 'accepted'],
    ])
    expect(at.profile.receipts.filter(receipt => receipt.kind === 'departure' && receipt.chapter === 'lock')).toEqual([
      expect.objectContaining({ vowSpent: { juniper: 25 }, ref: titlePin }),
    ])
    expect(at.profile.receipts.filter(receipt => receipt.kind === 'battle' && receipt.chapter === 'lock')).toHaveLength(1)
  })

  it('retains a decline without recruitment or a second offer', async () => {
    const { at, campaignInput } = await withArchivedScene('juniper-decline-recruitment')
    await finishIntro(at)
    await leadToRecruitment(at)
    await at.reject(archivedScene)
    await at.twice({ kind: 'contact-decision', accept: false })
    await at.reopen()
    await at.reject(contact('recruitment'))
    await at.reject(contact('trail-notes'))
    await at.reject(contact('courtship'))
    await at.act({ kind: 'next-rest' })
    await at.reject(booking)
    expect(districtRoster(input, at.campaign, 'river').map(actor => actor.id)).not.toContain('juniper')
    expect(contactJournal(input, at.campaign).at(-1)?.record.outcome).toBe('declined')
    expect(card(at.campaign)).toContain('Recruitment declined')
    const map = renderToStaticMarkup(<DistrictMapView input={campaignInput} campaign={at.campaign}
      position={campaignPosition(campaignInput, at.campaign)} initialSelection="mill-green" send={noAction} openVenue={noAction} />)
    expect(map).toContain('Mill Green')
    expect(map).not.toContain('The trail stays open')
    expect(contactVisits(input, at.campaign, 'juniper').map(visit => visit.id)).toEqual(['revisit'])
    await at.reject(archivedScene)
    expect(at.profile.receipts.filter(receipt => receipt.kind === 'relationship')).toEqual([])
    expect(contactVisits(input, at.campaign, 'juniper').map(visit => visit.id)).toEqual(['revisit'])
    expect(at.campaign.sister?.bonds).toEqual({})
  })

  it('preserves formation eligibility when the player declines courtship', async () => {
    const { at } = await withArchivedScene('juniper-decline-courtship')
    await finishIntro(at)
    await leadToRecruitment(at)
    await at.act({ kind: 'contact-decision', accept: true })
    await earnCourtship(at)
    await at.reject(archivedScene)
    await at.twice({ kind: 'contact-decision', accept: false })
    await at.reopen()
    await at.reject(archivedScene)
    await at.reject(contact('courtship'))
    expect(card(at.campaign)).toContain('Courtship declined')
    await at.act({ kind: 'next-rest' })
    await at.reject(booking)
    await at.act({ kind: 'chapter', id: 'river-assault' })
    await at.act(formation('mica'))
    expect(at.campaign.sister?.bonds).toEqual({})
    expect(at.campaign.sister?.contacts?.records.juniper?.courtship?.outcome).toBe('declined')
  })

  it('keeps the pinned authored conversation through selection changes and preserves its archive', async () => {
    const source = contentSource()
    const authored = { ...input, contacts: { juniper: { ...juniper, recruitment: { ...juniper.recruitment, invitedBy: 'player' } } } }
    const ref = source.stage('juniper-v1', authored)
    source.select(ref)
    const release = (await readSelectedCampaign(source.client))!
    const earlier = await route('juniper-authored', release)
    await earlier.act(contact('introduction'))
    await earlier.act({ kind: 'next' })
    const laterRef = source.stage('juniper-v2', { ...authored, name: 'Another season' }, ref, 'append-only-v1')
    source.select(laterRef)
    const later = (await readSelectedCampaign(source.client))!
    expect(later.ref).toEqual(laterRef)
    await earlier.reopen()
    const pinned = await readCampaignRelease(earlier.profile.ref, source.client)
    expect(pinned.ref).toEqual(ref)
    expect(pinned.input).toEqual(release.input)
    await expect(adoptRelease(earlier.profile, pinned, later)).rejects.toThrow('Finish the current conversation')
    await earlier.act({ kind: 'choose', id: 'trail-question', option: 'watch' })
    await earlier.act({ kind: 'next' })
    await leadToRecruitment(earlier)
    const playerContact = pinned.input.schema === 2 && pinned.input.contacts?.juniper
    if (!playerContact) throw new Error('Expected player-initiated recruitment')
    expect(renderToStaticMarkup(<ContactConversation input={pinned.input} contact={playerContact}
      campaign={earlier.campaign} send={noAction} />)).toContain('Invite to the party')
    await earlier.act({ kind: 'contact-decision', accept: true })
    await firstFollowup(earlier)
    await earlier.act({ kind: 'chapter', id: 'river-defense' })
    await earlier.act(formation('briar'))
    await earlier.act({ kind: 'itinerary' })
    const checkpoint = earlier.profile
    const updated = await adoptRelease(checkpoint, pinned, later)
    expect(updated.campaign.sister?.contacts).toEqual(checkpoint.campaign.sister?.contacts)
    expect(updated.campaign.sister?.contacts?.records.juniper?.recruitment?.outcome).toBe('accepted')
    expect(updated.campaign.sister?.contacts?.formations.river?.['river-defense']).toEqual({ briar: 'juniper' })
    const prepared = await saveExpeditionAction(updated, later, { kind: 'chapter', id: 'river-defense' })
    const defense = later.input.chapters['river-defense']
    if (defense?.kind !== 'encounter') throw new Error('Expected the district defense')
    expect(formationOf(later.input, prepared.campaign, defense, 'river', 'river-defense').at(-1)?.id).toBe('juniper')
    const restored = await resumeArchive(checkpoint.account, checkpoint.id, checkpoint.campaign.revision, pinned)
    expect(restored.ref).toEqual(ref)
    expect(contactJournal(pinned.input, restored.campaign)[0]?.record.choices).toEqual({ 'trail-question': 'watch' })
    const old = await openTwoBanks(checkpoint.account)
    const legacy = await openFlintmere(checkpoint.account)
    expect(old.ref).not.toEqual(earlier.profile.ref)
    expect(old.campaign.sister?.contacts).toBeUndefined()
    expect(legacy.campaign.sister).toBeUndefined()
  })

  it('validates protected targets, formation scope, consent and mapped contact locations', () => {
    const withContact = (patch: Partial<typeof juniper>) => parseCampaignInput({ ...input, contacts: { juniper: { ...juniper, ...patch } } })
    expect(() => withContact({ seat: 'fern' })).toThrow('distinct reserve')
    expect(() => withContact({ place: 'quarry-green' })).toThrow('missing reference')
    expect(() => withContact({ formations: { 'river-field': 'fern' } })).toThrow('unknown battle target fern')
    expect(() => withContact({ formations: { 'river-assault': 'fern' } })).toThrow('slot is fixed')
    expect(() => withContact({ formations: { 'ridge-assault': 'loam' } })).toThrow('needs a local')
    expect(() => withContact({ courtship: undefined })).toThrow('needs the same contact and a courtship')
    expect(() => withContact({ recruitment: { ...juniper.recruitment, invitedBy: 'player' } })).not.toThrow()
  })
})
