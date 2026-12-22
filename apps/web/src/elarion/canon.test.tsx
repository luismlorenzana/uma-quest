import 'fake-indexeddb/auto'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router'
import { applyCommand, crownbearerIdentity, crownbearerWords, districtMap, ELARION_CANON_POINTER, newCampaign,
  parseCampaignInput, readyChapters, resolveDialogue, sceneOf, TWO_BANKS_V1, type CampaignInput, type CanonSaveEnvelope, type Command } from '@quest/domain/elarion'
import { describe, expect, it } from 'vitest'
import { Crownbearer } from './Crownbearer'
import { ApiError } from '../api/client'
import { recoverCanonProfile, syncCanonProfile, type CanonCloud } from './canon-cloud'
import { Conversation, ConversationReplay } from './Conversation'
import { BattleView } from './BattleView'
import { CanonJournal } from './CanonJournal'
import { CrownwheelView } from './CrownwheelView'
import { dateMemoryRef } from './date-memory'
import { Expedition } from './Elarion'
import { HeroinesView } from './HeroinesView'
import { KingdomView } from './KingdomView'
import { openFlintmere } from './fixture-releases'
import { readCampaignRelease, readCanonCampaign } from './pack'
import { adoptRelease, editCrownbearer, loadCanonProfile, loadProfile, restoreCanonCloud, saveExpeditionAction, snapshotOf, startCanonProfile } from './save'
import { contentSource } from './test-content'

if (TWO_BANKS_V1.schema !== 2) throw new Error('An invented sister pair is required')
const base = TWO_BANKS_V1
const opening = 'market-door'
const district = 'test-hub'
const input = {
  ...base, name: 'The Market Door', startDistrict: district,
  speakers: { ...base.speakers, porter: 'Hall Porter' },
  canon: { opening, hub: { district, place: 'hall', venue: 'hub', road: 'road' } },
  districts: { ...base.districts, [district]: {
    ...base.districts.river!, name: 'Market Square', seats: [],
  } },
  chapters: { ...base.chapters, [opening]: { kind: 'scene', scene: opening, district, requires: [] } },
  scenes: { ...base.scenes, [opening]: { name: 'At the door', steps: [
    { speaker: 'porter', text: 'The porter waves to {name}. They leave room for {them}.' },
    { choice: 'cup', prompt: 'Hold the door?', options: [
      { id: 'hold', label: 'Hold the door', then: [{ speaker: 'fern', text: 'I saved {their} cup.' }] },
      { id: 'wait', label: 'Wait by the door', then: [{ text: 'The latch clicks.' }] },
    ] },
  ] } },
  presentation: { maps: { [district]: {
    start: 'hall', roads: [['hall', 'inn'], ['hall', 'road']], chapters: { [opening]: 'hall' }, venues: { hub: 'inn' },
    places: { hall: { name: 'Market Hall', x: 24, y: 30 }, inn: { name: 'Market Inn', x: 68, y: 71 },
      road: { name: 'Market Road', x: 75, y: 40 } },
  }, river: districtMap(base, 'river') } },
} satisfies CampaignInput
const identity = crownbearerIdentity(' Rowan ', 'she')
const pointer = (selected: unknown) => JSON.stringify({ schema: 1, selected })

describe('the canon player family', () => {
  it('reopens only a historical fixed-seat invitation while preserving its original chapter and Crownwheel', async () => {
    const plan = base.scenes['river-plan']!
    const notice = 'river-ferry-notice'
    const authored = {
      ...input, scenes: {
        ...input.scenes, 'river-plan': { ...plan, steps: plan.steps.slice(0, 2) },
        [notice]: { name: 'Ferry notice', steps: [{ text: 'The ferry is clear.' }] },
      },
      chapters: {
        ...input.chapters, [notice]: { kind: 'scene', scene: notice, district: 'river', requires: ['river-plan'] },
      },
      presentation: { maps: { ...input.presentation.maps, river: { ...input.presentation.maps.river,
        chapters: { ...input.presentation.maps.river.chapters, [notice]: 'village' } } } },
      crownwheel: { ...input.crownwheel, dates: { fern: base.crownwheel.dates.fern! } },
    } satisfies CampaignInput
    const source = contentSource()
    const pin = source.stage('fixed-ferry-invitation', authored)
    source.objects.set(ELARION_CANON_POINTER, pointer(pin))
    let { profile, release } = await startCanonProfile('fixed-defer-first', pin, identity, source.client)
    const act = async (command: Command, allowed = true) => {
      const revision = profile.campaign.revision
      profile = await saveExpeditionAction(profile, release, command)
      expect(profile.campaign.revision, command.kind).toBe(revision + Number(allowed))
    }
    const retry = { kind: 'revisit-courtship', id: 'river-plan' } as const
    const date = { kind: 'start-date', date: 'fern', venue: 'hub' } as const

    await act({ kind: 'next' })
    await act({ kind: 'choose', id: 'cup', option: 'wait' })
    await act({ kind: 'next' })
    await act({ kind: 'select-district', district: 'river' })
    await act(retry, false)
    await act({ kind: 'chapter', id: 'river-plan' })
    await act({ kind: 'choose', id: 'river-plan', option: 'supplies' })
    await act({ kind: 'next' })
    await act({ kind: 'choose', id: 'fern-court', option: 'later' })
    await act({ kind: 'next' })
    await act({ kind: 'chapter', id: notice })
    await act({ kind: 'next' })
    await act({ kind: 'next-rest' })
    await act(date, false)

    const historical = JSON.parse(JSON.stringify(snapshotOf(profile)))
    profile = (await restoreCanonCloud('fixed-defer-restored', { revision: 4, snapshot: historical }, null, source.client))!
    expect(profile.ref).toEqual(pin)
    const before = profile
    expect(before.campaign.sister?.ledgers.river?.checkpoint).toBe(notice)
    const locked = renderToStaticMarkup(<HeroinesView input={release.input} campaign={profile.campaign}
      district="river" selected="fern" select={() => {}} send={() => {}} openChapter={() => {}} openDates={() => {}} />)
    expect(locked).toContain('Revisit courtship')
    await act({ kind: 'select-district', district: 'ridge' })
    await act(retry, false)
    await act({ kind: 'select-district', district: 'river' })
    await act({ kind: 'chapter', id: 'river-field' })
    await act(retry, false)
    await act({ kind: 'itinerary' })
    await act({ kind: 'chapter', id: 'river-plan' }, false)

    await act(retry)
    profile = (await loadCanonProfile(profile.account))!
    const invitation = resolveDialogue(sceneOf(release.input, 'river-plan').steps, profile.campaign.choices)[profile.campaign.cursor]
    expect(invitation).toMatchObject({ choice: 'fern-court' })
    expect(profile.campaign.choices).toMatchObject({ 'river-plan': 'supplies', 'fern-court': 'later' })
    await act({ kind: 'choose', id: 'river-plan', option: 'crossing' }, false)
    await act({ kind: 'next' }, false)
    await act(date, false)
    await act({ kind: 'choose', id: 'fern-court', option: 'later' })
    await act({ kind: 'next' })
    expect(profile.receipts).toEqual(before.receipts)
    expect(profile.campaign.read).toEqual(before.campaign.read)
    expect(profile.campaign.sister).toEqual(before.campaign.sister)

    await act(retry)
    const saved = profile
    const accept = { kind: 'choose', id: 'fern-court', option: 'yes' } as const
    const writes = await Promise.all([saveExpeditionAction(saved, release, accept), saveExpeditionAction(saved, release, accept)])
    expect(writes[0]).toEqual(writes[1])
    profile = (await loadCanonProfile(profile.account))!
    expect(profile.campaign.choices['fern-court']).toBe('yes')
    await act({ kind: 'next' })
    await act(retry, false)
    expect(profile.campaign.read).toEqual(before.campaign.read)
    expect(profile.campaign.completed).toEqual(before.campaign.completed)
    expect(profile.campaign.sister).toEqual(before.campaign.sister)
    expect(profile.receipts.slice(0, before.receipts.length)).toEqual(before.receipts)
    expect(profile.receipts.slice(before.receipts.length)).toEqual([
      expect.objectContaining({ kind: 'choice', choice: 'fern-court', option: 'yes', ref: pin }),
    ])
    await act(date)
  })



  it('offers a ready first introduction and reveals her dates only after meeting her', () => {
    const authored = { ...input, kingdom: { id: 'sister-kingdom', routes: { 'river-plan': { act: 1 as const } } } }
    let campaign = newCampaign(authored)
    const act = (command: Command) => { campaign = applyCommand(authored, campaign, command, campaign.revision) }
    act({ kind: 'next' })
    act({ kind: 'choose', id: 'cup', option: 'wait' })
    act({ kind: 'next' })
    act({ kind: 'select-district', district: 'river' })
    expect(readyChapters(authored, campaign)).toContain('river-plan')
    const send = () => {}
    const book = (selected?: string) => renderToStaticMarkup(<HeroinesView input={authored} campaign={campaign}
      district="river" selected={selected} select={send} send={send} openChapter={send} openDates={send} />)
    const wheel = () => renderToStaticMarkup(<CrownwheelView input={authored} campaign={campaign} actor="fern" send={send} />)
    const itinerary = renderToStaticMarkup(<KingdomView input={authored} campaign={campaign} refreshing={false}
      refresh={send} open={send} openMap={send} />)
    expect(itinerary).toContain(sceneOf(authored, 'river-plan').name)
    expect(itinerary).toContain('District map')
    expect(book('fern')).toContain('Meet Fern')
    expect(book('fern')).not.toContain('Vow 0/100')
    expect(wheel()).not.toContain('aria-label="Book ')

    act({ kind: 'chapter', id: 'river-plan' })
    while (campaign.scene) {
      const line = resolveDialogue(sceneOf(authored, campaign.scene).steps, campaign.choices)[campaign.cursor]!
      if ('choice' in line) act({ kind: 'choose', id: line.choice, option: line.options[0]!.id })
      else act({ kind: 'next' })
    }
    expect(book()).not.toContain('Meet Fern')
    expect(book('fern')).toContain('Vow 0/100')
    expect(book('fern')).toContain('>Dates</button>')
    expect(wheel()).toContain('aria-label="Book ')
  })



  it('requires the exact current authored opening and persists a single fresh identity before entering it', async () => {
    const source = contentSource()
    const old = await openFlintmere('canon-start')
    const legacyRef = source.stage('other-story', base)
    const ref = source.stage('market-door-first', input)
    source.select(legacyRef)
    await expect(startCanonProfile('canon-start', ref, identity, source.client)).rejects.toThrow()
    source.objects.set(ELARION_CANON_POINTER, pointer(legacyRef))
    await expect(startCanonProfile('canon-start', ref, identity, source.client)).rejects.toThrow('missing its canon opening')
    expect(await loadCanonProfile('canon-start')).toBeNull()
    const badMap = source.stage('market-door-bad-map', {
      ...input, canon: { ...input.canon, hub: { ...input.canon.hub, place: 'unmapped' } },
    })
    source.objects.set(ELARION_CANON_POINTER, pointer(badMap))
    await expect(startCanonProfile('canon-start', badMap, identity, source.client)).rejects.toThrow('missing reference')
    source.objects.set(ELARION_CANON_POINTER, pointer(ref))
    await expect(startCanonProfile('canon-start', badMap, identity, source.client)).rejects.toThrow('release changed')
    const results = await Promise.all([
      startCanonProfile('canon-start', ref, identity, source.client),
      startCanonProfile('canon-start', ref, identity, source.client),
    ])
    expect(results[0]!.profile).toEqual(results[1]!.profile)
    let { profile, release } = results[0]!
    expect(profile.campaign).toMatchObject({ scene: opening, cursor: 0, sister: { district } })
    expect(profile.crownbearer).toEqual({ name: 'Rowan', pronouns: 'she' })
    expect(await loadProfile('canon-start', old.id)).toEqual(old)
    const html = renderToStaticMarkup(<Crownbearer identity={identity}><Conversation input={release.input}
      scene={sceneOf(release.input, opening)} cursor={0} choices={{}} send={() => {}} /></Crownbearer>)
    expect(html).toContain('waves to Rowan')
    expect(html).toContain('for her')
    expect(html).toContain('Hall Porter')
    expect(html).not.toMatch(/q-portrait-frame|q-shared-portrait|role="img"|<img/)
    const replay = renderToStaticMarkup(<ConversationReplay input={release.input} scene={sceneOf(release.input, opening)}
      choices={{ cup: 'hold' }} close={() => {}} />)
    expect(replay).toContain('Hall Porter')
    expect(replay).not.toMatch(/q-portrait-frame|role="img"|<img/)
    const companion = renderToStaticMarkup(<Conversation input={release.input} scene={sceneOf(release.input, opening)}
      choices={{ cup: 'hold' }} cursor={2} send={() => {}} />)
    expect(companion).toContain('q-portrait-frame')
    expect(companion).toContain('Fern')
    profile = await saveExpeditionAction(profile, release, { kind: 'next' })
    source.objects.delete(ELARION_CANON_POINTER)
    const saved = (await loadCanonProfile('canon-start'))!
    expect(saved.campaign).toMatchObject({ scene: opening, cursor: 1 })
    expect((await readCampaignRelease(saved.ref, source.client)).ref).toEqual(ref)
    profile = await saveExpeditionAction(saved, release, { kind: 'choose', id: 'cup', option: 'hold' })
    profile = await saveExpeditionAction(profile, release, { kind: 'next' })
    expect(profile.receipts).toContainEqual(expect.objectContaining({ kind: 'chapter', chapter: opening, ref }))
    const hub = renderToStaticMarkup(<MemoryRouter><Expedition session={{ profile, release }} update={() => {}} /></MemoryRouter>)
    for (const label of ['Market Hall', 'Market Road', 'Calendar', 'Heroines', 'Chapters']) expect(hub).toContain(label)
    const moved = await saveExpeditionAction(profile, release, { kind: 'visit-hub', place: 'road' })
    expect(moved.campaign.sister?.hubPlace).toBe('road')
    expect(moved.campaign.sister?.wheel).toEqual(profile.campaign.sister?.wheel)
    const later = source.stage('market-door-next', { ...input, name: 'The Market Opens' }, ref, 'append-only-v1')
    source.objects.set(ELARION_CANON_POINTER, pointer(later))
    const adopted = await adoptRelease(moved, release, await readCanonCampaign(source.client))
    expect(adopted.campaign.read).toEqual([opening])
    expect(adopted.campaign.sister?.hubPlace).toBe('road')
    expect(adopted.receipts.find(entry => entry.kind === 'chapter')?.ref).toEqual(ref)
  })

  it('uses an exact rest-day slot and holds Crownwheel across ordinary chapters and combat', () => {
    const campaign = parseCampaignInput(input)
    let state = newCampaign(campaign)
    const act = (command: Command, shouldAdvance = true) => {
      const next = applyCommand(campaign, state, command, state.revision)
      expect(next.revision, command.kind).toBe(state.revision + Number(shouldAdvance))
      state = next
    }
    const date = { kind: 'start-date', date: 'fern', venue: 'hub' } as const
    act({ kind: 'select-district', district: 'river' }, false)
    act({ kind: 'next' })
    act({ kind: 'choose', id: 'cup', option: 'hold' })
    act({ kind: 'next' })
    const before = state.sister!.wheel
    act({ kind: 'select-district', district: 'river' })
    expect(readyChapters(campaign, state)).toContain('river-plan')
    act({ kind: 'chapter', id: 'river-plan' })
    while (state.scene) {
      const beat = resolveDialogue(sceneOf(campaign, state.scene).steps, state.choices)[state.cursor]!
      if ('choice' in beat) act({ kind: 'choose', id: beat.choice, option: beat.options[0]!.id })
      else act({ kind: 'next' })
    }
    expect(state.sister!.wheel).toEqual(before)
    act(date, false)
    const book = { ...date, kind: 'book-date' } as const
    act(book, false)
    act({ kind: 'next-rest' })
    expect(state.sister!.wheel.day).toBe(6)
    act(book)
    act({ kind: 'decline-date' })
    expect(state.sister!.wheel.day).toBe(6)
    expect(state.sister!.wheel.history.at(-1)?.attended).toBe(false)
    expect(state.sister!.bonds.fern).toBeUndefined()
    act({ kind: 'start-date', date: 'fern', venue: 'ridge-inn' }, false)
    act(date)
    act(date, false)
    act({ kind: 'date-next' })
    act({ kind: 'stay-the-night' })
    act({ kind: 'date-next' })
    expect(state.sister!.wheel.day).toBe(7)
    expect(state.sister!.bonds.fern).toEqual({ rank: 1, vow: 100 })
    act({ kind: 'date-next' }, false)
    act(date, false)
    const settled = state.sister!.wheel
    act({ kind: 'chapter', id: 'river-field' })
    act({ kind: 'start' })
    expect(state.sister!.wheel).toEqual(settled)
    expect(state.battle?.input.preparation?.vows.fern).toEqual({ rank: 1, vow: 100 })
    const html = renderToStaticMarkup(<BattleView battle={state.battle!} location="The ford" textOnlyFoes
      canFallBack={false} send={() => {}} />)
    const foes = html.split('class="e-party"')[0]
    expect(foes).toContain('Crossing guard')
    expect(foes).toContain('health')
    expect(foes).not.toMatch(/e-combat-figure|e-art-fallback|<img/)
  })

  it('restores a connected device to the exact pinned line and retains a conflicting local copy', async () => {
    const source = contentSource()
    const ref = source.stage('market-cloud', input)
    source.objects.set(ELARION_CANON_POINTER, pointer(ref))
    let envelope: CanonSaveEnvelope = { revision: 0, snapshot: null }
    const remote: CanonCloud = {
      load: async () => envelope,
      async put(base, snapshot) {
        if (base !== envelope.revision) throw new ApiError('/api/elarion/save-souls', 409, { current: envelope })
        envelope = { revision: base + 1, snapshot }
        return envelope
      },
    }
    const started = await startCanonProfile('canon-cloud-original', ref, identity, source.client)
    await saveExpeditionAction(started.profile, started.release, { kind: 'next' })
    expect(await syncCanonProfile('canon-cloud-original', remote)).toBe('saved')
    const second = (await recoverCanonProfile('canon-cloud-second', remote, source.client))!
    expect(second.ref).toEqual(ref)
    expect(second.campaign).toMatchObject({ scene: opening, cursor: 1 })
    expect(second.crownbearer).toEqual(identity)
    const choice = await saveExpeditionAction(second, started.release, { kind: 'choose', id: 'cup', option: 'wait' })
    expect(await syncCanonProfile('canon-cloud-second', remote)).toBe('saved')
    const original = (await loadCanonProfile('canon-cloud-original'))!
    const diverted = await saveExpeditionAction(original, started.release, { kind: 'choose', id: 'cup', option: 'hold' })
    expect(await syncCanonProfile('canon-cloud-original', remote)).toBe('conflict')
    const retained = await recoverCanonProfile('canon-cloud-original', remote, source.client)
    expect(retained?.campaign).toEqual(diverted.campaign)
    expect(envelope.snapshot?.campaign).toEqual(choice.campaign)
  })

  it('books from the visible place, returns there after travel, and keeps the date on its original journal pin', async () => {
    const source = contentSource()
    const ref = source.stage('market-date-booking', input)
    source.objects.set(ELARION_CANON_POINTER, pointer(ref))
    const account = 'canon-booking'
    const { profile: initial, release } = await startCanonProfile(account, ref, identity, source.client)
    let profile = initial
    const act = async (command: Command, allowed = true) => {
      const before = profile.campaign.revision
      profile = await saveExpeditionAction(profile, release, command)
      expect(profile.campaign.revision, command.kind).toBe(before + Number(allowed))
    }
    await act({ kind: 'next' })
    await act({ kind: 'choose', id: 'cup', option: 'hold' })
    await act({ kind: 'next' })
    await act({ kind: 'select-district', district: 'river' })
    await act({ kind: 'chapter', id: 'river-plan' })
    while (profile.campaign.scene) {
      const beat = resolveDialogue(sceneOf(input, profile.campaign.scene).steps, profile.campaign.choices)[profile.campaign.cursor]!
      if ('choice' in beat) await act({ kind: 'choose', id: beat.choice, option: beat.options[0]!.id })
      else await act({ kind: 'next' })
    }
    await act({ kind: 'select-district', district })
    await act({ kind: 'visit-hub', place: 'inn' })
    const book = { kind: 'book-date', date: 'fern', venue: 'hub' } as const
    await act(book, false)
    await act({ kind: 'next-rest' })
    await act({ ...book, from: 'missing-place' }, false)
    const page = renderToStaticMarkup(<CrownwheelView input={input} campaign={profile.campaign} venue="hub" send={() => {}} />)
    expect(page).toMatch(/aria-label="Book [^"]+"[^>]*>Book<\/button>/)
    await act(book)
    expect(profile.campaign.sister?.wheel.booking?.origin).toEqual({ district, place: 'inn' })
    await act({ kind: 'decline-date' })
    expect(profile.campaign.sister?.wheel.day).toBe(6)
    const journal = renderToStaticMarkup(<CanonJournal profile={profile} release={release} />)
    expect(journal).not.toContain('Invitation declined')

    await act({ ...book, from: 'road' })
    await act({ kind: 'select-district', district: 'river' })
    const pending = (await loadCanonProfile(account))!
    expect(pending.campaign.sister?.wheel.booking).toMatchObject({ phase: 'booked', origin: { district, place: 'road' } })
    expect(renderToStaticMarkup(<MemoryRouter><Expedition session={{ profile: pending, release }} update={() => {}} /></MemoryRouter>))
      .toContain('>Meet</button>')
    const prior = pending.campaign
    await act({ kind: 'attend-date' })
    await act({ kind: 'date-next' })
    await act({ kind: 'stay-the-night' })
    await act({ kind: 'date-next' })
    const saved = (await loadCanonProfile(account))!
    const outcome = saved.campaign.sister!.wheel.history.at(-1)!
    expect(saved.campaign.sister).toMatchObject({ district, hubPlace: 'road', wheel: { day: 7, booking: null } })
    expect(saved.campaign.sister?.ledgers).toEqual(prior.sister?.ledgers)
    expect(saved.campaign.read).toEqual(prior.read)
    expect(outcome).toMatchObject({ result: 'completed', origin: { district, place: 'road' } })
    await act({ kind: 'date-next' }, false)

    const newer = source.stage('market-date-next', { ...input, name: 'The Market Opens' }, ref, 'append-only-v1')
    source.objects.set(ELARION_CANON_POINTER, pointer(newer))
    const candidate = await readCanonCampaign(source.client)
    const resumed = await adoptRelease(saved, release, candidate)
    expect(dateMemoryRef(resumed, outcome, 1)).toEqual(ref)
    expect(renderToStaticMarkup(<CanonJournal profile={resumed} release={candidate} />)).toContain('Date completed')
  })

  it('substitutes the approved token forms without expanding tokens inside a player name', () => {
    for (const [value, expected] of [['they', 'they them their'], ['she', 'she her her'], ['he', 'he him his']]) {
      expect(crownbearerWords('{they} {them} {their}', crownbearerIdentity('Rowan', value!))).toBe(expected)
    }
    expect(crownbearerWords('{name} {unknown}', crownbearerIdentity('{they}', 'he'))).toBe('{they} {unknown}')
    expect(() => crownbearerIdentity('   ', 'they')).toThrow()
    expect(() => crownbearerIdentity('Name', 'other')).toThrow()
  })

  it('edits only the current canon identity while protecting an interrupted scene and other accounts', async () => {
    const source = contentSource()
    const ref = source.stage('market-edit', input)
    source.objects.set(ELARION_CANON_POINTER, pointer(ref))
    const active = await startCanonProfile('menu-active', ref, identity, source.client)
    const other = await startCanonProfile('menu-other', ref, { name: 'Sam', pronouns: 'they' }, source.client)
    const advanced = await saveExpeditionAction(active.profile, active.release, { kind: 'next' })
    await expect(editCrownbearer(active.profile, { name: 'River', pronouns: 'he' })).rejects.toThrow('save changed')
    const edited = await editCrownbearer(advanced, { name: ' River ', pronouns: 'he' })
    expect(edited.crownbearer).toEqual({ name: 'River', pronouns: 'he' })
    expect(edited.campaign).toEqual({ ...advanced.campaign, revision: advanced.campaign.revision + 1 })
    expect(edited.receipts).toEqual(advanced.receipts)
    expect(edited.ref).toEqual(ref)
    expect(await loadCanonProfile(other.profile.account)).toEqual(other.profile)
    expect(await editCrownbearer(edited, edited.crownbearer!)).toEqual(edited)
    const offline: CanonCloud = {
      load: async () => ({ revision: 0, snapshot: null }),
      put: async () => { throw new Error('offline') },
    }
    expect(await syncCanonProfile(edited.account, offline)).toBe('offline')
    const connected: CanonCloud = {
      ...offline,
      async put(base, snapshot) {
        expect(base).toBe(0)
        expect(snapshot.crownbearer).toEqual(edited.crownbearer)
        expect(snapshot.campaign).toEqual(edited.campaign)
        return { revision: 1, snapshot }
      },
    }
    expect(await syncCanonProfile(edited.account, connected)).toBe('saved')
    expect(await loadCanonProfile(edited.account)).toMatchObject({ campaign: { scene: opening, cursor: 1 }, cloud: { revision: 1 } })
  })
})
