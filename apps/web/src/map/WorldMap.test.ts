import { newSave, withPartyAt, withPartyRun, freshRun } from '@quest/domain'
import { describe, expect, it } from 'vitest'
import { routeOf, standsAt } from './where'

const now = '2026-11-12T00:00:00.000Z'

describe('where a party is (Q22, SP71)', () => {
  it('stands a new party in the home town and opens its screen', () => {
    const save = newSave('u', now)
    expect(standsAt(save, 'p1')).toBe('Warrior town')
    expect(routeOf(save, 'p1')).toBe('/town/warrior-1')
  })

  it('names and opens the run’s dungeon while one is open', () => {
    const save = newSave('u', now)
    const run = freshRun(save, 'p1', 'warrior-1a', [])
    const inRun = withPartyRun(save, 'p1', { ...run, waystone: 3 })
    expect(standsAt(inRun, 'p1')).toBe('The forest, floor 3')
    expect(routeOf(inRun, 'p1')).toBe('/dungeon/warrior-1a')
  })

  it('opens the Hub for a party standing there (Q23 built it), and the home town for a place not built yet', () => {
    const save = withPartyAt(newSave('u', now), 'p1', 'hub')
    expect(standsAt(save, 'p1')).toBe('The Hub')
    expect(routeOf(save, 'p1')).toBe('/town/hub')
    expect(routeOf(withPartyAt(newSave('u', now), 'p1', 'mage-2'), 'p1')).toBe('/town/warrior-1')
  })
})
