import { describe, expect, test } from 'vitest'
import {
  actorOf, advise, cellarOrder, cellarRefusal, cellarStep, counts, downAgain, flooded, FLOORS, handsOf, healthOf, leadKind, patchUp, prepare, refusal, replay, result, sheetOf, startCellar, startTown, STAND_INS, statsOf, step, vitalsAfter, wayOn,
  type Below, type CellarFight, type Fight, type Floor, type Heroine, type Move, type QuestOrder, type Town,
} from './index'

const ids = STAND_INS.map((s) => s.id), [warrior, spellblade, mage, summoner, healer] = ids as [string, string, string, string, string]
const town = (more: Partial<Town> = {}): Town => ({ ...startTown({ seed: 1, leader: warrior, party: ids, gold: 40, pie: 'there' }), key: true, ...more })
const below = (more: Partial<Below['cellar']> = {}, also: Partial<Town> = {}): Below => { const b = startCellar(town(also)); return { ...b, cellar: { ...b.cellar, ...more } } }
const order = (encounter: string, more: Partial<QuestOrder> = {}): QuestOrder => ({ party: ids, bonds: [], encounter, seed: 3, ...more })
const standing = (s: Fight) => s.foes.filter((f) => f.hp > 0)
type Player = (s: Fight, her: Heroine) => Move
/** Guesses at shields with her arm, and never notices the water. */
const dry: Player = (s, h) => { const f = [...standing(s)].sort((a, b) => Number(!!b.broken) - Number(!!a.broken) || a.shield - b.shield || a.hp - b.hp)[0]!, most = Math.min(3, h.focus); return { do: 'attack', kind: h.arm, target: f.id, focus: f.broken ? most : f.weak.includes(h.arm) && f.shield - 1 <= most ? f.shield - 1 : 0 } }
const careful: Player = (s) => advise(s)!
const oneButton: Player = (s, h) => ({ do: 'attack', kind: leadKind(h), target: standing(s)[0]!.id, focus: 0 })
function play(o: QuestOrder, player: Player): Fight { let s = prepare(o); for (let n = 0; !s.over; n++) { if (n > 300) throw new Error('This fight never ends'); const next = step(s, player(s, actorOf(s)!)); if (next === s) throw new Error('The rules refused a bot'); s = next } return s }
function rate(encounter: string, player: Player, n = 80, more: Partial<QuestOrder> = {}) {
  const all = Array.from({ length: n }, (_, i) => { const a = ids[i % 5]!; return play(order(encounter, { party: [a, ...ids.filter((x) => x !== a)], seed: i * 31 + 1, ...more }), player) }), won = all.filter((s) => s.over === 'won')
  const mean = (f: (s: Fight) => number) => won.reduce((t, s) => t + f(s), 0) / Math.max(1, won.length)
  return { won: won.length / n, rounds: mean((s) => s.round), health: mean((s) => s.heroines.reduce((t, h) => t + h.hp / h.maxHp, 0) / 5) }
}
/** Her turn, with her own Focus, whoever's it was. */
const turnOf = (s: Fight, id: string): Fight => { const t = structuredClone(s) as Fight; t.turn = t.turns.indexOf(id); const h = t.heroines.find((x) => x.id === id)!; h.ready = true; return t }

describe('water', () => {
  test('lightning counts once on anybody Soaked, and jumps to everybody else who is', () => {
    const s = turnOf(prepare(order('cellar.shift+wet')), spellblade), [a] = s.foes, before = s.foes.map((f) => f.shield)
    expect(s.foes.every((f) => f.soaked && !f.weak.includes('lightning'))).toBe(true)
    const after = step(s, { do: 'attack', kind: 'lightning', target: a!.id, focus: 0 }), hits = after.events.filter((e) => e.kind === 'hit' && e.by === spellblade)
    expect(hits.slice(0, 3).map((e) => e.kind === 'hit' && [!!e.soaked, !!e.jumped, e.weak])).toEqual([[true, false, true], [true, true, true], [true, true, true]])
    // One point off each, and it isn't written down as a weakness: it's the water.
    expect(after.foes.map((f) => f.shield)).toEqual(before.map((n) => n - 1))
    expect(after.foes.every((f) => !f.known.includes('lightning'))).toBe(true)
  })
  test('ice counts on somebody Soaked too, but it stays where it lands', () => {
    const s = turnOf(prepare(order('cellar.shift+wet')), mage), after = step(s, { do: 'attack', kind: 'ice', target: 'hand-2', focus: 0 })
    expect(after.events.filter((e) => e.kind === 'hit' && e.by === mage)).toHaveLength(1)
    expect(after.foes.map((f) => f.soaked)).toEqual([true, false, true])
  })
  test('on a dry floor neither of them does anything special', () => {
    const s = turnOf(prepare(order('cellar.shift')), spellblade), after = step(s, { do: 'attack', kind: 'lightning', target: 'hand-1', focus: 0 })
    expect(after.events.filter((e) => e.kind === 'hit' && e.by === spellblade)).toMatchObject([{ weak: false }])
  })
  test('turning the tap first is worth it, and pressing one button isn’t', () => {
    const plain = rate('cellar.shift', careful), wet = rate('cellar.shift+wet', careful)
    expect(plain.won).toBeGreaterThan(0.88)
    expect(wet.won).toBeGreaterThan(0.97)
    expect(plain.rounds - wet.rounds).toBeGreaterThan(1.2)
    expect(rate('cellar.shift', oneButton).won).toBeLessThan(0.15)
  })
})

describe('the cellarmen', () => {
  test('wading in after them is the water twisted: everybody’s Soaked, so lightning goes both ways', () => {
    const full = prepare(order('cellar.wade+flooded')), dry = prepare(order('cellar.wade'))
    expect(full.heroines.every((h) => h.soaked) && full.foes.every((f) => f.soaked)).toBe(true)
    expect(dry.heroines.some((h) => h.soaked) || dry.foes.some((f) => f.soaked)).toBe(false)
  })
  test('a careful five wins it either way, the water makes it quicker, and one button on a dry floor doesn’t', () => {
    const dry = rate('cellar.wade', careful), full = rate('cellar.wade+flooded', careful)
    expect(dry.won).toBeGreaterThan(0.85)
    expect(full.won).toBeGreaterThan(0.95)
    expect(dry.rounds - full.rounds).toBeGreaterThan(0.5)
    expect(rate('cellar.wade', oneButton, 40).won).toBeLessThan(0.2)
  })
})

describe('the eel', () => {
  test('leaving the plug in is quicker for whoever uses the water, and hurts whoever doesn’t', () => {
    const drained = rate('cellar.eel', careful), full = rate('cellar.eel+flooded', careful), blindDrained = rate('cellar.eel', dry), blindFull = rate('cellar.eel+flooded', dry)
    for (const r of [drained, full]) expect(r.won).toBeGreaterThan(0.93)
    expect(drained.rounds - full.rounds).toBeGreaterThan(0.6)
    expect(blindDrained.health - blindFull.health).toBeGreaterThan(0.12)
    expect(rate('cellar.eel+flooded', oneButton, 40).won).toBeLessThan(0.05)
  })
  test('it isn’t on anybody’s side, and a Break or a Guard answers it', () => {
    let s = prepare(order('cellar.eel+flooded')), seen: Fight | null = null
    for (let n = 0; n < 60 && !s.over && !seen; n++) { s = step(s, { do: 'guard' }); if (s.events.some((e) => e.kind === 'move' && e.intent.move === 'eel')) seen = s }
    const hurt = seen!.events.filter((e) => e.kind === 'hurt' && e.by === 'brewer'), zapped = seen!.events.filter((e) => e.kind === 'zapped')
    expect(hurt.length).toBeGreaterThanOrEqual(5)
    expect(hurt.every((e) => e.kind === 'hurt' && e.guarded)).toBe(true)
    expect(zapped.map((e) => e.kind === 'zapped' && e.id).sort()).toEqual(['hand-1', 'hand-3'])
  })
})

describe('what you brought from town', () => {
  test('a sash adds its Way’s first skills and one more kind of hit', () => {
    const s = prepare(order('cellar.shift', { sashes: { [mage]: 'warrior', [warrior]: 'healer' } })), her = (id: string) => s.heroines.find((h) => h.id === id)!
    expect(her(mage).skills).toEqual(['bolt', 'wave', 'haymaker', 'come-at-me'])
    expect(handsOf(her(mage))).toEqual(['ice', 'fist', 'axe'])
    expect(refusal(turnOf(s, mage), { do: 'attack', kind: 'axe', target: 'hand-1', focus: 0 })).toBeNull()
    expect(refusal(turnOf(s, spellblade), { do: 'attack', kind: 'axe', target: 'hand-1', focus: 0 })).toBe('not-hers')
    expect(her(warrior).skills).toContain('mend')
  })
  test('the towel starts one of them Soaked, and the garter starts whoever wears it with one more', () => {
    const s = prepare(order('cellar.shift', { charms: { [ids[0]!]: ['wet-towel', 'garter'] } })), plain = prepare(order('cellar.shift'))
    expect(s.foes.map((f) => f.soaked)).toEqual([true, false, false])
    expect(counts(s.foes[0]!, 'lightning')).toBe(true)
    expect(s.heroines[0]!.focus - plain.heroines[0]!.focus).toBe(1)
    expect(s.heroines[1]!.focus).toBe(plain.heroines[1]!.focus)
  })
  test('whoever Invites can call the washerwoman, who throws a wet towel at the end of each round and never the last blow', () => {
    expect(prepare(order('cellar.shift')).heroines.some((h) => h.skills.includes('call-a-friend'))).toBe(false)
    let s = turnOf(prepare(order('cellar.shift', { guest: true })), summoner)
    s = step(s, { do: 'skill', skill: 'call-a-friend', focus: 0 })
    expect(s.guest).toBe(3)
    const towels: Fight['events'] = []
    for (let n = 0; n < 40 && !s.over && s.guest; n++) { s = step(s, { do: 'guard' }); towels.push(...s.events.filter((e) => e.kind === 'towel')) }
    expect(towels).toHaveLength(3)
    expect(s.foes.every((f) => f.hp > 0)).toBe(true)
  })
  test('all of it is in the order, so it still replays', () => {
    const o = order('cellar.eel+flooded+behind', { sashes: { [healer]: 'warrior' }, charms: { [warrior]: ['garter', 'wet-towel'] }, guest: true, vitals: Object.fromEntries(ids.map((id) => [id, { hp: 220, sp: 40 }])) }), s = play(o, careful)
    expect(replay(o, s.moves)).toEqual(s)
    expect(result(s)?.fought).toEqual(ids)
  })
})

describe('getting through it', () => {
  test('how everybody is carries over, and whoever knelt gets up', () => {
    const s = play(cellarOrder(below(), 'shift', 'face'), careful), b = cellarStep(below(), { do: 'won', fight: 'shift', vitals: vitalsAfter(s) }), next = prepare(cellarOrder(b, 'nap', 'behind'))
    for (const h of next.heroines) { const was = s.heroines.find((x) => x.id === h.id)!; expect(h.sp).toBe(was.sp); expect(h.hp).toBe(Math.max(was.hp, Math.round(was.maxHp * 0.2))) }
  })
  test('Patch up spends her SP first, and doesn’t open the lunch for a scratch', () => {
    const hurt = (hp: number, sp: number, bag: Town['bag']) => { const b = below({}, { bag }); return { ...b, cellar: { ...b.cellar, vitals: Object.fromEntries(ids.map((id) => [id, { hp, sp: id === healer ? sp : 20 }])) } } }
    expect(patchUp(below())).toBeNull()
    const easy = patchUp(hurt(250, 80, ['packed-lunch', 'pie']))!
    expect(easy.mends).toBeGreaterThan(2)
    expect(easy.ate).toEqual([])
    const bad = patchUp(hurt(60, 8, ['packed-lunch', 'pie', 'portrait']))!
    expect(bad.ate).toEqual(['pie', 'packed-lunch'])
    expect(bad.below.town.bag).toEqual(['portrait'])
    for (const id of ids) expect(healthOf(bad.below, id)).toBe(1)
    expect(patchUp(hurt(60, 0, []))).toBeNull()
  })
  test('losing puts you all to bed, and the kettle before the boss does the same for nothing', () => {
    const worn = below({ won: ['shift'], vitals: Object.fromEntries(ids.map((id) => [id, { hp: 9, sp: 1 }])) })
    expect(healthOf(cellarStep(worn, { do: 'lost', fight: 'eel' }), mage)).toBe(1)
    expect(cellarStep(worn, { do: 'sit-down' })).toBe(worn)
    expect(cellarStep({ ...worn, cellar: { ...worn.cellar, floor: 3 } }, { do: 'sit-down' }).cellar).toMatchObject({ rested: true })
    expect(healthOf(cellarStep({ ...worn, cellar: { ...worn.cellar, floor: 3 } }, { do: 'sit-down' }), healer)).toBe(1)
  })
  test('everybody’s well is full health and SP at the Crown’s level: going down, the kettle, the ladder and a lost fight', () => {
    const at5 = (id: string) => { const { hp, sp } = statsOf(sheetOf(id), 5); return { hp, sp } }
    const full = (b: Below) => { for (const id of ids) expect(b.cellar.vitals[id]).toEqual(at5(id)) }
    const worn = (more: Partial<Below['cellar']> = {}) => below({ won: ['shift', 'nap'], vitals: Object.fromEntries(ids.map((id) => [id, { hp: 9, sp: 1 }])), ...more })
    full(startCellar(town(), 5))
    full(downAgain(worn(), town(), 5))
    full(cellarStep(worn({ floor: 3 }), { do: 'sit-down' }, 5))
    full(cellarStep(worn(), { do: 'lost', fight: 'wade' }, 5))
    // And the fight they walk into starts them full, never at level 1's health.
    const f = prepare({ ...cellarOrder(startCellar(town(), 5), 'shift', 'face'), level: 5 })
    for (const h of f.heroines) expect([h.hp, h.sp]).toEqual([h.maxHp, h.maxSp])
    for (const id of ids) expect(healthOf(startCellar(town(), 5), id, 5)).toBe(1)
  })
  test('in the dark, the boss’s big move hits the hidden hardest: her own hidden mates lose a point of shield, the found ones don’t', () => {
    const s = prepare(order('cellar.eel+dark-all')), brewer = s.foes.find((f) => f.look === 'brewer')!, [hidden, found] = s.foes.filter((f) => f !== brewer)
    Object.assign(hidden!, { hidden: true }); Object.assign(found!, { hidden: false })
    const before = [hidden!.shield, found!.shield]
    Object.assign(brewer, { intent: { move: 'eel', power: 1 }, then: null, raised: 1 })
    let after = s
    for (let n = 0; n < 30 && !after.over && !after.events.some((e) => e.kind === 'zapped'); n++) after = step(after, { do: 'guard' })
    const now = (id: string) => after.foes.find((f) => f.id === id)!
    expect(now(hidden!.id).shield).toBe(before[0]! - 1)
    expect(now(found!.id).shield).toBe(before[1])
  })
  test('below the first floor the dark hides them again every other round, and on the first floor it doesn’t', () => {
    const hidesOn = (encounter: string) => {
      let s = prepare(order(encounter))
      const seen: number[] = []
      for (let n = 0; n < 60 && !s.over && s.round < 5; n++) {
        const round = s.round
        for (const f of s.foes) f.hidden = false
        s = step(s, { do: 'guard' })
        if (s.round > round && s.foes.some((f) => f.hp > 0 && !f.broken && f.hidden)) seen.push(s.round)
      }
      return seen
    }
    const below = hidesOn('cellar.wade+dark-all')
    expect(below.length).toBeGreaterThan(0)
    expect(below.every((r) => r % 2 === 1)).toBe(true)
    expect(hidesOn('cellar.shift+dark')).toEqual([])
  })
  test('the tap, the plug, the chest and the steps only work where and when they should', () => {
    const b = below()
    expect(cellarStep(b, { do: 'pull-plug' })).toBe(b)
    expect(cellarStep(b, { do: 'open-chest' })).toBe(b)
    expect(cellarRefusal(b, { do: 'go', floor: 2 })).toBe('in-the-way')
    expect(cellarRefusal(below({ won: ['shift'] }), { do: 'go', floor: 3 })).toBe('not-here')
    expect(cellarOrder(cellarStep(b, { do: 'turn-tap' }), 'shift', 'behind').encounter).toBe('cellar.shift+behind+wet')
    const two = cellarStep(below({ won: ['shift', 'nap'] }), { do: 'go', floor: 2 })
    expect(flooded(two.cellar)).toBe(true)
    expect(cellarOrder(two, 'wade', 'face').encounter).toBe('cellar.wade+flooded')
    expect(cellarOrder(two, 'eel', 'face').encounter).toBe('cellar.eel+flooded')
    const drained = cellarStep(two, { do: 'pull-plug' })
    expect(cellarOrder(drained, 'eel', 'face').encounter).toBe('cellar.eel')
    expect(cellarRefusal(drained, { do: 'go', floor: 3 })).toBe('in-the-way')
    const three = cellarStep(cellarStep(drained, { do: 'won', fight: 'wade', vitals: {} }), { do: 'go', floor: 3 })
    expect([three.cellar.floor, flooded(three.cellar)]).toEqual([3, false])
    expect(cellarStep(three, { do: 'won', fight: 'shift', vitals: {} })).toBe(three)
    expect(cellarStep(below({ won: ['nap'] }), { do: 'open-chest' }).town).toMatchObject({ gold: 70, bag: ['stout'] })
  })
  test('one trick a floor, and somebody in the way of every floor but the nappers', () => {
    expect(Object.values(FLOORS).flatMap((f) => f.fights).sort()).toEqual(['eel', 'nap', 'shift', 'wade'])
    for (const floor of [1, 2, 3] as const) expect(wayOn({ floor, won: [] })).toBe(false)
    expect(wayOn({ floor: 1, won: ['shift'] })).toBe(true)
  })
  test('back down after a night at the inn, everybody’s well and whoever’s settled stays settled', () => {
    const worn = below({ floor: 2, won: ['shift', 'nap'], tap: true, vitals: Object.fromEntries(ids.map((id) => [id, { hp: 9, sp: 1 }])) }), again = downAgain(worn, worn.town)
    expect(again.cellar).toMatchObject({ floor: 1, won: ['shift', 'nap'], tap: true })
    for (const id of ids) expect(healthOf(again, id)).toBe(1)
  })
  /** From the ladder to the brewer, patching up after each fight, sitting by the kettle before her, and trying a lost one again.
   * Says how many were lost. */
  const through = (seed: number, fights: readonly CellarFight[]): number => {
    let b = below({ tap: true }, { seed }), lost = 0
    const floorOf: Record<CellarFight, Floor> = { shift: 1, nap: 1, wade: 2, eel: 3 }
    for (const fight of fights) {
      while (b.cellar.floor < floorOf[fight]) b = cellarStep(b, { do: 'go', floor: (b.cellar.floor + 1) as Floor })
      if (fight === 'eel') b = cellarStep(b, { do: 'sit-down' })
      for (;;) {
        const s = play(cellarOrder(b, fight, fight === 'eel' ? 'face' : 'behind'), careful)
        if (s.over === 'won') { b = cellarStep(b, { do: 'won', fight, vitals: vitalsAfter(s) }); break }
        if (++lost > 4) throw new Error(`Stuck at ${fight}, seed ${seed}`)
        b = cellarStep(b, { do: 'lost', fight })
      }
      if (fight === 'nap') b = cellarStep(b, { do: 'open-chest' })
      b = cellarStep(b, { do: 'patch-up' })
    }
    expect(b.cellar.won).toContain('eel')
    return lost
  }
  test('a careful five gets through all three floors, mostly without losing once, and waking the nappers costs something', () => {
    const seeds = Array.from({ length: 80 }, (_, i) => i + 1), clean = (fights: readonly CellarFight[]) => seeds.filter((s) => through(s, fights) === 0).length / seeds.length
    expect(clean(['shift', 'wade', 'eel'])).toBeGreaterThan(0.85)
    expect(clean(['shift', 'nap', 'wade', 'eel'])).toBeGreaterThan(0.75)
  })
})
