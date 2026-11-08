import { HOME_TOWN } from '@quest/domain'
import { describe, expect, it } from 'vitest'
import { fieldOrder } from '../stage/order'
import { canTravel, PLACES } from './WorldMap'

describe('the world map (R15, CM24)', () => {
  it('lists the town and its forest', () => expect(PLACES.map((p) => p.id)).toEqual([HOME_TOWN, 'forest']))
  it('travels to a reached place or one next to it', () => {
    expect(canTravel(HOME_TOWN, [HOME_TOWN])).toBe(true)
    expect(canTravel('forest', [HOME_TOWN])).toBe(true)
    expect(canTravel('forest', [])).toBe(false)
  })
})

describe("the inn's party order (R13)", () => {
  it('puts the chosen leader first and keeps the rest in the slice order', () => {
    expect(fieldOrder(null)).toEqual([106801, 106701, 112901, 111501, 113401])
    expect(fieldOrder(112901)).toEqual([112901, 106801, 106701, 111501, 113401])
    expect(fieldOrder(42)).toEqual(fieldOrder(null))
  })
})
