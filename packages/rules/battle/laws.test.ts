// A castle's Law (docs/realm.md, "A castle's Law"): six kinds, each a rule in its castle's kingdom for every five that sets out after
// it, each counted once a kingdom, and the two a castle offers dealt so a kingdom's eight crownings are eight different choices.
import { createRules, type Save } from '@luismlorenzana/uma-engine'
import { describe, expect, test } from 'vitest'
import {
  CHARMS, LAW, LAW_KINDS, lawsInForce, lawsOffered, lessonPrice, peopleOf, PERSON_IDS, prepare, priceOf, realmOf, rpg, smithPrice, STAND_INS, startTown, startTrip, teacherPrice,
  townStep, tripOrder, tripStep, type LawKind, type RpgCommand, type RpgState, type Town, type Trip, type Way,
} from './index'

const five = STAND_INS.map((s) => s.id), by = (way: Way) => five.find((id) => STAND_INS.find((s) => s.id === id)!.way === way)!
const crownedIn = (n: number, kingdom: Parameters<typeof startTrip>[4], law: string, kind?: LawKind): Trip => ({ ...startTrip(`party/${n}`, five, n, [], kingdom), beat: 'crowned', law, ...(kind && { lawKind: kind }) })

describe('which Laws', () => {
  test('a castle offers two, from its seat, never one already law in the kingdom while there are two left', () => {
    expect(lawsOffered(1)).toEqual(['tolls', 'lunch'])
    expect(lawsOffered(2)).toEqual(['market', 'schooling'])
    expect(lawsOffered(3)).toEqual(['watch', 'levy'])
    expect(lawsOffered(4, ['tolls', 'lunch', 'market'])).toEqual(['schooling', 'watch'])
    expect(lawsOffered(8, ['tolls', 'lunch', 'market', 'schooling', 'watch'])).toEqual(['levy', 'market'])
    for (let seat = 1; seat <= 8; seat++) { const two = lawsOffered(seat); expect(new Set(two).size).toBe(2) }
  })
  test('the Laws in force in a kingdom are its crowned castles’, each kind once, and the definition’s own are read by their ids', () => {
    const trips = {
      'party/1': crownedIn(1, 'aldenmark', 'law/own-1'), 'party/2': crownedIn(2, 'aldenmark', 'law/9', 'market'),
      'party/11': crownedIn(11, 'aldenmark', 'law/4', 'market'), 'party/3': crownedIn(3, 'corvenna', 'law/1', 'levy'),
      'party/12': { ...startTrip('party/12', five, 3, [], 'aldenmark'), law: null },
    }
    expect(lawsInForce(trips, 'aldenmark').sort()).toEqual(['market', 'tolls'])
    expect(lawsInForce(trips, 'corvenna')).toEqual(['levy'])
    expect(lawsInForce(trips, 'sylvane')).toEqual([])
    const seat = realmOf(trips).kingdoms[0]!.seats[1]!
    expect(seat).toMatchObject({ is: 'crowned', law: 'law/9', kind: 'market' })
    expect(LAW_KINDS).toHaveLength(6)
  })
  test('the crowning keeps the kind of Law with its words', () => {
    const t = { ...startTrip('party/1', five, 1), beat: 'crowning' as const }
    expect(tripStep(t, { do: 'crown', law: 'law/2', kind: 'watch' })).toMatchObject({ beat: 'crowned', law: 'law/2', lawKind: 'watch' })
  })
})

describe('what each does on a later road in its kingdom', () => {
  test('no tolls: the toll gate waves the five through, with nothing fought, nothing paid and nothing in the box', () => {
    const t = startTrip('party/11', five, 4, [], 'aldenmark', undefined, ['tolls'])
    expect(t.road).toMatchObject({ won: ['toll'], waved: true, gold: 0 })
    expect(startTrip('party/11', five, 4).road.won).toEqual([])
  })
  test('lunch for all: everybody starts each fight below ground a tenth better, and the road’s first Packed Lunch is free', () => {
    const town: Town = startTown({ seed: 1, leader: five[0]!, party: five, gold: 50, pie: 'there', laws: ['lunch'] })
    expect(priceOf(town, 'packed-lunch')).toBe(0)
    const fed = townStep(town, { do: 'buy', good: 'packed-lunch' })
    expect(fed).toMatchObject({ gold: 50, fed: true })
    expect(priceOf(fed, 'packed-lunch')).toBeGreaterThan(0)
    const down = { ...startTrip('party/1', five, 1, [], 'aldenmark', undefined, ['lunch']), beat: 'dungeon' as const }
    const below = { town, cellar: { floor: 1, won: [], vitals: { [five[0]!]: { hp: 10, sp: 0 } }, tap: false, plug: 'in', chest: false, losses: {} } }
    const order = tripOrder({ ...down, below } as never, 'shift', 'face')!
    expect(order.fed).toBe(LAW.lunch)
    const her = prepare(order).heroines.find((h) => h.id === five[0])!
    expect(her.hp).toBe(10 + Math.round(LAW.lunch * her.maxHp))
  })
  test('an open market: the shop sells for a quarter less, and a struck bargain still wins where it’s lower', () => {
    const town = startTown({ seed: 1, leader: five[0]!, party: five, gold: 50, pie: 'there', laws: ['market'] })
    expect(smithPrice(town, 100)).toBe(100 * LAW.market)
    expect(smithPrice({ ...town, bargain: true }, 100)).toBe(50)
    expect(smithPrice({ ...town, laws: [] }, 100)).toBe(100)
  })
  test('the kind watch: Scandal never goes past two, so nobody stops falling for things', () => {
    for (const laws of [['watch'] as LawKind[], [] as LawKind[]]) {
      const town = { ...startTown({ seed: 1, leader: five[0]!, party: five, gold: 50, pie: 'there', laws }), scandal: 2 as const, known: [...PERSON_IDS] }
      // The first cheeky try that goes wrong.
      const blown = PERSON_IDS.flatMap((who) => five.flatMap((her) => Object.keys(peopleOf(town)[who].deals).map((way) => townStep(town, { do: 'try', who, her, way: way as Way, how: 'cheekily' }))))
        .find((t) => t.blown.length > 0)!
      expect(blown.scandal).toBe(laws.length ? LAW.watch : 3)
    }
  })
})

describe('in the save', () => {
  const life = { id: 'life', version: 1, start: () => null, apply: () => ({ state: null }), hear: (s: null) => s,
    bond: (_: null, heroine: string) => ({ heroine, tier: 'met' as const, bar: 0, lights: 0 as const, earned: { friend: false, trusted: false, dating: false, trueLove: false }, perks: { friend: false, trusted: false, dating: false, trueLove: false }, ties: [] }) }
  const rules = createRules('quest', [life, rpg]), slice = (s: Save) => s.state['rpg'] as RpgState, send = (s: Save, c: RpgCommand): Save => rules.send(s, c, 1)
  const begin = (trips: Record<string, Trip>, more: Partial<RpgState> = {}): Save => {
    const s = rules.begin({ owner: 'me', player: { name: 'Rook' } as never, packs: [], id: 'one', seed: 'seed', at: 0 } as never)
    return { ...s, state: { ...s.state, rpg: { ...slice(s), trips, ...more } } }
  }
  test('a five setting out takes its kingdom’s Laws in force with it, and the toll gate waves it through', () => {
    const s = send(begin({ 'party/1': crownedIn(1, 'aldenmark', 'law/own-1') }), { type: 'rpg/set-out', road: 'party/2', party: five, kingdom: 'aldenmark' })
    expect(slice(s).trips!['party/2']).toMatchObject({ laws: ['tolls'], road: { waved: true } })
    const elsewhere = send(begin({ 'party/1': crownedIn(1, 'aldenmark', 'law/own-1') }), { type: 'rpg/set-out', road: 'party/3', party: five, kingdom: 'corvenna' })
    expect(slice(elsewhere).trips!['party/3']!.laws).toBeUndefined()
  })
  test('free schooling: a skill costs a fifth less to learn on its roads, and a home’s teacher still wins where she’s cheaper', () => {
    const mage = by('mage'), skill = 'read-her-like-a-book' as never
    const road = { ...startTrip('party/2', five, 2, [], 'aldenmark', undefined, ['schooling']) }
    const full = lessonPrice(skill, 'mage', [])
    if (full === null) return
    const s = begin({ 'party/2': road }, { points: { [mage]: 1000 } })
    const after = send(s, { type: 'rpg/learn', her: mage, way: 'mage', skill, road: 'party/2' })
    expect(slice(after).points![mage]).toBe(1000 - Math.ceil(full * LAW.schooling))
    expect(Math.min(teacherPrice(full), Math.ceil(full * LAW.schooling))).toBe(teacherPrice(full))
    expect(CHARMS).toBeDefined()
  })
})

describe('the levy', () => {
  test('every siege in its kingdom starts with the gate sturdier, and the Crown has more Focus in the first round', async () => {
    const { roundOf, startSiege, SIEGE, siegeStep } = await import('./index')
    const levied = startSiege(five, 3, [], { levy: true }), plain = startSiege(five, 3, [])
    expect(levied.hold.gate).toBe(SIEGE.hold.gate + LAW.levy.gate)
    expect(roundOf(levied)!.focus).toBe(roundOf(plain)!.focus + LAW.levy.focus)
    // Only the first round, and the gate's most is sturdier too: the Healer mends it up to it.
    const next = siegeStep(levied, { do: 'hold' })
    if (!next.over) expect(roundOf(next)!.focus).toBeLessThanOrEqual(SIEGE.focus + 1)
    expect(siegeStep({ ...levied, over: 'lost' }, { do: 'again' })).toMatchObject({ sturdy: LAW.levy.gate, hold: { gate: SIEGE.hold.gate + LAW.levy.gate } })
  })
  test('a five whose kingdom has the levy brings it to its walls', () => {
    const at = { ...startTrip('party/2', five, 2, [], 'aldenmark', undefined, ['levy']), beat: 'gate' as const, castle: { won: ['bridge' as const], losses: {} } }
    expect(tripStep(at, { do: 'besiege' }).siege!.sturdy).toBe(LAW.levy.gate)
  })
})
