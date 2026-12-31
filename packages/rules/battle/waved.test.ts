// Waved through (docs/road.md; docs/rpg/definition.md, "How a fight starts is up to you"): come back five levels stronger than a road's
// rank and its foes wave the five through: settled, unfought, no Vow and no pay. Bosses never wave.
import { createRules, type Save } from '@luismlorenzana/uma-engine'
import { describe, expect, test } from 'vitest'
import { kept, kingdom, rankOf, rpg, STAND_INS, startTrip, WAVED_AT, wavesThrough, type RpgCommand, type RpgState, type Trip, type TripFight } from './index'

const five = STAND_INS.map((s) => s.id)
const life = { id: 'life', version: 1, start: () => null, apply: () => ({ state: null }), hear: (s: null) => s,
  bond: (_: null, heroine: string) => ({ heroine, tier: 'met' as const, bar: 0, lights: 0 as const, earned: { friend: false, trusted: false, dating: false, trueLove: false }, perks: { friend: false, trusted: false, dating: false, trueLove: false }, ties: [] }) }
const rules = createRules('quest', [life, rpg, kingdom])
const rpgOf = (s: Save) => s.state['rpg'] as RpgState
function begin(trip: Trip, level: number): Save {
  const s = rules.begin({ owner: 'me', player: { name: 'Rook' } as never, packs: [], id: 'one', seed: 'seed', at: 0 } as never)
  return { ...s, state: { ...s.state, rpg: { ...rpgOf(s), level, trips: { [trip.id]: trip } } } }
}
const meet = (s: Save, road: string, fight: TripFight): Save => rules.send(s, { type: 'rpg/road-fight', road, fight, opening: 'face' } as RpgCommand as never, 1)
const tripOf = (s: Save, id = 'party/1') => rpgOf(s).trips![id]!
const onRoad = (id = 'party/1') => startTrip(id, five, 1)
/** The first road's dungeon, its first floor. */
function below(): Trip {
  const town = { seed: 1, leader: five[0]!, party: five, gold: 0, pie: 'there', scandal: 0, known: [], met: [], sashes: {}, done: [], blown: [], cracks: [], key: true, weakness: false, bargain: false, tab: false, guest: false, stash: 'unknown', errand: false, bag: [], bouts: 0 }
  return { ...onRoad(), beat: 'dungeon', below: { town, cellar: { floor: 1, vitals: {}, tap: false, plug: 'in', chest: false, won: [], losses: {} } } as never }
}

describe('waved through', () => {
  test('five levels above the road’s rank, an unsettled road foe waves the five through: settled, unfought, no Vow, no pay', () => {
    const at = rankOf('party/1') + WAVED_AT
    for (const fight of ['toll', 'talker', 'cards'] as const) {
      const s = begin(onRoad(), at), after = meet(s, 'party/1', fight)
      expect(rpgOf(after).fight, fight).toBeNull()
      expect(tripOf(after).road.won).toContain(fight)
      expect(tripOf(after).through).toEqual([fight])
      expect(tripOf(after).road.gold).toBe(0)
      expect([rpgOf(after).level, rpgOf(after).toward, rpgOf(after).points, rpgOf(after).won]).toEqual([rpgOf(s).level, rpgOf(s).toward, rpgOf(s).points, rpgOf(s).won])
    }
    expect(tripOf(meet(begin(onRoad(), at), 'party/1', 'talker')).road.talker).toBe('waved')
  })
  test('four levels above, she fights', () => {
    const s = meet(begin(onRoad(), rankOf('party/1') + WAVED_AT - 1), 'party/1', 'toll')
    expect(rpgOf(s).fight?.word).toBe('road/party/1/toll')
    expect(tripOf(s).through).toBeUndefined()
  })
  test('the rank is the road’s wave’s: a second wave’s road waves only five above its own rank', () => {
    const id = 'party/11', rank = rankOf(id)
    expect(rank).toBe(13)
    expect(rpgOf(meet(begin(onRoad(id), rank + WAVED_AT - 1), id, 'cards')).fight).not.toBeNull()
    expect(rpgOf(meet(begin(onRoad(id), rank + WAVED_AT), id, 'cards')).fight).toBeNull()
  })
  test('the dungeon’s foes wave too, on their own floor', () => {
    const s = meet(begin(below(), 40), 'party/1', 'nap')
    expect(rpgOf(s).fight).toBeNull()
    expect(tripOf(s).below!.cellar.won).toEqual(['nap'])
    expect(wavesThrough(below(), 'eel', 40)).toBe(false)
  })
  test('bosses never wave, however strong the Crown', () => {
    const gate: Trip = { ...onRoad(), beat: 'gate' }, throne: Trip = { ...onRoad(), beat: 'throne', castle: { won: ['bridge'], losses: {} } }
    expect([wavesThrough(gate, 'bridge', 50), wavesThrough(throne, 'lieutenant', 50)]).toEqual([false, false])
    expect(rpgOf(meet(begin(gate, 50), 'party/1', 'bridge')).fight?.word).toBe('road/party/1/bridge')
  })
  test('a settled foe isn’t met again, and waving keeps a court’s promise to leave the talker unfought or the cards be', () => {
    const s = meet(begin(onRoad(), 40), 'party/1', 'cards')
    expect(wavesThrough(tripOf(s), 'cards', 40)).toBe(false)
    expect(kept('cards-alone', tripOf(s))).toBe(true)
    expect(kept('talker-unfought', tripOf(meet(begin(onRoad(), 40), 'party/1', 'talker')))).toBe(true)
  })
})
