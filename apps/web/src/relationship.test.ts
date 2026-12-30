import { expect, it } from 'vitest'
import type { World } from '@luismlorenzana/uma-engine'
import { evenings } from './opening'
import { life, STRANGER, nextWith, datesWith, type LifeState, type DateOffer } from '@luismlorenzana/uma-life'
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
    expect(resume.evening).toMatchObject({ with: ['one'], date: card.n, stage: 'date' })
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
