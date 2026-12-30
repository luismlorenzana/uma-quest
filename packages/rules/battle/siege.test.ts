// The castle siege (docs/siege.md): holding wins, the Crown's Focus goes where the line is thinnest, and the cracks change it.
import { describe, expect, test } from 'vitest'
import { adviseFocus, blockAt, fallen, focusLeft, POSTS, postsFor, roundsOf, SIEGE, siegeRefusal, siegeStep, STAND_INS, startSiege, wavesOf, type Breach as Crack, type PostId, type Siege } from './index'

const five = STAND_INS.map((s) => s.id)
type Player = (s: Siege) => Partial<Record<PostId, number>>
const PLAYERS = {
  /** Where the most would get through. */
  careful: (s) => adviseFocus(s),
  /** Never gives the Crown's Focus to anybody. */
  none: () => ({}),
  /** All of it on the gate, every round. */
  gate: () => ({ gate: SIEGE.focus }),
  /** A point here and there, round the walls, whatever's coming. */
  spread: (s) => Object.fromEntries(POSTS.slice((s.round - 1) % 3, ((s.round - 1) % 3) + SIEGE.focus).map((p) => [p, 1])),
} satisfies Record<string, Player>

function play(s: Siege, player: Player): Siege {
  for (let n = 0; !s.over; n++) {
    if (n > 20) throw new Error('It never ends')
    for (const [post, f] of Object.entries(player(s))) s = siegeStep(s, { do: 'focus', post: post as PostId, n: f ?? 0 })
    s = siegeStep(s, { do: 'hold' })
  }
  return s
}
const rate = (cracks: readonly Crack[], player: Player, n = 300, guests = 0) => Array.from({ length: n }, (_, i) => play(startSiege(five, i * 7919 + 3, cracks, { guests }), player)).filter((s) => s.over === 'held').length / n
const two: readonly (readonly Crack[])[] = [['throne', 'gate'], ['throne', 'yard'], ['gate', 'yard'], ['yard', 'below'], ['gate', 'below'], ['throne', 'below']]

describe('holding', () => {
  test('with no cracks it’s a proper challenge: care holds it most of the time, and nobody holds it without the Crown', () => {
    const careful = rate([], PLAYERS.careful)
    expect(careful).toBeGreaterThan(0.5)
    expect(careful).toBeLessThan(0.9)
    expect(rate([], PLAYERS.none)).toBeLessThan(0.1)
    expect(rate([], PLAYERS.gate)).toBeLessThan(careful - 0.3)
    expect(rate([], PLAYERS.spread)).toBeLessThan(careful - 0.2)
  })
  test('any two cracks make it comfortable', () => { for (const cracks of two) expect(rate(cracks, PLAYERS.careful), cracks.join('+')).toBeGreaterThan(0.9) })
  test('all of them is a farce: it holds without the Crown lifting a finger', () => {
    expect(rate(['throne', 'gate', 'yard', 'below'], PLAYERS.careful)).toBe(1)
    expect(rate(['throne', 'gate', 'yard', 'below'], PLAYERS.none)).toBeGreaterThan(0.85)
  })
  test('a guest from town helps', () => { expect(rate([], PLAYERS.careful, 300, 1)).toBeGreaterThan(rate([], PLAYERS.careful)) })
})

describe('the cracks', () => {
  const plain = startSiege(five, 11, [])
  test('the hammer comes a round late, which is too late; the mum stops the yard’s rush; clause four takes the edge off the last push', () => {
    const base = wavesOf(plain), last = SIEGE.rounds - 1
    expect(wavesOf({ ...plain, cracks: ['gate'] })[last]!.gate).toBeLessThan(base[last]!.gate - SIEGE.hammer + 1)
    expect(wavesOf({ ...plain, cracks: ['yard'] })[2]!.yard).toBeLessThanOrEqual(base[2]!.yard - SIEGE.rush)
    const clause = wavesOf({ ...plain, cracks: ['throne'] })[last]!
    for (const post of POSTS) expect(clause[post]).toBeLessThanOrEqual(base[last]![post])
    expect(POSTS.reduce((n, p) => n + clause[p], 0)).toBeLessThan(POSTS.reduce((n, p) => n + base[last]![p], 0))
  })
  test('from below the first wave never forms, so it’s a round shorter', () => {
    const below = { ...plain, cracks: ['below' as const] }
    expect(roundsOf(below)).toBe(SIEGE.rounds - 1)
    expect(wavesOf(below)).toEqual(wavesOf(plain).slice(1))
  })
})

describe('the rules of it', () => {
  test('each of the five holds the post her Way suits, where she can', () => {
    const posts = postsFor(five)
    expect(new Set(Object.values(posts)).size).toBe(5)
    for (const post of POSTS) expect(blockAt({ posts }, post)).toBe(SIEGE.block + SIEGE.suits)
  })
  test('the Crown has so much Focus a round, it can’t go on a fallen post, and posts change only before the first wave', () => {
    let s = startSiege(five, 5, [])
    expect(siegeRefusal(s, { do: 'focus', post: 'gate', n: SIEGE.focus + 1 })).toBe('too-much')
    s = siegeStep(s, { do: 'focus', post: 'gate', n: 2 })
    expect(focusLeft(s)).toBe(SIEGE.focus - 2)
    expect(siegeRefusal(s, { do: 'focus', post: 'west', n: 2 })).toBe('too-much')
    s = siegeStep(siegeStep(s, { do: 'swap', a: 'gate', b: 'yard' }), { do: 'hold' })
    expect(s.focus).toEqual({})
    expect(siegeRefusal(s, { do: 'swap', a: 'gate', b: 'yard' })).toBe('begun')
    const down = { ...s, hold: { ...s.hold, west: 0 } }
    expect(siegeRefusal(down, { do: 'focus', post: 'west', n: 1 })).toBe('not-here')
  })
  test('what comes at a fallen post goes on to the gate, and three down loses it', () => {
    const s = { ...startSiege(five, 9, []), hold: { gate: 12, west: 0, east: 9, yard: 10, throne: 9 } }
    const after = siegeStep(s, { do: 'hold' }), wave = wavesOf(s)[0]!
    expect(after.last!.gate!.came).toBe(wave.gate + wave.west)
    const nearly = { ...s, hold: { gate: 12, west: 0, east: 0, yard: 1, throne: 9 } }
    const lost = siegeStep(nearly, { do: 'hold' })
    if (fallen(lost).length >= SIEGE.fallen) expect(lost.over).toBe('lost')
  })
  test('a lost siege can be tried again from the first wave, with the same posts, and the same choices end the same way', () => {
    const lost = play(startSiege(five, 1, []), PLAYERS.none)
    expect(lost.over).toBe('lost')
    const again = siegeStep(siegeStep(lost, { do: 'swap', a: 'gate', b: 'yard' }), { do: 'again' })
    expect(again).toMatchObject({ round: 1, over: null, tries: 1, hold: SIEGE.hold })
    expect(play(startSiege(five, 21, ['yard']), PLAYERS.careful)).toEqual(play(startSiege(five, 21, ['yard']), PLAYERS.careful))
    expect(siegeStep(again, { do: 'again' })).toBe(again)
  })
})
