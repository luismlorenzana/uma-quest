// Walking (docs/road.md, "Walking"; docs/rpg/definition.md, "Walking around"): one leads and the rest follow; swap the leader with a
// tap, and people greet her differently.
import { describe, expect, test } from 'vitest'
import { leaderOf, STAND_INS, startTrip, tripStep } from './index'

const five = STAND_INS.map((s) => s.id)

describe('who leads', () => {
  test('the first of the five until she’s swapped with a tap, to any of the five and nobody else', () => {
    const trip = startTrip('party/1', five, 1)
    expect(leaderOf(trip)).toBe(five[0])
    const swapped = tripStep(trip, { do: 'lead', her: five[3]! })
    expect(leaderOf(swapped)).toBe(five[3])
    expect(tripStep(swapped, { do: 'lead', her: 'somebody-else' })).toBe(swapped)
    expect(tripStep(swapped, { do: 'lead', her: five[3]! })).toBe(swapped)
    expect(leaderOf(tripStep({ ...swapped, beat: 'town' }, { do: 'lead', her: five[1]! }))).toBe(five[1])
  })
})
