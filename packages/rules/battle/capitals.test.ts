// The capitals and their academies (docs/world.md): one a kingdom, its residents the Heroines of its fives, opened in Life in the same
// step a five sets out, its castle home in the same step a castle there is crowned.
import { isOpen, mayOpen, placeLife } from '@luismlorenzana/uma-life'
import { describe, expect, test } from 'vitest'
import { CAPITAL, CAPITAL_AREAS, CAPITAL_ORDER, capitalOf, castleHomeOf, kingdomOfFive, placesOpen, REALM_ORDER, rpg, STAND_INS, startTrip, type RpgState } from './index'

const five = STAND_INS.map((s) => s.id)
const world = { random: () => () => 0.5, bond: () => undefined, read: () => undefined } as never

describe('the capitals', () => {
  test('one a kingdom, four places each, closed until opened, the castle home closed past that', () => {
    expect(CAPITAL_ORDER).toEqual(REALM_ORDER)
    expect(CAPITAL_AREAS.map((a) => a.id)).toEqual(REALM_ORDER.map(capitalOf))
    for (const a of CAPITAL_AREAS) {
      expect(a.closed).toBe(true)
      expect(a.days).toBe(CAPITAL.days)
      expect(a.spots).toHaveLength(4)
      expect(a.spots.filter((s) => 'closed' in s).map((s) => s.id)).toEqual([castleHomeOf(a.id.replace('capital-', '') as never)])
    }
  })
  test('its residents are the Heroines of its kingdom’s fives, as the canon lays them out', () => {
    expect([1, 2, 3, 11, 12, 39, 40].map(kingdomOfFive)).toEqual(['aldenmark', 'aldenmark', 'corvenna', 'aldenmark', 'aldenmark', 'sylvane', 'sylvane'])
    const aldenmark = CAPITAL_AREAS[0]!
    expect([aldenmark.residents({ party: 1 }), aldenmark.residents({ party: 3 }), aldenmark.residents({})]).toEqual([true, false, false])
  })
  test('a five setting out opens its kingdom’s capital, and a crowning its castle home, read from the trips', () => {
    expect(placesOpen()).toEqual([])
    const started = rpg.apply(rpg.start(world), { type: 'rpg/set-out', road: 'party/3', party: five, kingdom: 'corvenna' }, world).state
    expect(placesOpen(started.trips)).toEqual([capitalOf('corvenna')])
    const crowning = { ...startTrip('party/3', five, 3, [], 'corvenna'), beat: 'crowning' as const }
    const state: RpgState = { ...rpg.start(world), trips: { 'party/3': crowning, 'party/1': startTrip('party/1', five, 1, [], 'aldenmark') } }
    const crowned = rpg.apply(state, { type: 'rpg/trip', road: 'party/3', command: { do: 'crown', law: 'law/own-1' } }, world).state
    expect(placesOpen(crowned.trips)).toEqual([capitalOf('aldenmark'), capitalOf('corvenna'), castleHomeOf('corvenna')].sort())
  })
  test('Life takes them as its own areas, after the shared ones, and opens only what the roads have opened', () => {
    const map = placeLife('quest', {}, { areas: CAPITAL_AREAS })
    expect(map.areas.slice(-5).map((a) => [a.id, a.own, a.closed])).toEqual(REALM_ORDER.map((k) => [capitalOf(k), true, true]))
    expect(isOpen('quest', capitalOf('corvenna'), [])).toBe(false)
    expect(isOpen('quest', capitalOf('corvenna'), [capitalOf('corvenna')])).toBe(true)
    expect(isOpen('quest', castleHomeOf('corvenna'), [capitalOf('corvenna')])).toBe(false)
    expect(isOpen('quest', castleHomeOf('corvenna'), [capitalOf('corvenna'), castleHomeOf('corvenna')])).toBe(true)
    expect(placesOpen({}).every((p) => mayOpen('quest', p))).toBe(true)
    for (const k of REALM_ORDER) for (const p of [capitalOf(k), castleHomeOf(k)]) expect(mayOpen('quest', p)).toBe(true)
    placeLife('quest')
  })
})
