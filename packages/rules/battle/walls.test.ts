// The power at the walls (docs/siege.md): every castle's power besieges it by its own hook, her leader's post held clean ends it,
// and the bots say each power's siege is a proper challenge that care holds, that all four cracks make a farce of, and that nobody
// holds without the Crown.
import { describe, expect, test } from 'vitest'
import {
  adviseSiege, NEIGHBOURS, ON_THE_WALLS, postOf, POSTS, POWERS, roundOf, SIEGE, siegeRefusal, siegeStep, STAND_INS, startSiege, WALLS,
  type Breach as Crack, type Perks, type Power, type PostId, type Siege, type SiegeCommand,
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
    // A post that stands through the round: one that falls, she never takes from (docs/siege.md, pages.test.ts).
    const s = find('ember', (x) => { const q = roundOf(x)!; return !!q.named && x.round < SIEGE.rounds && leak(x, q.leader!) > 0 && x.hold[q.named] > leak(x, q.named) }), r = roundOf(s)!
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

describe('the five on the walls', () => {
  const sheets = STAND_INS
  const wayOf = (id: string) => sheets.find((s) => s.id === id)!.way
  const who = (way: string) => five.find((id) => wayOf(id) === way)!
  const lit = (p: Partial<Perks>): Perks => ({ friend: false, trusted: false, dating: false, trueLove: false, ...p })
  const plain = (seed = 5, perks?: Record<string, Perks>) => startSiege(five, seed, [], { ...(perks && { perks }) })

  test('each Way has one wall move a siege, and a woman can’t make it twice', () => {
    const s = plain(), warrior = who('warrior')
    const sallied = siegeStep(s, { do: 'move', her: warrior })
    expect(sallied.moved).toEqual([warrior])
    expect(siegeRefusal(sallied, { do: 'move', her: warrior })).toBe('used')
    expect(siegeRefusal(siegeStep(sallied, { do: 'hold' }), { do: 'move', her: warrior })).toBe('used')
  })
  test('Sally halves what comes at her post this round', () => {
    const s = plain(), warrior = who('warrior'), at = postOf(roundOf(s)!, warrior)!
    expect(roundOf(siegeStep(s, { do: 'move', her: warrior }))!.comes[at]).toBe(Math.floor(roundOf(s)!.comes[at] / 2))
  })
  test('Run the wall: a neighbouring post holds off 2 more; only a neighbour', () => {
    const s = plain(), her = who('spellblade'), at = postOf(roundOf(s)!, her)!, n = NEIGHBOURS[at][0]!
    expect(roundOf(siegeStep(s, { do: 'move', her, post: n }))!.holds[n]).toBe(roundOf(s)!.holds[n] + ON_THE_WALLS.run)
    const far = POSTS.find((p) => p !== at && !NEIGHBOURS[at].includes(p))
    if (far) expect(siegeRefusal(s, { do: 'move', her, post: far })).toBe('not-here')
  })
  test('Bring down the ram: 4 less at any post, and a hidden wave shows', () => {
    const s = plain(), her = who('mage')
    expect(roundOf(siegeStep(s, { do: 'move', her, post: 'gate' }))!.comes.gate).toBe(Math.max(0, roundOf(s)!.comes.gate - ON_THE_WALLS.ram))
    const hiding = find('umbral', (x) => roundOf(x)!.hidden)
    expect(roundOf(siegeStep(hiding, { do: 'move', her, post: 'gate' }))!.hidden).toBe(false)
  })
  test('Call the town: every guest holds off 2 more, and one comes when there’s none', () => {
    const s = plain(), her = who('summoner')
    const called = siegeStep(siegeStep(s, { do: 'move', her }), { do: 'hold' }), not = siegeStep(s, { do: 'hold' })
    const through = (x: Siege) => POSTS.reduce((n, p) => n + (x.last![p]?.through ?? 0), 0)
    expect(through(called)).toBeLessThanOrEqual(through(not))
    expect(through(not) - through(called)).toBeLessThanOrEqual(SIEGE.guest + ON_THE_WALLS.town)
  })
  test('Raise the wall: a fallen post stands again with 4, a standing one gets 4 back', () => {
    const her = who('healer'), down = { ...plain(), hold: { ...SIEGE.hold, west: 0, east: 5 } }
    expect(siegeStep(down, { do: 'move', her, post: 'west' }).hold.west).toBe(ON_THE_WALLS.raise)
    expect(siegeStep(down, { do: 'move', her, post: 'east' }).hold.east).toBe(Math.min(SIEGE.hold.east, 5 + ON_THE_WALLS.raise))
    expect(siegeRefusal(plain(), { do: 'move', her, post: 'gate' })).toBe('not-here')
  })
  test('Head Over Heels: she holds off 1 more at her post', () => {
    const s = plain(), her = five[0]!, at = postOf(roundOf(s)!, her)!
    expect(roundOf(plain(5, { [her]: lit({ friend: true, trusted: true, dating: true }) }))!.holds[at]).toBe(roundOf(s)!.holds[at] + ON_THE_WALLS.dating)
  })
  test('Shared Break: a post held clean by a woman who trusts you gives the Crown 1 more Focus next round', () => {
    const perks = Object.fromEntries(five.map((id) => [id, lit({ friend: true, trusted: true })]))
    for (let seed = 1; seed < 50; seed++) {
      const s = plain(seed, perks), r = roundOf(s)!
      if (!POSTS.some((p) => r.comes[p] <= r.holds[p])) continue
      const next = siegeStep(s, { do: 'hold' })
      if (next.over) continue
      expect(roundOf(next)!.focus).toBe(SIEGE.focus + ON_THE_WALLS.trusted)
      return
    }
    throw new Error('No siege had a clean post')
  })
  test('Got Your Back: she takes some of what gets past a neighbour onto her own post, if hers has more left, and it’s a moment', () => {
    const healer = who('healer'), perks = { [healer]: lit({ friend: true }) }
    for (let seed = 1; seed < 100; seed++) {
      const s = plain(seed, perks), r = roundOf(s)!, at = postOf(r, healer)!
      const leaky = NEIGHBOURS[at].filter((n) => r.comes[n] > r.holds[n])
      if (!leaky.length || r.comes[at] > r.holds[at]) continue
      const after = siegeStep(s, { do: 'hold' }), without = siegeStep(plain(seed), { do: 'hold' })
      expect(after.last![at]!.through).toBe(Math.min(ON_THE_WALLS.friendStrong, Math.max(...leaky.map((n) => r.comes[n] - r.holds[n]))))
      expect(POSTS.reduce((n, p) => n + after.last![p]!.through, 0)).toBe(POSTS.reduce((n, p) => n + without.last![p]!.through, 0))
      expect(after.moments).toContainEqual(expect.objectContaining({ kind: 'stood-in-front', by: healer }))
      return
    }
    throw new Error('No siege had a neighbour leaking')
  })
  test('The Crowned Strike: once a siege, with 3 Focus at her post, nothing gets past it and her leader’s hook ends', () => {
    const s = find('thorn', (x) => roundOf(x)!.hook === 'swap'), r = roundOf(s)!, her = r.posts[r.leader!]
    const loved = { ...s, perks: { [her]: lit({ friend: true, trusted: true, dating: true, trueLove: true }) } }
    expect(siegeRefusal(loved, { do: 'strike', her })).toBe('too-little')
    const ready = focusAll(loved, { [r.leader!]: ON_THE_WALLS.strike })
    const struck = siegeStep(siegeStep(ready, { do: 'strike', her }), { do: 'hold' })
    expect(struck.last![r.leader!]!.through).toBe(0)
    expect(struck.walls!.swap).toBeNull()
    expect(struck.struck).toBe(her)
    expect(siegeRefusal(struck, { do: 'strike', her })).toBe('used')
    expect(siegeRefusal(s, { do: 'strike', her })).toBe('not-now')
  })
  test('a held siege tells Life who held the wall and who kept the Crown', () => {
    const held = play(startSiege(five, 11, ['throne', 'gate', 'yard', 'below']), careful)
    expect(held.over).toBe('held')
    expect(held.moments?.some((m) => m.kind === 'held-the-wall' || m.kind === 'kept-the-crown')).toBe(true)
  })
  test('trying again keeps her bonds and what was said, and gives every move back', () => {
    const lost = play(startSiege(five, 1, [], { perks: { [five[0]!]: lit({ friend: true }) } }), none)
    const again = siegeStep(lost, { do: 'again' })
    expect(again.perks).toEqual(lost.perks)
    expect(again.moved ?? []).toEqual([])
  })
})
