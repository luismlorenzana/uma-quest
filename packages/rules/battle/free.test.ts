// Free roads (docs/road.md, "Free roads"; docs/rpg/definition.md, the party): a crowned castle's road walked again by any five who've
// joined, as it was dealt, one walk at a time. Its wins pay the Crown at the catch-up rate and bring salvage, keyed by the walk, and
// never come into the story's record; its rests eat rations and its fights wear the gear; it ends at the dungeon's far door.
import { createRules, type Save } from '@luismlorenzana/uma-engine'
import type { StoresState } from '@luismlorenzana/uma-life'
import { describe, expect, test } from 'vitest'
import {
  advise, deedOf, fightOf, freeId, isFree, kingdom, rpg, STAND_INS, startTrip, tripStep, UPKEEP, type RpgCommand, type RpgState, type Trip,
} from './index'

const first = STAND_INS.map((s) => s.id), other = STAND_INS.map((s) => `${s.id}#2`)
const life = { id: 'life', version: 1, start: () => null, apply: () => ({ state: null }), hear: (s: null) => s,
  bond: (_: null, heroine: string) => ({ heroine, tier: 'met' as const, bar: 50, lights: 0 as const, earned: { friend: false, trusted: false, dating: false, trueLove: false }, perks: { friend: false, trusted: false, dating: false, trueLove: false }, ties: [] }) }
const rules = createRules('quest', [life, rpg, kingdom])
const rpgOf = (s: Save) => s.state['rpg'] as RpgState, storesOf = (s: Save) => s.state['stores'] as StoresState
const send = (s: Save, c: RpgCommand): Save => rules.send(s, c as never, 1)
const crowned: Trip = { ...startTrip('party/1', first, 4242), beat: 'crowned', law: 'law/own-1' }
function begin(trips: Record<string, Trip> = { 'party/1': crowned }, level = 3): Save {
  const s = rules.begin({ owner: 'me', player: { name: 'Rook' } as never, packs: [], id: 'one', seed: 'seed', at: 0 } as never)
  return { ...s, state: { ...s.state, rpg: { ...rpgOf(s), level, trips }, stores: { ...storesOf(s), have: { rations: 20, materials: 20 } } } }
}
const walk = (s: Save, party = other) => send(s, { type: 'rpg/free-walk', road: 'party/1', party })
const freeOf = (s: Save) => rpgOf(s).free!
/** Meets a road foe and plays the fight out carefully, then says it's done. */
function fought(s: Save, fight: 'toll' | 'cards'): Save {
  s = send(s, { type: 'rpg/road-fight', road: freeOf(s).id, fight, opening: 'behind' })
  for (let n = 0; n < 400 && !fightOf(rpgOf(s).fight!).over; n++) s = send(s, { type: 'rpg/move', move: advise(fightOf(rpgOf(s).fight!))! })
  return send(s, { type: 'rpg/done' })
}

describe('a free walk', () => {
  test('sets out on a crowned castle’s road, as it was dealt, with any five; one walk at a time', () => {
    const s = walk(begin())
    expect(freeOf(s)).toMatchObject({ id: freeId(1, 'party/1'), beat: 'road' })
    expect(freeOf(s).road.party).toEqual(other)
    expect(freeOf(s).road.seed).toBe(crowned.road.seed)
    expect(isFree(freeOf(s))).toBe(true)
    expect(rpgOf(s).trips).toEqual({ 'party/1': crowned })
    expect(() => walk(s)).toThrow('One walk at a time')
    expect(() => walk(begin({ 'party/1': startTrip('party/1', first, 1) }))).toThrow()
    expect(() => walk(begin(), other.slice(0, 4))).toThrow()
  })
  test('its wins pay the Crown at the catch-up rate and bring salvage and wear, and leave the story’s record and Deed alone', () => {
    const s = walk(begin()), before = rpgOf(s), deed = deedOf(before.won, before.trips)
    const after = fought(s, 'toll')
    expect(freeOf(after).road.won).toContain('toll')
    expect(rpgOf(after).won ?? []).toEqual(before.won ?? [])
    expect(deedOf(rpgOf(after).won, rpgOf(after).trips)).toBe(deed)
    expect((rpgOf(after).level - before.level) * 100 + (rpgOf(after).toward ?? 0)).toBeGreaterThan(before.toward ?? 0)
    for (const id of other) expect(rpgOf(after).points?.[id] ?? 0).toBeGreaterThan(0)
    expect(rpgOf(after).wear).toBe((before.wear ?? 0) + 1)
  })
  test('a hard fight won brings in its salvage, as a first walk’s does', () => {
    const s = walk(begin(undefined, 5)), trip = freeOf(s)
    const below: Trip = { ...trip, beat: 'dungeon', below: { ...tripStep({ ...trip, road: { ...trip.road, won: ['toll', 'cards'], talker: 'paid' } }, { do: 'arrive' }, 5).below!, cellar: { floor: 3, vitals: {}, tap: false, plug: 'pulled', chest: false, won: ['shift', 'nap', 'wade'], losses: {}, rested: false } } }
    let at: Save = { ...s, state: { ...s.state, rpg: { ...rpgOf(s), free: below } } }
    at = send(at, { type: 'rpg/road-fight', road: below.id, fight: 'eel', opening: 'behind' })
    for (let n = 0; n < 600 && !fightOf(rpgOf(at).fight!).over; n++) at = send(at, { type: 'rpg/move', move: advise(fightOf(rpgOf(at).fight!))! })
    const done = send(at, { type: 'rpg/done' })
    expect(freeOf(done).below!.cellar.won).toContain('eel')
    expect(storesOf(done).have.materials).toBe(20 + UPKEEP.salvage.hard)
  })
  test('each walk is its own: the next walk’s same fight pays again', () => {
    let s = fought(walk(begin()), 'toll')
    const once = rpgOf(s).points?.[other[0]!] ?? 0
    s = send(s, { type: 'rpg/free-end' })
    expect(rpgOf(s).free).toBeNull()
    s = fought(walk(s), 'toll')
    expect(freeOf(s).id).toBe(freeId(2, 'party/1'))
    expect(rpgOf(s).points?.[other[0]!] ?? 0).toBeGreaterThan(once)
  })
  test('its rests eat rations, and with none the five go hungry, as on any road', () => {
    let s = walk(begin())
    s = send(s, { type: 'rpg/trip', road: freeOf(s).id, command: { do: 'road', command: { do: 'sit-down' } } })
    expect(storesOf(s).have.rations).toBe(20 - UPKEEP.rest)
    let empty = walk(begin())
    empty = { ...empty, state: { ...empty.state, stores: { ...storesOf(empty), have: { rations: 0, materials: 0 } } } }
    empty = send(empty, { type: 'rpg/trip', road: freeOf(empty).id, command: { do: 'road', command: { do: 'sit-down' } } })
    expect(freeOf(empty).hungry).toBe(1)
  })
  test('ends at the dungeon’s far door, with no siege and no castle fights', () => {
    const s = walk(begin()), trip = freeOf(s)
    const atDoor: Trip = { ...trip, beat: 'dungeon', below: { ...tripStep({ ...trip, road: { ...trip.road, won: ['toll', 'cards'], talker: 'paid' } }, { do: 'arrive' }).below!, cellar: { floor: 3, vitals: {}, tap: false, plug: 'in', chest: false, won: ['shift', 'nap', 'wade', 'eel'], losses: {}, rested: false } } }
    const there = { ...s, state: { ...s.state, rpg: { ...rpgOf(s), free: atDoor } } }
    const out = send(there, { type: 'rpg/trip', road: atDoor.id, command: { do: 'out' } })
    expect(rpgOf(out).free).toBeNull()
    expect(rpgOf(out).trips).toEqual({ 'party/1': crowned })
    const gate: Trip = { ...atDoor, beat: 'gate' }
    expect(tripStep(gate, { do: 'besiege' })).toBe(gate)
    expect(() => send({ ...s, state: { ...s.state, rpg: { ...rpgOf(s), free: { ...gate } } } }, { type: 'rpg/road-fight', road: gate.id, fight: 'bridge', opening: 'face' })).toThrow()
  })
})

describe('a year with free walks', () => {
  test('a free walk a week beside a road a week, when the stores can feed it, neither starves nor floods, and the forge still has its share', async () => {
    const { simulateYear } = await import('./index')
    const r = simulateYear(1, { free: true })
    expect(r.walks).toBeGreaterThan(10)
    expect(r.hungry).toBeLessThanOrEqual(3)
    expect(r.short).toBeLessThanOrEqual(4)
    expect(r.atCap / r.weeks).toBeLessThan(0.25)
    expect(r.forged).toBeGreaterThan(0)
  })
})
