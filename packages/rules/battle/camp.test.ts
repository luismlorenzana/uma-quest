// Losing on the road (docs/road.md, "Losing on the road"; docs/rpg/definition.md, "Losing"): Again, or Camp at the last fire, where the
// five are rested and the fight waits; and the sashes, changed at any inn or campfire.
import { createRules, type Save } from '@luismlorenzana/uma-engine'
import type { StoresState } from '@luismlorenzana/uma-life'
import { describe, expect, test } from 'vitest'
import {
  advise, campOf, fightOf, HINT_AFTER, result, kingdom, prepare, roadOrder, rpg, STAND_INS, startTrip, tripStep, type RpgCommand, type RpgState, type Trip,
} from './index'

const five = STAND_INS.map((s) => s.id)
const life = { id: 'life', version: 1, start: () => null, apply: () => ({ state: null }), hear: (s: null) => s,
  bond: (_: null, heroine: string) => ({ heroine, tier: 'met' as const, bar: 0, lights: 0 as const, earned: { friend: false, trusted: false, dating: false, trueLove: false }, perks: { friend: false, trusted: false, dating: false, trueLove: false }, ties: [] }) }
const rules = createRules('quest', [life, rpg, kingdom])
const rpgOf = (s: Save) => s.state['rpg'] as RpgState, storesOf = (s: Save) => s.state['stores'] as StoresState
const send = (s: Save, c: RpgCommand): Save => rules.send(s, c as never, 1)
function begin(trip: Trip): Save {
  const s = rules.begin({ owner: 'me', player: { name: 'Rook' } as never, packs: [], id: 'one', seed: 'seed', at: 0 } as never)
  return { ...s, state: { ...s.state, rpg: { ...rpgOf(s), trips: { [trip.id]: trip } } } }
}
const tripOf = (s: Save) => rpgOf(s).trips!['party/1']!
const below = (more: Partial<Record<'floor' | 'kettle', unknown>> = {}): Trip => {
  const town = { seed: 1, leader: five[0]!, party: five, gold: 0, pie: 'there', scandal: 0, known: [], met: [], sashes: {}, done: [], blown: [], cracks: [], key: true, weakness: false, bargain: false, tab: false, guest: false, stash: 'unknown', errand: false, bag: [], bouts: 0 }
  return { ...startTrip('party/1', five, 1), beat: 'dungeon', below: { town, cellar: { floor: 3, vitals: {}, tap: false, plug: 'in', chest: false, won: ['shift', 'nap', 'wade'], losses: {}, rested: false, ...more } } as never }
}

describe('Camp at the last fire', () => {
  test('is the road’s campfire once the five have sat at it, and before that the fire they set out from', () => {
    const road = startTrip('party/1', five, 1)
    expect(campOf(road)).toBe('start')
    expect(campOf({ ...road, road: { ...road.road, opened: ['fire'] } })).toBe('campfire')
  })
  test('below, the kettle once they’ve sat at it, and before that the inn up the ladder', () => {
    expect(campOf(below())).toBe('inn')
    expect(campOf(below({ kettle: true }))).toBe('kettle')
    expect(campOf({ ...startTrip('party/1', five, 1), beat: 'gate' })).toBeNull()
    const sat = tripStep(below(), { do: 'cellar', command: { do: 'sit-down' } })
    expect(sat.below!.cellar.kettle).toBe(true)
  })
  test('at the kettle everybody’s well; at the inn the five are in town, with no night’s rations paid', () => {
    const atKettle = tripStep(below({ kettle: true, floor: 3 }), { do: 'camp' })
    expect(atKettle.beat).toBe('dungeon')
    expect(atKettle.below!.cellar.floor).toBe(3)
    expect(Object.keys(atKettle.below!.cellar.vitals)).toEqual(five)
    const inn = begin(below())
    const after = send(inn, { type: 'rpg/trip', road: 'party/1', command: { do: 'camp' } })
    expect(tripOf(after).beat).toBe('town')
    expect(storesOf(after).have).toEqual(storesOf(inn).have)
  })
  test('after a loss, the road knows it was lost, the fight’s gone from the screen, and she waits on the road', () => {
    const s = begin(startTrip('party/1', five, 1))
    const fighting = send(s, { type: 'rpg/road-fight', road: 'party/1', fight: 'toll', opening: 'face' })
    expect(() => send(fighting, { type: 'rpg/camp' })).toThrow()
    // Nearly out on their feet, and nobody minding it: the fight's lost.
    const f = rpgOf(fighting).fight!
    let lost: Save = { ...fighting, state: { ...fighting.state, rpg: { ...rpgOf(fighting), fight: { ...f, order: { ...f.order, hungry: 0.99 } } } } }
    for (let n = 0; n < 200 && !fightOf(rpgOf(lost).fight!).over; n++) {
      lost = send(lost, { type: 'rpg/move', move: { do: 'guard' } } as RpgCommand)
    }
    expect(result(fightOf(rpgOf(lost).fight!))?.won).toBe(false)
    const camped = send(lost, { type: 'rpg/camp' })
    expect(rpgOf(camped).fight).toBeNull()
    expect(tripOf(camped).road.losses.toll).toBe(1)
    expect(tripOf(camped).road.won).not.toContain('toll')
    expect(rpgOf(send(camped, { type: 'rpg/road-fight', road: 'party/1', fight: 'toll', opening: 'face' })).fight?.word).toBe('road/party/1/toll')
  })
})

describe('the sashes at the campfire', () => {
  test('one sash, one woman, never her own Way; into the road’s fights and into town', () => {
    let trip = startTrip('party/1', five, 1)
    const warrior = five[0]!, mage = five.find((id) => id !== warrior && STAND_INS.find((s) => s.id === id)!.way !== 'healer')!
    expect(tripStep(trip, { do: 'road', command: { do: 'sash', way: 'warrior', her: warrior } })).toBe(trip)
    trip = tripStep(trip, { do: 'road', command: { do: 'sash', way: 'healer', her: mage } })
    expect(trip.road.sashes).toEqual({ [mage]: 'healer' })
    expect(roadOrder(trip.road, 'cards', 'face').sashes).toEqual({ [mage]: 'healer' })
    trip = tripStep(trip, { do: 'road', command: { do: 'sash', way: 'healer', her: null } })
    expect(trip.road.sashes).toBeUndefined()
    trip = tripStep(trip, { do: 'road', command: { do: 'sash', way: 'healer', her: mage } })
    const cleared = { ...trip, road: { ...trip.road, won: ['toll', 'cards'] as never, talker: 'paid' as const } }
    expect(tripStep(cleared, { do: 'arrive' }).below!.town.sashes).toEqual({ [mage]: 'healer' })
  })
  test('and at the kettle, below', () => {
    const mage = five[1]!
    const after = tripStep(below({ kettle: true }), { do: 'cellar', command: { do: 'sash', way: 'healer', her: mage } })
    expect(after.below!.town.sashes).toEqual({ [mage]: 'healer' })
  })
})

describe('after two losses', () => {
  test('the right move glows: the advice is there from the second loss', () => {
    expect(HINT_AFTER).toBe(2)
    const f = prepare({ party: five, bonds: [], encounter: 'road.horde', seed: 3 })
    expect(advise(f)).not.toBeNull()
  })
})
