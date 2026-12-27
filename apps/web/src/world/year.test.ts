// docs/life.md
import { expect, it } from 'vitest'
import type { World, GameEvent } from '@luismlorenzana/uma-engine'
import { calendarOf, calendarProblems, dateOf } from '@luismlorenzana/uma-life'
import { openingPieces } from '../opening'
import { clock, marksOn, yearLabel, type Wheel } from './year'

it('uses a continuous six-day week through eight fairs and four seasons', () => {
  const year = openingPieces().find(p => p.kind === 'calendar')!.data as Wheel
  expect(calendarProblems('quest', year)).toEqual([])
  expect(year.festivals.filter(f => f.small)).toHaveLength(4)
  expect(year.festivals.filter(f => !f.small)).toHaveLength(4)
  for (let i = 0; i < 120; i++) {
    expect(dateOf('quest', i + 1)).toMatchObject({ weekday: i % 6, season: Math.floor(i / 30), day: i % 30 + 1 })
    if (i % 6 === year.rest) expect(marksOn(i + 1).sort()).toEqual([1, 2, 3, 4, 5])
  }
})

it('starts counting again only at the last distinct oath, including after a replay', () => {
  const year = { ...calendarOf('quest'), years: { before: 'A', after: 'B', offset: 6 } }
  const oath = (scene: string) => ({ type: 'story/done', scene } as GameEvent)
  const world = { read: () => ({ day: 200 }) } as unknown as World
  let era = clock.start(world)
  for (let n = 1; n <= 39; n++) era = clock.hear!(era, oath('party/' + n + '/crowning/end'), world)
  expect(clock.hear!(era, oath('party/39/crowning/end'), world)).toBe(era)
  expect(era.sworn).toBeUndefined()
  const done = clock.hear!(era, oath('party/40/crowning/end'), world)
  expect(done.sworn).toBe(200)
  expect(yearLabel(199, year, done.sworn)).toBe('A · 8')
  expect(yearLabel(319, year, done.sworn)).toBe('B · 1')
  expect(yearLabel(320, year, done.sworn)).toBe('B · 2')
})
