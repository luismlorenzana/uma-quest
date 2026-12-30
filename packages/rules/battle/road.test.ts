import { describe, expect, test } from 'vitest'
import {
  actorOf, advise, encounterOf, FOCUS, foeIn, leadKind, openingOf, otherKind, prepare, refusal, replay, roadClear, roadOrder, roadRefusal, roadStep, SKILLS, STAND_INS, startRoad, step,
  talkerComesOff, talkerOdds, THE_ROAD, wayOnFrom, type Fight, type Heroine, type Move, type Road, type Sheet,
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
  const road = (more: Partial<Road> = {}): Road => ({ ...startRoad(ids, 5), ...more })
  /** One sheet for each of the five, all of them this Manner. */
  const all = (manner: Sheet['manner']): Sheet[] => STAND_INS.map((s) => ({ ...s, manner }))

  test('three screens, four groups you can see, and two of them in the way', () => {
    const foes = Object.values(THE_ROAD.foes)
    expect(foes.map((f) => f.screen).sort()).toEqual([1, 2, 2])
    expect(foes.filter((f) => f.inTheWay)).toHaveLength(2)
    for (const f of foes) expect(() => encounterOf({ encounter: f.encounter })).not.toThrow()
  })
  test('the toll gate and the talker bar the way, and the card game can be left alone', () => {
    let r = road()
    expect([wayOnFrom(r, 1), wayOnFrom(r, 2), wayOnFrom(r, 3), roadClear(r)]).toEqual([false, false, true, false])
    r = roadStep(r, { do: 'won', fight: 'toll' })
    expect(wayOnFrom(r, 1)).toBe(true)
    r = roadStep(roadStep(r, { do: 'open-chest' }), { do: 'pay' })
    expect([r.talker, r.gold, roadClear(r)]).toEqual(['paid', 25 + 40 - 20, true])
    expect(r.won).not.toContain('cards')
  })
  test('the talker can be paid, charmed or fought, and a charm gone wrong makes her cross', () => {
    expect(roadRefusal(road(), { do: 'pay' })).toBe('gold')
    const bold = road({ sheets: all('bold') }), dry = road({ sheets: all('deadpan') }), plain = road({ sheets: all('sweet') })
    expect([talkerOdds(bold, ids[0]!), talkerOdds(plain, ids[0]!), talkerOdds(dry, ids[0]!)]).toEqual([85, 50, 25])
    const seeds = Array.from({ length: 400 }, (_, i) => i + 1), rate = (sheets: Sheet[]) => seeds.filter((seed) => talkerComesOff(road({ seed, sheets }), ids[0]!)).length / seeds.length
    expect(rate(all('bold'))).toBeGreaterThan(0.78)
    expect(rate(all('deadpan'))).toBeLessThan(0.32)
    const works = seeds.map((seed) => road({ seed, sheets: all('sweet') })).find((r) => talkerComesOff(r, ids[0]!))!, fails = seeds.map((seed) => road({ seed, sheets: all('sweet') })).find((r) => !talkerComesOff(r, ids[0]!))!
    expect(roadStep(works, { do: 'flirt', her: ids[0]! }).talker).toBe('charmed')
    const cross = roadStep(fails, { do: 'flirt', her: ids[0]! })
    expect(cross.talker).toBe('cross')
    expect(roadClear(roadStep(cross, { do: 'won', fight: 'toll' }))).toBe(false)
    expect(roadOrder(cross, 'talker', 'behind').encounter).toBe('road.horde+caught')
    expect(roadStep(cross, { do: 'won', fight: 'talker' })).toMatchObject({ talker: 'beaten', gold: 15 })
    expect(roadStep(cross, { do: 'flirt', her: ids[1]! })).toBe(cross)
  })
  test('the pie goes to the toll gate, and somebody eats it', () => {
    const r = roadStep(road(), { do: 'take-pie' })
    expect(roadStep(r, { do: 'leave-pie' })).toBe(r)
    expect(roadOrder(r, 'toll', 'behind').encounter).toBe('road.five+behind+pie')
    expect(roadOrder(roadStep(road(), { do: 'leave-pie' }), 'toll', 'face').encounter).toBe('road.five')
    expect(roadStep(r, { do: 'won', fight: 'toll' })).toMatchObject({ pie: 'eaten', gold: 25 })
  })
  test('how a fight opens depends on which way she faces, and whoever’s asleep never sees you', () => {
    const foe = { x: 10, z: 4 }
    expect(openingOf({ foe, faces: 'left', her: { x: 11, z: 4 }, asleep: false })).toBe('behind')
    expect(openingOf({ foe, faces: 'left', her: { x: 9, z: 4 }, asleep: false })).toBe('face')
    expect(openingOf({ foe, faces: 'front', her: { x: 10, z: 3 }, asleep: false })).toBe('behind')
    expect(openingOf({ foe, faces: 'front', her: { x: 10, z: 5 }, asleep: true })).toBe('behind')
  })
  test('another try is another fight, the same fight asked twice is the same, and the five’s own sheets go in', () => {
    const r = road({ sheets: all('proud') }), again = roadStep(r, { do: 'lost', fight: 'toll' })
    expect(roadOrder(r, 'toll', 'face')).toEqual(roadOrder(r, 'toll', 'face'))
    expect(roadOrder(again, 'toll', 'face').seed).not.toBe(roadOrder(r, 'toll', 'face').seed)
    expect(roadOrder(r, 'cards', 'face')).toMatchObject({ party: ids, encounter: 'road.covenant', sheets: all('proud') })
    expect(roadStep(roadStep(r, { do: 'won', fight: 'cards' }), { do: 'won', fight: 'cards' }).gold).toBe(20)
  })
})
