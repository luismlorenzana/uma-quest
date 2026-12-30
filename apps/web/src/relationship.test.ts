import { expect, it } from 'vitest'
import { artKey, DATE_LOOKS, type ArtResolver, type World } from '@luismlorenzana/uma-engine'
import { evenings } from './opening'
import { earlyOffer } from './world/DateVisit'
import { life, STRANGER, nextWith, datesWith, dateGroup, dateLook, datePicture, seasonalLook, TUNINGS, type LifeState, type DateOffer } from '@luismlorenzana/uma-life'
const world = { game: 'quest', random: () => () => .32, read: () => undefined } as unknown as World

function eveningWith(dates: DateOffer[]): LifeState {
  return {
    ...life.start(world), part: 'evening',
    cast: { one: { dates } },
    bonds: { one: { ...STRANGER, tier: 'dating', steps: 6, aboard: true } },
  }
}

it('keeps the selected activity on reload even when choices share a look or change order', () => {
  const dates = evenings.map(card => ({ ...card, anyDay: true as const }))
  const state = eveningWith(dates)
  const available = datesWith(state, 'quest', 'one', dates.length)
  expect(available.map(card => card.n).sort()).toEqual([1, 2, 3, 4, 5, 6, 7])
  for (const card of dates) {
    const started = life.apply(state, { type: 'life/evening', as: 'date', with: ['one'], date: card.n }, world).state
    const resume = JSON.parse(JSON.stringify(started)) as LifeState
    resume.cast.one!.dates!.reverse()
    expect(resume.evening).toMatchObject({ with: ['one'], date: card.n, dateLook: card.dateLook, stage: 'date' })
    expect(resume.cast.one!.dates!.find(d => d.n === resume.evening!.date)).toMatchObject(card)
    expect(datesWith(resume, 'quest', 'one')).toEqual([])
    const together = life.apply(resume, { type: 'life/played' }, world).state
    const asked = life.apply(together, { type: 'life/played' }, world).state
    for (const answer of ['stay', 'not-tonight'] as const) {
      const after = life.apply(asked, { type: 'life/answer', answer }, world).state
      const dawn = life.apply(after, { type: 'life/turn' }, world).state
      expect(dawn.morning).toEqual(answer === 'stay' ? { heroine: 'one', date: card.n } : undefined)
    }
  }
})

it('pins a reviewed look across a cast refresh and still reads saves from before bindings', () => {
  const state = eveningWith(evenings.map(card => ({ ...card, anyDay: true })))
  const early: LifeState = { ...state, part: 'second', visitsLeft: TUNINGS.quest.visits }
  const begin = (s: LifeState) => life.apply(s, { type: 'life/evening', as: 'date', early: true, with: ['one'], date: 4 }, world).state
  expect(() => begin({ ...early, visitsLeft: early.visitsLeft - 1 })).toThrow()
  const saved = begin(early)
  expect(saved.evening).toMatchObject({ early: true, date: 4, dateLook: 'night-out' })
  saved.cast.one!.dates = [{ n: 4, kind: 'dance', dateLook: 'day-out' }]
  expect(seasonalLook(saved, 'one')).toBe('night-out')
  expect(seasonalLook(saved, 'two')).toBe('spring')
  delete saved.evening!.dateLook
  expect(seasonalLook(saved, 'one')).toBe('day-out')
  saved.cast.one!.dates = [{ n: 4, kind: 'night-out' }]
  expect(dateGroup(saved.cast.one!.dates[0])).toBeUndefined()
  expect(seasonalLook(saved, 'one')).toBe('outing')
})

it('previews only the exact subject and look, even when a nearby outing is present', () => {
  const resolver = (mismatch?: string): ArtResolver => ({
    resolve: slot => ({ key: mismatch ?? artKey(slot), source: 'authored', url: 'synthetic', width: 1, height: 1 }),
    wanted: () => [],
  })
  expect(new Set(evenings.map(card => card.dateLook))).toEqual(new Set(DATE_LOOKS))
  for (const card of evenings) {
    const preview = (art: ArtResolver) => datePicture(art, 'one', dateGroup(card), dateLook(card))
    const slot = { kind: 'splash', subject: 'one', look: card.dateLook } as const
    expect(preview(resolver())).toEqual(slot)
    expect(preview(resolver(artKey({ ...slot, subject: 'two' }))).kind).toBe('portrait')
    const other = card.dateLook === 'day-out' ? 'night-out' : 'day-out'
    expect(preview(resolver(artKey({ ...slot, look: other }))).kind).toBe('portrait')
  }
})

it('opens the first visit only while the partner, clock and activity are all available', () => {
  const one = evenings.map(card => ({ ...card, anyDay: true as const }))
  const ready: LifeState = { ...eveningWith(one), part: 'second', visitsLeft: TUNINGS.quest.visits }
  const offer = (change: Partial<LifeState>) => earlyOffer({ ...ready, ...change }, 'one', 'test-town')
  expect(offer({})).toBe(true)
  expect(offer({ part: 'first' })).toBe(false)
  expect(offer({ visitsLeft: ready.visitsLeft - 1 })).toBe(false)
  expect(offer({ visited: ['one'] })).toBe(false)
  expect(offer({ bonds: {} })).toBe(false)
  expect(offer({ plans: [{ day: ready.day, heroine: 'two', as: 'supper' }] })).toBe(false)
  expect(offer({ cast: { one: { dates: one.map(card => ({ ...card, availability: { area: 'closed-test-area' } })) } } })).toBe(false)
  expect(earlyOffer(ready, 'other')).toBe(false)
})

it('ignores absent, stale, repeated and unrelated invitation receipts without spending an answer', () => {
  const ready = eveningWith(evenings.map(card => ({ ...card, anyDay: true })))
  const night = life.apply(ready, { type: 'life/evening', as: 'date', with: ['one'], date: 7 }, world).state
  const play = (before: LifeState) => life.apply(before, { type: 'life/played' }, world).state
  const offered = play(play(night))
  const scene = 'heroine/one/date/7/invite'
  const answer = { scene, heroine: 'one', answers: { answer: 'stay' } }
  for (const receipt of [undefined, { ...answer, answers: {} }, { ...answer, heroine: 'two' },
    { ...answer, scene: 'heroine/one/date/5/invite' }, { ...answer, answers: { answer: 'unknown' } },
    { ...answer, answers: { answer: 'stay', other: 'stay' } }]) {
    const game = { ...world, read: () => ({ played: receipt ? [receipt] : [] }) } as unknown as World
    const end = life.hear!(offered, { type: 'story/done', scene, heroine: 'one', source: 'stand-in', earned: [], again: false }, game)
    expect(end.bonds.one?.dates).toBe(ready.bonds.one?.dates)
    expect(end.evening?.reply).toBeUndefined()
    expect(end.evening?.stage).toBe('done')
    expect(life.apply(end, { type: 'life/turn' }, world).state.morning).toBeUndefined()
  }
})

it('refuses a stale offer even with another activity in the same look', () => {
  const dates = evenings.map(card => ({ ...card, anyDay: true as const,
    ...(card.n === 5 && { availability: { area: 'closed-test-area' } }) }))
  const state = eveningWith(dates)
  const offers = datesWith(state, 'quest', 'one', dates.length).map(card => card.n)
  expect(offers).toContain(7)
  expect(offers).not.toContain(5)
  expect(() => life.apply(state, { type: 'life/evening', as: 'date', with: ['one'], date: 5 }, world)).toThrow()
  expect(state.evening).toBeUndefined()
})

it('restores a fresh invitation in quest and counts each explicit decision once', () => {
  const her = 'one'
  const state: LifeState = {
    ...life.start(world), part: 'evening',
    cast: { [her]: { dates: [{ n: 1, kind: 'quiet', anyDay: true }] } },
    bonds: { [her]: { ...STRANGER, tier: 'dating', steps: 6, aboard: true } },
  }
  const begin = life.apply(state, { type: 'life/evening', as: 'date', with: [her], date: 1 }, world).state
  const played = (s: LifeState) => life.apply(s, { type: 'life/played' }, world).state
  const answer = (s: LifeState, reply: 'stay' | 'not-tonight') => life.apply(s, { type: 'life/answer', answer: reply }, world).state
  expect(() => answer(begin, 'stay')).toThrow()
  const active = played(begin)
  expect(() => answer(active, 'stay')).toThrow()
  const checkpoint = JSON.stringify(played(active))
  for (const reply of ['stay', 'not-tonight'] as const) {
    const branch = answer(JSON.parse(checkpoint) as LifeState, reply)
    expect(() => answer(branch, reply)).toThrow()
    const resume = JSON.parse(JSON.stringify(branch)) as LifeState
    expect(resume.bonds[her]?.dates).toBe(1)
    const dawn = life.apply(resume, { type: 'life/turn' }, world).state
    expect(dawn.morning).toEqual(reply === 'stay' ? { heroine: her, date: 1 } : undefined)
    expect(dawn.day).toBe(state.day + 1)
  }
})

// The canon's `pages/bonds.md`, "One ladder": her trust scene is the only road to Trusted. Quest's scenes already worked this
// way, so Life 5.3.0 changes nothing in play here.
it('makes her Trusted only in her trust scene, and only once', () => {
  const her = 'one'
  const state: LifeState = { ...life.start(world), bonds: { [her]: { ...STRANGER, tier: 'friend', steps: 3, together: 3, aboard: true } } }
  const scene = (before: LifeState, key: string) => life.hear!(before, {
    type: 'story/done', scene: `heroine/${her}/${key}`, heroine: her, source: 'stand-in', earned: ['tier/trusted'], again: false,
  }, world)
  const third = scene(state, 'friend-3')
  expect(third.bonds[her]?.tier).toBe('friend')
  const trusted = scene(third, 'trusted')
  expect(trusted.bonds[her]?.tier).toBe('trusted')
  expect(scene(trusted, 'trusted').bonds).toEqual(trusted.bonds)
})

it('opens only the ending that earned its condition and keeps ordinary company available', () => {
  const pair = ['one', 'two'], card = { n: 1, kind: 'quiet' as const, anyDay: true as const }
  const state: LifeState = {
    ...life.start(world),
    cast: Object.fromEntries(pair.map(id => [id, { dates: [card], ...(id === 'one' ? { endingAfter: 'event/one' } : {}) }])),
    bonds: Object.fromEntries(pair.map(id => [id, { ...STRANGER, tier: 'true-love' as const, aboard: true as const, steps: 7 }])),
  }
  const resume = JSON.parse(JSON.stringify(state)) as LifeState
  expect(nextWith(resume, 'quest', 'one')).toBeUndefined()
  expect(nextWith(resume, 'quest', 'two')?.step).toBe('ending')
  expect(datesWith(resume, 'quest', 'one').map(d => d.n)).toEqual([1])
  const beat = (before: LifeState, id: string) => life.hear!(before, {
    type: 'story/done', scene: 'world/event', source: 'stand-in', earned: [`fact/${id}`], again: false,
  }, world)
  const other = beat(resume, 'event/other')
  expect(nextWith(other, 'quest', 'one')).toBeUndefined()
  const home = beat(other, 'event/one')
  expect(nextWith(home, 'quest', 'one')?.step).toBe('ending')
  expect(beat(home, 'event/one')).toEqual(home)
  expect(home.bonds).toEqual(state.bonds)
  expect(home.day).toEqual(state.day)
  expect(home.part).toBe(state.part)
  for (const n of [1, 2, 3]) {
    const visit = life.hear!(home, {
      type: 'story/done', scene: `heroine/one/after/${n}`, heroine: 'one', source: 'stand-in', earned: [], again: false,
    }, world)
    expect(visit.bonds).toEqual(home.bonds)
    expect(visit.plans).toEqual(home.plans)
  }
})
