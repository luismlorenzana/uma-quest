// What a crowned castle gives (docs/rpg/definition.md, "A crowned castle gives"; QR19, QR20): the party crown, once a road; the
// road's guests, in its fights and on its walls; and a home with an inn, a teacher and a shop.
import { createRules, type Save } from '@luismlorenzana/uma-engine'
import { describe, expect, test } from 'vitest'
import {
  advise, castleOrder, CHARMS, fightOf, HOME, LAW, lessonPrice, outfit, prepare, refusal, rpg, skillsOf, smithPrice, STAND_INS, startCellar, startTown, startTrip, teacherPrice,
  type RpgCommand, type RpgState, type Trip, type Way,
} from './index'

const five = STAND_INS.map((s) => s.id), by = (way: Way) => five.find((id) => STAND_INS.find((s) => s.id === id)!.way === way)!
const life = { id: 'life', version: 1, start: () => null, apply: () => ({ state: null }), hear: (s: null) => s,
  bond: (_: null, heroine: string) => ({ heroine, tier: 'met' as const, bar: 0, lights: 0 as const, earned: { friend: false, trusted: false, dating: false, trueLove: false }, perks: { friend: false, trusted: false, dating: false, trueLove: false }, ties: [] }) }
const rules = createRules('quest', [life, rpg])
const slice = (s: Save) => s.state['rpg'] as RpgState
const send = (s: Save, c: RpgCommand): Save => rules.send(s, c, 1)
/** A save with the first five's castle crowned, the power on its way back, and a town with some gold left. */
function crowned(more: Partial<RpgState> = {}): Save {
  const s = rules.begin({ owner: 'me', player: { name: 'Rook' } as never, packs: [], id: 'one', seed: 'seed', at: 0 } as never)
  const start = startTrip('party/1', five, 9), town = { ...startTown({ seed: 9, leader: five[0]!, party: five, gold: 200, pie: 'there' }), guest: true }
  const trip: Trip = { ...start, beat: 'crowned', law: 'law/1', below: { town, cellar: { floor: 3, won: ['shift', 'wade', 'eel'], vitals: {}, tap: true, plug: 'left', chest: true, losses: {} } } as never, castle: { won: ['bridge', 'lieutenant'], losses: {} }, attack: { now: 'coming', losses: {} } }
  return { ...s, state: { ...s.state, rpg: { ...slice(s), trips: { 'party/1': trip }, ...more } } }
}
/** Plays it out, carefully, and tells it. */
function finish(s: Save, first?: RpgCommand['type'] extends never ? never : { do: 'party-crown' }): Save {
  if (first) s = send(s, { type: 'rpg/move', move: first })
  for (let n = 0; n < 900 && !fightOf(slice(s).fight!).over; n++) s = send(s, { type: 'rpg/move', move: advise(fightOf(slice(s).fight!))! })
  return send(s, { type: 'rpg/done' })
}

describe('the party crown', () => {
  test('a crowned five has it, once a road: used, it’s gone for the rest of that road', () => {
    let s = send(crowned(), { type: 'rpg/road-fight', road: 'party/1', fight: 'defend', opening: 'face' })
    expect(slice(s).fight!.order.partyCrown).toBe(true)
    // Somebody who isn't in the five never has it.
    expect(prepare({ party: five.slice(0, 1), bonds: [], encounter: 'road.horde', seed: 1 }).partyCrown).toBe(false)
    s = finish(s, { do: 'party-crown' })
    expect(slice(s).trips!['party/1']!.crownUsed).toBe(true)
    s = send(s, { type: 'rpg/begin', word: 'story/1/fight', encounter: 'road.horde', party: five })
    expect(slice(s).fight!.order.partyCrown).toBeUndefined()
  })
  test('a five that hasn’t used it keeps it', () => {
    let s = send(crowned(), { type: 'rpg/road-fight', road: 'party/1', fight: 'defend', opening: 'face' })
    s = finish(s)
    expect(slice(s).trips!['party/1']!.crownUsed).toBeUndefined()
    expect(send(s, { type: 'rpg/begin', word: 'story/1/fight', encounter: 'road.horde', party: five }).state['rpg'] as RpgState).toMatchObject({ fight: { order: { partyCrown: true } } })
  })
})

describe('the road’s guests', () => {
  test('whoever the five invite in town is counted in every fight after, and plays: she helps, and a skill hits once for each', () => {
    const town = { ...startTown({ seed: 2, leader: five[0]!, party: five, gold: 0, pie: 'there' }), guest: true }
    expect(outfit(town)).toMatchObject({ guest: true, invited: 1 })
    expect(outfit({ ...town, guest: false }).invited).toBeUndefined()
    const trip: Trip = { ...startTrip('party/1', five, 2), beat: 'gate', below: startCellar(town) }
    expect(castleOrder(trip, 'bridge', 'face')).toMatchObject({ guest: true, invited: 1 })
    // The Whole Tavern needs somebody invited, and hits once for each.
    const summoner = by('summoner'), tavern = { do: 'skill', skill: 'the-whole-tavern', target: 'hand-1', focus: 0 } as const
    const fight = (invited: number) => { const s = prepare({ party: five, bonds: [], encounter: 'yard.three', seed: 4, guest: true, invited, learned: { [summoner]: skillsOf('summoner') } }); return { ...s, turns: [summoner, ...s.turns.filter((x) => x !== summoner)], turn: 0, heroines: s.heroines.map((h) => ({ ...h, ready: h.id === summoner, sp: h.maxSp })) } }
    expect(refusal(fight(0), tavern)).toBe('nobody-with-you')
    expect(refusal(fight(1), tavern)).toBeNull()
  })
})

describe('a crowned castle’s home', () => {
  test('its teacher teaches for a quarter less', () => {
    const mage = by('mage'), s = crowned({ points: { [mage]: 500 } }), skill = skillsOf('mage').find((k) => lessonPrice(k, 'mage', []) !== null)!
    const full = lessonPrice(skill, 'mage', [])!, there = send(s, { type: 'rpg/learn', her: mage, way: 'mage', skill, at: 'party/1' }), anywhere = send(s, { type: 'rpg/learn', her: mage, way: 'mage', skill })
    expect([slice(there).points![mage], slice(anywhere).points![mage]]).toEqual([500 - teacherPrice(full), 500 - full])
    expect(teacherPrice(40)).toBe(Math.ceil(40 * HOME.teacher))
  })
  test('its shop has the kingdom’s best charms, for half', () => {
    const s = send(crowned(), { type: 'rpg/buy-charm', road: 'party/1', charm: 'spare-plaster' })
    expect(slice(s).owned).toEqual({ 'spare-plaster': 1 })
    expect(slice(s).trips!['party/1']!.below!.town.gold).toBe(200 - Math.round(CHARMS['spare-plaster'].price * HOME.shop))
  })
  test('with the Open market, a home’s half price for charms still wins where it’s lower', () => {
    const market = crowned(), trip = slice(market).trips!['party/1']!, town = { ...trip.below!.town, laws: ['market' as const] }
    const s = send({ ...market, state: { ...market.state, rpg: { ...slice(market), trips: { 'party/1': { ...trip, below: { ...trip.below!, town } } } } } }, { type: 'rpg/buy-charm', road: 'party/1', charm: 'spare-plaster' })
    const half = Math.round(CHARMS['spare-plaster'].price * HOME.shop), quarter = smithPrice(town, CHARMS['spare-plaster'].price)
    expect(half).toBeLessThan(quarter)
    expect(slice(s).trips!['party/1']!.below!.town.gold).toBe(200 - half)
    // In a town that isn't a crowned castle's home, the market's quarter off is what there is.
    const away = send({ ...market, state: { ...market.state, rpg: { ...slice(market), trips: { 'party/1': { ...trip, beat: 'town', below: { ...trip.below!, town } } } } } }, { type: 'rpg/buy-charm', road: 'party/1', charm: 'spare-plaster' })
    expect(slice(away).trips!['party/1']!.below!.town.gold).toBe(200 - quarter)
  })
  test('with Free schooling, a home’s teacher still wins where she’s cheaper', () => {
    const mage = by('mage'), skill = skillsOf('mage').find((k) => lessonPrice(k, 'mage', []) !== null)!, full = lessonPrice(skill, 'mage', [])!
    const schooled: Trip = { ...startTrip('party/2', five, 2), laws: ['schooling'] }
    const s = crowned({ points: { [mage]: 500 } }), withRoad = { ...s, state: { ...s.state, rpg: { ...slice(s), trips: { ...slice(s).trips, 'party/2': schooled } } } }
    const both = send(withRoad, { type: 'rpg/learn', her: mage, way: 'mage', skill, at: 'party/1', road: 'party/2' }), road = send(withRoad, { type: 'rpg/learn', her: mage, way: 'mage', skill, road: 'party/2' })
    expect(teacherPrice(full)).toBeLessThanOrEqual(Math.ceil(full * LAW.schooling))
    expect([slice(both).points![mage], slice(road).points![mage]]).toEqual([500 - teacherPrice(full), 500 - Math.ceil(full * LAW.schooling)])
  })
})

