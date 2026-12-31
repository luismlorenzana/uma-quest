// Gathering (docs/upkeep.md, "Gathering"): the seat's fields on the seasons, whose seed betters with each harvest; a mine under each
// kingdom's crowned castles that deepens as castles are crowned and stops until a steward is posted; caravans that come back after
// six days and never fail; one action that gathers it all; and the forge that spends materials. A year's simulation says it neither
// starves nor floods.
import type { World } from '@luismlorenzana/uma-engine'
import { describe, expect, test } from 'vitest'
import { GATHER, kingdom, mineDepth, simulateYear, STAND_INS, startTrip, UPKEEP, type KingdomState, type Trip } from './index'

const five = STAND_INS.map((s) => s.id)
const crowned = (n: number, k: Parameters<typeof startTrip>[4]): Trip => ({ ...startTrip(`party/${n}`, five, n, [], k), beat: 'crowned' })
const worldOf = (trips: Record<string, Trip> = {}): World => ({ read: (m: string) => (m === 'rpg' ? { trips } : undefined) } as unknown as World)
const start = (w = worldOf()): KingdomState => kingdom.start(w)
const day = (s: KingdomState, d: number, w = worldOf()): KingdomState => kingdom.hear!(s, { type: 'life/day', day: d } as never, w)
const act = (s: KingdomState, c: Parameters<typeof kingdom.apply>[1], w = worldOf()): KingdomState => kingdom.apply(s, c, w).state
const days = (s: KingdomState, from: number, n: number, w = worldOf()) => { for (let d = from; d < from + n; d++) s = day(s, d, w); return s }

describe('the seat’s fields', () => {
  test('grow two rations a day to a week’s worth, and rest in the fourth season', () => {
    let s = start()
    expect(s.open.fields).toEqual({})
    s = days(s, 2, 3)
    expect(s.open.fields!.rations).toBe(3 * GATHER.fields.daily)
    expect(days(s, 5, 20).open.fields!.rations).toBe(GATHER.fields.cap)
    // The fourth season: days 91 to 120 of the year.
    expect(days(start(), 92, 5).open.fields!.rations ?? 0).toBe(0)
  })
  test('a harvest brings them in and betters the seed: a ration a day more each time, two at most', () => {
    let s = days(start(), 2, 2)
    s = act(s, { type: 'stores/gather' })
    expect(s.have.rations).toBe(UPKEEP.start.rations + 2 * GATHER.fields.daily)
    expect(s.seed).toBe(1)
    expect(day(s, 4).open.fields!.rations).toBe(GATHER.fields.daily + 1)
    for (let i = 0; i < 4; i++) s = act(day(s, 10 + i), { type: 'stores/gather' })
    expect(s.seed).toBe(GATHER.fields.seed)
  })
})

describe('the castles’ mines and their stewards', () => {
  test('a kingdom’s mine opens with its first crowning, a material a day, holding a level’s worth for each crowned castle, stopping until a steward comes', () => {
    expect(days(start(), 2, 3).open['mine-aldenmark']).toBeUndefined()
    const three = worldOf({ 'party/1': crowned(1, 'aldenmark'), 'party/2': crowned(2, 'aldenmark'), 'party/11': crowned(11, 'aldenmark') })
    expect(mineDepth(3, 0)).toBe(GATHER.mine.stops[0])
    expect(days(start(three), 2, 5, three).open['mine-aldenmark']).toEqual({ materials: GATHER.mine.stops[0] })
    expect(day(start(three), 2, three).open['mine-aldenmark']).toEqual({ materials: GATHER.mine.daily })
    const posted = act(start(three), { type: 'stores/steward', castle: 'party/1', her: five[0]! }, three)
    expect(days(posted, 2, 5, three).open['mine-aldenmark']).toEqual({ materials: 3 })
    expect([mineDepth(7, 1), mineDepth(7, 2), mineDepth(1, 0)]).toEqual([GATHER.mine.stops[1], 7, 1])
    expect(days(posted, 2, 20, three).open['mine-aldenmark']!.materials).toBe(3)
  })
  test('a steward is one of her castle’s own five, stewards one castle, and can come home', () => {
    const w = worldOf({ 'party/1': crowned(1, 'aldenmark'), 'party/3': crowned(3, 'corvenna') })
    const s = act(start(w), { type: 'stores/steward', castle: 'party/1', her: five[0]! }, w)
    expect(s.stewards).toEqual({ 'party/1': five[0] })
    expect(() => act(s, { type: 'stores/steward', castle: 'party/3', her: five[0]! }, w)).toThrow()
    expect(() => act(s, { type: 'stores/steward', castle: 'party/9', her: five[1]! }, w)).toThrow()
    expect(act(s, { type: 'stores/steward', castle: 'party/1', her: null }, w).stewards).toEqual({})
  })
})

describe('caravans', () => {
  test('go with one of a kingdom’s stewards, come back after six days, never fail, and bring their share', () => {
    const w = worldOf({ 'party/1': crowned(1, 'aldenmark'), 'party/2': crowned(2, 'aldenmark') })
    expect(() => act(start(w), { type: 'stores/caravan', kingdom: 'aldenmark', with: five[0]! }, w)).toThrow()
    let s = act(act(start(w), { type: 'stores/steward', castle: 'party/1', her: five[0]! }, w), { type: 'stores/caravan', kingdom: 'aldenmark', with: five[0]! }, w)
    expect(s.away).toHaveLength(1)
    s = days(s, 2, GATHER.caravan.days, w)
    const before = s.have
    s = act(s, { type: 'stores/gather' }, w)
    expect(s.away).toHaveLength(0)
    expect(s.have.rations).toBeGreaterThanOrEqual(before.rations! + GATHER.caravan.rations)
    expect(s.have.materials).toBeGreaterThanOrEqual(before.materials! + GATHER.caravan.materials)
  })
})

describe('what the rules refuse, as the pages do', () => {
  const two = worldOf({ 'party/1': crowned(1, 'aldenmark'), 'party/2': crowned(2, 'aldenmark'), 'party/11': crowned(11, 'aldenmark') })
  test('a mine keeps what it’s dug: when its steward comes home it only stops growing', () => {
    const posted = days(act(start(two), { type: 'stores/steward', castle: 'party/1', her: five[0]! }, two), 2, 6, two)
    expect(posted.open['mine-aldenmark']).toEqual({ materials: 3 })
    const home = act(posted, { type: 'stores/steward', castle: 'party/1', her: null }, two)
    expect(mineDepth(3, 0)).toBe(GATHER.mine.stops[0])
    expect(days(home, 8, 5, two).open['mine-aldenmark']).toEqual({ materials: 3 })
  })
  test('one caravan a kingdom at a time, and a steward who’s away can’t be brought home or replaced', () => {
    let s = act(act(start(two), { type: 'stores/steward', castle: 'party/1', her: five[0]! }, two), { type: 'stores/steward', castle: 'party/2', her: five[1]! }, two)
    s = act(s, { type: 'stores/caravan', kingdom: 'aldenmark', with: five[0]! }, two)
    expect(() => act(s, { type: 'stores/caravan', kingdom: 'aldenmark', with: five[1]! }, two)).toThrow(/still out/)
    expect(() => act(s, { type: 'stores/steward', castle: 'party/1', her: null }, two)).toThrow(/away/)
    expect(() => act(s, { type: 'stores/steward', castle: 'party/1', her: five[2]! }, two)).toThrow(/away/)
    // Her friend at the other castle isn't away, and can come home.
    expect(act(s, { type: 'stores/steward', castle: 'party/2', her: null }, two).stewards).toEqual({ 'party/1': five[0] })
    // Back and gathered, she can come home, and the kingdom can send again.
    s = act(days(s, 2, GATHER.caravan.days, two), { type: 'stores/gather' }, two)
    expect(act(s, { type: 'stores/caravan', kingdom: 'aldenmark', with: five[0]! }, two).away).toHaveLength(1)
    expect(act(s, { type: 'stores/steward', castle: 'party/1', her: null }, two).stewards).toEqual({ 'party/2': five[1] })
  })
  test('only Gather and the kingdom’s own deeds move things: Life’s open, add, send and spend are refused', () => {
    const s = start(two)
    const generic: Parameters<typeof kingdom.apply>[1][] = [{ type: 'stores/open', source: 'mine-aldenmark' }, { type: 'stores/add', amounts: { materials: 8 } }, { type: 'stores/send', run: 'caravan-aldenmark', who: [five[0]!] }, { type: 'stores/spend', amounts: { rations: 1 } }]
    for (const c of generic) expect(() => act(s, c, two)).toThrow(/Crown’s table/)
  })
  test('a steward is one of that crowned castle’s own five', () => {
    const others = ['other-1', 'other-2', 'other-3', 'other-4', 'other-5']
    const w = worldOf({ 'party/1': { ...startTrip('party/1', others, 1, [], 'aldenmark'), beat: 'crowned' } })
    expect(() => act(start(w), { type: 'stores/steward', castle: 'party/1', her: five[0]! }, w)).toThrow(/own five/)
    expect(act(start(w), { type: 'stores/steward', castle: 'party/1', her: others[0]! }, w).stewards).toEqual({ 'party/1': others[0] })
  })
  test('a caravan is back after six days, not five, with its own two rations and two materials, measured with the fields and mine empty', () => {
    const w = worldOf({ 'party/1': crowned(1, 'aldenmark') })
    let s = act(act(start(w), { type: 'stores/steward', castle: 'party/1', her: five[0]! }, w), { type: 'stores/caravan', kingdom: 'aldenmark', with: five[0]! }, w)
    const empty = (x: KingdomState): KingdomState => ({ ...x, open: Object.fromEntries(Object.keys(x.open).map((id) => [id, {}])) })
    s = days(s, 2, GATHER.caravan.days - 1, w)
    expect(() => act(empty(s), { type: 'stores/gather' }, w)).toThrow()
    s = empty(day(s, 1 + GATHER.caravan.days, w))
    const before = s.have, after = act(s, { type: 'stores/gather' }, w)
    expect([after.have.rations! - before.rations!, after.have.materials! - before.materials!]).toEqual([GATHER.caravan.rations, GATHER.caravan.materials])
    expect([GATHER.caravan.days, GATHER.caravan.rations, GATHER.caravan.materials]).toEqual([6, 2, 2])
  })
})

describe('a year', () => {
  const year = simulateYear
  test('with a road a week and every castle’s defence, the fields and the castles keep the five fed and the walls stocked, and the stores never sit full', () => {
    const r = year(1)
    expect(r.defended).toBeGreaterThan(10)
    expect(r.shortDefending).toBe(0)
    expect(r.hungry).toBeLessThanOrEqual(1)
    expect(r.short).toBeLessThanOrEqual(3)
    expect(r.atCap / r.weeks).toBeLessThan(0.25)
    expect(r.forged).toBeGreaterThan(0)
    expect(r.have.rations).toBeLessThanOrEqual(UPKEEP.cap.rations)
    expect(r.have.materials).toBeLessThanOrEqual(UPKEEP.cap.materials)
  })
  test('with three roads a week the gathering can’t keep up alone: the shop makes up the rest, and nothing ends', () => {
    const r = year(3)
    expect(r.hungry).toBeGreaterThan(0)
    expect(r.have.rations).toBeGreaterThanOrEqual(0)
  })
})

describe('a steward’s rest', () => {
  test('after three caravans she comes home for six days, and another of her five can take her place', () => {
    const w = worldOf({ 'party/1': crowned(1, 'aldenmark') }), her = five[0]!, other = five[1]!
    let s = act(start(w), { type: 'stores/steward', castle: 'party/1', her }, w)
    for (let trip = 0; trip < GATHER.steward.caravans; trip++) {
      s = act(s, { type: 'stores/caravan', kingdom: 'aldenmark', with: her }, w)
      s = days(s, 2, GATHER.caravan.days, w)
      s = act(s, { type: 'stores/gather' }, w)
    }
    expect(s.stewards).toEqual({})
    expect(s.resting).toEqual({ [her]: GATHER.steward.rest })
    expect(() => act(s, { type: 'stores/steward', castle: 'party/1', her }, w)).toThrow()
    s = act(s, { type: 'stores/steward', castle: 'party/1', her: other }, w)
    expect(s.stewards).toEqual({ 'party/1': other })
    s = days(s, 30, GATHER.steward.rest, w)
    expect(s.resting).toEqual({})
    expect(act(act(s, { type: 'stores/steward', castle: 'party/1', her: null }, w), { type: 'stores/steward', castle: 'party/1', her }, w).stewards).toEqual({ 'party/1': her })
  })
})
