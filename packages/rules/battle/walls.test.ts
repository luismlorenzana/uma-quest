// The power at the walls (docs/siege.md): every castle's power besieges it by its own hook, her leader's post held clean ends it,
// and the bots say each power's siege is a proper challenge that care holds, that all four cracks make a farce of, and that nobody
// holds without the Crown.
import { describe, expect, test } from 'vitest'
import {
  adviseSiege, POSTS, POWERS, roundOf, SIEGE, siegeRefusal, siegeStep, STAND_INS, startSiege, WALLS,
  type Breach as Crack, type Power, type PostId, type Siege, type SiegeCommand,
} from './index'

const five = STAND_INS.map((s) => s.id)
type Player = (s: Siege) => SiegeCommand[]
const careful: Player = (s) => adviseSiege(s)
const none: Player = () => [{ do: 'hold' }]
function play(s: Siege, player: Player): Siege {
  for (let n = 0; !s.over; n++) {
    if (n > 20) throw new Error('It never ends')
    for (const c of player(s)) s = siegeStep(s, c)
  }
  return s
}
const rate = (power: Power, cracks: readonly Crack[], player: Player, n = 300) =>
  Array.from({ length: n }, (_, i) => play(startSiege(five, i * 7919 + 3, cracks, { power }), player)).filter((s) => s.over === 'held').length / n

/** A siege of hers, moved on until the round has what's wanted. */
function find(power: Power, want: (s: Siege) => boolean, cracks: readonly Crack[] = []): Siege {
  for (let seed = 1; seed < 400; seed++) {
    let s = startSiege(five, seed, cracks, { power, lunch: true })
    for (let n = 0; n < SIEGE.rounds && !s.over; n++) {
      if (want(s)) return s
      s = siegeStep(s, { do: 'hold' })
    }
  }
  throw new Error(`No siege of the ${power}'s has that`)
}
const focusAll = (s: Siege, at: Partial<Record<PostId, number>>) => Object.entries(at).reduce((x, [post, n]) => siegeStep(x, { do: 'focus', post: post as PostId, n: n ?? 0 }), s)
/** What would get past a post this round, with no Focus. */
const leak = (s: Siege, p: PostId) => { const r = roundOf(s)!; return r.comes[p] - r.holds[p] }
/** Enough of the Crown's Focus at a post that nothing gets past it. */
const cleanAt = (s: Siege, p: PostId) => focusAll(s, { [p]: Math.max(0, Math.ceil(leak(s, p) / SIEGE.perFocus)) })
const bare = (s: Siege): Siege => ({ ...s, power: undefined, walls: undefined })

describe('how hard each power’s siege is', () => {
  test.each(POWERS)('the %s: care holds it between 3 in 5 and 9 in 10, all four cracks every time, and nobody without the Crown', (power) => {
    const held = rate(power, [], careful)
    expect(held).toBeGreaterThanOrEqual(0.6)
    expect(held).toBeLessThanOrEqual(0.9)
    expect(rate(power, ['throne', 'gate', 'yard', 'below'], careful)).toBe(1)
    expect(rate(power, [], none)).toBe(0)
  })
})

describe('her leader', () => {
  test('stands at a post each round, never the same one two rounds running, and only on a post still standing', () => {
    let s = startSiege(five, 7, [], { power: 'horde' }), was: PostId | null = null
    while (!s.over) {
      const r = roundOf(s)!
      expect(r.leader).not.toBeNull()
      expect(r.leader).not.toBe(was)
      expect(s.hold[r.leader!]).toBeGreaterThan(0)
      was = r.leader
      s = siegeStep(s, { do: 'hold' })
    }
  })
  test('her leader’s post held clean ends the hook, and she raises it again two rounds later', () => {
    const s = find('thorn', (x) => { const r = roundOf(x)!; return r.hook === 'swap' && leak(x, r.leader!) <= SIEGE.focus * SIEGE.perFocus })
    const after = siegeStep(cleanAt(s, roundOf(s)!.leader!), { do: 'hold' })
    expect(after.walls!.from).toBe(s.round + WALLS.back)
    expect(after.walls!.swap).toBeNull()
    if (!after.over) expect(roundOf(after)!.hook).toBeNull()
  })
  test('the throne’s crack starts the siege with her hook down', () => {
    expect(roundOf(startSiege(five, 3, ['throne'], { power: 'rime' }))!.hook).toBeNull()
    expect(roundOf(startSiege(five, 3, [], { power: 'rime' }))!.hook).toBe('proposal')
  })
  test('a siege from before the power came to the walls has none of it', () => {
    expect(roundOf(startSiege(five, 3, []))).toMatchObject({ leader: null, hook: null, focus: SIEGE.focus, hidden: false, mends: true })
  })
  test('trying again keeps the power, and the same choices end the same way', () => {
    const lost = play(startSiege(five, 1, [], { power: 'fang', lunch: true }), none)
    expect(siegeStep(lost, { do: 'again' })).toMatchObject({ power: 'fang', lunch: true, round: 1, tries: 1 })
    expect(play(startSiege(five, 21, [], { power: 'tails' }), careful)).toEqual(play(startSiege(five, 21, [], { power: 'tails' }), careful))
  })
})

describe('each hook at the walls', () => {
  test('the dare: no Focus at the dared post, she holds off more there, and held clean the Crown has more next round', () => {
    const s = find('horde', (x) => roundOf(x)!.hook === 'dare'), r = roundOf(s)!
    expect(r.dared).toBe(r.leader)
    expect(siegeRefusal(s, { do: 'focus', post: r.dared!, n: 1 })).toBe('dared')
    expect(r.holds[r.dared!]).toBe(roundOf(bare(s))!.holds[r.dared!] + WALLS.dare.holds)
    const clean = find('horde', (x) => { const q = roundOf(x)!; return q.hook === 'dare' && leak(x, q.dared!) <= 0 })
    const next = siegeStep(clean, { do: 'hold' })
    expect(next.walls!.more).toBe(WALLS.dare.won)
    if (!next.over) expect(roundOf(next)!.focus).toBe(SIEGE.focus + WALLS.dare.won)
  })
  test('the offer: her collector makes her leader’s post harder; signing gives Focus, and she collects unless that post’s held clean', () => {
    const s = find('covenant', (x) => roundOf(x)!.hook === 'offer'), r = roundOf(s)!
    expect(r.comes[r.leader!] - roundOf(bare(s))!.comes[r.leader!]).toBe(WALLS.offer.leader)
    const signed = siegeStep(s, { do: 'sign' })
    expect(roundOf(signed)!.focus).toBe(SIEGE.focus + WALLS.offer.focus)
    expect(siegeRefusal(signed, { do: 'sign' })).toBe('not-now')
    // Unanswered, the collector takes her due.
    const leaky = find('covenant', (x) => { const q = roundOf(x)!; return q.hook === 'offer' && leak(x, q.leader!) > 0 && x.round < SIEGE.rounds })
    const paid = siegeStep(siegeStep(leaky, { do: 'sign' }), { do: 'hold' }), unsigned = siegeStep(leaky, { do: 'hold' })
    expect(POSTS.reduce((n, p) => n + unsigned.hold[p] - paid.hold[p], 0)).toBeGreaterThanOrEqual(WALLS.offer.collects - SIEGE.mend)
    // Answered, nobody collects.
    const fair = find('covenant', (x) => { const q = roundOf(x)!; return q.hook === 'offer' && leak(x, q.leader!) <= (SIEGE.focus + WALLS.offer.focus) * SIEGE.perFocus })
    const free = siegeStep(cleanAt(siegeStep(fair, { do: 'sign' }), roundOf(fair)!.leader!), { do: 'hold' })
    expect(free.last![roundOf(fair)!.leader!]!.through).toBe(0)
    for (const p of POSTS) if (p !== roundOf(fair)!.leader) expect(free.last![p]?.through ?? 0).toBe(Math.max(0, leak(fair, p)))
  })
  test('the song: nothing mends for both sides, then the tide trades what comes at the gate and the yard', () => {
    const still = find('dominion', (x) => roundOf(x)!.tune === 'still'), tide = find('dominion', (x) => roundOf(x)!.tune === 'tide')
    expect(roundOf(still)!.mends).toBe(false)
    const t = roundOf(tide)!, plain = roundOf(bare(tide))!
    expect(t.comes.gate).toBe(plain.comes.yard)
    expect(t.comes.yard).toBe(plain.comes.gate)
  })
  test('the faces: two posts show more, only the real one comes, and Focus aimed at the copy grows her a tail', () => {
    const s = find('tails', (x) => !!roundOf(x)!.faces), r = roundOf(s)!, plain = roundOf(bare(s))!
    const { real, copy } = r.faces!, tails = s.walls!.tails, lead = (p: PostId) => (p === r.leader ? tails : 0)
    expect(r.shows[real]! - plain.comes[real] - lead(real)).toBe(WALLS.faces.more)
    expect(r.shows[copy]! - plain.comes[copy] - lead(copy)).toBe(WALLS.faces.more)
    expect(r.comes[copy]).toBe(r.shows[copy]! - WALLS.faces.more)
    const needed = Math.max(0, Math.ceil(leak(s, copy) / SIEGE.perFocus))
    const aimed = siegeStep(focusAll(s, { [copy]: SIEGE.focus }), { do: 'hold' })
    expect(aimed.walls!.tails).toBe(Math.min(WALLS.faces.tails, tails + SIEGE.focus - needed))
    expect(siegeStep(s, { do: 'hold' }).walls!.tails).toBe(tails)
  })
  test('treasure: she names a woman and takes her next round, unless the Crown’s Focus at her leader’s post makes her drop her', () => {
    const s = find('ember', (x) => { const q = roundOf(x)!; return !!q.named && x.round < SIEGE.rounds && leak(x, q.leader!) > 0 }), r = roundOf(s)!
    const after = siegeStep(s, { do: 'hold' })
    if (!after.over) {
      const t = roundOf(after)!
      expect(t.taken).toBe(r.named)
      expect(t.holds[r.named!]).toBe(0)
      expect(t.focus).toBe(SIEGE.focus + WALLS.treasure.focus)
    }
    const dropped = siegeStep(focusAll(s, { [r.leader!]: WALLS.treasure.drop }), { do: 'hold' })
    expect(dropped.walls!.taken).toBeNull()
    expect(dropped.walls!.from).toBeGreaterThan(s.round + 1)
  })
  test('the dance: half of what gets past one of two posts comes off the other, unless the Crown’s Focus is on either', () => {
    const s = find('velvet', (x) => { const q = roundOf(x)!; return !!q.dance && q.dance.every((p) => leak(x, p) >= 2) }), r = roundOf(s)!
    const [a, b] = r.dance!, ta = leak(s, a), tb = leak(s, b)
    const danced = siegeStep(s, { do: 'hold' })
    expect(danced.last![a]!.through).toBe(ta + Math.floor(tb / WALLS.dance.share))
    expect(danced.last![b]!.through).toBe(tb + Math.floor(ta / WALLS.dance.share))
    expect(siegeStep(focusAll(s, { [a]: 1 }), { do: 'hold' }).last![b]!.through).toBe(tb)
  })
  test('hide and seek: only her leader’s post shows until a point of the Crown’s Focus finds her, and found she hides again three rounds later', () => {
    const s = find('umbral', (x) => roundOf(x)!.hook === 'hide'), r = roundOf(s)!
    expect(r.hidden).toBe(true)
    expect(POSTS.filter((p) => r.shows[p] === null)).toEqual(POSTS.filter((p) => p !== r.leader))
    expect(r.total).toBe(POSTS.reduce((n, p) => n + r.comes[p], 0))
    const found = focusAll(s, { [r.leader!]: 1 })
    expect(roundOf(found)!.hidden).toBe(false)
    expect(siegeStep(found, { do: 'hold' }).walls!.from).toBeGreaterThanOrEqual(s.round + WALLS.hide.back)
  })
  test('the proposal: nobody objecting by the last of three rounds puts a ring on her, and she holds off nothing', () => {
    // On the last round to object, with something getting past both her post and her leader's.
    const s = find('rime', (x) => { const q = roundOf(x)!; return !!q.proposal && q.proposal.until === x.round && x.round < SIEGE.rounds && leak(x, q.proposal.post) > 0 && leak(x, q.leader!) > 0 })
    const her = roundOf(s)!.proposal!.post, after = siegeStep(s, { do: 'hold' })
    expect(after.walls!.ring).toBe(her)
    if (!after.over) expect(roundOf(after)!.holds[her]).toBe(0)
  })
  test('the proposal: her own post held clean is her no, and the hook’s down', () => {
    const s = find('rime', (x) => { const q = roundOf(x)!; return !!q.named && leak(x, q.named) <= SIEGE.focus * SIEGE.perFocus })
    const no = siegeStep(cleanAt(s, roundOf(s)!.named!), { do: 'hold' })
    expect(no.walls).toMatchObject({ proposal: null, ring: null })
    expect(no.walls!.from).toBe(s.round + WALLS.back)
  })
  test('the chase: the pack goes where her leader is, harder every round in a row, and stops for the lunch, once', () => {
    const s = find('fang', (x) => { const q = roundOf(x)!; return !!q.chased && (x.walls!.chase?.run ?? 0) >= 1 })
    const r = roundOf(s)!
    expect(r.chased!.post).toBe(r.leader)
    expect(r.chased!.more).toBe(Math.min(WALLS.chase.most, WALLS.chase.start + s.walls!.chase!.run * WALLS.chase.more))
    const fed = siegeStep(s, { do: 'lunch' })
    expect(roundOf(fed)!.chased).toBeNull()
    expect(siegeRefusal(fed, { do: 'lunch' })).toBe('not-now')
    expect(siegeRefusal(startSiege(five, 9, [], { power: 'fang' }), { do: 'lunch' })).toBe('not-now')
  })
  test('the swap: two trade posts, and each holds off one more, showing off the other’s moves', () => {
    const s = find('thorn', (x) => !!roundOf(x)!.swap), r = roundOf(s)!, [a, b] = r.swap!
    expect(r.posts[a]).toBe(s.posts[b])
    expect(r.posts[b]).toBe(s.posts[a])
    const plain = roundOf({ ...bare(s), posts: r.posts })!
    expect(r.holds[a]).toBe(plain.holds[a] + WALLS.swap.holds)
  })
})
