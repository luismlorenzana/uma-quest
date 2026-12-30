// The ten powers (docs/foes.md): each hook as it catches somebody and as it lets go, the bosses, and how hard it all is.
import { viewBond } from '@luismlorenzana/uma-engine'
import { describe, expect, test } from 'vitest'
import { BOTS, play, rate } from './bots'
import {
  actorOf, ARTS, BOND, collectorOf, cueOf, danceOf, earnedHabits, FATES, FIRST_SKILLS, foeIn, foeSheetOf, foeSheetProblems, handsOf, heroineIn, HOOK, HOOKS, movesOf, openTo, POWERS, prepare, refusal, replay, result, seenIntents, sheetOf, SKILL_IDS, skillsOf, SLOTS, slotOf, STAND_INS, step,
  type BattleEvent, type Fight, type Foe, type Heroine, type Intent, type Move, type Power, type QuestOrder,
} from './index'

const [W, S, M, U, H] = STAND_INS.map((h) => h.id) as [string, string, string, string, string]
const FIVE = [W, S, M, U, H]
const order = (encounter: string, more: Partial<QuestOrder> = {}): QuestOrder => ({ party: FIVE, bonds: [], encounter, seed: 11, learned: Object.fromEntries(FIVE.map((id) => [id, SKILL_IDS])), ...more })
const road = (power: Power, more: Partial<QuestOrder> = {}) => prepare(order(`road.${power}`, more))
const events = <K extends BattleEvent['kind']>(s: Fight, kind: K) => s.events.filter((e): e is Extract<BattleEvent, { kind: K }> => e.kind === kind)
const her = (s: Fight, id: string) => heroineIn(s, id)!, foe = (s: Fight, id: string) => foeIn(s, id)!
/** Her turn, and then these foes', in this order. */
function turn(s: Fight, id: string, then: string[] = [], change: Partial<Heroine> = {}): Fight {
  const next = FIVE.find((x) => x !== id)!
  return { ...s, events: [], turns: [id, ...then, next], turn: 0, heroines: s.heroines.map((h) => (h.id === id ? { ...h, ready: true, focus: 3, sp: h.maxSp, guard: false, ...change } : { ...h, ready: false, guard: false })) }
}
const set = (s: Fight, id: string, change: Partial<Foe>): Fight => ({ ...s, foes: s.foes.map((f) => (f.id === id ? { ...f, ...change } : f)) })
const strong = (s: Fight): Fight => ({ ...s, foes: s.foes.map((f) => ({ ...f, hp: 9e5, maxHp: 9e5 })) })
/** She means to do this next, and somebody else goes first. */
const means = (s: Fight, id: string, intent: Intent, first = H): Fight => turn(set(s, id, { intent }), first, [id])
const guard: Move = { do: 'guard' }
const hit = (kind: Heroine['arm'] | Heroine['art'], target: string, focus = 0): Move => ({ do: 'attack', kind, target, focus })
/** Everybody guards until a round has gone by. */
function round(s: Fight): Fight { const now = s.round, all: BattleEvent[] = []; let next = s; do { next = step(next, guard); all.push(...next.events) } while (!next.over && next.round === now); return { ...next, events: all } }

describe('the Iron Horde: the dare', () => {
  const dared = step(means(strong(road('horde')), 'darer', { move: 'dare', target: S }), guard)
  test('she can only aim at whoever dared her, and she’s got 1 Focus for it', () => {
    expect(events(dared, 'dared')).toEqual([{ kind: 'dared', id: S, by: 'darer', rounds: 2 }])
    const s = turn(dared, S)
    expect([refusal(s, hit('sword', 'bruiser-1')), refusal(s, hit('sword', 'darer'))]).toEqual(['dared', null])
    // Hitting everybody was never forbidden.
    expect(refusal(s, { do: 'skill', skill: 'crossing', focus: 0 })).toBeNull()
    expect(events(dared, 'focus')).toContainEqual(expect.objectContaining({ id: S, by: 'darer' }))
    expect(dared.moments).toContainEqual({ kind: 'took-the-dare', by: S, foe: 'darer' })
  })
  test('Breaking her answers it, and fills the ring of whoever she dared', () => {
    const s = step(turn(set(dared, 'darer', { shield: 1, weak: ['axe'] }), W), hit('axe', 'darer'))
    expect(events(s, 'answered')).toEqual([{ kind: 'answered', id: S, by: 'darer' }])
    expect([her(s, S).dared, her(s, S).ring]).toEqual([null, 100])
  })
  test('it’s over by itself after two rounds', () => { expect(her(round(round(set(dared, 'darer', { intent: null }))), S).dared).toBeNull() })
})

describe('the Brass Covenant: the offer', () => {
  const s = strong(road('covenant')), locked = step(means(set(s, 'bailiff', { locked: [] }), 'clerk', { move: 'clause', on: 'bailiff' }), guard)
  test('a clause locks one of a friend’s weaknesses, and never the last', () => {
    const weak = events(locked, 'clause')[0]!.weak
    expect(openTo(foe(locked, 'bailiff'))).not.toContain(weak)
    const right = STAND_INS.find((h) => handsOf(h).includes(weak))!
    expect(events(step(turn(locked, right.id), hit(weak, 'bailiff')), 'hit')[0]!.weak).toBe(false)
    let all = locked
    for (let i = 0; i < 9; i++) all = step(means(all, 'clerk', { move: 'clause', on: 'bailiff' }), guard)
    expect(openTo(foe(all, 'bailiff'))).toHaveLength(1)
    // Breaking the clerk strikes out every one, and a Mage can read one away.
    const broke = step(turn(set(all, 'clerk', { shield: 1, weak: ['axe'], locked: [] }), W), hit('axe', 'clerk'))
    expect([foe(broke, 'bailiff').locked, events(broke, 'struck')[0]!.weak.length]).toEqual([[], foe(all, 'bailiff').locked.length])
    expect(foe(step(turn(all, M), { do: 'skill', skill: 'read-her-like-a-book', target: 'bailiff', focus: 0 }), 'bailiff').locked).toHaveLength(foe(all, 'bailiff').locked.length - 1)
  })
  const offered = step(means(s, 'clerk', { move: 'offer', target: W }), guard)
  test('signing gives 3 Focus now, for nobody’s turn, and the clerk’s friend collects at the end of the round', () => {
    expect([her(offered, W).offer, refusal(turn(offered, S), { do: 'sign' })]).toEqual(['clerk', 'nothing-to-sign'])
    const mine = turn(offered, W, [], { focus: 1 }), signed = step(mine, { do: 'sign' })
    expect([her(signed, W).focus, actorOf(signed)!.id, collectorOf(signed, 'clerk')!.id]).toEqual([4, W, 'bailiff'])
    const paid = round({ ...signed, foes: signed.foes.map((f) => ({ ...f, intent: null })) })
    expect(events(paid, 'collects')).toEqual([{ kind: 'collects', id: W, by: 'bailiff' }])
    expect(events(paid, 'hurt')).toHaveLength(1)
    // Nobody's there to collect when her friend's down.
    const free = round({ ...signed, foes: signed.foes.map((f) => ({ ...f, intent: null, broken: f.id === 'bailiff' ? 2 : 0 })) })
    expect([events(free, 'collects'), events(free, 'hurt')]).toEqual([[{ kind: 'collects', id: W, by: null }], []])
  })
  test('it’s only on the table for one turn', () => { expect(her(step(turn(offered, W), guard), W).offer).toBeNull() })
})

describe('the Ember Throne: treasure', () => {
  const s = strong(road('ember')), claimed = step(means(s, 'dragon', { move: 'claim', target: M }), guard), taken = step(means(claimed, 'dragon', { move: 'carry', target: M }), guard)
  test('she says who she wants, and then she takes her: out of the fight, safe, and gaining Focus', () => {
    expect([foe(claimed, 'dragon').raised, her(claimed, M).away]).toEqual([1, null])
    expect(events(taken, 'taken')).toEqual([{ kind: 'taken', id: M, by: 'dragon', why: 'treasure' }])
    expect(refusal(turn(taken, H), { do: 'skill', skill: 'mend', target: M, focus: 0 })).toBe('no-target')
    const later = round(taken)
    expect([her(later, M).hp, her(later, M).focus]).toEqual([her(taken, M).hp, her(taken, M).focus + 1])
    for (const f of later.foes) if (f.intent && 'target' in f.intent) expect(f.intent.target).not.toBe(M)
  })
  test('three points off her shield, or a Break, and she drops her', () => {
    const wide = set(taken, 'dragon', { shield: 9, maxShield: 9, weak: ['axe'] }), two = step(turn(wide, W, [], { had: { heavy: true } }), hit('axe', 'dragon', 1)), three = step(turn(two, W), hit('axe', 'dragon'))
    expect([!!her(two, M).away, her(three, M).away, events(three, 'freed')]).toEqual([true, null, [{ kind: 'freed', id: M, from: 'dragon' }]])
    expect(her(step(turn(set(taken, 'dragon', { shield: 1, weak: ['axe'] }), W), hit('axe', 'dragon')), M).away).toBeNull()
  })
  test('she never takes the last one who can act, and if everybody else kneels it’s lost', () => {
    const lonely = { ...claimed, heroines: claimed.heroines.map((h) => (h.id === M ? h : { ...h, hp: 0 })) }
    expect(her(step({ ...set(lonely, 'dragon', { intent: { move: 'carry', target: M } }), turns: [M, 'dragon', M], turn: 0, heroines: lonely.heroines.map((h) => ({ ...h, ready: h.id === M })) }, guard), M).away).toBeNull()
    const last = { ...taken, heroines: taken.heroines.map((h) => (h.id === M ? h : { ...h, hp: h.id === H ? 1 : 0 })) }
    expect(step({ ...set(last, 'servant-1', { intent: { move: 'swing', target: H, power: 3 } }), turns: [H, 'servant-1'], turn: 0, heroines: last.heroines.map((h) => ({ ...h, ready: h.id === H })) }, hit('lance', 'dragon')).over).toBe('lost')
  })
})

describe('the Velvet Houses: the dance', () => {
  const s = strong(road('velvet'))
  test('half of every hit on her lands on her partner, until somebody guards', () => {
    const danced = step(turn(s, W), hit('axe', 'dancer-1')), shares = events(danced, 'shares')[0]!
    expect(shares).toMatchObject({ id: 'dancer-2', with: 'dancer-1' })
    expect(Math.abs((9e5 - foe(danced, 'dancer-1').hp) - (9e5 - foe(danced, 'dancer-2').hp))).toBeLessThanOrEqual(1)
    const cutIn = step(turn(s, H, [W]), guard)
    expect(danceOf(cutIn, foe(cutIn, 'dancer-1'))).toBeUndefined()
    expect(events(step(cutIn, hit('axe', 'dancer-1')), 'shares')).toEqual([])
  })
  test('nor while either of them’s down', () => { expect(danceOf(set(s, 'dancer-2', { broken: 1 }), foe(s, 'dancer-1'))).toBeUndefined() })
})

describe('the Fang Thrones: the chase', () => {
  const s = strong(road('fang'))
  test('the pack all goes for one, and each blow’s harder than the last', () => {
    const who = s.quarry!.who
    expect(new Set(s.foes.map((f) => f.intent && 'target' in f.intent && f.intent.target))).toEqual(new Set([who]))
    const other = FIVE.find((id) => id !== who)!, tough = { ...s, heroines: s.heroines.map((h) => ({ ...h, hp: 9999, maxHp: 9999 })) }
    const blows = events(step({ ...turn(tough, other, ['pack-1', 'pack-2', 'pack-3', 'pack-4']), quarry: { who, hits: 0 } }, guard), 'hurt').map((e) => e.amount)
    expect(blows[3]! / blows[0]!).toBeGreaterThan(1.5)
  })
  test('Breaking the leader calls it off for a round', () => {
    const broke = step(turn(set(s, 'leader', { shield: 1, weak: ['axe'] }), W), hit('axe', 'leader'))
    expect(broke.quarry).toBeNull()
    expect(events(round(broke), 'chase')).toEqual([])
  })
  test('they stop for a lunch, once', () => {
    const packed = { ...turn(s, W, ['pack-1', 'pack-2']), lunch: 1 }, fed = step(packed, { do: 'lunch' })
    expect([fed.lunch, actorOf(fed)!.id, refusal(fed, { do: 'lunch' })]).toEqual([0, W, 'no-lunch'])
    expect(events(step(fed, guard), 'skip').map((e) => e.why)).toEqual(['eating', 'eating'])
    expect(refusal({ ...turn(road('horde'), W), lunch: 1 }, { do: 'lunch' })).toBe('no-target')
  })
})

describe('the Thorn Court: the swap', () => {
  test('two of you trade skills until she’s Broken, and each still hits with her own', () => {
    const s = strong(road('thorn', { learned: {} })), traded = step(means(s, 'gardener', { move: 'trade', target: W, other: M }), guard)
    expect([her(traded, W).skills, her(traded, M).skills]).toEqual([['bolt', 'wave'], ['haymaker', 'come-at-me']])
    expect(events(step(turn(traded, M), { do: 'skill', skill: 'haymaker', target: 'gardener', focus: 0 }), 'hit')[0]!.with).toBe(sheetOf(M).arm)
    const back = step(turn(set(traded, 'gardener', { shield: 1, weak: ['axe'] }), W), hit('axe', 'gardener'))
    expect([her(back, W).skills, her(back, W).own]).toEqual([['haymaker', 'come-at-me'], null])
  })
  test('her flowers heal her', () => {
    const s = means(set(strong(road('thorn')), 'gardener', { hp: 1000 }), 'flower-1', { move: 'tend', on: 'gardener' })
    expect(foe(step(s, guard), 'gardener').hp).toBe(1000 + Math.round(9e5 * HOOK.tend))
  })
})

describe('the Umbral Court: hide and seek', () => {
  const s = strong(road('umbral'))
  test('hidden, nobody can see what she means to do, and nothing counts', () => {
    expect(s.foes.every((f) => f.hidden && f.intent && seenIntents(f).length === 0)).toBe(true)
    const all = { ...s, foes: s.foes.map((f) => ({ ...f, weak: ['axe' as const] })) }
    expect(events(step(turn(all, W), hit('axe', 'shade-1')), 'hit')[0]!.weak).toBe(false)
  })
  test('light finds her, or a Mage does, and she hides again three rounds later', () => {
    const found = step(turn(set(s, 'shade-1', { weak: ['light'] }), H), hit('light', 'shade-1'))
    expect([events(found, 'spotted'), events(found, 'hit')[0]!.weak, foe(found, 'shade-1').hidden]).toEqual([[{ kind: 'spotted', id: 'shade-1', by: H }], true, false])
    expect(foe(step(turn(s, M), { do: 'skill', skill: 'read-her-like-a-book', target: 'shade-2', focus: 0 }), 'shade-2').known.length).toBeGreaterThan(0)
    let later = found
    for (let i = 0; i < 4 && !foe(later, 'shade-1').hidden; i++) later = round({ ...later, heroines: later.heroines.map((h) => ({ ...h, hp: h.maxHp })) })
    expect([foe(later, 'shade-1').hidden, later.round - found.round]).toEqual([true, HOOK.hides + 1])
  })
})

describe('the Rime Court: the proposal', () => {
  const s = strong(road('rime')), proposed = step(means(s, 'bride', { move: 'propose', target: U }), guard)
  test('three rounds to object, and one hit that counts stops the wedding', () => {
    expect(foe(proposed, 'bride').raised).toBe(3)
    const weak = set(proposed, 'bride', { weak: ['axe'], shield: 4 })
    expect(events(step(turn(weak, S), hit('sword', 'bride')), 'objected')).toEqual([])
    const stopped = step(turn(weak, W), hit('axe', 'bride'))
    expect([events(stopped, 'objected'), foe(stopped, 'bride').raised]).toEqual([[{ kind: 'objected', id: 'bride', by: W }], 0])
    expect(stopped.moments).toContainEqual({ kind: 'objected-at-a-wedding', by: W, foe: 'bride' })
  })
  test('nobody objects, and she sits out admiring the ring until the bride’s Broken', () => {
    let s_ = proposed, n = 0
    while (!her(s_, U).away && n++ < 6) s_ = round({ ...s_, heroines: s_.heroines.map((h) => ({ ...h, hp: h.maxHp })) })
    expect([her(s_, U).away, n]).toEqual([{ by: 'bride', why: 'ring' }, 4])
    expect(her(step(turn(set(s_, 'bride', { shield: 1, weak: ['axe'] }), W), hit('axe', 'bride')), U).away).toBeNull()
  })
})

describe('the Coral Dominion: the song', () => {
  const s = strong(road('dominion'))
  test('while one’s on, the slow go first, on the ribbon at once', () => {
    const plain = turn({ ...s, song: null }, H, ['singer']), sung = step(set(plain, 'singer', { intent: { move: 'sing', song: 'slow-first' } }), guard)
    expect(sung.upcoming).toEqual([...plain.upcoming].reverse())
    const hushed = step(turn(set(sung, 'singer', { shield: 1, weak: ['axe'] }), W), hit('axe', 'singer'))
    expect([hushed.song, hushed.upcoming]).toEqual([null, plain.upcoming])
  })
  test('while the other’s on, nothing heals, on either side', () => {
    const s_ = { ...turn({ ...s, heroines: s.heroines.map((h) => ({ ...h, hp: 50 })) }, H), song: { id: 'nothing-heals' as const, by: 'singer', rounds: 2 } }
    expect(events(step(s_, { do: 'skill', skill: 'mend', target: W, focus: 0 }), 'heal')[0]!.amount).toBe(0)
  })
  test('she changes the tune', () => {
    const tunes = new Set<string>()
    for (let s_ = s, i = 0; i < 9; i++) { s_ = round({ ...s_, heroines: s_.heroines.map((h) => ({ ...h, hp: h.maxHp })) }); for (const e of events(s_, 'song')) if (e.song) tunes.add(e.song) }
    expect([...tunes].sort()).toEqual(['nothing-heals', 'slow-first'])
  })
})

describe('the Gilded Tails: the faces', () => {
  const s = road('tails'), real = s.foes.find((f) => !f.fake)!, copy = s.foes.find((f) => f.fake)!
  test('five of your own, and only one’s got your friend wrong', () => {
    expect(new Set(s.foes.map((f) => f.guise!.who))).toEqual(new Set(FIVE))
    expect(s.foes.filter((f) => f.guise!.arm !== sheetOf(f.guise!.who).arm)).toEqual([real])
    // Nothing else on screen gives her away.
    for (const f of s.foes) expect([f.maxHp, f.maxShield, f.weak]).toEqual([real.maxHp, real.maxShield, real.weak])
    expect(new Set(Array.from({ length: 40 }, (_, seed) => road('tails', { seed }).foes.findIndex((f) => !f.fake))).size).toBeGreaterThan(2)
  })
  test('each copy you hit is gone, and gives her a tail. One hit on her ends it', () => {
    const wrong = step(turn(s, W), hit('axe', copy.id))
    expect([events(wrong, 'gone'), foe(wrong, real.id).stacks, events(wrong, 'hit'), wrong.over]).toEqual([[{ kind: 'gone', id: copy.id, by: W }], 1, [], null])
    const right = step(turn(s, W), hit('axe', real.id))
    expect([events(right, 'unmasked').length, right.foes.filter((f) => f.hp > 0).length, foe(right, real.id).guise]).toEqual([1, 1, null])
  })
  test('three rounds later she has another go', () => {
    let s_ = step(turn(strong(s), W), hit('axe', real.id))
    for (let i = 0; i < 4; i++) s_ = round({ ...s_, heroines: s_.heroines.map((h) => ({ ...h, hp: h.maxHp })) })
    expect([s_.foes.filter((f) => f.hp > 0).length, s_.foes.filter((f) => !f.fake).map((f) => f.id)]).toEqual([5, [real.id]])
  })
})

describe('flirting', () => {
  test('fills the ring of whoever it’s aimed at', () => { const s = means(road('horde'), 'darer', { move: 'dare', target: S }); expect(her(step(s, guard), S).ring - her(s, S).ring).toBe(25) })
  test('and when it’s you, the one who loves you gains 1 Focus', () => {
    const bonds = [viewBond(M, { tier: 'true-love', bar: 100 }), viewBond(S, { tier: 'friend', bar: 100 })], s = { ...means(road('horde', { bonds }), 'darer', { move: 'grab' }), light: 2 }
    expect(events(step(s, hit('lance', 'bruiser-1')), 'focus')).toContainEqual({ kind: 'focus', id: M, by: 'darer', focus: her(s, M).focus + BOND.sent })
  })
})

describe('who they are', () => {
  test('ninety slots, nine a power, under names the canon uses', () => {
    expect(new Set(SLOTS.map((s) => s.id)).size).toBe(90)
    for (const power of POWERS) expect(SLOTS.filter((s) => s.power === power).map((s) => s.rank).sort()).toEqual([...Array(3).fill('herald'), ...Array(5).fill('lieutenant'), 'queen'])
    expect([slotOf('arclight.outer.lieutenant-1')?.power, slotOf('far-meridian.inner.queen')?.power, slotOf('virelai.outer.herald-3')?.power, slotOf('nowhere')]).toEqual(['horde', 'rime', 'fang', undefined])
    expect(new Set(Object.values(HOOKS)).size).toBe(10)
  })
  test('a lead foe’s sheet comes from the pack, and a bad one says what’s wrong', () => {
    const slot = 'arclight.outer.lieutenant-1', sheet = { weak: ['lance', 'bow', 'dark'] as const, fate: 'ally' as const, threads: [{ heroine: M, kind: 'rivalry' as const }] }
    expect(foeSheetProblems(slot, sheet)).toEqual([])
    expect(foeSheetProblems('orc-1', { weak: ['lance', 'lance'], fate: 'dead', threads: [{}] })).toHaveLength(4)
    for (const { id } of SLOTS) expect(foeSheetProblems(id, foeSheetOf(id)), id).toEqual([])
    const s = prepare(order(`boss.${slot}`, { foes: { [slot]: sheet } }))
    expect([foe(s, 'boss').weak, foe(s, 'boss').thread, her(s, M).ring]).toEqual([['lance', 'bow', 'dark'], M, 50])
    expect(result({ ...s, over: 'won' })?.freed).toEqual([slot])
    expect(result({ ...s, over: 'lost' })?.freed).toBeUndefined()
    expect(FATES).toHaveLength(5)
  })
  test('each kingdom’s first foe plays by the orc’s rules', () => {
    for (const [at, power] of [['aldenmark', null], ['sunreach', 'ember'], ['sylvane', 'fang'], ['northmarch', 'umbral'], ['corvenna', 'dominion']] as const) {
      const s = prepare({ party: [W], bonds: [], encounter: `first.${at}`, seed: 3 })
      expect([s.foes[0]!.power, s.foes[0]!.maxShield, s.crown], at).toEqual([power, 4, false])
      expect(play({ party: [W], bonds: [], encounter: `first.${at}.again`, seed: 3 }, BOTS.saver).over).toBe('won')
    }
  })
})

// About what a five knows by the end of its first road.
const learned = Object.fromEntries(STAND_INS.map((h) => [h.id, skillsOf(h.way).slice(2, 5)])), habits = Object.fromEntries(STAND_INS.map((h) => [h.id, earnedHabits([...FIRST_SKILLS[h.way], ...skillsOf(h.way).slice(2, 5)])]))
const BOSSES = ['boss.bridge', 'boss.arclight.outer.lieutenant-1', 'boss.arclight.inner.lieutenant-1', 'boss.arclight.outer.herald-1']

describe('bosses', () => {
  test('have two turns a round, and a Break takes both', () => {
    for (const id of BOSSES) { const s = prepare(order(id)); expect(s.turns.filter((x) => x === 'boss'), id).toHaveLength(2); expect(seenIntents(foe(s, 'boss')), id).toHaveLength(2) }
    const s = turn(set(strong(prepare(order(BOSSES[1]!))), 'boss', { shield: 1, weak: ['axe'] }), W, ['boss', 'boss'])
    expect(events(step(s, hit('axe', 'boss')), 'skip').map((e) => e.why)).toEqual(['broken', 'broken'])
  })
  test('change their question once, at half', () => {
    for (const id of BOSSES) {
      const s = prepare(order(id)), low = set(s, 'boss', { hp: Math.floor(foe(s, 'boss').maxHp * 0.45) }), after = round(low)
      expect(events(after, 'changes'), id).toEqual([{ kind: 'changes', id: 'boss' }])
      expect(events(round({ ...after, heroines: after.heroines.map((h) => ({ ...h, hp: h.maxHp })) }), 'changes'), id).toEqual([])
    }
  })
  test('the Lieutenant dares the one who can’t hurt her, and later two', () => {
    const foes = { 'arclight.outer.lieutenant-1': { weak: ['axe', 'sword', 'ice', 'dark'], fate: 'court', threads: [] } } as const, s = prepare(order(BOSSES[1]!, { foes }))
    expect(foe(s, 'boss').intent).toMatchObject({ move: 'dare', target: H })
    const later = round(set({ ...s, heroines: s.heroines.map((h) => ({ ...h, hp: 9999, maxHp: 9999 })) }, 'boss', { hp: 1000, intent: null, then: null }))
    expect(foe(later, 'boss').intent).toMatchObject({ move: 'dare', other: expect.any(String) })
  })
  test('the Covenant’s Lieutenant writes her own clauses, and the small print comes later', () => {
    const s = prepare(order(BOSSES[2]!)), boss = foe(s, 'boss')
    expect([boss.locked.length, boss.intent?.move]).toEqual([2, 'offer'])
    const signed = { ...turn(set(s, 'boss', { boss: { phase: 2 } }), W), heroines: s.heroines.map((h) => ({ ...h, hp: 9999, maxHp: 9999, signed: h.id === W ? 'boss' : null, ready: h.id === W })) }
    expect(events(round(signed), 'trouble')).toContainEqual(expect.objectContaining({ id: W, is: 'unbuckled' }))
  })
  test('the Herald’s temper goes up with every hit that doesn’t count, and a Break cools it', () => {
    const s = turn(set(strong(prepare(order(BOSSES[3]!))), 'boss', { weak: ['ice', 'bow', 'dark'], shield: 1 }), W), cross = step(s, hit('axe', 'boss', 2))
    expect(foe(cross, 'boss').stacks).toBe(3)
    expect(foe(step(turn(cross, M), hit('ice', 'boss')), 'boss').stacks).toBe(0)
  })
  test('a five that plays well wins about three times in four, and nobody does with one button', () => {
    for (const id of BOSSES) {
      const well = rate(id, BOTS.player, 200, { learned, habits }).won
      expect(well, id).toBeGreaterThan(0.65)
      expect(well, id).toBeLessThan(0.87)
      expect(rate(id, BOTS.masher, 30, { learned, habits }).won, id).toBe(0)
    }
  }, 60_000)
  test('every power’s road fight is won by playing well, in about three rounds', () => {
    for (const power of POWERS) { const r = rate(`road.${power}`, BOTS.player, 60, { learned, habits }); expect(r.won, power).toBeGreaterThan(0.95); expect(r.rounds, power).toBeLessThan(5) }
  }, 60_000)
})

// Every road's bridge and every five's Lieutenant (docs/foes.md, "Every road's bridge, every five's Lieutenant").
const BRIDGES = ['boss.bridge.corvenna', 'boss.bridge.sunreach', 'boss.bridge.northmarch', 'boss.bridge.sylvane']
const OTHER_LIEUTENANTS = ['nacre.outer', 'nacre.inner', 'cindervale.outer', 'cindervale.inner', 'far-meridian.outer', 'far-meridian.inner', 'virelai.outer', 'virelai.inner'].map((at) => `boss.${at}.lieutenant-1`)
describe('every road’s bosses', () => {
  test('every bridge, every Lieutenant of all fifty, and the dungeon’s boss have a boss’s two turns, and change once at half', () => {
    const lieutenants = SLOTS.filter((s) => s.rank === 'lieutenant').map((s) => `boss.${s.id}`)
    expect(lieutenants).toHaveLength(50)
    for (const id of [...BRIDGES, ...lieutenants, 'cellar.eel']) {
      const s = prepare(order(id)), boss = s.foes.find((f) => f.boss)!
      expect(s.turns.filter((x) => x === boss.id), id).toHaveLength(2)
      const low = set(s, boss.id, { hp: Math.floor(boss.maxHp * 0.45) })
      expect(events(round(low), 'changes'), id).toEqual([{ kind: 'changes', id: boss.id }])
    }
  })
  test('a boss with nothing of her own to change raises something big at half health, unless the gate’s crack took it', () => {
    const at = (tags: string) => { let s = set(strong(prepare(order(`boss.nacre.outer.lieutenant-1${tags}`))), 'boss', { boss: { phase: 2, ...(tags && { tame: true }) } }); const moves: string[] = []; for (let r = 0; r < 4; r++) { s = round({ ...s, heroines: s.heroines.map((h) => ({ ...h, hp: h.maxHp })) }); moves.push(...events(s, 'move').filter((e) => e.id === 'boss').map((e) => e.intent.move)) } return moves }
    expect(at('')).toContain('raise')
    expect(at('+unarmed')).not.toContain('raise')
  })
  test('the cracks change the castle’s bosses: her friends start Broken, her weaknesses are known, and one guard’s gone for a drink', () => {
    const late = prepare(order('boss.bridge.sunreach+late')), plain = prepare(order('boss.bridge.sunreach'))
    expect(late.foes.filter((f) => !f.boss).every((f) => f.broken > 0 && f.shield === 0)).toBe(true)
    expect(round(late).foes.filter((f) => !f.boss).every((f) => f.broken === 0 && f.shield === f.maxShield)).toBe(true)
    expect(plain.foes.find((f) => f.boss)!.known).toEqual([])
    const known = prepare(order('boss.bridge+known')), boss = known.foes.find((f) => f.boss)!
    expect(boss.known).toEqual(boss.weak)
    expect(boss.locked.length).toBeLessThan(prepare(order('boss.bridge')).foes.find((f) => f.boss)!.locked.length)
    expect(prepare(order('boss.virelai.inner.lieutenant-1+owed')).foes).toHaveLength(prepare(order('boss.virelai.inner.lieutenant-1')).foes.length - 1)
  })
  test('a five that plays well wins about three times in four, and nobody does with one button', () => {
    for (const id of [...BRIDGES, ...OTHER_LIEUTENANTS]) {
      const well = rate(id, BOTS.player, 120, { learned, habits }).won
      expect(well, id).toBeGreaterThan(0.62)
      expect(well, id).toBeLessThan(0.9)
      expect(rate(id, BOTS.masher, 20, { learned, habits }).won, id).toBe(0)
    }
  }, 240_000)
})

test('the narrator has a line for a hook when it catches somebody', () => {
  const s = strong(road('horde')), dared = step(means(s, 'darer', { move: 'dare', target: S }), guard)
  expect(cueOf(dared)).toEqual({ line: 'dared', who: 'darer', whom: S })
})

test('any legal move, against every power and boss, and nothing goes out of bounds', () => {
  const caught = new Set<string>(), moves = new Set<string>()
  for (let go = 0; go < 168; go++) {
    const encounter = [...POWERS.map((p) => `road.${p}`), ...BOSSES][go % 14]!, party = Array.from({ length: 5 }, (_, i) => `dealt-${go * 5 + i}`)
    // Half of them know everything and love you. The other half have only just set out, so their fights last longer.
    const o = order(encounter, { party, seed: go * 77 + 5, lunch: 2, learned: {}, ...(go < 84 && {
      guest: true, invited: 2, partyCrown: true, learned: Object.fromEntries(party.map((id) => [id, SKILL_IDS])), bonds: party.map((id) => viewBond(id, { tier: 'true-love', bar: 100 })), vitals: Object.fromEntries(party.map((id) => [id, { hp: 9999, sp: 9999, ring: 100 }])),
    }) })
    let s = prepare(o), dice = go + 1
    for (let n = 0; n < 160 && !s.over; n++) {
      const can = movesOf(s)
      dice = (Math.imul(dice, 1103515245) + 12345) & 0x7fffffff
      const kinds = [...new Set(can.map((m) => (m.do === 'skill' ? m.skill : m.do)))], kind = kinds[(dice >> 9) % kinds.length], some = can.filter((m) => (m.do === 'skill' ? m.skill : m.do) === kind), move = some[(dice >> 16) % some.length]!
      s = step(s, move)
      moves.add(move.do)
      for (const e of s.events) caught.add(e.kind)
      for (const h of s.heroines) {
        expect(h.hp >= 0 && h.hp <= h.maxHp && h.focus >= 0 && h.focus <= 5 && h.ring <= 100, encounter).toBe(true)
        // Whoever has her is there to have her.
        if (h.away) expect(foe(s, h.away.by).hp, encounter).toBeGreaterThan(0)
        if (h.own) expect(s.foes.some((f) => f.look === 'gardener' && f.hp > 0)).toBe(true)
      }
      for (const f of s.foes) { expect(f.hp >= 0 && f.hp <= f.maxHp && f.shield >= 0 && f.shield <= f.maxShield && f.hoard >= 0, encounter).toBe(true); expect(f.hidden || openTo(f).length > 0).toBe(true) }
      if (!s.over) expect(actorOf(s)).not.toBeNull()
    }
    expect(replay(o, s.moves)).toEqual(s)
    expect(JSON.parse(JSON.stringify(s))).toEqual(s)
  }
  for (const kind of ['dared', 'answered', 'clause', 'struck', 'offered', 'signed', 'collects', 'taken', 'freed', 'objected', 'shares', 'chase', 'lunch', 'traded', 'untraded', 'song', 'tended', 'hides', 'spotted', 'faces', 'gone', 'unmasked', 'changes']) expect(caught, kind).toContain(kind)
  expect([...moves]).toEqual(expect.arrayContaining(['sign', 'lunch', 'strike', 'party-crown', 'crown', 'flourish']))
  expect(ARTS).toHaveLength(5)
}, 60_000)
