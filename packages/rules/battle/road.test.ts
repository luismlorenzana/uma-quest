import { describe, expect, test } from 'vitest'
import {
  actorOf, advise, canStand, encounterOf, fightOrder, FOCUS, foeIn, leadKind, looking, openingOf, otherKind, prepare, refusal, replay, roadStep, sees, SKILLS, STAND_INS, startRoad, step, TOLL_ROAD,
  type Fight, type FightId, type Heroine, type Move, type Point, type Road,
} from './index'

const ids = STAND_INS.map((s) => s.id)
type Player = (s: Fight, her: Heroine) => Move
const standing = (s: Fight) => s.foes.filter((f) => f.hp > 0)
/** What she'd hit this foe with: what's known, or one kind and then the other. */
const kindFor = (s: Fight, h: Heroine, id: string) => [leadKind(h), otherKind(h)].find((k) => foeIn(s, id)!.known.includes(k)) ?? (s.round % 2 ? leadKind(h) : otherKind(h))
const PLAYERS = {
  careful: (s) => advise(s)!,
  /** Each of them picks her own foe and stays with her. */
  apart: (s, h) => { const own = s.foes[s.heroines.indexOf(h) % s.foes.length]!, foe = own.hp > 0 ? own : standing(s)[0]!; return { do: 'attack', kind: kindFor(s, h, foe.id), target: foe.id, focus: 0 } },
  oneButton: (s, h) => ({ do: 'attack', kind: leadKind(h), target: standing(s)[0]!.id, focus: 0 }),
  /** Plays well, and never opens the Skills menu. */
  noSkills: (s, h) => { const m = advise(s)!; if (m.do !== 'skill') return m; const foe = [...standing(s)].sort((a, b) => b.broken - a.broken || a.shield - b.shield)[0]!; return { do: 'attack', kind: kindFor(s, h, foe.id), target: foe.id, focus: foe.broken ? Math.min(FOCUS.spend, h.focus) : 0 } },
} satisfies Record<string, Player>

function play(party: string[], encounter: string, seed: number, player: Player): Fight {
  let s = prepare({ party, bonds: [], encounter, seed })
  for (let n = 0; !s.over; n++) {
    if (n > 200) throw new Error('This fight never ends')
    const next = step(s, player(s, actorOf(s)!))
    if (next === s) throw new Error('The rules refused a bot')
    s = next
  }
  return s
}
function rate(encounter: string, size: 2 | 5, player: Player, n = 100) {
  const all = Array.from({ length: n }, (_, i) => { const a = ids[i % 5]!; return play(size === 2 ? [a, ids[(i + 1 + (Math.floor(i / 5) % 4)) % 5]!] : [a, ...ids.filter((x) => x !== a)], encounter, i + 1, player) })
  const won = all.filter((s) => s.over === 'won'), mean = (f: (s: Fight) => number) => won.reduce((t, s) => t + f(s), 0) / Math.max(1, won.length)
  return { won: won.length / n, rounds: mean((s) => s.round), health: mean((s) => s.heroines.reduce((t, h) => t + h.hp / h.maxHp, 0) / size) }
}

describe('the second fight: hit the same one, together', () => {
  test('two who team up win, and two who each pick their own foe lose', () => {
    expect(rate('road.two', 2, PLAYERS.careful).won).toBeGreaterThan(0.9)
    expect(rate('road.two', 2, PLAYERS.apart).won).toBeLessThan(0.15)
  })
  test('any two of them can Break either foe between them', () => {
    for (const a of ids) for (const b of ids) if (a !== b) {
      const s = prepare({ party: [a, b], bonds: [], encounter: 'road.two', seed: 1 })
      for (const foe of s.foes) for (const h of s.heroines) expect(foe.weak.filter((k) => k === h.arm || k === h.art).length).toBeGreaterThan(0)
    }
  })
})

describe('the third fight: skills and Guard', () => {
  test('skills make it quicker and safer, and one button never carries it', () => {
    const well = rate('road.five', 5, PLAYERS.careful), without = rate('road.five', 5, PLAYERS.noSkills)
    expect(well.won).toBeGreaterThan(0.88)
    expect(well.won - without.won).toBeGreaterThan(0.08)
    expect(without.rounds - well.rounds).toBeGreaterThan(1)
    expect(rate('road.five', 5, PLAYERS.oneButton, 60).won).toBeLessThan(0.1)
  })
  test('sneaking up and bringing the pie both help', () => {
    const plain = rate('road.five', 5, PLAYERS.careful), behind = rate('road.five+behind', 5, PLAYERS.careful), pie = rate('road.five+pie', 5, PLAYERS.careful)
    expect(behind.health).toBeGreaterThan(plain.health)
    expect(pie.won).toBeGreaterThanOrEqual(plain.won)
  })
  test('the sergeant says whose barrel it is a round ahead, and a Guard halves it', () => {
    const start = prepare({ party: ids, bonds: [], encounter: 'road.five', seed: 3 })
    const heave = foeIn(start, 'sergeant')!.intent
    expect(heave).toMatchObject({ move: 'heave' })
    const target = (heave as { target: string }).target
    let s = start
    while (!s.events.some((e) => e.kind === 'move' && e.intent.move === 'barrel') && !s.over) s = step(s, { do: 'guard' })
    expect(s.events.find((e) => e.kind === 'hurt' && e.by === 'sergeant')).toMatchObject({ id: target, guarded: true })
  })
  test('daring them all turns every blow on her, and she braces', () => {
    let s = prepare({ party: ids, bonds: [], encounter: 'road.five', seed: 4 })
    while (actorOf(s)!.id !== 'stand-in-warrior') s = step(s, { do: 'guard' })
    const after = step(s, { do: 'skill', skill: 'come-at-me', focus: 0 })
    expect(after.events).toContainEqual(expect.objectContaining({ kind: 'dares', id: 'stand-in-warrior' }))
    for (const e of after.events) if (e.kind === 'move' && 'target' in e.intent) expect(e.intent.target).toBe('stand-in-warrior')
  })
  test('a hand who has the pie misses two turns, or until she is Broken', () => {
    const s = prepare({ party: ids, bonds: [], encounter: 'road.five+pie', seed: 2 })
    expect(foeIn(s, 'hand-2')).toMatchObject({ eating: 2, intent: null })
    let t = s, eaten = 0
    for (let n = 0; n < 40 && t.round < 4 && !t.over; n++) { t = step(t, { do: 'guard' }); eaten += t.events.filter((e) => e.kind === 'skip' && e.why === 'eating').length }
    expect(eaten).toBeLessThanOrEqual(2)
    expect(eaten).toBeGreaterThan(0)
  })
  test('refuses a skill she lacks, cannot pay for, or aims at nobody', () => {
    let s = prepare({ party: ids, bonds: [], encounter: 'road.five', seed: 4 })
    while (actorOf(s)!.way !== 'mage') s = step(s, { do: 'guard' })
    expect(refusal(s, { do: 'skill', skill: 'mend', target: ids[0]!, focus: 0 })).toBe('not-hers')
    expect(refusal(s, { do: 'skill', skill: 'bolt', focus: 0 })).toBe('no-target')
    expect(refusal({ ...s, heroines: s.heroines.map((h) => ({ ...h, sp: SKILLS.wave.sp - 1 })) }, { do: 'skill', skill: 'wave', focus: 0 })).toBe('sp')
    expect(refusal(prepare({ party: ids.slice(0, 2), bonds: [], encounter: 'road.two', seed: 1 }), { do: 'guard' })).toBe('not-yet-taught')
  })
  test('five against four replays exactly', () => {
    const s = play(ids, 'road.five+behind+pie', 9, PLAYERS.careful)
    expect(replay(s.order, s.moves)).toEqual(s)
    expect(JSON.parse(JSON.stringify(s))).toEqual(s)
  })
  test('tags open a fight the way it began', () => {
    expect(encounterOf({ encounter: 'road.five+behind+pie' }).opening).toBe('behind')
    const by = (encounter: string) => { const s = prepare({ party: ids, bonds: [], encounter, seed: 6 }); return { first: s.turns.slice(0, 4).filter((id) => ids.includes(id)).length, shield: foeIn(s, 'hand-1')!.shield } }
    expect(by('road.five+behind')).toEqual({ first: 4, shield: 1 })
    expect(by('road.five+caught').first).toBe(0)
  })
})

describe('the road', () => {
  const road = (won: FightId[] = [], all = won.length > 0): Road => ({ ...startRoad('stand-in-mage', 5), won, ...(all && { party: ids }) })
  /** Everywhere she can get to on foot, on a half-metre grid. */
  function reach(r: Road, from: Point = TOLL_ROAD.start): Set<string> {
    const seen = new Set<string>(), queue: [number, number][] = [[Math.round(from.x * 2), Math.round(from.z * 2)]]
    while (queue.length) {
      const [i, j] = queue.pop()!, key = `${i},${j}`
      if (seen.has(key) || !canStand(r, { x: i / 2, z: j / 2 })) continue
      seen.add(key); queue.push([i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1])
    }
    return seen
  }
  const near = (seen: Set<string>, p: Point, r = 1.3) => [...seen].some((k) => { const [i, j] = k.split(',').map(Number); return Math.hypot(i! / 2 - p.x, j! / 2 - p.z) <= r })

  test('everything on it can be reached, in order', () => {
    const start = reach(road())
    expect(near(start, TOLL_ROAD.spots.pie)).toBe(true)
    expect(near(start, TOLL_ROAD.fights.hands)).toBe(true)
    expect(near(start, TOLL_ROAD.spots.fire)).toBe(false)
    expect(near(reach(road(['hands'], false)), TOLL_ROAD.fights.gate)).toBe(false)
    expect(near(reach(road(['hands'], false)), TOLL_ROAD.spots.fire)).toBe(true)
    const after = reach(road(['hands']))
    for (const p of [TOLL_ROAD.spots.chest, TOLL_ROAD.spots.fire, TOLL_ROAD.fights.gate]) expect(near(after, p)).toBe(true)
    expect(near(reach(road(['hands', 'gate'])), { x: TOLL_ROAD.end - 1, z: 0 })).toBe(true)
  })
  test('there is a way round behind the gate that nobody there can see', () => {
    const after = reach(road(['hands']))
    // All the way up behind them, and not from the front.
    expect(near(after, { x: 71.5, z: 0 }, 0.3)).toBe(true)
    expect(near(after, { x: 68.4, z: 0 }, 0.3)).toBe(false)
    for (const x of [62, 64, 66, 68, 70, 72, 74, 76]) expect(sees('gate', 0, { x, z: -5.6 })).toBe(false)
    expect(sees('gate', 0, { x: 72.5, z: 0 })).toBe(false)
    expect(sees('gate', 0, { x: 66, z: 0 })).toBe(true)
  })
  test('the two in the road look away long enough to be caught out', () => {
    expect([looking('hands', 0), looking('hands', 3.5), looking('hands', 6.1)]).toEqual([-1, 1, -1])
    expect([sees('hands', 0, { x: 26, z: 0 }), sees('hands', 4, { x: 26, z: 0 }), sees('hands', 0, { x: 20, z: 0 })]).toEqual([true, false, false])
  })
  test('how it opens depends on who saw whom', () => {
    const foe = { x: 10, z: 0 }
    expect(openingOf({ seen: false, foe, her: { x: 9, z: 0 }, facing: 1 })).toBe('behind')
    expect(openingOf({ seen: true, foe, her: { x: 9, z: 0 }, facing: 1 })).toBe('face')
    expect(openingOf({ seen: true, foe, her: { x: 9, z: 0 }, facing: -1 })).toBe('caught')
  })
  test('two set out, five leave the fire, and the pie goes to the gate', () => {
    let r = startRoad('stand-in-healer', 1)
    expect(r.party).toEqual(['stand-in-healer', 'stand-in-warrior'])
    expect(roadStep(r, { do: 'sit-down' })).toBe(r)
    r = roadStep(roadStep(r, { do: 'take-pie' }), { do: 'won', fight: 'hands' })
    expect(roadStep(r, { do: 'won', fight: 'gate' })).toBe(r)
    r = roadStep(roadStep(r, { do: 'sit-down' }), { do: 'open-chest' })
    expect([new Set(r.party).size, r.party[0], r.gold]).toEqual([5, 'stand-in-healer', 40])
    expect(roadStep(r, { do: 'open-chest' })).toBe(r)
    expect(fightOrder(r, 'gate', 'behind').encounter).toBe('road.five+behind+pie')
    expect(roadStep(r, { do: 'won', fight: 'gate' })).toMatchObject({ pie: 'eaten', gold: 65, won: ['hands', 'gate'] })
  })
  test('another try is another fight, and both can be asked for again', () => {
    const r = startRoad('stand-in-mage', 8), again = roadStep(r, { do: 'lost', fight: 'hands' })
    expect(fightOrder(r, 'hands', 'face')).toEqual(fightOrder(r, 'hands', 'face'))
    expect(fightOrder(again, 'hands', 'face').seed).not.toBe(fightOrder(r, 'hands', 'face').seed)
  })
})
