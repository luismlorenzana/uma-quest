// A road for each kingdom (docs/road.md): every road walks from its first screen to its castle's crowning, with its own powers, its
// own town's cracks and its own dungeon trick, and between them the five roads field all ten powers.
import { describe, expect, test } from 'vitest'
import {
  adviseFocus, advise, cracksIn, cracksOf, KINGDOMS, peopleOf, PERSON_IDS, prepare, ROADS, roadEncounter, sheetOf, STAND_INS, startTown, startTrip, step, TOWNS, tripOrder, tripRefusal, tripStep, vitalsAfter,
  type Fight, type HeroineId, type Kingdom, type PostId, type Trip, type TripCommand, type TripFight, type Way,
} from './index'

const five = STAND_INS.map((s) => s.id), by = (way: Way): HeroineId => five.find((id) => sheetOf(id).way === way)!
/** Played with care, as somebody who's been taught everything. */
const play = (order: Parameters<typeof prepare>[0]): Fight => { let s = prepare(order); for (let n = 0; !s.over; n++) { if (n > 500) throw new Error('It never ends'); s = step(s, advise(s)!) } return s }
const go = (trip: Trip, ...commands: TripCommand[]): Trip => commands.reduce((t, c) => { const next = tripStep(t, c); if (next === t) throw new Error(`${t.road.kingdom}: refused ${JSON.stringify(c)} (${tripRefusal(t, c)})`); return next }, trip)
function win(trip: Trip, fight: TripFight): Trip {
  for (let tries = 0; tries < 8; tries++) {
    const s = play(tripOrder(trip, fight, 'face')!)
    if (s.over === 'won') return go(trip, { do: 'won', fight, vitals: vitalsAfter(s) })
    trip = go(trip, { do: 'lost', fight })
  }
  throw new Error(`${trip.road.kingdom}: stuck at ${fight}`)
}
const town = (c: Extract<TripCommand, { do: 'town' }>['command']): TripCommand => ({ do: 'town', command: c })
const cellar = (c: Extract<TripCommand, { do: 'cellar' }>['command']): TripCommand => ({ do: 'cellar', command: c })

/** A careful walk from the first screen to the crowning, opening every crack the town has the proper way. */
function walk(kingdom: Kingdom, seed: number): Trip {
  let t = startTrip(`party/${kingdom}`, five, seed, [], kingdom)
  t = go(win(t, 'toll'), { do: 'road', command: { do: 'open-chest' } })
  t = go(win(win(t, 'talker'), 'cards'), { do: 'road', command: { do: 'sit-down' } }, { do: 'arrive' })
  // Every crack, properly; the pie lady's favour and the guard's pie when it's hers.
  const people = peopleOf(t.below!.town)
  for (const who of PERSON_IDS) for (const [way, deal] of Object.entries(people[who].deals)) {
    if (deal!.prize.kind !== 'crack') continue
    t = go(t, town({ do: 'try', who, her: by(way as Way), way: way as Way, how: 'properly' }))
    if (deal!.properly === 'favour') t = go(t, town({ do: 'hand-over' }))
  }
  t = go(t, town({ do: 'try', who: 'porter', her: by('healer'), way: 'healer', how: 'properly' }), { do: 'down' }, cellar({ do: 'turn-tap' }))
  t = go(win(t, 'shift'), cellar({ do: 'patch-up' }), cellar({ do: 'go', floor: 2 }))
  t = go(win(t, 'wade'), cellar({ do: 'go', floor: 3 }), cellar({ do: 'sit-down' }))
  // The bridge at the gate, with the cracks changing her, before the siege.
  t = go(win(go(win(t, 'eel'), { do: 'out' }), 'bridge'), { do: 'besiege' })
  for (let rounds = 0; t.siege!.over !== 'held'; rounds++) {
    if (rounds > 60) throw new Error(`${kingdom}: the siege never held`)
    if (t.siege!.over === 'lost') { t = go(t, { do: 'siege', command: { do: 'again' } }); continue }
    for (const [post, n] of Object.entries(adviseFocus(t.siege!))) t = go(t, { do: 'siege', command: { do: 'focus', post: post as PostId, n: n ?? 0 } })
    t = go(t, { do: 'siege', command: { do: 'hold' } })
  }
  // Then the throne room and the five's Lieutenant, and the seal-stone.
  return go(win(go(t, { do: 'to-the-throne' }), 'lieutenant'), { do: 'to-the-stone' }, { do: 'crown', law: 'law/1' })
}

describe('a road for each kingdom', () => {
  test.each(KINGDOMS)('%s’s road walks from its first screen to its castle’s crowning, with its own three cracks and the way in from below', (kingdom) => {
    for (const seed of [1, 2]) {
      const t = walk(kingdom, seed)
      expect(t.beat).toBe('crowned')
      expect(cracksOf(t)).toEqual([...cracksIn(kingdom), 'below'])
      expect(t.siege!.cracks).toEqual(['throne', 'gate', 'yard', 'below'])
    }
  })
  test('between them the five roads field all ten powers, each kingdom its own two', () => {
    const fielded = KINGDOMS.flatMap((kingdom) => (['talker', 'cards'] as const).map((f) => roadEncounter({ kingdom }, f)))
    expect(new Set(fielded).size).toBe(10)
    for (const k of KINGDOMS) expect([roadEncounter({ kingdom: k }, 'talker'), roadEncounter({ kingdom: k }, 'cards')]).toEqual([`road.${ROADS[k].outer}`, `road.${ROADS[k].inner}`])
  })
  test('every town has the same eight people arranged its own way: cracks of its own, held by different people, and its own tastes', () => {
    const holders = KINGDOMS.map((k) => PERSON_IDS.filter((id) => Object.values(TOWNS[k][id].deals).some((d) => d!.prize.kind === 'crack')).map((id) => `${id}:${Object.values(TOWNS[k][id].deals).find((d) => d!.prize.kind === 'crack')!.prize.kind === 'crack' && (Object.values(TOWNS[k][id].deals).find((d) => d!.prize.kind === 'crack')!.prize as { crack: string }).crack}`).join())
    expect(new Set(holders).size).toBe(KINGDOMS.length)
    expect(new Set(KINGDOMS.flatMap(cracksIn)).size).toBe(15)
    expect(new Set(KINGDOMS.map((k) => TOWNS[k].porter.likes)).size).toBeGreaterThan(3)
    for (const k of KINGDOMS) for (const id of PERSON_IDS) expect(TOWNS[k][id].likes).not.toBe(TOWNS[k][id].ick)
  })
})

describe('each dungeon’s trick', () => {
  const order = (encounter: string) => ({ party: five, bonds: [], encounter, seed: 5 })
  test('puts its own condition on whoever stands in it: wet, tipsy, too hot for armour, hidden in the dark, or asleep', () => {
    const fight = prepare(order('cellar.shift+wet')), all = (encounter: string) => prepare(order(encounter)).events
    expect(fight.foes.every((f) => f.soaked), 'wet').toBe(true)
    expect(all('cellar.shift+rum').some((e) => e.kind === 'trouble' && e.is === 'tipsy'), 'rum').toBe(true)
    expect(all('cellar.wade+hot-all').filter((e) => e.kind === 'trouble' && e.is === 'unbuckled').length, 'heat').toBeGreaterThan(3)
    expect(prepare(order('cellar.shift+dark')).foes.every((f) => f.hidden), 'dark').toBe(true)
    expect(prepare(order('cellar.shift+drowsy')).foes.every((f) => f.is.dozing), 'spores').toBe(true)
    // Yours lose the first round to it, and only the first.
    const asleep = all('cellar.wade+drowsy-all').filter((e) => e.kind === 'skip' && e.why === 'dozing' && five.includes(e.id))
    expect(asleep.length, 'spores, everybody').toBe(5)
  })
  test('the first floor’s switch helps, and in the dark it’s the lamps', () => {
    const at = (kingdom: Kingdom, tap: boolean) => {
      const t: Trip = { ...startTrip('p', five, 3, [], kingdom), beat: 'dungeon', below: { town: startTown({ seed: 3, kingdom, leader: five[0]!, party: five, gold: 0, pie: 'there' }), cellar: { floor: 1, vitals: {}, tap, plug: 'in', chest: false, won: [], losses: {}, rested: false } } }
      return tripOrder(t, 'shift', 'face')!.encounter
    }
    expect([at('aldenmark', true), at('corvenna', true), at('sunreach', true), at('sylvane', true)]).toEqual(['cellar.shift+wet', 'cellar.shift+rum', 'cellar.shift+hot', 'cellar.shift+drowsy'])
    expect([at('northmarch', false), at('northmarch', true)]).toEqual(['cellar.shift+dark', 'cellar.shift'])
  })
})
