import 'fake-indexeddb/auto'
import {
  crownDate, crownbearerIdentity, dateLockedReason, ELARION_CANON_POINTER, heroineTier,
  parseCampaignInput, socialContext, TWO_BANKS_V1,
  type CampaignInput, type Command, type DateRoute, type HeroineRoute, type Scene,
} from '@quest/domain/elarion'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { CrownwheelView } from './CrownwheelView'
import { HeroinesView } from './HeroinesView'
import { PartyChapters } from './PartyChapters'
import { dateMemoryRef } from './date-memory'
import { readCampaignRelease, type LoadedRelease } from './pack'
import { adoptRelease, loadCanonProfile, saveExpeditionAction, startCanonProfile } from './save'
import { contentSource } from './test-content'

if (TWO_BANKS_V1.schema !== 2) throw new Error('Expected the invented sister districts')
const base = TWO_BANKS_V1
type SisterInput = Extract<CampaignInput, { schema: 2 }>
const hall = 'signal-hall'
const prior = {
  ...base, startDistrict: hall, canon: { opening: hall, hub: { district: hall, place: 'desk', venue: 'hub' } },
  districts: { ...base.districts, [hall]: { ...base.districts.river!, name: 'Signal Hall', seats: [] } },
  chapters: { ...base.chapters, [hall]: { kind: 'scene', district: hall, scene: hall, requires: [] } },
  scenes: { ...base.scenes, [hall]: { name: 'The signal lamps', steps: [{ text: 'The two banks wait for word.' }] } },
  presentation: { maps: { [hall]: {
    start: 'desk', roads: [], chapters: { [hall]: 'desk' }, venues: { hub: 'desk' },
    places: { desk: { name: 'Signal Desk', x: 50, y: 50 } },
  } } },
} satisfies SisterInput

const authored: SisterInput = {
  ...prior, chapters: { ...prior.chapters }, scenes: { ...prior.scenes },
  crownwheel: { ...base.crownwheel, dates: { ...base.crownwheel.dates } }, heroineRoutes: {},
}

function withRoute(actor: string, district: string, earlier: string): HeroineRoute {
  const chapter = (name: string) => actor + '-' + name
  const add = (name: string, copy: string, steps: Scene['steps'], extra: Partial<Extract<SisterInput['chapters'][string], { kind: 'scene' }>> = {}) => {
    const id = chapter(name)
    Object.assign(authored.chapters, { [id]: { kind: 'scene', district, scene: id, requires: [], ...extra } })
    Object.assign(authored.scenes, { [id]: { name: copy, steps } })
    return id
  }
  const line = (text: string) => [{ speaker: actor, text }]
  const town = add('signal', 'Town report', line('The signal is safe.'))
  const opening = add('opening', 'Guard the signal', line('Please warn the watch before the bridge falls.'))
  const friend = add('friend', 'Share the work', [{ choice: chapter('lend'), prompt: 'Hand me the lantern?', options: [
    { id: 'help', label: 'Hand it over', then: line('Thank you for standing here with me.') },
    { id: 'pass', label: 'Leave it there', then: line('I can carry it alone today.') },
  ] }], { requires: [opening], relationship: { kind: 'followup', actor } })
  const trusted = add('trust', 'Pass the signal', line('You know my signal now.'), { relationship: { kind: 'followup', actor } })
  const courtship = add('invitation', 'A private invitation', [{
    choice: chapter('ask'), prompt: 'Shall we court?', options: [
      { id: 'yes', label: 'Yes', then: line('I would like that.') },
      { id: 'later', label: 'Later', then: line('Another day, then.') },
    ],
  }], { relationship: { kind: 'followup', actor } })
  const daily = chapter('daily')
  const date: DateRoute = { ...base.crownwheel.dates[actor]!, name: 'Tea at the desk', venues: ['hub'],
    requires: [courtship], consent: { choice: chapter('ask'), option: 'yes' }, farewell: line('Goodnight. The watch is waiting.'),
    night: [{ text: 'The door closes for the night.' }, ...line('Morning. I saved you tea.')] }
  Object.assign(authored.crownwheel.dates, { [daily]: date })
  const commitment = add('promise', 'A promise at dawn', line('I want to keep making a home with you.'),
    { relationship: { kind: 'followup', actor, afterDate: { date: daily, venue: 'hub' } } })
  const earlierChoice = { chapter: earlier, choice: actor + '-court', option: 'yes' }
  const rank = add('rank', 'A remembered visit', line('I remember tea at the desk.'), {
    relationship: { kind: 'rank', actor, rank: 1, afterDate: { date: actor, venue: 'hub' }, anyOf: [earlierChoice] },
  })
  const ending = add('end', 'Our own lamps', line('The lantern stays lit for us.'), {
    requires: [town], relationship: { kind: 'ending', actor, rank: 1, afterDate: { date: actor }, anyOf: [earlierChoice] },
  })
  return {
    opening, friend: { chapter: friend, choice: chapter('lend'), option: 'help' }, trusted: { chapter: trusted },
    courtship: { chapter: courtship, choice: chapter('ask'), option: 'yes' },
    priorCourtship: earlierChoice,
    commitment: { chapter: commitment }, ending, dailyDates: [daily],
    progressDate: { date: daily, venue: 'hub', chapters: [rank, ending] },
  }
}

const lark = withRoute('lark', 'river', 'river-plan')
const clover = withRoute('clover', 'ridge', 'ridge-plan')
Object.assign(authored.heroineRoutes!, { lark, clover })
const identity = crownbearerIdentity('Field Guest', 'they')
const noAction = () => {}
const start = (date: string): Command => ({ kind: 'start-date', date, venue: 'hub' })
const open = (id: string): Command => ({ kind: 'chapter', id })
const choose = (id: string, option: string): Command => ({ kind: 'choose', id, option })
const next = { kind: 'next' } as const
const advanceDay = { kind: 'next-day' } as const
const revisit = { kind: 'revisit-courtship', id: lark.courtship.chapter } as const
const select = (district: string): Command => ({ kind: 'select-district', district })

async function slot(account: string, content: SisterInput, predecessor?: SisterInput) {
  const source = contentSource()
  const initial = source.stage(account + '-first', predecessor ?? content)
  source.objects.set(ELARION_CANON_POINTER, JSON.stringify({ schema: 1, selected: initial }))
  const { profile, release } = await startCanonProfile(account, initial, identity, source.client)
  let saved = profile
  let reader: LoadedRelease = release
  async function act(command: Command, valid = true) {
    const revision = saved.campaign.revision
    saved = await saveExpeditionAction(saved, reader, command)
    expect(saved.campaign.revision, command.kind).toBe(revision + Number(valid))
  }
  await act(next)
  await act(select('river'))
  return { source, at: () => saved, release: () => reader, act,
    reload: async () => { saved = (await loadCanonProfile(account))! },
    async adopt(value: SisterInput) {
      const pinned = source.stage(account + '-later', value, initial, 'append-only-v1')
      const successor = await readCampaignRelease(pinned, source.client)
      const updated = await adoptRelease(saved, reader, successor)
      reader = successor
      saved = updated
    },
  }
}

describe('authored fixed-seat relationship routes', () => {
  it('shares one opening, deferred choice, calendar, and personal ending on the Canon save', async () => {
    const path = await slot('two-banks-relationships', authored)
    const { act, at } = path
    const campaign = () => at().campaign
    const tier = () => heroineTier(campaign(), lark)
    const wheel = () => campaign().sister!.wheel
    const date = lark.dailyDates[0]!
    const party = () => renderToStaticMarkup(<PartyChapters input={authored} campaign={campaign()} open={noAction} selectDistrict={noAction} />)
    const heroine = () => renderToStaticMarkup(<HeroinesView input={authored} campaign={campaign()} district="river"
      selected="lark" select={noAction} send={noAction} openChapter={noAction} openDates={noAction} />)
    expect(party()).toContain('Alder Ford')
    expect(party()).toContain('Stonebank')
    expect(renderToStaticMarkup(<HeroinesView input={authored} campaign={campaign()} district="river"
      select={noAction} send={noAction} openChapter={noAction} openDates={noAction} />)).toContain('Meet Lark')
    expect(heroine()).toContain('Start chapter · Guard the signal')
    await act(open(clover.opening), false)
    await act(open(lark.opening))
    await path.reload()
    expect(campaign().scene).toBe(lark.opening)
    await act(next)
    expect(tier()).toBe('Met')
    await act(open(lark.trusted.chapter), false)
    await act(open(lark.friend.chapter))
    await act(choose('lark-lend', 'help'))
    await act(next)
    expect(tier()).toBe('Friend')
    await act(open(lark.courtship.chapter), false)
    await act(open(lark.trusted.chapter))
    await act(next)
    expect(tier()).toBe('Trusted')
    await act(open(lark.courtship.chapter))
    await act(choose(lark.courtship.choice, 'later'))
    await act(next)
    expect(heroine()).toContain('Revisit courtship')
    expect(tier()).toBe('Trusted')
    await act(start(date), false)
    await act(revisit)
    await path.reload()
    await act(choose(lark.courtship.choice, lark.courtship.option))
    await act(next)
    expect(tier()).toBe('Dating')
    const catalogue = renderToStaticMarkup(<CrownwheelView input={authored} campaign={campaign()} actor="lark" send={noAction} />)
    expect(catalogue).toContain('Book Tea at the desk at Hub')
    expect(catalogue).toContain('Next day')
    const day = wheel().day
    const campaignProgress = { complete: campaign().completed, ledgers: campaign().sister!.ledgers }
    await act({ kind: 'book-date', date, venue: 'hub' })
    await path.reload()
    expect(wheel().booking).toMatchObject({ date, day, phase: 'booked', venue: 'hub', origin: { district: 'river' } })
    await act(advanceDay, false)
    await act(start(date), false)
    await act({ kind: 'attend-date' })
    await act({ kind: 'date-next' })
    await act({ kind: 'decline-date' })
    await path.reload()
    expect(wheel().booking?.phase).toBe('farewell')
    await act({ kind: 'date-next' })
    expect(wheel().history).toMatchObject([{ date, result: 'declined', day }])
    expect(campaign().sister!.bonds.lark).toBeUndefined()
    await act(open('lark-rank'), false)
    await act(start(date))
    await act({ kind: 'date-next' })
    await act({ kind: 'stay-the-night' })
    await act({ kind: 'date-next' })
    await path.reload()
    expect(wheel().booking).toMatchObject({ phase: 'night', cursor: 1 })
    const beforeFinish = at()
    const finish = { kind: 'date-next' } as const
    await act(finish)
    expect(await saveExpeditionAction(beforeFinish, path.release(), finish)).toEqual(at())
    expect(wheel().day).toBe(day + 2)
    expect(campaign().sister!.bonds.lark).toEqual({ rank: 1, vow: 100 })
    expect(campaign().completed).toEqual(campaignProgress.complete)
    expect(campaign().sister!.ledgers).toEqual(campaignProgress.ledgers)
    expect(dateMemoryRef(at(), wheel().history[1]!, 1)).toEqual(at().ref)
    expect(campaign().choices['lark-court']).toBeUndefined()
    await act(open('lark-rank'))
    await act(next)
    await act(open(lark.ending), false)
    await act(open(lark.commitment.chapter))
    await act(next)
    expect(tier()).toBe('True Love')
    expect(heroine()).toContain('Complete Town report')
    await act(open('lark-signal'))
    await act(next)
    expect(heroine()).toContain('Personal ending')
    await act(open(lark.ending))
    await path.reload()
    expect(campaign().scene).toBe(lark.ending)
    await act(next)
    await act(open(lark.ending), false)
    expect(at().receipts.filter(row => row.kind === 'relationship' && row.chapter === lark.ending)).toEqual([
      expect.objectContaining({ kind: 'relationship', episode: 'ending', actor: 'lark', ref: at().ref }),
    ])
  })

  it('honors a settled Later from before trust milestones were introduced', async () => {
    const unbound = { ...authored, heroineRoutes: undefined }
    const historical = await slot('two-banks-deferred-adoption', authored, unbound)
    const { act, at } = historical
    await act(open(lark.opening))
    await act(next)
    await act(open(lark.courtship.chapter))
    await act(choose(lark.courtship.choice, 'later'))
    await act(next)
    const predecessor = at()

    await historical.adopt(authored)
    await historical.reload()
    const adopted = at()
    expect(adopted.campaign.read).not.toContain(lark.trusted.chapter)
    expect(heroineTier(adopted.campaign, lark)).toBe('Trusted')
    expect(adopted.receipts.slice(0, -1)).toEqual(predecessor.receipts)
    expect(adopted.receipts.at(-1)).toMatchObject({ kind: 'adoption', previous: predecessor.ref })
    expect(renderToStaticMarkup(<HeroinesView input={authored} campaign={adopted.campaign}
      district="river" selected="lark" select={noAction} send={noAction} openChapter={noAction} openDates={noAction} />)).toContain('Revisit courtship')
    await act(open(lark.courtship.chapter), false)
    await act(start(lark.dailyDates[0]!), false)
    await act(select('ridge'))
    await act(revisit, false)
    await act(select('river'))

    await act(revisit)
    await act(choose(lark.courtship.choice, 'later'))
    await historical.reload()
    expect(at().campaign.scene).toBe(lark.courtship.chapter)
    expect(at().campaign.choices[lark.courtship.choice]).toBe('later')
    await act(next)
    expect(at().receipts).toEqual(adopted.receipts)
    expect(heroineTier(at().campaign, lark)).toBe('Trusted')

    await act(revisit)
    await act(choose(lark.courtship.choice, lark.courtship.option))
    await historical.reload()
    expect(at().campaign.scene).toBe(lark.courtship.chapter)
    await act(next)
    await act(revisit, false)
    expect(heroineTier(at().campaign, lark)).toBe('Dating')
    expect(at().campaign.read).toEqual(adopted.campaign.read)
    expect(at().campaign.sister).toEqual(adopted.campaign.sister)
    expect(at().receipts.slice(adopted.receipts.length)).toEqual([
      expect.objectContaining({ kind: 'choice', choice: lark.courtship.choice, option: 'yes', ref: adopted.ref }),
    ])
    await act(start(lark.dailyDates[0]!))
  })

  it('carries a prior affirmative choice without changing legacy days, parties, or holds', async () => {
    const path = await slot('two-banks-adoption', authored, prior)
    const { act, at } = path
    await act(open('river-plan'))
    await act(choose('river-plan', 'supplies'))
    await act(next)
    for (const actor of ['fern', 'lark', 'mica']) {
      await act(choose(actor + '-court', 'yes'))
      await act(next)
    }
    const settled = at()
    const oldRoutes = prior.crownwheel
    expect(dateLockedReason(oldRoutes, socialContext(prior, settled.campaign)!, 'lark', 'hub')).toBe('Available on rest days')
    await path.adopt(authored)
    expect(at().campaign.choices).toEqual(settled.campaign.choices)
    expect(at().campaign.sister).toEqual(settled.campaign.sister)
    expect(heroineTier(at().campaign, lark)).toBe('Dating')
    expect(at().campaign.read).not.toContain(lark.courtship.chapter)
    const daypool = lark.dailyDates[0]!
    const days = []
    for (let count = 0; count < 7; count++) {
      const state = at().campaign
      const context = socialContext(authored, state)!
      const day = crownDate(context.wheel.day)
      days.push(day)
      expect(dateLockedReason(authored.crownwheel, context, daypool, 'hub')).toBeUndefined()
      expect(dateLockedReason(authored.crownwheel, context, 'lark', 'hub')).toBe(day.rest ? undefined : 'Available on rest days')
      expect(dateLockedReason(authored.crownwheel, context, clover.dailyDates[0]!, 'hub')).toBe('Courtship agreement required')
      if (count === 3) {
        await act({ kind: 'book-date', date: daypool, venue: 'hub' })
        await act({ kind: 'decline-date' })
        expect(at().campaign.sister!.wheel.day).toBe(context.wheel.day)
        expect(dateLockedReason(authored.crownwheel, socialContext(authored, at().campaign)!, daypool, 'hub')).toBeUndefined()
      }
      await act(advanceDay)
    }
    expect(days.map(day => day.week)).toEqual([1, 1, 1, 1, 1, 1, 2])
    await act(open('river-field'))
    await act(advanceDay, false)
    await act(start(daypool), false)
    expect(at().campaign.chapter).toBe('river-field')
    expect(at().campaign.sister!.bonds).toEqual({})
  })

  it('keeps the sister seat separate and waits for an affirmative social receipt', async () => {
    const { act, at } = await slot('two-banks-sister', authored)
    await act(select('ridge'))
    await act(open(clover.opening))
    await act(next)
    expect(heroineTier(at().campaign, clover)).toBe('Met')
    await act(open(clover.friend.chapter))
    await act(choose('clover-lend', 'pass'))
    await act(next)
    expect(heroineTier(at().campaign, clover)).toBe('Met')
    await act(open(clover.trusted.chapter), false)
    await act(start(clover.dailyDates[0]!), false)
    expect(heroineTier(at().campaign, lark)).toBeUndefined()
    expect(at().campaign.sister!.bonds).toEqual({})
    expect(at().campaign.sister!.district).toBe('ridge')
  })

  it('keeps an old reservation on its exact release until the player cancels it', async () => {
    const path = await slot('two-banks-booked', authored, prior)
    const { act, at } = path
    await act(open('river-plan'))
    await act(choose('river-plan', 'supplies'))
    await act(next)
    for (const actor of ['fern', 'lark', 'mica']) {
      await act(choose(actor + '-court', 'yes'))
      await act(next)
    }
    await act({ kind: 'next-rest' })
    await act({ kind: 'book-date', date: 'lark', venue: 'hub' })
    const held = at()
    await path.reload()
    expect(at().ref).toEqual(held.ref)
    expect(at().campaign.sister!.wheel.booking).toEqual(held.campaign.sister!.wheel.booking)
    await expect(path.adopt(authored)).rejects.toThrow('settle the booking')
    await act({ kind: 'decline-date' })
    await path.adopt(authored)
    expect(at().ref).not.toEqual(held.ref)
    expect(dateLockedReason(authored.crownwheel, socialContext(authored, at().campaign)!, lark.dailyDates[0]!, 'hub')).toBeUndefined()
  })

  it('refuses wrongly scoped dates or milestones without affecting unbound releases', () => {
    expect(parseCampaignInput(prior)).toBe(prior)
    expect(parseCampaignInput(authored)).toBe(authored)
    expect(() => parseCampaignInput({ ...authored, heroineRoutes: { lark: { ...lark, opening: 'river-plan' } } })).toThrow('same fixed seat')
    expect(() => parseCampaignInput({ ...authored, heroineRoutes: { lark: { ...lark, dailyDates: clover.dailyDates } } })).toThrow('this seat')
    expect(() => parseCampaignInput({ ...authored, heroineRoutes: {
      lark: { ...lark, priorCourtship: { chapter: 'river-plan', choice: 'fern-court', option: 'yes' } },
    } })).toThrow('earlier date agreement')
    const date = lark.dailyDates[0]!
    const wrongVenue = { ...authored, crownwheel: { ...authored.crownwheel, dates: {
      ...authored.crownwheel.dates, [date]: { ...authored.crownwheel.dates[date]!, venues: ['river-inn'] },
    } } }
    expect(() => parseCampaignInput(wrongVenue)).toThrow()
    expect(() => parseCampaignInput({ ...authored, heroineRoutes: {
      lark: { ...lark, progressDate: { ...lark.progressDate!, chapters: [clover.ending] } },
    } })).toThrow('this seat')
  })
})
