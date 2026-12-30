// The seat and the realm (docs/realm.md, "The Crown's table"): the realm as the save has it, read from the trips.
import { describe, expect, test } from 'vitest'
import { CASTLES, dealtFives, districtId, realmOf, REALM_ORDER, STAND_INS, startTrip, type Trip } from './index'

const five = STAND_INS.map((s) => s.id)
const trip = (n: number, kingdom: Parameters<typeof startTrip>[4], more: Partial<Trip> = {}): Trip => ({ ...startTrip(`party/${n}`, five, n, [], kingdom), ...more })

describe('the Crown’s table', () => {
  test('fifty castles: five kingdoms in the canon’s order, eight seats for fives and two strongholds each, and every crown still waiting', () => {
    const realm = realmOf()
    expect(realm.kingdoms.map((k) => k.kingdom)).toEqual(REALM_ORDER)
    expect(realm.kingdoms.every((k) => k.seats.length === 8 && k.keeps.length === 2)).toBe(true)
    expect(realm).toMatchObject({ crowned: 0, crowns: CASTLES })
    expect(realm.kingdoms[0]!.keeps.map((k) => [k.district, k.side])).toEqual([[9, 'outer'], [10, 'inner']])
  })
  test('a kingdom’s fives take its seats in number order: sister fives side by side, wave after wave', () => {
    const first = realmOf().kingdoms[0]!
    expect(first.seats.map((s) => s.five)).toEqual([1, 2, 11, 12, 21, 22, 31, 32])
    expect(realmOf().kingdoms[1]!.seats.map((s) => s.five)).toEqual([3, 4, 13, 14, 23, 24, 33, 34])
    expect(dealtFives()).toHaveLength(40)
  })
  test('a seat shows where its five’s road is, and a crowned castle its Law, its siege and its defence', () => {
    const realm = realmOf({
      'party/1': trip(1, 'aldenmark', { beat: 'town' }),
      'party/2': trip(2, 'aldenmark', { beat: 'crowned', law: 'law/own-2', defence: 'let-go', attack: { now: 'won-back', losses: {} } }),
      'party/3': trip(3, 'corvenna', { beat: 'crowned', law: 'law/3', defence: 'held', attack: { now: 'coming', losses: {} } }),
    })
    const [one, two] = realm.kingdoms[0]!.seats
    expect(one).toMatchObject({ district: 1, five: 1, is: 'road', beat: 'town' })
    expect(two).toMatchObject({ district: 2, five: 2, is: 'crowned', law: 'law/own-2', siege: 'let-go', defence: 'won-back' })
    expect(realm.kingdoms[1]!.seats[0]).toMatchObject({ five: 3, is: 'crowned', siege: 'held', defence: 'coming' })
    expect(realm.kingdoms[0]!.seats[2]).toMatchObject({ five: 11, is: 'waiting' })
    expect(realm).toMatchObject({ crowned: 2, crowns: CASTLES - 2 })
  })
  test('a road’s own kingdom wins over the list, and only the fives the pack has are on it', () => {
    const realm = realmOf({ 'party/7': trip(7, 'sylvane', { beat: 'road' }) }, [{ number: 9, kingdom: 'sylvane' }])
    expect(realm.kingdoms[4]!.seats.map((s) => s.five)).toEqual([7, 9, null, null, null, null, null, null])
    expect(realm.kingdoms[3]!.seats.every((s) => s.five === null && s.is === 'waiting')).toBe(true)
  })
  test('the menu’s map names districts in the same order', () => {
    expect([districtId('aldenmark', 1), districtId('corvenna', 10), districtId('sylvane', 9)]).toEqual(['district-1', 'district-20', 'district-49'])
  })
})
