// The castles' posts and the garrisons (docs/upkeep.md, "Posts" and "The garrisons"): one of a crowned castle's own five at each of its
// facilities, three days on and a day's rest; an active facility draws its store at the day's end and goes dark when short; the
// garrisons eat at the seat every day, and the realm's farms grow what feeds them. Nothing here ends the game.
import { createRules, type Save, type World } from '@luismlorenzana/uma-engine'
import { describe, expect, test } from 'vitest'
import {
  dailyUpkeep, FACILITIES, fieldsCap, garrisonMeal, GATHER, keptFacilities, kingdom, postStatus, realmFarms, ROTA, rpg, simulateYear, STAND_INS, startTrip, UPKEEP,
  type Facility, type Kingdom, type KingdomCommand, type KingdomState, type RpgCommand, type RpgState, type Trip,
} from './index'

const five = STAND_INS.map((s) => s.id), other = STAND_INS.map((s) => `${s.id}#2`)
const crowned = (n: number, k: Kingdom = 'aldenmark', party = five): Trip => ({ ...startTrip(`party/${n}`, party, n, [], k), beat: 'crowned' })
const worldOf = (trips: Record<string, Trip> = {}): World => ({ read: (m: string) => (m === 'rpg' ? { trips } : undefined) } as unknown as World)
const one = worldOf({ 'party/1': crowned(1) }), two = worldOf({ 'party/1': crowned(1), 'party/2': crowned(2, 'aldenmark', other) })
const start = (have: Partial<Record<'rations' | 'materials', number>> = {}, w = one): KingdomState => { const s = kingdom.start(w); return { ...s, have: { ...s.have, ...have } } }
const act = (s: KingdomState, c: KingdomCommand, w = one): KingdomState => kingdom.apply(s, c, w).state
const day = (s: KingdomState, d: number, w = one): KingdomState => kingdom.hear!(s, { type: 'life/day', day: d } as never, w)
const days = (s: KingdomState, n: number, w = one, from = 2) => { for (let d = from; d < from + n; d++) s = day(s, d, w); return s }
const post = (s: KingdomState, facility: Facility, her: string | null, castle = 'party/1', w = one) => act(s, { type: 'stores/post', castle, facility, her }, w)
const meal = garrisonMeal(1)

describe('posts', () => {
  test('each facility takes one of its castle’s own five, one post each, never the steward’s, and she can come home', () => {
    let s = post(start(), 'granary', five[0]!)
    expect(s.posts).toEqual({ 'party/1': { granary: five[0] } })
    expect(() => post(s, 'smithy', five[0]!)).toThrow()
    expect(() => post(s, 'smithy', other[0]!, 'party/1', two)).toThrow()
    expect(() => post(s, 'smithy', five[1]!, 'party/9')).toThrow()
    expect(() => act(s, { type: 'stores/steward', castle: 'party/1', her: five[0]! })).toThrow()
    s = act(s, { type: 'stores/steward', castle: 'party/1', her: five[1]! })
    expect(() => post(s, 'smithy', five[1]!)).toThrow()
    for (const [i, f] of (['smithy', 'watchtower', 'chapel'] as const).entries()) s = post(s, f, five[i + 2]!)
    expect(Object.keys(s.posts!['party/1']!)).toHaveLength(4)
    expect(post(s, 'granary', five[0]!)).toBe(s)
    s = post(s, 'granary', null)
    expect(s.posts!['party/1']!.granary).toBeUndefined()
    expect(post(post(s, 'smithy', null), 'smithy', null).posts!['party/1']).toEqual({ watchtower: five[3], chapel: five[4] })
  })
  test('a resting steward can’t take a post', () => {
    const s = { ...start(), resting: { [five[0]!]: 3 } }
    expect(() => post(s, 'granary', five[0]!)).toThrow()
  })
  test('she works three days, rests the fourth, and is back the fifth; a day off her post is a rest', () => {
    let s = post(start({ rations: 30 }), 'granary', five[0]!)
    const seen: string[] = []
    for (let d = 2; d < 10; d++) { seen.push(postStatus(s, 'party/1', 'granary')!.status); s = day(s, d) }
    expect(seen).toEqual(['on', 'on', 'on', 'resting', 'on', 'on', 'on', 'resting'])
    s = days(post(start({ rations: 30 }), 'granary', five[0]!), 2)
    expect(s.worked).toEqual({ [five[0]!]: 2 })
    expect(post(post(s, 'granary', null), 'granary', five[0]!).worked).toEqual({ [five[0]!]: 2 })
    expect(day(post(s, 'granary', null), 9).worked).toBeUndefined()
  })
  test('a resting woman keeps her post: her facility draws nothing that day and still counts', () => {
    let s = days(post(start({ rations: 30 }), 'granary', five[0]!), ROTA.on)
    expect(postStatus(s, 'party/1', 'granary')!.status).toBe('resting')
    expect(keptFacilities(s, 'party/1')).toEqual(['granary'])
    expect(dailyUpkeep(s, 1)).toEqual({ garrisons: meal, rations: 0, materials: 0 })
    const before = s.have.rations!
    s = day(s, 20)
    expect(s.have.rations).toBe(before - meal)
  })
})

describe('the daily draw', () => {
  test('at the day’s end the granary and the barracks draw rations, and the smithy, the watchtower and the chapel materials', () => {
    let s = start({ rations: 20, materials: 20 })
    FACILITIES.forEach((f, i) => { s = post(s, f, five[i]!) })
    expect(dailyUpkeep(s, 1)).toEqual({ garrisons: meal, rations: 2 * ROTA.draw, materials: 3 * ROTA.draw })
    s = day(s, 2)
    expect(s.have).toEqual({ rations: 20 - meal - 2 * ROTA.draw, materials: 20 - 3 * ROTA.draw })
    expect(keptFacilities(s, 'party/1')).toEqual([...FACILITIES])
  })
  test('short of its store, a facility goes dark until the store’s back, and a dark day isn’t one of her three', () => {
    let s = post(post(start({ rations: 0, materials: 1 }), 'smithy', five[0]!), 'watchtower', five[1]!)
    s = day(s, 2)
    expect(s.have.materials).toBe(0)
    expect(s.dark).toEqual({ 'party/1': ['watchtower'] })
    expect(postStatus(s, 'party/1', 'watchtower')!.status).toBe('dark')
    expect(keptFacilities(s, 'party/1')).toEqual(['smithy'])
    expect(s.worked).toEqual({ [five[0]!]: 1, [five[1]!]: 0 })
    const back = kingdom.hear!(s, { type: 'kingdom/bring', amounts: { materials: 5 } } as never, one)
    expect(postStatus(back, 'party/1', 'watchtower')!.status).toBe('on')
    expect(keptFacilities(back, 'party/1')).toEqual(['smithy', 'watchtower'])
    expect(day(back, 3).dark).toBeUndefined()
  })
  test('castle by castle in the order they set out, each in the table’s order, until the store runs out', () => {
    let s = post(start({ materials: 2 }, two), 'chapel', five[0]!, 'party/1', two)
    s = post(post(s, 'smithy', other[0]!, 'party/2', two), 'watchtower', other[1]!, 'party/2', two)
    s = day(s, 2, two)
    expect(s.dark).toEqual({ 'party/2': ['watchtower'] })
  })
})

describe('the garrisons', () => {
  test('eat at the seat at every day’s end, a ration for every eight crowned castles, rounded up', () => {
    expect([garrisonMeal(0), garrisonMeal(1), garrisonMeal(8), garrisonMeal(9), garrisonMeal(40)]).toEqual([0, 1, 1, 2, 5])
    expect(day(start({ rations: 5 }), 2).have.rations).toBe(5 - meal)
    expect(day(start({ rations: 5 }, worldOf()), 2, worldOf()).have.rations).toBe(5)
  })
  test('with nothing to eat they go hungry, day after day, until they’re fed', () => {
    let s = days(start({ rations: 0 }), 2)
    expect(s.hungry).toBe(2)
    s = day(kingdom.hear!(s, { type: 'kingdom/bring', amounts: { rations: 3 } } as never, one), 9)
    expect(s.hungry).toBeUndefined()
  })
  test('hungry, the castle’s defence holds less, as a store short at the walls does', () => {
    const life = { id: 'life', version: 1, start: () => null, apply: () => ({ state: null }), hear: (s: null) => s,
      bond: (_: null, heroine: string) => ({ heroine, tier: 'met' as const, bar: 0, lights: 0 as const, earned: { friend: false, trusted: false, dating: false, trueLove: false }, perks: { friend: false, trusted: false, dating: false, trueLove: false }, ties: [] }) }
    const rules = createRules('quest', [life, rpg, kingdom]), castle: Trip = { ...crowned(1), law: 'law/own-1', attack: { now: 'coming', losses: {} } }
    const begin = (hungry?: number): Save => {
      const s = rules.begin({ owner: 'me', player: { name: 'Rook' } as never, packs: [], id: 'one', seed: 'seed', at: 0 } as never)
      const stores = s.state['stores'] as KingdomState
      return { ...s, state: { ...s.state, rpg: { ...(s.state['rpg'] as RpgState), trips: { 'party/1': castle } }, stores: { ...stores, have: { rations: 9, materials: 9 }, ...(hungry && { hungry }) } } }
    }
    const guard = (s: Save) => (rules.send(s, { type: 'rpg/trip', road: 'party/1', command: { do: 'guard' } } as RpgCommand as never, 1).state['rpg'] as RpgState).trips!['party/1']!.guard!
    expect(guard(begin()).weak).toBeUndefined()
    expect(guard(begin(2)).weak).toBe(UPKEEP.short)
  })
})

describe('the realm’s farms', () => {
  test('grow a ration a day more in the seat’s fields for every four crowned castles, in every season, and hold a week of it more', () => {
    expect([realmFarms(0), realmFarms(1), realmFarms(4), realmFarms(5)]).toEqual([0, 1, 1, 2])
    expect(fieldsCap(5)).toBe(GATHER.fields.cap + GATHER.week * 2)
    expect(day(start({}, worldOf()), 2, worldOf()).open.fields!.rations).toBe(GATHER.fields.daily)
    expect(day(start(), 2).open.fields!.rations).toBe(GATHER.fields.daily + 1)
    expect(day(start(), 95).open.fields!.rations).toBe(1)
    expect(days(start(), 40).open.fields!.rations).toBe(fieldsCap(1))
  })
})

describe('a year with posts', () => {
  test('with a road a week the garrisons are always fed, the posts keep a castle’s worth of facilities lit, seldom dark, and the forge still has its share', () => {
    const r = simulateYear(1, { posts: true }), days = 119
    expect(r.fasting).toBe(0)
    expect(r.hungry).toBeLessThanOrEqual(2)
    expect(r.posted / days).toBeGreaterThanOrEqual(ROTA.on + 1)
    expect(Math.max(...r.byWeek.map((w) => w.posted))).toBeGreaterThanOrEqual(FACILITIES.length)
    expect(r.dark / r.posted).toBeLessThan(0.1)
    expect(r.forged).toBeGreaterThan(10)
    expect(r.have.rations).toBeLessThan(UPKEEP.cap.rations)
  })
  test('with nothing posted the stores sit well short of their caps', () => {
    const r = simulateYear(1)
    expect(r.fasting).toBe(0)
    expect(r.atCap).toBe(0)
  })
})
