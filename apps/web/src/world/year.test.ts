// docs/life.md
import { expect, it, afterEach } from 'vitest'
import type { World, GameEvent } from '@luismlorenzana/uma-engine'
import { calendarOf, keepCalendar, type Calendar, calendarProblems, dateOf } from '@luismlorenzana/uma-life'
import { openingPieces } from '../opening'
import { clock, marksOn, yearLabel } from './year'

it('uses a continuous six-day week through eight fairs and four seasons', () => {
  const year = openingPieces().find(p => p.kind === 'calendar')!.data as Calendar
  expect(calendarProblems('quest', year)).toEqual([])
  expect(year.festivals.filter(f => f.small)).toHaveLength(4)
  expect(year.festivals.filter(f => !f.small)).toHaveLength(4)
  for (let i = 0; i < 120; i++) {
    expect(dateOf('quest', i + 1)).toMatchObject({ weekday: i % 6, season: Math.floor(i / 30), day: i % 30 + 1 })
    if (i % 6 === year.rest) expect(marksOn(i + 1).sort()).toEqual([1, 2, 3, 4, 5])
  }
})

afterEach(() => keepCalendar('quest'))

it('uses the later completion day, including after loading or replaying a chapter', () => {
  const world = { read: () => ({ day: 200 }) } as unknown as World
  const finish = (scene: string, again = false) => ({ type: 'story/done', scene, again } as GameEvent)
  const oath = (n: number) => finish('party/' + n + '/crowning/end')
  const scene = 'story/finale/end'
  const last = finish(scene)
  const hear = clock.hear!
  let era = clock.start(world)
  for (let n = 1; n < 40; n++) era = hear(era, oath(n), world)
  expect(hear(era, oath(39), world)).toBe(era)
  expect(hear(era, oath(41), world)).toBe(era)
  const early = hear(era, last, world)
  const full = hear(era, oath(40), world)
  expect(early.changedOn).toBeUndefined()
  expect(full.changedOn).toBeUndefined()
  expect(hear(early, oath(40), world).changedOn).toBe(200)
  expect(hear(full, finish(scene, true), world)).toBe(full)
  const old = clock.upgrade!({ ...full, sworn: 122 }, 1) as typeof era
  expect(old).toEqual(full)
  const complete = hear(old, last, world)
  expect(complete.changedOn).toBe(200)
  expect(hear(complete, last, world)).toBe(complete)
})

it('reads each count from the active calendar and respects the saved boundary', () => {
  const plain = calendarOf('quest')
  const era = { seats: [], changedOn: 200 }
  expect(yearLabel(200, era)).toBe(yearLabel(200))
  const years = { before: 'A', after: 'B', offset: 6 }
  keepCalendar('quest', { ...plain, years })
  expect(yearLabel(200, era)).toBe('A · 8')
  keepCalendar('quest', { ...plain, years: { ...years, afterWhen: 'test' } })
  expect(yearLabel(199, era)).toBe('A · 8')
  expect(yearLabel(319, era)).toBe('B · 1')
  expect(yearLabel(320, era)).toBe('B · 2')
})
