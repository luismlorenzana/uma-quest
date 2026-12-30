// A road from start to finish (docs/road.md): out of town, through the town, down three floors, and round to the castle's gate.
import { createRules, type Save } from '@luismlorenzana/uma-engine'
import { describe, expect, test } from 'vitest'
import {
  actorOf, advise, adviseFocus, cracksOf, fightOf, goldOf, lieutenantOf, prepare, rpg, slotOf, STAND_INS, startTrip, step, tripOrder, tripRefusal, tripStep, tripWord, vitalsAfter,
  type Fight, type Kingdom, type PostId, type RpgCommand, type RpgState, type Trip, type TripCommand, type TripFight,
} from './index'

const five = STAND_INS.map((s) => s.id), [warrior, spellblade, , summoner, healer] = five as [string, string, string, string, string]
const play = (order: Parameters<typeof prepare>[0]): Fight => { let s = prepare(order); for (let n = 0; !s.over; n++) { if (n > 400) throw new Error('It never ends'); s = step(s, advise(s)!) } return s }
const go = (trip: Trip, ...commands: TripCommand[]): Trip => commands.reduce((t, c) => { const next = tripStep(t, c); if (next === t) throw new Error(`Refused: ${JSON.stringify(c)}, ${tripRefusal(t, c)}`); return next }, trip)
/** Plays it with care until it's won, trying again after a loss. */
function win(trip: Trip, fight: TripFight, opening: 'face' | 'behind' = 'face'): Trip {
  for (let tries = 0; tries < 6; tries++) {
    const s = play(tripOrder(trip, fight, opening)!)
    if (s.over === 'won') return go(trip, { do: 'won', fight, vitals: vitalsAfter(s) })
    trip = go(trip, { do: 'lost', fight })
  }
  throw new Error(`Stuck at ${fight}`)
}
const town = (c: Extract<TripCommand, { do: 'town' }>['command']): TripCommand => ({ do: 'town', command: c })
const cellar = (c: Extract<TripCommand, { do: 'cellar' }>['command']): TripCommand => ({ do: 'cellar', command: c })

describe('a whole road', () => {
  /** The way a careful player walks it, start to finish. */
  function walk(seed: number): Trip {
    let t = startTrip('party/1', five, seed)
    t = go(t, { do: 'road', command: { do: 'leave-pie' } })
    t = win(t, 'toll', 'behind')
    t = go(t, { do: 'road', command: { do: 'open-chest' } }, { do: 'road', command: { do: 'pay' } })
    t = win(t, 'cards')
    t = go(t, { do: 'road', command: { do: 'sit-down' } }, { do: 'arrive' })
    // Three cracks, each the proper way, and the key from the porter.
    t = go(t,
      town({ do: 'try', who: 'clerk', her: spellblade, way: 'spellblade', how: 'properly' }),
      town({ do: 'try', who: 'smith', her: warrior, way: 'warrior', how: 'properly' }),
      town({ do: 'try', who: 'mum', her: summoner, way: 'summoner', how: 'properly' }), town({ do: 'hand-over' }),
      town({ do: 'try', who: 'porter', her: healer, way: 'healer', how: 'properly' }),
      { do: 'down' }, cellar({ do: 'turn-tap' }))
    t = win(t, 'shift', 'behind')
    t = go(t, cellar({ do: 'patch-up' }), cellar({ do: 'go', floor: 2 }))
    t = win(t, 'wade')
    t = go(t, cellar({ do: 'go', floor: 3 }), cellar({ do: 'sit-down' }))
    t = win(t, 'eel')
    return go(t, { do: 'out' })
  }
  test('plays from the edge of town to the castle’s gate, with three cracks opened in town and the way in from below', () => {
    for (const seed of [1, 2, 3, 4, 5]) {
      const t = walk(seed)
      expect(t.beat).toBe('gate')
      expect(cracksOf(t)).toEqual(['clause', 'hammer', 'mum', 'below'])
      expect(goldOf(t)).toBeGreaterThan(0)
    }
  })
  test('the same walk always ends the same way, and the trip is plain data', () => {
    const t = walk(7)
    expect(walk(7)).toEqual(t)
    expect(JSON.parse(JSON.stringify(t))).toEqual(t)
  })
})

describe('the castle', () => {
  /** A careful defence, tried again until it holds. */
  function defend(t: Trip): Trip {
    t = go(t, { do: 'besiege' })
    for (let rounds = 0; t.siege!.over !== 'held'; rounds++) {
      if (rounds > 60) throw new Error('It never held')
      if (t.siege!.over === 'lost') { t = go(t, { do: 'siege', command: { do: 'again' } }); continue }
      for (const [post, n] of Object.entries(adviseFocus(t.siege!))) t = go(t, { do: 'siege', command: { do: 'focus', post: post as PostId, n: n ?? 0 } })
      t = go(t, { do: 'siege', command: { do: 'hold' } })
    }
    return t
  }
  const atTheGate = (seed: number): Trip => {
    let t = startTrip('party/1', five, seed)
    t = go(win(t, 'toll'), { do: 'road', command: { do: 'open-chest' } }, { do: 'road', command: { do: 'pay' } }, { do: 'arrive' },
      town({ do: 'try', who: 'clerk', her: spellblade, way: 'spellblade', how: 'properly' }), town({ do: 'try', who: 'porter', her: healer, way: 'healer', how: 'properly' }), { do: 'down' })
    t = go(win(t, 'shift'), cellar({ do: 'go', floor: 2 }))
    t = go(win(t, 'wade'), cellar({ do: 'go', floor: 3 }), cellar({ do: 'sit-down' }))
    return go(win(t, 'eel'), { do: 'out' })
  }
  test('the bridge bars the gate until she’s beaten, and her fight is changed by the cracks you opened', () => {
    const gate = atTheGate(2)
    expect(tripRefusal(gate, { do: 'besiege' })).toBe('in-the-way')
    // Clause four is the throne's crack: it gives away her weaknesses and strikes a clause.
    expect(tripOrder(gate, 'bridge', 'face')!.encounter).toBe('boss.bridge+known')
    expect(tripOrder(gate, 'lieutenant', 'face')).toBeNull()
    const lost = go(gate, { do: 'lost', fight: 'bridge' })
    expect(tripOrder(lost, 'bridge', 'face')!.seed).not.toBe(tripOrder(gate, 'bridge', 'face')!.seed)
    expect(tripRefusal(win(gate, 'bridge'), { do: 'besiege' })).toBeNull()
  })
  test('the castle’s power is the five’s Lieutenant’s, and it comes at the walls by its own hook', () => {
    const t = go(win(atTheGate(2), 'bridge'), { do: 'besiege' })
    expect(t.siege!.power).toBe(slotOf(lieutenantOf(t))!.power)
    expect(t.siege!.walls).toBeDefined()
    expect(!!t.siege!.lunch).toBe(!!t.below?.town.bag.includes('packed-lunch'))
  })
  test('the siege brings every crack you opened; holding it takes you to the throne, and the Lieutenant to the seal-stone', () => {
    const gate = win(atTheGate(2), 'bridge')
    expect(tripRefusal(gate, { do: 'to-the-stone' })).toBe('not-now')
    const held = defend(gate)
    // Clause four eases the throne.
    expect(held.siege!.cracks).toEqual(['throne', 'below'])
    const throne = go(held, { do: 'to-the-throne' })
    expect([throne.beat, throne.defence]).toEqual(['throne', 'held'])
    // The first five's own: the Horde's first Lieutenant, without a guard to send off, so only her weaknesses are given away.
    expect(tripOrder(throne, 'lieutenant', 'face')!.encounter).toBe('boss.arclight.outer.lieutenant-1+known+owed')
    expect(tripRefusal(throne, { do: 'to-the-stone' })).toBe('in-the-way')
    const stone = go(win(throne, 'lieutenant'), { do: 'to-the-stone' })
    expect(stone.beat).toBe('crowning')
    expect(tripRefusal(stone, { do: 'crown', law: '' })).toBe('not-now')
    expect(go(stone, { do: 'crown', law: 'law/3' })).toMatchObject({ beat: 'crowned', law: 'law/3' })
  })
  test('each five has its own Lieutenant: the pack’s, or one dealt by its number from its kingdom’s two powers', () => {
    const at = (id: string, kingdom: Kingdom = 'aldenmark', foe?: string) => lieutenantOf(startTrip(id, five, 1, [], kingdom, foe))
    expect([at('party/1'), at('party/2'), at('party/3'), at('party/12', 'sylvane')]).toEqual(['arclight.outer.lieutenant-1', 'arclight.inner.lieutenant-1', 'arclight.outer.lieutenant-2', 'virelai.inner.lieutenant-1'])
    expect(at('party/1', 'aldenmark', 'nacre.inner.lieutenant-3')).toBe('nacre.inner.lieutenant-3')
    // Anything but a Lieutenant's slot is somebody else's fight.
    expect(at('party/1', 'aldenmark', 'arclight.outer.queen')).toBe('arclight.outer.lieutenant-1')
  })
  test('a lost defence can be tried again, or let go while the story goes on, and the throne and the crowning still come', () => {
    let t = go(win(atTheGate(4), 'bridge'), { do: 'besiege' })
    while (!t.siege!.over) t = go(t, { do: 'siege', command: { do: 'hold' } })
    expect(t.siege!.over).toBe('lost')
    expect(go(t, { do: 'siege', command: { do: 'again' } }).siege).toMatchObject({ round: 1, over: null, tries: 1 })
    expect(go(t, { do: 'let-go' })).toMatchObject({ beat: 'throne', defence: 'let-go' })
  })
  test('the five’s bonds come to the walls as the shared contract lights them', () => {
    const perks = { friend: true, trusted: true, dating: true, trueLove: false }
    const world = { random: () => () => 0.5, bond: (heroine: string) => ({ heroine, tier: 'dating', bar: 60, lights: 3, earned: { ...perks, trueLove: true }, perks, ties: [] }) } as never
    const state: RpgState = { ...rpg.start(world), trips: { 'party/1': win(atTheGate(2), 'bridge') } }
    const { state: after } = rpg.apply(state, { type: 'rpg/trip', road: 'party/1', command: { do: 'besiege' } }, world)
    expect(after.trips!['party/1']!.siege!.perks).toEqual(Object.fromEntries(five.map((id) => [id, perks])))
  })
  test('to the rest of the game the siege is one fight: told once, when it ends, and paid as a boss', () => {
    const held = defend(win(atTheGate(2), 'bridge')), world = { random: () => () => 0.5, bond: () => undefined } as never
    const state: RpgState = { ...rpg.start(world), trips: { 'party/1': held } }
    const { state: after, events } = rpg.apply(state, { type: 'rpg/trip', road: 'party/1', command: { do: 'to-the-throne' } }, world)
    expect(events).toEqual([{ type: 'battle/done', report: { encounter: 'siege/party/1', won: true, fought: five, barSpent: Object.fromEntries(five.map((id) => [id, 4])), moments: held.siege!.moments ?? [] } }])
    // Who held the wall, and who kept the Crown, go to Life with it.
    expect(held.siege!.moments?.length).toBeGreaterThan(0)
    expect(after.won).toEqual(['siege/party/1'])
    // The throne and the seal-stone don't tell it again.
    const beaten: RpgState = { ...after, trips: { 'party/1': win(after.trips!['party/1']!, 'lieutenant') } }
    expect(rpg.apply(beaten, { type: 'rpg/trip', road: 'party/1', command: { do: 'to-the-stone' } }, world).events ?? []).toEqual([])
  })
})

describe('what bars the way', () => {
  const start = () => startTrip('party/1', five, 3)
  test('nobody gets into town past the toll gate or the talker', () => {
    const t = start()
    expect(tripRefusal(t, { do: 'arrive' })).toBe('in-the-way')
    expect(tripRefusal(win(t, 'toll'), { do: 'arrive' })).toBe('in-the-way')
    expect(tripRefusal(go(win(t, 'toll'), { do: 'road', command: { do: 'pay' } }), { do: 'arrive' })).toBeNull()
  })
  test('the hatch wants the key, the far door wants the brewer settled, and each beat takes only its own commands', () => {
    const inTown = go(win(start(), 'toll'), { do: 'road', command: { do: 'open-chest' } }, { do: 'road', command: { do: 'pay' } }, { do: 'arrive' })
    expect(tripRefusal(inTown, { do: 'down' })).toBe('no-key')
    expect(tripRefusal(inTown, { do: 'road', command: { do: 'open-chest' } })).toBe('not-now')
    expect(tripOrder(inTown, 'toll', 'face')).toBeNull()
    const below = go(inTown, town({ do: 'try', who: 'porter', her: healer, way: 'healer', how: 'properly' }), { do: 'down' })
    expect(tripRefusal(below, { do: 'out' })).toBe('not-now')
    expect(tripRefusal(below, town({ do: 'round' }))).toBe('not-now')
    // Up the ladder and back down: a night at the inn, and the cellar as you left it.
    const back = go(win(below, 'shift'), { do: 'up' }, { do: 'down' })
    expect(back.below!.cellar).toMatchObject({ floor: 1, won: ['shift'] })
  })
  test('the porter’s bout is fought by whoever steps up, and stepping down again is allowed', () => {
    const inTown = go(win(start(), 'toll'), { do: 'road', command: { do: 'pay' } }, { do: 'arrive' })
    expect(tripRefusal(inTown, { do: 'step-up', her: spellblade })).toBe('refused')
    const up = go(inTown, { do: 'step-up', her: warrior })
    expect(tripOrder(up, 'bout', 'face')).toMatchObject({ party: [warrior], encounter: 'town.bout' })
    expect(go(up, { do: 'step-up', her: null }).bout).toBeNull()
    expect(win(up, 'bout').below!.town).toMatchObject({ key: true, bouts: 1 })
  })
})

describe('the road in the save', () => {
  const heard: { type: string; report?: { encounter: string; barSpent: Record<string, number> } }[] = []
  const life = { id: 'life', version: 1, start: () => null, apply: () => ({ state: null }), hear: (s: null, e: never) => { heard.push(e); return s },
    bond: (_: null, heroine: string) => ({ heroine, tier: 'dating' as const, bar: 80, lights: 3 as const, earned: { friend: true, trusted: true, dating: true, trueLove: false }, perks: { friend: true, trusted: true, dating: true, trueLove: false }, ties: [] }) }
  const rules = createRules('quest', [life, rpg])
  const fresh = (): Save => rules.begin({ owner: 'me', player: { name: 'Rook' } as never, packs: [], id: 'one', seed: 'seed', at: 0 } as never)
  const slice = (s: Save) => s.state['rpg'] as RpgState
  const send = (s: Save, c: RpgCommand): Save => rules.send(s, c, 1)
  const trip = (s: Save) => slice(s).trips!['party/1']!
  const out = (s: Save): Save => send(s, { type: 'rpg/set-out', road: 'party/1', party: five })
  /** Plays the running fight with care to its end. */
  const through = (s: Save): Save => { for (let n = 0; n < 400; n++) { const f = fightOf(slice(s).fight!); if (f.over) return s; s = send(s, { type: 'rpg/move', move: advise(f)! }) } throw new Error('It never ended') }
  /** Loses the running fight by guarding every turn. */
  const lose = (s: Save): Save => { for (let n = 0; n < 400; n++) { const f = fightOf(slice(s).fight!); if (f.over) return s; s = send(s, { type: 'rpg/move', move: actorOf(f) ? { do: 'guard' } : advise(f)! }) } throw new Error('It never ended') }

  test('a road takes five, setting out twice carries on, and older saves simply have none', () => {
    expect(slice(fresh()).trips).toBeUndefined()
    expect(() => send(fresh(), { type: 'rpg/set-out', road: 'party/1', party: five.slice(0, 3) })).toThrow('A road takes five')
    const s = send(out(fresh()), { type: 'rpg/trip', road: 'party/1', command: { do: 'road', command: { do: 'leave-pie' } } })
    expect(trip(out(s))).toEqual(trip(s))
    expect(() => send(s, { type: 'rpg/trip', road: 'party/1', command: { do: 'arrive' } })).toThrow('in the way')
  })
  test('a fight on the road is its bonds’, is paid once under its own name, and the road hears it was won', () => {
    let s = send(out(fresh()), { type: 'rpg/road-fight', road: 'party/1', fight: 'toll', opening: 'behind' })
    const { order, word } = slice(s).fight!
    expect(word).toBe(tripWord(trip(s), 'toll'))
    expect(order.encounter).toBe('road.five+behind')
    expect(order.bonds.every((b) => b.perks.dating)).toBe(true)
    // Asking for it again goes back to the same one.
    expect(slice(send(s, { type: 'rpg/road-fight', road: 'party/1', fight: 'toll', opening: 'face' })).fight).toEqual(slice(s).fight)
    s = send(through(s), { type: 'rpg/done' })
    expect(trip(s).road.won).toEqual(['toll'])
    expect(slice(s).won).toEqual(['road/party/1/toll'])
    const told = heard.filter((e) => e.type === 'battle/done' && e.report?.encounter === 'road/party/1/toll')
    expect(told).toHaveLength(1)
    expect(Object.values(told[0]!.report!.barSpent).every((n) => n === 1)).toBe(true)
  })
  test('in the dungeon how everybody is carries over, and a lost fight starts again with everybody well', () => {
    let s = out(fresh())
    const command = (c: TripCommand) => { s = send(s, { type: 'rpg/trip', road: 'party/1', command: c }) }
    const fight = (f: TripFight) => { s = send(s, { type: 'rpg/road-fight', road: 'party/1', fight: f, opening: 'face' }) }
    fight('toll'); s = send(through(s), { type: 'rpg/done' })
    command({ do: 'road', command: { do: 'open-chest' } }); command({ do: 'road', command: { do: 'pay' } }); command({ do: 'arrive' })
    command(town({ do: 'try', who: 'porter', her: healer, way: 'healer', how: 'properly' })); command({ do: 'down' })
    fight('shift'); s = send(through(s), { type: 'rpg/done' })
    const after = trip(s).below!.cellar.vitals, wade = (): void => { command(cellar({ do: 'go', floor: 2 })); fight('wade') }
    expect(Object.values(after).some((v) => v.hp < prepare({ party: five, bonds: [], encounter: 'cellar.wade', seed: 1 }).heroines[0]!.maxHp)).toBe(true)
    wade()
    expect(slice(s).fight!.order.vitals).toEqual(after)
    s = lose(s)
    s = send(s, { type: 'rpg/again' })
    expect(slice(s).fight!.order.vitals).toBeUndefined()
    expect(slice(s).fight!.order.paid).toBe(true)
    expect(trip(s).below!.cellar.losses).toEqual({ wade: 1 })
  })
  test('walking away from the porter’s bout steps her down again', () => {
    let s = out(fresh())
    const command = (c: TripCommand) => { s = send(s, { type: 'rpg/trip', road: 'party/1', command: c }) }
    s = send(s, { type: 'rpg/road-fight', road: 'party/1', fight: 'toll', opening: 'face' }); s = send(through(s), { type: 'rpg/done' })
    command({ do: 'road', command: { do: 'open-chest' } }); command({ do: 'road', command: { do: 'pay' } }); command({ do: 'arrive' }); command({ do: 'step-up', her: warrior })
    s = send(s, { type: 'rpg/road-fight', road: 'party/1', fight: 'bout', opening: 'face' })
    expect(slice(s).fight!.order.party).toEqual([warrior])
    s = send(s, { type: 'rpg/leave' })
    expect([slice(s).fight, trip(s).bout]).toEqual([null, null])
  })
})
