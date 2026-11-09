import { HOME_TOWN } from '@quest/domain'
import { describe, expect, it } from 'vitest'
import { canTravel, PLACES } from './WorldMap'

describe('the world map (R15, CM24)', () => {
  it('lists the town and its forest by the spec’s ids', () => expect(PLACES.map((p) => p.id)).toEqual([HOME_TOWN, 'warrior-1a']))
  it('travels to a reached place or one next to it', () => {
    expect(canTravel(HOME_TOWN, [HOME_TOWN])).toBe(true)
    expect(canTravel('warrior-1a', [HOME_TOWN])).toBe(true)
    expect(canTravel('warrior-1a', [])).toBe(false)
  })
})
