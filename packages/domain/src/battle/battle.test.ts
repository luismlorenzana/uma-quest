import { describe, expect, test } from 'vitest'
import {
  actorOf, advise, FOCUS, fightingLevel, foeIn, leadKind, narratorJokes, otherKind, prepare, refusal, replay, result, sheetOf, STAND_INS, step, WAYS,
  type BattleOrder, type Fight, type Kind, type Move,
} from './index'

const order = (seed: number, id = 'stand-in-warrior', encounter = 'first.aldenmark'): BattleOrder => ({ party: [id], bonds: [], encounter, seed })
const orc = (s: Fight) => foeIn(s, 'bruiser')!
const attack = (kind: Kind, focus = 0): Move => ({ do: 'attack', kind, target: 'bruiser', focus })

/** People who've never seen the game, as rules. */
type Player = (s: Fight, kinds: { lead: Kind; other: Kind }, seed: number) => Move
const finding: (s: Fight, k: { lead: Kind; other: Kind }) => Kind = (s, k) => orc(s).known[0] ?? (s.round === 1 ? k.lead : k.other)
const PLAYERS = {
  oneButton: (_, k) => attack(k.lead),
  neverSpends: (s, k) => attack(finding(s, k)),
  spendsAtOnce: (s, k) => attack(finding(s, k), Math.min(FOCUS.spend, actorOf(s)!.focus)),
  savesForTheBreak: (s) => advise(s)!,
  tapsAnything: (s, k, seed) => {
    const n = ((s.round * 7919 + seed * 104729 + s.heroines[0]!.hp) % 997) / 997
    return attack(n < 0.5 ? k.lead : k.other, Math.min(Math.floor((n * 10) % 4), actorOf(s)!.focus))
  },
} satisfies Record<string, Player>

function play(player: Player, seed: number, id?: string, encounter?: string): Fight {
  let s = prepare(order(seed, id, encounter))
  const sheet = sheetOf(s.order.party[0]!), kinds = { lead: leadKind(sheet), other: otherKind(sheet) }
  for (let n = 0; !s.over; n++) {
    if (n > 60) throw new Error('This fight never ends')
    const next = step(s, player(s, kinds, seed))
    if (next === s) throw new Error('The rules refused a bot')
    s = next
  }
  return s
}
const wins = (player: Player, encounter?: string) => {
  const all = Array.from({ length: 300 }, (_, i) => play(player, i + 1, STAND_INS[i % 5]!.id, encounter))
  const won = all.filter((s) => s.over === 'won')
  return { share: won.length / all.length, turns: won.length ? Math.max(...won.map((s) => s.moves.length)) : 0 }
}

describe('the first fight', () => {
  test('can be lost: one button never wins it, and neither does a player who never spends Focus', () => {
    expect(wins(PLAYERS.oneButton).share).toBe(0)
    expect(wins(PLAYERS.neverSpends).share).toBe(0)
  })
  test('is won with the trick, by every Way, in a few turns', () => {
    for (const player of [PLAYERS.spendsAtOnce, PLAYERS.savesForTheBreak]) expect(wins(player)).toMatchObject({ share: 1 })
    expect(wins(PLAYERS.savesForTheBreak).turns).toBeLessThanOrEqual(6)
  })
  test('saving Focus is quicker than spending it as it comes', () => {
    expect(wins(PLAYERS.savesForTheBreak).turns).toBeLessThan(wins(PLAYERS.spendsAtOnce).turns)
  })
  test('tapping anything wins some and loses some', () => {
    const { share } = wins(PLAYERS.tapsAnything)
    expect(share).toBeGreaterThan(0.25)
    expect(share).toBeLessThan(0.65)
  })
  test('another try starts with the Crown there, and is no harder', () => {
    expect(prepare(order(1)).crown).toBe(false)
    const again = prepare(order(1, undefined, 'first.aldenmark.again'))
    expect([again.crown, again.heroines[0]!.focus]).toEqual([true, FOCUS.start])
    expect(wins(PLAYERS.savesForTheBreak, 'first.aldenmark.again').share).toBe(1)
  })
  test('works for a Heroine nobody has written a sheet for', () => {
    for (const id of ['somebody-new', 'soul-00000000-0000-4000-8000-000000000001', '100101', 'another-one']) expect(play(PLAYERS.savesForTheBreak, 3, id).over).toBe('won')
  })
})

describe('the rules', () => {
  test('the same order and moves always make the same fight', () => {
    const s = play(PLAYERS.tapsAnything, 11)
    expect(replay(s.order, s.moves)).toEqual(s)
    // A save goes through JSON.
    expect(JSON.parse(JSON.stringify(s))).toEqual(s)
  })
  test('this fight still plays as it did when it was recorded', () => {
    const moves = [attack('axe'), attack('fire'), attack('fire'), attack('fire', 1), attack('fire', 2)]
    const s = replay(order(7), moves)
    expect({ over: s.over, round: s.round, hers: s.heroines[0]!.hp, focus: s.heroines[0]!.focus, turns: s.moves.length }).toMatchInlineSnapshot(`
      {
        "focus": 0,
        "hers": 378,
        "over": "won",
        "round": 5,
        "turns": 5,
      }
    `)
  })
  test('Focus comes with the Crown, then one a turn, and none after spending', () => {
    let s = prepare(order(1))
    expect(actorOf(s)!.focus).toBe(0)
    s = step(s, attack('axe'))
    expect(s.events.some((e) => e.kind === 'crown')).toBe(true)
    expect(actorOf(s)!.focus).toBe(1)
    s = step(s, attack('fire'))
    expect(actorOf(s)!.focus).toBe(2)
    s = step(s, attack('fire', 1))
    expect(actorOf(s)!.focus).toBe(1)
    s = step(s, attack('axe'))
    expect(actorOf(s)?.focus ?? 2).toBe(2)
  })
  test('a right hit finds the weakness and takes a point; a wrong one does neither', () => {
    const wrong = step(prepare(order(1)), attack('axe')), right = step(prepare(order(1)), attack('fire'))
    expect([orc(wrong).shield, orc(wrong).known]).toEqual([4, []])
    expect([orc(right).shield, orc(right).known]).toEqual([3, ['fire']])
  })
  test('a Break stops the raised move, takes this round and the next, and she comes back first', () => {
    const s = replay(order(1), [attack('axe'), attack('fire'), attack('fire'), attack('fire', 1)])
    expect(s.events).toContainEqual(expect.objectContaining({ kind: 'break', raised: true }))
    expect(s.events).toContainEqual({ kind: 'skip', id: 'bruiser', why: 'broken' })
    expect(s.events.some((e) => e.kind === 'hurt')).toBe(false)
    expect([s.round, orc(s).broken, orc(s).raised]).toEqual([5, 1, 0])
    const later = step(s, attack('axe'))
    expect(later.events).toContainEqual({ kind: 'back', id: 'bruiser' })
    expect([orc(later).shield, later.turns[0]]).toEqual([4, 'bruiser'])
    expect(later.moments).toEqual([{ kind: 'stopped-it-in-time', by: 'stand-in-warrior', foe: 'bruiser' }])
  })
  test('a move the rules refuse changes nothing, and says why', () => {
    const s = prepare(order(1))
    const cases: [Move, string][] = [[{ do: 'guard' }, 'not-yet-taught'], [attack('ice'), 'not-hers'], [attack('axe', 1), 'focus'], [attack('axe', 0.5), 'focus'], [{ ...attack('axe'), target: 'nobody' } as Move, 'no-target']]
    for (const [move, why] of cases) { expect(refusal(s, move)).toBe(why); expect(step(s, move)).toBe(s) }
    const done = play(PLAYERS.oneButton, 1)
    expect(refusal(done, attack('axe'))).toBe('over')
  })
  test('the report says who fought, and takes Vow only from a bond', () => {
    expect(result(prepare(order(1)))).toBeNull()
    expect(result(play(PLAYERS.oneButton, 1))).toEqual({ encounter: 'first.aldenmark', won: false, fought: ['stand-in-warrior'], barSpent: {}, moments: [] })
    const perks = { friend: true, trusted: false, dating: false, trueLove: false }
    const bonded = { ...order(1), bonds: [{ heroine: 'stand-in-warrior', tier: 'friend' as const, bar: 40, perks }] }
    expect(result(replay(bonded, play(PLAYERS.savesForTheBreak, 1).moves))?.barSpent).toEqual({ 'stand-in-warrior': 1 })
  })
})

test('a dealt sheet is always the same one, and the stand-ins cover all ten kinds', () => {
  expect(sheetOf('somebody-new')).toEqual(sheetOf('somebody-new'))
  expect(new Set(STAND_INS.flatMap((s) => [s.arm, s.art])).size).toBe(10)
  expect(new Set(STAND_INS.map((s) => s.way))).toEqual(new Set(WAYS))
})

test("the owner's three choices each change in one place", () => {
  expect([fightingLevel(9, 3), fightingLevel(9, 3, { flirtMayCost: 'a-turn', level: 'own', jokesStop: 'crownings-and-dimmed' })]).toEqual([9, 3])
  const boss = { dimmed: false, crowning: false, boss: true, half: true }
  expect(narratorJokes(boss)).toBe(true)
  expect(narratorJokes(boss, { flirtMayCost: 'a-turn', level: 'shared', jokesStop: 'every-boss-at-half' })).toBe(false)
  expect(narratorJokes({ ...boss, dimmed: true })).toBe(false)
})
