// docs/foes.md, "The Queens": each Queen asks her question every round it can be asked, under the four rules (she shows it first, she
// never takes the last one who can act, and a Break ends it). Her court is her power's whole road fight at 1.3 times as tough, and at
// half her health a court with no hook takes hers up, while a court that has it already leaves her raising something big every third
// round. One test for each of the ten, then the rules they share.
import { describe, expect, test } from 'vitest'
import { encounterOf } from './encounters'
import { think } from './foes'
import { hooks, letsGo, objects, openTo, slips } from './hooks'
import { earnedHabits, FIRST_SKILLS, prepare, sheetOf, skillsOf, SLOTS, STAND_INS, step, type Fight, type Foe, type Power, type QuestOrder } from './index'
import { HOOK } from './numbers'

const five = STAND_INS.map((s) => s.id), sisters = five.map((_, i) => `sister-${i + 1}`), all = [...five, ...sisters]
const partners = Object.fromEntries(five.map((id, i) => [id, sisters[i]!]))
const learned = Object.fromEntries(all.map((id) => [id, skillsOf(sheetOf(id).way).slice(2, 5)])), habits = Object.fromEntries(all.map((id) => [id, earnedHabits([...FIRST_SKILLS[sheetOf(id).way], ...skillsOf(sheetOf(id).way).slice(2, 5)])]))
const order = (encounter: string, more: Partial<QuestOrder> = {}): QuestOrder => ({ party: five, bonds: [], encounter, seed: 5, partners, learned, habits, ...more })
const SLOT = Object.fromEntries(SLOTS.filter((s) => s.rank === 'queen').map((s) => [s.power, s.id])) as Record<Power, string>
/** Her fight, the moment it starts. */
const at = (power: Power): Fight => prepare(order(`boss.${SLOT[power]}`))
const queenOf = (s: Fight): Foe => s.foes.find((f) => f.rank === 'queen')!
const foe = (s: Fight, id: string): Foe => s.foes.find((f) => f.id === id)!
/** At half her health, on a given round. */
const half = (s: Fight, round = 1): Fight => { queenOf(s).boss = { phase: 2 }; s.round = round; return s }
const roadFight = (power: Power): Fight => prepare(order(`road.${power}`, { partners: {} }))
const court = (s: Fight): Foe[] => s.foes.filter((f) => f.rank !== 'queen' && f.look !== 'notary')

describe('each Queen’s question, as soon as it can be asked and not before, and her change at half health', () => {
  test('the Horde’s dares as soon as her last dare’s over, her bruisers hit whoever she’s dared, and at half they dare too', () => {
    const s = at('horde'), q = queenOf(s)
    expect(think(s, q).move).toBe('dare')
    const dared = s.heroines[2]!
    dared.dared = { by: q.id, rounds: HOOK.dare.rounds }
    expect(think(s, q).move).toBe('swing')
    for (const bruiser of court(s)) expect(think(s, bruiser)).toMatchObject({ move: 'swing', target: dared.id })
    half(s)
    for (const bruiser of court(s)) {
      const intent = think(s, bruiser)
      expect(intent.move).toBe('dare')
      expect('target' in intent && intent.target).not.toBe(dared.id)
    }
    dared.dared = null
    expect(think(s, q).move).toBe('dare')
  })

  test('the Covenant’s starts with two clauses, her notaries’, writes on her bailiff while a weakness is left to lock, then offers', () => {
    const s = at('covenant'), q = queenOf(s), bailiff = foe(s, 'bailiff')
    expect(q.locked).toHaveLength(2)
    expect(q.locked.every((c) => c.by.startsWith('notary'))).toBe(true)
    expect(think(s, q)).toEqual({ move: 'clause', on: bailiff.id })
    bailiff.locked = bailiff.weak.slice(1).map((kind) => ({ kind, by: q.id }))
    expect(openTo(bailiff)).toHaveLength(1)
    expect(think(s, q).move).toBe('offer')
    // Her notaries lock her own, every other round.
    Object.assign(q, { locked: [] })
    s.round = 2
    for (const n of s.foes.filter((f) => f.look === 'notary')) expect(think(s, n)).toEqual({ move: 'clause', on: q.id })
    // At half, her bailiff writes and offers too.
    half(s, 2)
    bailiff.locked = []
    const third = { ...s, foes: [...s.foes] }
    expect(['clause', 'offer']).toContain(think(third, bailiff).move)
  })

  test('the Ember Throne’s takes somebody as soon as she’s put the last one down, and at half her servants take somebody too', () => {
    const s = at('ember'), q = queenOf(s)
    expect(think(s, q).move).toBe('claim')
    const held = s.heroines[1]!
    held.away = { by: q.id, why: 'treasure' }
    expect(think(s, q).move).toBe('swing')
    q.hoard = 1
    slips(s, q, 1)
    expect(held.away).toBeNull()
    expect(think(s, q).move).toBe('claim')
    // At the road's pace: a dragon claims on the first of every four rounds.
    half(s, 5)
    for (const servant of court(s)) expect(think(s, servant).move).toBe('claim')
    s.round = 6
    for (const servant of court(s)) expect(think(s, servant).move).not.toBe('claim')
  })

  test('the Thorn Court’s swaps two as soon as the last swap’s undone; at half her flowers stop healing and swap, until each is Broken', () => {
    const s = at('thorn'), q = queenOf(s)
    expect(think(s, q).move).toBe('trade')
    const [a, b] = s.heroines.filter((h, i, all) => all.findIndex((x) => x.way !== h.way) >= 0).slice(0, 2)
    const other = s.heroines.find((h) => h.way !== a!.way)!
    hooks(s, q, { move: 'trade', target: a!.id, other: other.id })
    expect(a!.own).not.toBeNull()
    expect(think(s, q).move).toBe('swing')
    letsGo(s, q, true)
    expect(a!.own).toBeNull()
    expect(think(s, q).move).toBe('trade')
    // At half, the flowers swap at the road's pace, and a hurt friend no longer gets tended.
    half(s, 1)
    q.hp = Math.round(q.maxHp / 2)
    const flower = court(s)[0]!
    expect(think(s, flower).move).toBe('trade')
    hooks(s, flower, { move: 'trade', target: a!.id, other: other.id })
    expect(a!.swappedBy).toBe(flower.id)
    letsGo(s, q, true)
    expect(a!.own).not.toBeNull()
    letsGo(s, flower, true)
    expect(a!.own).toBeNull()
    expect(b).toBeDefined()
  })

  test('the Rime Court’s proposes as soon as the last proposal’s over; at half her maids propose too, and one hit a maid is weak to stops it', () => {
    const s = at('rime'), q = queenOf(s)
    expect(think(s, q).move).toBe('propose')
    s.heroines[1]!.away = { by: q.id, why: 'ring' }
    expect(think(s, q).move).toBe('swing')
    s.heroines[1]!.away = null
    expect(think(s, q).move).toBe('propose')
    half(s, 1)
    const maid = court(s)[0]!
    expect(think(s, maid).move).toBe('propose')
    hooks(s, maid, { move: 'propose', target: s.heroines[0]!.id })
    expect(maid.raised).toBe(HOOK.propose)
    objects(s, s.heroines[3]!, maid)
    expect(maid.raised).toBe(0)
    expect(s.moments).toContainEqual(expect.objectContaining({ kind: 'objected-at-a-wedding', foe: maid.id }))
  })

  test('the Coral Dominion’s changes the tune every round, and at half raises something big every third round', () => {
    const s = at('dominion'), q = queenOf(s)
    s.song = { id: 'slow-first', by: q.id, rounds: HOOK.song }
    expect(think(s, q)).toEqual({ move: 'sing', song: 'nothing-heals' })
    s.song = { id: 'nothing-heals', by: q.id, rounds: HOOK.song }
    expect(think(s, q)).toEqual({ move: 'sing', song: 'slow-first' })
    half(s, 3)
    expect(think(s, q).move).toBe('raise')
    s.round = 4
    expect(think(s, q).move).toBe('sing')
  })

  test('the Gilded Tails’ puts the faces on again the round after she’s found, where a fox waits three; at half, something big', () => {
    const s = at('tails'), q = queenOf(s)
    Object.assign(q, { guise: null, seen: 0 })
    expect(think(s, q).move).not.toBe('faces')
    q.seen = 1
    expect(think(s, q).move).toBe('faces')
    const road = roadFight('tails'), fox = road.foes.find((f) => !f.fake)!
    Object.assign(fox, { guise: null, seen: 1 })
    expect(think(road, fox).move).not.toBe('faces')
    fox.seen = HOOK.hides
    expect(think(road, fox).move).toBe('faces')
    half(s, 3)
    expect(think(s, q).move).toBe('raise')
  })

  test('the Velvet Houses’ dances with one of her court while the other pair dances too; at half, something big', () => {
    const s = at('velvet'), q = queenOf(s)
    const [first, second, third] = court(s)
    expect(q.partner).toBe(first!.id)
    expect(first!.partner).toBe(q.id)
    expect([second!.partner, third!.partner]).toEqual([third!.id, second!.id])
    half(s, 3)
    expect(think(s, q).move).toBe('raise')
  })

  test('the Umbral Court’s hides again the round after she’s found, where a shadow waits three; at half, something big', () => {
    const s = at('umbral'), q = queenOf(s)
    Object.assign(q, { hidden: false, seen: 0 })
    expect(think(s, q).move).toBe('swing')
    q.seen = 1
    expect(think(s, q).move).toBe('hide')
    const road = roadFight('umbral'), shade = road.foes[0]!
    Object.assign(shade, { hidden: false, seen: 1 })
    expect(think(road, shade).move).toBe('swing')
    shade.seen = HOOK.hides
    expect(think(road, shade).move).toBe('hide')
    half(s, 3)
    expect(think(s, q).move).toBe('raise')
  })

  test('the Fang Thrones’ leads the chase herself, so the Break that stops it is hers; at half, something big', () => {
    const s = at('fang'), q = queenOf(s)
    expect(q.leader).toBe(true)
    expect(court(s).some((f) => f.leader)).toBe(false)
    s.quarry = { who: s.heroines[0]!.id, hits: 0 }
    letsGo(s, court(s)[0]!, true)
    expect(s.quarry).not.toBeNull()
    letsGo(s, q, true)
    expect(s.quarry).toBeNull()
    half(s, 3)
    expect(think(s, q).move).toBe('raise')
  })
})

describe('the rules every Queen keeps', () => {
  test('she never takes the last one who can act', () => {
    for (const power of ['ember', 'rime'] as const) {
      const s = at(power), q = queenOf(s)
      for (const h of s.heroines.slice(1)) h.hp = 0
      expect(['claim', 'propose']).not.toContain(think(s, q).move)
      // Raised already when the others went down, she lets the last one be.
      q.raised = 1
      hooks(s, q, { move: power === 'ember' ? 'carry' : 'wed', target: s.heroines[0]!.id })
      expect(s.heroines[0]!.away).toBeNull()
    }
  })

  test('her court is her power’s whole road fight, each of them 1.3 times as tough', () => {
    for (const power of Object.keys(SLOT) as Power[]) {
      const s = at(power), road = roadFight(power)
      const looks = road.foes.slice(1).map((f) => f.look).sort(), theirs = court(s).map((f) => f.look).sort()
      expect([power, theirs]).toEqual([power, looks])
      const rest = road.foes.slice(1)
      for (const [i, f] of court(s).entries()) expect(f.maxHp / rest[i]!.maxHp).toBeCloseTo(1.3, 1)
      expect(encounterOf({ encounter: `boss.${SLOT[power]}` }).weight).toBe('boss')
    }
  })

  test('in a ten-fight, whoever she’s taken stays in the front row, gains Focus while away, and is freed by her Break', () => {
    let s = at('ember')
    const q = queenOf(s), captive = s.heroines[1]!
    q.raised = 1
    hooks(s, q, { move: 'carry', target: captive.id })
    expect(captive.away).toEqual({ by: q.id, why: 'treasure' })
    const focus = captive.focus, round = s.round
    for (let n = 0; n < 60 && !s.over && s.round < round + 2; n++) s = step(s, { do: 'guard' })
    const still = s.heroines.find((h) => h.id === captive.id)
    expect(still?.away?.by).toBe(q.id)
    expect(s.bench.some((b) => b.id === captive.id)).toBe(false)
    expect(still!.focus).toBeGreaterThan(focus)
    // She doesn't take anybody else while she holds her.
    expect(queenOf(s).intent?.move).not.toBe('claim')
    // The Break: whoever's turn it is hits the last point off her shield with something she's weak to.
    const actor = s.heroines.find((h) => h.id === s.turns[s.turn])!, her = queenOf(s)
    Object.assign(her, { shield: 1, weak: [actor.arm], locked: [], hidden: false })
    s = step(s, { do: 'attack', kind: actor.arm, target: her.id, focus: 0 })
    expect(queenOf(s).broken).toBeGreaterThan(0)
    expect(s.heroines.find((h) => h.id === captive.id)!.away).toBeNull()
    expect(s.events).toContainEqual(expect.objectContaining({ kind: 'freed', id: captive.id, from: q.id }))
  })

  test('a ringed Heroine in a ten-fight is never swapped to the second row as if she’d knelt', () => {
    let s = at('rime')
    const q = queenOf(s), ringed = s.heroines[2]!
    q.raised = 1
    hooks(s, q, { move: 'wed', target: ringed.id })
    expect(ringed.away?.why).toBe('ring')
    const round = s.round
    for (let n = 0; n < 60 && !s.over && s.round < round + 2; n++) s = step(s, { do: 'guard' })
    expect(s.heroines.some((h) => h.id === ringed.id)).toBe(true)
    expect(s.events.filter((e) => e.kind === 'tag' && e.id === ringed.id)).toEqual([])
  })
})
