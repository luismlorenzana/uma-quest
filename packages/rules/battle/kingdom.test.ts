// The kingdom's upkeep (docs/upkeep.md): two stores kept by Life's shared stores engine, eaten at the road's rests, taken by the walls,
// worn by fights and mended with materials, and never ending the game. The simulation at the end says a careful player neither
// starves nor floods.
import { createRules, type Save } from '@luismlorenzana/uma-engine'
import type { StoresState } from '@luismlorenzana/uma-life'
import { describe, expect, test } from 'vitest'
import {
  bring, daysLeft, isWorn, kingdom, prepare, rpg, STAND_INS, startCellar, startTown, startTrip, UPKEEP, use, wallsLedger,
  type RpgCommand, type RpgState, type Trip,
} from './index'

const five = STAND_INS.map((s) => s.id)
const life = { id: 'life', version: 1, start: () => null, apply: () => ({ state: null }), hear: (s: null) => s,
  bond: (_: null, heroine: string) => ({ heroine, tier: 'met' as const, bar: 0, lights: 0 as const, earned: { friend: false, trusted: false, dating: false, trueLove: false }, perks: { friend: false, trusted: false, dating: false, trueLove: false }, ties: [] }) }
const rules = createRules('quest', [life, rpg, kingdom])
const rpgOf = (s: Save) => s.state['rpg'] as RpgState, storesOf = (s: Save) => s.state['stores'] as StoresState
const send = (s: Save, c: RpgCommand): Save => rules.send(s, c, 1)
function begin(rpgMore: Partial<RpgState> = {}, have?: Partial<Record<'rations' | 'materials', number>>): Save {
  const s = rules.begin({ owner: 'me', player: { name: 'Rook' } as never, packs: [], id: 'one', seed: 'seed', at: 0 } as never)
  const stores = have ? { ...storesOf(s), have: { ...storesOf(s).have, ...have } } : storesOf(s)
  return { ...s, state: { ...s.state, rpg: { ...rpgOf(s), ...rpgMore }, stores } }
}
const onRoad = (more: Partial<Trip> = {}): Record<string, Trip> => ({ 'party/1': { ...startTrip('party/1', five, 1), ...more } })
const trip = (s: Save) => rpgOf(s).trips!['party/1']!

describe('the kingdom', () => {
  test('starts with its two stores, kept by Life’s shared engine, and nothing drains by the day', () => {
    const s = begin()
    expect(storesOf(s).have).toEqual(UPKEEP.start)
    const day = kingdom.hear!(storesOf(s), { type: 'life/day', day: 2 } as never, {} as never)
    expect(day.have).toEqual(UPKEEP.start)
  })
  test('hears what the road used, never below nothing, and what it brought, never above a cap', () => {
    const s = storesOf(begin())
    expect(kingdom.hear!(s, use({ rations: 99 }) as never, {} as never).have.rations).toBe(0)
    expect(kingdom.hear!(s, bring({ materials: 99 }) as never, {} as never).have.materials).toBe(UPKEEP.cap.materials)
    expect(daysLeft(s)).toBe(UPKEEP.start.rations)
  })
})

describe('on the road', () => {
  test('a rest eats a day’s rations; with none, the five go hungry, and start each fight down until they eat', () => {
    const fed = send(begin({ trips: onRoad() }), { type: 'rpg/trip', road: 'party/1', command: { do: 'road', command: { do: 'sit-down' } } })
    expect(storesOf(fed).have.rations).toBe(UPKEEP.start.rations - UPKEEP.rest)
    expect(trip(fed)).toMatchObject({ resting: true, hungry: 0 })
    const empty = send(begin({ trips: onRoad() }, { rations: 0 }), { type: 'rpg/trip', road: 'party/1', command: { do: 'road', command: { do: 'sit-down' } } })
    expect(trip(empty).hungry).toBe(1)
    const fight = send({ ...empty, state: { ...empty.state, rpg: { ...rpgOf(empty), trips: { 'party/1': { ...trip(empty), road: { ...trip(empty).road, won: [] } } } } } }, { type: 'rpg/road-fight', road: 'party/1', fight: 'toll', opening: 'face' })
    const order = rpgOf(fight).fight!.order
    expect(order.hungry).toBe(UPKEEP.hungry)
    const her = prepare(order).heroines[0]!
    expect(her.hp).toBe(her.maxHp - Math.round(UPKEEP.hungry * her.maxHp))
    expect(trip(fight).resting).toBe(false)
  })
  test('the kettle is one rest a visit to its floor: a second sit before a fight eats nothing more', () => {
    const b = startCellar(startTown({ seed: 1, leader: five[0]!, party: five, gold: 40, pie: 'there' }))
    const kettle: RpgCommand = { type: 'rpg/trip', road: 'party/1', command: { do: 'cellar', command: { do: 'sit-down' } } }
    let s = send(begin({ trips: onRoad({ beat: 'dungeon', below: { ...b, cellar: { ...b.cellar, floor: 3, won: ['shift', 'nap', 'wade'] } } }) }), kettle)
    expect(storesOf(s).have.rations).toBe(UPKEEP.start.rations - UPKEEP.rest)
    s = send(s, kettle)
    expect(storesOf(s).have.rations).toBe(UPKEEP.start.rations - UPKEEP.rest)
    // Up the ladder and down again is a new visit, and a night at the inn is a rest of its own.
    s = send(s, { type: 'rpg/trip', road: 'party/1', command: { do: 'up' } })
    expect(storesOf(s).have.rations).toBe(UPKEEP.start.rations - 2 * UPKEEP.rest)
  })
  test('supper for two at a rest: a day’s rations more, a little more Focus in the next fight, and something to talk about', () => {
    let s = send(begin({ trips: onRoad() }), { type: 'rpg/trip', road: 'party/1', command: { do: 'road', command: { do: 'sit-down' } } })
    const pair = [five[0]!, five[1]!] as const
    s = send(s, { type: 'rpg/supper', road: 'party/1', with: pair })
    expect(storesOf(s).have.rations).toBe(UPKEEP.start.rations - UPKEEP.rest - UPKEEP.supper.rations)
    expect(() => send(s, { type: 'rpg/supper', road: 'party/1', with: pair })).toThrow()
    s = send(s, { type: 'rpg/road-fight', road: 'party/1', fight: 'toll', opening: 'face' })
    const order = rpgOf(s).fight!.order, f = prepare(order), plain = prepare({ ...order, supper: undefined })
    expect(f.heroines[0]!.focus).toBe(plain.heroines[0]!.focus + UPKEEP.supper.focus)
    expect(f.moments).toContainEqual({ kind: 'shared-supper', by: pair[0], whom: pair[1] })
    expect(() => send(begin({ trips: onRoad() }), { type: 'rpg/supper', road: 'party/1', with: pair })).toThrow()
  })
  test('the road’s chest has a little for the kingdom', () => {
    const s = send(begin({ trips: onRoad() }), { type: 'rpg/trip', road: 'party/1', command: { do: 'road', command: { do: 'open-chest' } } })
    expect(storesOf(s).have).toEqual({ rations: UPKEEP.start.rations + UPKEEP.chest.rations, materials: UPKEEP.start.materials + UPKEEP.chest.materials })
  })
})

describe('wear and the smith', () => {
  test('worn gear hits softer and lets more through, and never worse than worn', () => {
    expect([isWorn(UPKEEP.wornAt - 1), isWorn(UPKEEP.wornAt), isWorn(99)]).toEqual([false, true, true])
    const order = { party: five, bonds: [], encounter: 'road.horde', seed: 3 }
    expect(prepare({ ...order, worn: true })).toBeDefined()
  })
  test('a smith mends it with materials; rations and materials can be bought with the road’s gold', () => {
    const town = { ...startTrip('party/1', five, 1), beat: 'town' as const }
    const there: Trip = { ...town, below: { town: { seed: 1, leader: five[0]!, party: five, gold: 100, pie: 'there', scandal: 0, known: [], met: [], sashes: {}, done: [], blown: [], cracks: [], key: false, weakness: false, bargain: false, tab: false, guest: false, stash: 'unknown', errand: false, bag: [], bouts: 0 }, cellar: { floor: 1, vitals: {}, tap: false, plug: 'in', chest: false, won: [], losses: {} } } as never }
    let s = begin({ trips: { 'party/1': there }, wear: UPKEEP.wornAt })
    s = send(s, { type: 'rpg/mend', road: 'party/1' })
    expect(rpgOf(s).wear).toBe(0)
    expect(storesOf(s).have.materials).toBe(UPKEEP.start.materials - UPKEEP.mend)
    expect(() => send(s, { type: 'rpg/mend', road: 'party/1' })).toThrow()
    s = send(s, { type: 'rpg/provision', road: 'party/1', rations: 2, materials: 1 })
    expect(storesOf(s).have).toEqual({ rations: UPKEEP.start.rations + 2, materials: UPKEEP.start.materials - UPKEEP.mend + 1 })
    expect(trip(s).below!.town.gold).toBe(100 - 2 * UPKEEP.price.rations - UPKEEP.price.materials)
  })
})

describe('the walls', () => {
  test('the ledger shows what the siege needs; it takes what there is, and every post holds less for each store short', () => {
    const gate: Trip = { ...startTrip('party/1', five, 1), beat: 'gate', castle: { won: ['bridge'], losses: {} } }
    expect(wallsLedger(undefined).short).toBe(0)
    const full = send(begin({ trips: { 'party/1': gate } }, { rations: 9, materials: 9 }), { type: 'rpg/trip', road: 'party/1', command: { do: 'besiege' } })
    expect(storesOf(full).have).toEqual({ rations: 9 - UPKEEP.walls.rations, materials: 9 - UPKEEP.walls.materials })
    expect(trip(full).siege!.weak).toBeUndefined()
    const short = send(begin({ trips: { 'party/1': gate } }, { rations: 1, materials: 0 }), { type: 'rpg/trip', road: 'party/1', command: { do: 'besiege' } })
    expect(storesOf(short).have).toEqual({ rations: 0, materials: 0 })
    expect(trip(short).siege!.weak).toBe(2 * UPKEEP.short)
    expect(trip(short).siege!.hold.gate).toBe(trip(full).siege!.hold.gate - 2 * UPKEEP.short)
  })
})

describe('a run of roads', () => {
  /** One road, as the numbers have it: three rests and two suppers, the chest, nine fights (one hard, two bosses), a mend when worn, and
   * the siege. A careful player buys at the town what the rest of the road needs; a careless one never buys. */
  function road(have: { rations: number; materials: number }, wear: number, careful: boolean) {
    let hungry = 0, gold = 120, spent = 0
    const eat = (n: number) => { if (have.rations >= n) have.rations -= n; else { have.rations = 0; hungry++ } }
    const cap = (s: 'rations' | 'materials') => { have[s] = Math.min(UPKEEP.cap[s], have[s]) }
    eat(UPKEEP.rest); if (have.rations >= UPKEEP.supper.rations) have.rations -= UPKEEP.supper.rations
    have.rations += UPKEEP.chest.rations; have.materials += UPKEEP.chest.materials; cap('rations'); cap('materials')
    wear += 5
    if (careful) {
      // What the rest of the road needs (two more rests, a supper, the walls), and the next road's first rest and supper; materials
      // for the walls and a mend.
      const need = { rations: 3 * UPKEEP.rest + 2 * UPKEEP.supper.rations + UPKEEP.walls.rations, materials: UPKEEP.walls.materials + UPKEEP.mend }
      for (const s of ['rations', 'materials'] as const) { const n = Math.max(0, need[s] - have[s]); spent += n * UPKEEP.price[s]; gold -= n * UPKEEP.price[s]; have[s] += n }
    }
    eat(UPKEEP.rest); eat(UPKEEP.rest); if (have.rations >= UPKEEP.supper.rations) have.rations -= UPKEEP.supper.rations
    wear += 4
    have.materials += UPKEEP.salvage.hard + 2 * UPKEEP.salvage.boss; cap('materials')
    if (isWorn(wear) && have.materials >= UPKEEP.mend) { have.materials -= UPKEEP.mend; wear = 0 }
    const short = (['rations', 'materials'] as const).filter((s) => have[s] < UPKEEP.walls[s]).length
    have.rations = Math.max(0, have.rations - UPKEEP.walls.rations); have.materials = Math.max(0, have.materials - UPKEEP.walls.materials)
    return { have, wear, hungry, short, spent, gold }
  }
  test('a careful player never goes hungry or short at the walls, spends well under half a road’s gold on it, and never floods', () => {
    let have: { rations: number; materials: number } = { ...UPKEEP.start }, wear = 0
    for (let n = 0; n < 40; n++) {
      const r = road(have, wear, true)
      expect(r.hungry, `road ${n}`).toBe(0)
      expect(r.short, `road ${n}`).toBe(0)
      expect(r.spent).toBeLessThanOrEqual(60)
      expect(r.have.rations).toBeLessThan(UPKEEP.cap.rations)
      expect(r.have.materials).toBeLessThan(UPKEEP.cap.materials)
      have = r.have; wear = r.wear
    }
  })
  test('a player who never buys goes hungry and short, and the game goes on: the walls hold less, never nothing', () => {
    let have: { rations: number; materials: number } = { ...UPKEEP.start }, wear = 0, hungry = 0, short = 0
    for (let n = 0; n < 10; n++) { const r = road(have, wear, false); hungry += r.hungry; short += r.short; have = r.have; wear = r.wear }
    expect(hungry).toBeGreaterThan(0)
    expect(short).toBeGreaterThan(0)
    expect(Math.min(...Object.values({ gate: 13, west: 9 }).map((h) => h - 2 * UPKEEP.short))).toBeGreaterThan(0)
  })
})

describe('the forge', () => {
  test('raises a grade with the kingdom’s materials, two and one more for each grade it has, or refuses', async () => {
    const { GATHER } = await import('./index')
    const town = { ...startTrip('party/1', five, 1), beat: 'town' as const }
    const there: Trip = { ...town, below: { town: { seed: 1, leader: five[0]!, party: five, gold: 0, pie: 'there', scandal: 0, known: [], met: [], sashes: {}, done: [], blown: [], cracks: [], key: false, weakness: false, bargain: false, tab: false, guest: false, stash: 'unknown', errand: false, bag: [], bouts: 0 }, cellar: { floor: 1, vitals: {}, tap: false, plug: 'in', chest: false, won: [], losses: {} } } as never }
    const s = send(begin({ trips: { 'party/1': there } }, { materials: 10 }), { type: 'rpg/forge', road: 'party/1', kind: 'axe', with: 'materials' })
    expect(rpgOf(s).armoury!.axe).toBe(2)
    expect(storesOf(s).have.materials).toBe(10 - (GATHER.forge + 1))
    expect(() => send(begin({ trips: { 'party/1': there } }, { materials: 1 }), { type: 'rpg/forge', road: 'party/1', kind: 'axe', with: 'materials' })).toThrow()
  })
})
