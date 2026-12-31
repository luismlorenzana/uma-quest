// The castle siege (docs/siege.md; canon `games/quest/battle.md`, "The castle and the siege"): the bigger mode, and a defence.
// Each of the five holds a post on the walls, the gate, the yard or the throne. A wave shows where it'll push before it comes, you
// give the Crown's Focus where the line is thinnest, and the five win by holding for the siege's rounds. The cracks opened in town
// change the waves, and the castle's power comes at the walls by its own hook ("The power at the walls"). Pure and seeded: the same
// siege and the same choices always end the same way.
import type { HeroineId, Moment } from './contracts'
import { sheetOf, type Sheet, type Way } from './kinds'
import { HOOKS, type Power } from './powers'
import { LAW } from './laws'
import { UPKEEP } from './upkeep'
import { roll } from './run'
import type { Breach as Crack } from './trip'

export const POSTS = ['gate', 'west', 'east', 'yard', 'throne'] as const
export type PostId = typeof POSTS[number]
/** Every number, in one place. */
export const SIEGE = {
  rounds: 6,
  /** How much each post can take before it falls. */
  hold: { gate: 13, west: 9, east: 9, yard: 10, throne: 9 } as Readonly<Record<PostId, number>>,
  /** The Crown's Focus, every round. */
  focus: 3,
  /** What a Heroine holds off at her post, and how much more at the post her Way suits. */
  block: 2, suits: 1,
  /** What each point of the Crown's Focus holds off there. */
  perFocus: 2,
  /** The Healer mends the weakest post still standing, at the end of every round. */
  mend: 2,
  /** A guest from town holds off one wherever it's heaviest. */
  guest: 1,
  /** Three posts down, or the gate, and the castle's lost. */
  fallen: 3,
  /** How hard the first wave comes at each post, how much harder every round after, and how much it varies. One wall is the hard
   * one each round. */
  wave: { gate: 4, wall: 2, yard: 2, throne: 1, climb: 0.5, side: 3, spread: 3 },
  /** The yard's rush, the Toll Hammer on the gate, and how much harder the Lieutenant's last push is. */
  rush: 5, hammer: 6, last: 1.3,
  /** What a crack takes off its part of the castle, every round: the gate's ram comes late, the yard's busy with somebody's mum,
   * and the throne's Lieutenant has a weakness she can't sign away. */
  eased: 4,
} as const
/** The power at the walls (docs/siege.md): her leader, and what each hook does there. Starting points, tuned by the bots. */
export const WALLS: {
  leader: number; back: number; dare: { holds: number; won: number }; offer: { focus: number; collects: number; leader: number }; song: { tide: boolean; extras: boolean }
  faces: { more: number; tails: number; back: number }; treasure: { drop: number; away: number; focus: number; rest: number }; dance: { share: number; either: boolean }; hide: { back: number }
  proposal: { rounds: number }; chase: { start: number; more: number; most: number }; swap: { holds: number }; most: number
} = {
  /** How much harder the leader's post comes (only her hook makes it harder), and how many rounds after a held-clean leader's post the
   * hook's raised again. */
  leader: 0, back: 2,
  /** The dare: what the dared woman holds off besides, and the Crown's Focus next round if she holds it clean. */
  dare: { holds: 1, won: 1 },
  /** The offer: the Crown's Focus a signature gives, what the collector takes, and how much harder the leader's post comes with the
   * collector standing at it. */
  offer: { focus: 2, collects: 4, leader: 3 },
  /** The song: the second tune, after "nothing mends". */
  song: { tide: true, extras: false },
  /** The faces: how much more each face shows, the most tails she grows, and how long they're gone once her leader's post is held clean. */
  faces: { more: 1, tails: 3, back: 3 },
  /** Treasure: the Crown's Focus at the leader's post that makes her drop her, how long she's away, the Focus while she is, and how
   * many rounds after she's back before she names anybody again. */
  treasure: { drop: 3, away: 2, focus: 1, rest: 2 },
  /** The dance: what gets past one comes off the other, divided by this. */
  dance: { share: 2, either: true },
  /** Hide and seek: found, she hides again this many rounds later. */
  hide: { back: 3 },
  /** The proposal: rounds to object, counting the one she proposes in. */
  proposal: { rounds: 3 },
  /** The chase: how much more at the chased post, how much more again each round in a row, and the most. */
  chase: { start: 0, more: 1, most: 3 },
  /** The swap: what each of the two who've traded holds off besides, showing off the other's moves. */
  swap: { holds: 1 },
  /** The Crown's Focus a round, with everything that adds to it. */
  most: 5,
}
export type Hook = typeof HOOKS[Power]

/** The post each Way holds best. */
export const SUITS: Readonly<Record<Way, PostId>> = { warrior: 'gate', spellblade: 'east', mage: 'west', summoner: 'throne', healer: 'yard' }
/** Who stands by whom: the gate by both walls and the yard, each wall by the gate and the yard, the yard by all four, the throne by the yard. */
export const NEIGHBOURS: Readonly<Record<PostId, readonly PostId[]>> = { gate: ['west', 'east', 'yard'], west: ['gate', 'yard'], east: ['gate', 'yard'], yard: ['gate', 'west', 'east', 'throne'], throne: ['yard'] }

export type Wave = Readonly<Record<PostId, number>>
/** The five on the walls (docs/siege.md): each Way's one wall move a siege, and what her lit perks do on the walls. */
export const MOVES = { warrior: 'sally', spellblade: 'run', mage: 'ram', summoner: 'town', healer: 'raise' } as const satisfies Record<Way, string>
export type WallMove = typeof MOVES[Way]
export const ON_THE_WALLS: { run: number; ram: number; town: number; raise: number; friend: number; friendStrong: number; dating: number; trusted: number; strike: number } = {
  /** Run the wall: what the neighbouring post holds off besides. Bring down the ram: how much less at a post. */
  run: 2, ram: 4,
  /** Call the town: what each guest holds off besides, and the guest who comes when there's none. */
  town: 2,
  /** Raise the wall: what a post gets back, or stands again with. */
  raise: 4,
  /** Got Your Back: what she takes off a neighbour's post, or a Warrior or a Healer. Head Over Heels: what she holds off besides.
   * Shared Break: the Crown's Focus next round. The Crowned Strike: the Crown's Focus it takes at her post. */
  friend: 1, friendStrong: 2, dating: 1, trusted: 1, strike: 3,
}
/** Which of her four perks are lit, as the shared contract lights them. */
export interface Perks { friend: boolean; trusted: boolean; dating: boolean; trueLove: boolean }
/** What the castle's power is doing that lasts from one round to the next. */
export interface Walls {
  /** Her hook's up from this round on, and down before it. */
  from: number
  /** Where her leader stood last round: never the same post two rounds running. */
  was: PostId | null
  /** More of the Crown's Focus this round: a dare held clean last round. */
  more: number
  /** The offer, signed this round. */
  signed: boolean
  /** The faces: a tail for each point of the Crown's Focus put on a copy. Her leader's post comes that much harder. */
  tails: number
  /** Treasure: who she's taken, by her post, and the last round she's away. */
  taken: { post: PostId; until: number } | null
  /** The proposal: to whom, by her post, and the last round to object. */
  proposal: { post: PostId; until: number } | null
  /** Nobody objected: she sits out, by her post, admiring the ring. */
  ring: PostId | null
  /** The chase: where the pack went last, after her leader, and how many rounds in a row it's gone on. */
  chase: { post: PostId; run: number } | null
  /** The swap: the two posts whose women have traded. */
  swap: readonly [PostId, PostId] | null
  /** The round the Packed Lunch was thrown, once a siege. */
  fed: number | null
}
export interface Siege {
  seed: number
  party: HeroineId[]
  sheets?: readonly Sheet[]
  /** Who holds each post. */
  posts: Record<PostId, HeroineId>
  hold: Record<PostId, number>
  /** The cracks you came with, by what each changes: a part of the castle eased, or the way in from below. They change the waves,
   * and nothing else. */
  cracks: Crack[]
  /** Guests you brought from town. */
  guests: number
  /** The round to come, from 1. */
  round: number
  /** Where the Crown's Focus goes this round. */
  focus: Partial<Record<PostId, number>>
  /** What the last round did, post by post: how hard it came, and what got through. */
  last: Partial<Record<PostId, { came: number; through: number }>> | null
  over: 'held' | 'lost' | null
  tries: number
  /** The castle's power: the five's Lieutenant's. A siege from before it came to the walls has none. */
  power?: Power
  /** Whether the five carry a Packed Lunch to throw. */
  lunch?: boolean
  walls?: Walls
  /** Which perks each of the five has lit, read once when the siege begins. None: nobody's bonds are on the walls. */
  perks?: Readonly<Record<HeroineId, Perks>>
  /** Who's used her wall move this siege, and the moves made this round, before the wave. */
  moved?: HeroineId[]
  now?: { her: HeroineId; post?: PostId }[]
  /** The Crowned Strike: made this round, and used this siege. */
  striking?: HeroineId | null
  struck?: HeroineId | null
  /** The Crown's Focus a Shared Break gives this round. */
  shared?: number
  /** Who did what for whom on the walls, for Life to talk about. */
  moments?: Moment[]
  /** The levy (docs/realm.md, "A castle's Law"): how much sturdier the gate is. */
  sturdy?: number
  /** The walls' stores that were short (docs/upkeep.md): every post holds this much less. */
  weak?: number
}
export type SiegeCommand =
  /** Before the first wave: two of the five change posts. */
  | { do: 'swap'; a: PostId; b: PostId }
  /** The Crown's Focus at a post this round, from none to all of it. */
  | { do: 'focus'; post: PostId; n: number }
  /** The offer's contract, signed. */
  | { do: 'sign' }
  /** The Packed Lunch, thrown to the pack. */
  | { do: 'lunch' }
  /** Her wall move, once a siege: where it needs a post, the post. */
  | { do: 'move'; her: HeroineId; post?: PostId }
  /** The Crowned Strike, at True Love, with 3 of the Crown's Focus at her post. */
  | { do: 'strike'; her: HeroineId }
  /** The wave comes. */
  | { do: 'hold' }
  /** Lost, and tried again from the first wave. */
  | { do: 'again' }

/** Each of the five at the post her Way suits, where she can; the rest wherever's left. */
export function postsFor(party: readonly HeroineId[], sheets: readonly Sheet[] = []): Record<PostId, HeroineId> {
  const posts: Partial<Record<PostId, HeroineId>> = {}, left: HeroineId[] = []
  for (const her of party) { const best = SUITS[sheetOf(her, sheets).way]; if (posts[best]) left.push(her); else posts[best] = her }
  for (const post of POSTS) if (!posts[post]) posts[post] = left.shift()!
  return posts as Record<PostId, HeroineId>
}
export interface SiegeOptions { sheets?: readonly Sheet[]; guests?: number; tries?: number; power?: Power; lunch?: boolean; perks?: Readonly<Record<HeroineId, Perks>>; /** The levy is the law in its kingdom. */ levy?: boolean; /** How many of the walls' stores are short. */ short?: number }
export function startSiege(party: readonly HeroineId[], seed: number, cracks: readonly Crack[], o: SiegeOptions = {}): Siege {
  if (party.length !== 5) throw new RangeError('A siege takes five')
  return {
    seed: seed | 0, party: [...party], ...(o.sheets?.length && { sheets: [...o.sheets] }), posts: postsFor(party, o.sheets), hold: Object.fromEntries(POSTS.map((p) => [p, mostOf({ ...(o.levy && { sturdy: LAW.levy.gate }), ...(o.short && { weak: o.short * UPKEEP.short }) }, p)])) as Record<PostId, number>, cracks: [...cracks], guests: o.guests ?? 0,
    ...(o.short && { weak: o.short * UPKEEP.short }),
    // The levy: a sturdier gate, and more of the Crown's Focus in the first round.
    ...(o.levy && { sturdy: LAW.levy.gate, shared: LAW.levy.focus }),
    round: 1, focus: {}, last: null, over: null, tries: o.tries ?? 0,
    ...(o.perks && { perks: o.perks }),
    ...(o.power && {
      power: o.power, ...(o.lunch && { lunch: true }),
      // The throne's crack: the Lieutenant's weakness is known, and her hook's down for the first round.
      walls: { from: cracks.includes('throne') ? 2 : 1, was: null, more: 0, signed: false, tails: 0, taken: null, proposal: null, ring: null, chase: null, swap: null, fed: null },
    }),
  }
}

/** How many rounds it lasts: one fewer if you came up from below, before the first wave could form. */
export const roundsOf = (s: Pick<Siege, 'cracks'>): number => SIEGE.rounds - (s.cracks.includes('below') ? 1 : 0)
/** Every wave, with the rush and the hammer or without them (the song's "nothing mends" stops both). */
function wavesWith(s: Pick<Siege, 'seed' | 'cracks' | 'tries'>, extras: boolean): Wave[] {
  const dice = { dice: (s.seed ^ Math.imul(s.tries + 1, 0x9e3779b1)) | 0 }, n = SIEGE.rounds
  const { wave } = SIEGE
  const waves = Array.from({ length: n }, (_, i): Record<PostId, number> => {
    // Each round harder than the last, and one wall harder than the other.
    const up = Math.floor(i * wave.climb), side = roll(dice) < 0.5, more = () => Math.floor(roll(dice) * wave.spread)
    const eased = (crack: Crack) => (s.cracks.includes(crack) ? SIEGE.eased : 0)
    return {
      gate: Math.max(0, wave.gate + up + more() - eased('gate')), west: wave.wall + up + (side ? wave.side : 0) + more(), east: wave.wall + up + (side ? 0 : wave.side) + more(),
      yard: Math.max(0, wave.yard + Math.floor(up / 2) + more() - eased('yard')), throne: Math.max(0, wave.throne + Math.floor(up / 2) + more() - eased('throne')),
    }
  })
  // The yard's rush, in the middle of it, unless the yard's crack is open (in the first town, the Champion's mum has turned up).
  if (extras && !s.cracks.includes('yard')) waves[2]!.yard += SIEGE.rush
  // The hammer on the gate, in the last round, unless the gate's crack is open (the first town's Toll Hammer comes a round late).
  if (extras && !s.cracks.includes('gate')) waves[n - 1]!.gate += SIEGE.hammer
  // The Lieutenant's last push, unless the throne's crack is open (the first town's clause four).
  if (!s.cracks.includes('throne')) for (const post of POSTS) waves[n - 1]![post] = Math.round(waves[n - 1]![post] * SIEGE.last)
  // From below, the first wave never forms.
  return s.cracks.includes('below') ? waves.slice(1) : waves
}
/** Every wave of it, in order, before the castle's power does anything. It's known from the start: each shows where it'll push before
 * it comes. */
export const wavesOf = (s: Pick<Siege, 'seed' | 'cracks' | 'tries'>): Wave[] => wavesWith(s, true)

/** What she holds off at her post, without the Crown. */
export const blockAt = (s: Pick<Siege, 'posts' | 'sheets'>, post: PostId): number => SIEGE.block + (SUITS[sheetOf(s.posts[post], s.sheets).way] === post ? SIEGE.suits : 0)
export const fallen = (s: Pick<Siege, 'hold'>): PostId[] => POSTS.filter((p) => s.hold[p] <= 0)
/** The most a post can take: the gate's more under the levy. */
export const mostOf = (s: Pick<Siege, 'sturdy' | 'weak'>, p: PostId): number => Math.max(1, SIEGE.hold[p] + (p === 'gate' ? s.sturdy ?? 0 : 0) - (s.weak ?? 0))
/** Who mends the line: the Healer, if there is one. */
const healerOf = (s: Siege): HeroineId | undefined => s.party.find((id) => sheetOf(id, s.sheets).way === 'healer')

/** This round, as the wall sees it: what the wave shows and what really comes, who holds what, and what the castle's power is doing. */
export interface Round {
  /** What the wave shows at each post, or null where hide and seek keeps it from you. */
  shows: Record<PostId, number | null>
  /** How much comes in all, which always shows. */
  total: number
  /** What really comes at each post: a copy's face comes to nothing. */
  comes: Record<PostId, number>
  /** Who holds each post this round (the swap trades two). */
  posts: Record<PostId, HeroineId>
  /** What each post holds off before the Crown's Focus. */
  holds: Record<PostId, number>
  /** The Crown's Focus this round. */
  focus: number
  /** Where the power's leader stands, and her hook if it's up. */
  leader: PostId | null
  hook: Hook | null
  /** The dare: the post the Crown's Focus can't go to. */
  dared: PostId | null
  /** The song's tune: nothing mends, or the tide's in. */
  tune: 'still' | 'tide' | null
  /** The faces: the real one, and the copy holding the wrong arm. */
  faces: { real: PostId; copy: PostId } | null
  /** Treasure: whose post she names this round; the proposal: to whose post she proposes. */
  named: PostId | null
  /** Treasure: whose post has nobody on it this round. */
  taken: PostId | null
  proposal: Walls['proposal']
  ring: PostId | null
  /** The dance: the two posts that share what gets past. */
  dance: readonly [PostId, PostId] | null
  /** The chase: the post the pack's after, and how much more there. */
  chased: { post: PostId; more: number } | null
  swap: readonly [PostId, PostId] | null
  /** Hide and seek, and nobody's found her yet. */
  hidden: boolean
  /** Whether the Healer mends at the end of it. */
  mends: boolean
}
const PAIRS: readonly (readonly [PostId, PostId])[] = POSTS.flatMap((a, i) => NEIGHBOURS[a].filter((b) => POSTS.indexOf(b) > i).map((b) => [a, b] as const))
/** The round's deal: the posts in an order the power picks from, and a coin. Known from the seed, as the waves are. */
function dealOf(s: Siege): { order: PostId[]; coin: number } {
  const dice = { dice: (s.seed ^ Math.imul(s.tries + 1, 0x9e3779b1) ^ Math.imul(s.round, 0x85ebca6b) ^ 0x51ed27) | 0 }
  const order = [...POSTS]
  for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(roll(dice) * (i + 1)); [order[i], order[j]] = [order[j]!, order[i]!] }
  return { order, coin: roll(dice) }
}
export function roundOf(s: Siege): Round | null {
  if (s.over) return null
  const w = s.walls, up = (p: PostId) => s.hold[p] > 0, standing = POSTS.filter(up)
  const plain = (wave: Wave): Round => ({
    shows: { ...wave }, total: POSTS.reduce((n, p) => n + wave[p], 0), comes: { ...wave }, posts: { ...s.posts }, holds: Object.fromEntries(POSTS.map((p) => [p, blockAt(s, p)])) as Record<PostId, number>,
    focus: SIEGE.focus, leader: null, hook: null, dared: null, tune: null, faces: null, named: null, taken: null, proposal: null, ring: null, dance: null, chased: null, swap: null, hidden: false, mends: true,
  })
  const base = wavesOf(s)[s.round - 1]
  if (!base) return null
  if (!s.power || !w) return withTheFive(s, plain(base))
  const { order, coin } = dealOf(s), hook = s.round >= w.from ? HOOKS[s.power] : null
  const leader = order.find((p) => up(p) && p !== w.was) ?? order.find(up) ?? 'gate'
  const others = order.filter((p) => up(p) && p !== leader)
  const tune = hook === 'song' ? (Math.floor((s.round - 1) / 2) % 2 === 0 ? 'still' : 'tide') : null
  const wave: Record<PostId, number> = { ...(tune === 'still' && WALLS.song.extras ? wavesWith(s, false)[s.round - 1]! : base) }
  if (tune === 'tide' && WALLS.song.tide) [wave.gate, wave.yard] = [wave.yard, wave.gate]
  wave[leader] += WALLS.leader + w.tails + (hook === 'offer' ? WALLS.offer.leader : 0)
  const shown = { ...wave }
  const pair = PAIRS.find(([a, b]) => up(a) && up(b) && order.indexOf(a) < 3 && order.indexOf(b) < 3) ?? PAIRS.find(([a, b]) => up(a) && up(b)) ?? null
  const swap = hook === 'swap' ? (w.swap ?? pair) : null
  const posts = { ...s.posts }
  if (swap) [posts[swap[0]], posts[swap[1]]] = [s.posts[swap[1]], s.posts[swap[0]]]
  const faces = hook === 'faces' && others.length >= 2 ? (coin < 0.5 ? { real: others[0]!, copy: others[1]! } : { real: others[1]!, copy: others[0]! }) : null
  if (faces) { shown[faces.real] += WALLS.faces.more; shown[faces.copy] += WALLS.faces.more; wave[faces.real] += WALLS.faces.more }
  const fed = w.fed === s.round
  const chasing = hook === 'chase' && !fed ? leader : null
  const chased = chasing ? { post: chasing, more: Math.min(WALLS.chase.most, WALLS.chase.start + (w.chase?.run ?? 0) * WALLS.chase.more) } : null
  if (chased) { shown[chased.post] += chased.more; wave[chased.post] += chased.more }
  const named = (hook === 'treasure' && !w.taken) || (hook === 'proposal' && !w.proposal && !w.ring) ? others[0] ?? null : null
  const taken = w.taken && s.round <= w.taken.until ? w.taken.post : null
  const dared = hook === 'dare' ? leader : null
  const away = (p: PostId) => p === taken || p === w.ring
  const holds = Object.fromEntries(POSTS.map((p) => [p, (away(p) ? 0 : blockAt({ posts, ...(s.sheets && { sheets: s.sheets }) }, p) + (swap?.includes(p) ? WALLS.swap.holds : 0)) + (p === dared ? WALLS.dare.holds : 0)])) as Record<PostId, number>
  const focus = Math.min(WALLS.most, SIEGE.focus + w.more + (w.signed ? WALLS.offer.focus : 0) + (taken ? WALLS.treasure.focus : 0))
  const hidden = hook === 'hide' && !((s.focus[leader] ?? 0) >= 1)
  return withTheFive(s, {
    shows: Object.fromEntries(POSTS.map((p) => [p, hidden && p !== leader ? null : shown[p]])) as Record<PostId, number | null>,
    total: POSTS.reduce((n, p) => n + shown[p], 0), comes: wave, posts, holds, focus, leader, hook, dared, tune, faces, named, taken,
    proposal: w.proposal, ring: w.ring, dance: hook === 'dance' ? pair : null, chased, swap, hidden, mends: tune !== 'still',
  })
}
/** Where she stands this round. */
export const postOf = (r: Pick<Round, 'posts'>, her: HeroineId): PostId | undefined => POSTS.find((p) => r.posts[p] === her)
/** What the five do to the round: the moves made before the wave, and the perks their bonds light. */
function withTheFive(s: Siege, r: Round): Round {
  const comes = { ...r.comes }, holds = { ...r.holds }, away = (p: PostId) => p === r.taken || p === r.ring
  for (const p of POSTS) if (!away(p) && s.perks?.[r.posts[p]]?.dating) holds[p] += ON_THE_WALLS.dating
  let found = false
  for (const { her, post } of s.now ?? []) {
    const move = MOVES[sheetOf(her, s.sheets).way], at = postOf(r, her)
    if (move === 'sally' && at) comes[at] = Math.floor(comes[at] / 2)
    if (move === 'run' && post) holds[post] += ON_THE_WALLS.run
    if (move === 'ram' && post) { comes[post] = Math.max(0, comes[post] - ON_THE_WALLS.ram); found = true }
  }
  const hidden = r.hidden && !found, copy = r.faces?.copy
  const shown = (p: PostId) => comes[p] + (p === copy ? WALLS.faces.more : 0)
  return {
    ...r, comes, holds, hidden, focus: Math.min(WALLS.most, r.focus + (s.shared ?? 0)),
    shows: Object.fromEntries(POSTS.map((p) => [p, hidden && p !== r.leader ? null : shown(p)])) as Record<PostId, number | null>,
    total: POSTS.reduce((n, p) => n + shown(p), 0),
  }
}
/** The wave to come, as it'll really land, or none when it's over. */
export const waveOf = (s: Siege): Wave | null => roundOf(s)?.comes ?? null
export const focusLeft = (s: Siege): number => (roundOf(s)?.focus ?? SIEGE.focus) - Object.values(s.focus).reduce((n, f) => n + (f ?? 0), 0)

export type SiegeWhy = 'over' | 'begun' | 'not-here' | 'too-much' | 'dared' | 'not-now' | 'used' | 'away' | 'too-little'
export function siegeRefusal(s: Siege, c: SiegeCommand): SiegeWhy | null {
  const round = roundOf(s)
  switch (c.do) {
    case 'swap': return s.over ? 'over' : s.round > 1 ? 'begun' : c.a === c.b || !POSTS.includes(c.a) || !POSTS.includes(c.b) ? 'not-here' : null
    case 'focus': return s.over ? 'over' : !POSTS.includes(c.post) || s.hold[c.post] <= 0 ? 'not-here' : round?.dared === c.post && c.n > 0 ? 'dared'
      : c.n < 0 || !Number.isInteger(c.n) || c.n - (s.focus[c.post] ?? 0) > focusLeft(s) ? 'too-much' : null
    case 'sign': return s.over ? 'over' : round?.hook === 'offer' && !s.walls?.signed ? null : 'not-now'
    case 'lunch': return s.over ? 'over' : round?.hook === 'chase' && round.chased && s.lunch && s.walls?.fed === null ? null : 'not-now'
    case 'move': {
      if (s.over) return 'over'
      if (!s.party.includes(c.her) || !round) return 'not-here'
      if (s.moved?.includes(c.her)) return 'used'
      const at = postOf(round, c.her), move = MOVES[sheetOf(c.her, s.sheets).way]
      if (!at || at === round.taken || at === round.ring) return 'away'
      const standing = (p: PostId | undefined) => !!p && POSTS.includes(p) && s.hold[p] > 0
      return move === 'run' ? (standing(c.post) && NEIGHBOURS[at].includes(c.post!) ? null : 'not-here')
        : move === 'ram' ? (standing(c.post) ? null : 'not-here')
          : move === 'raise' ? (c.post && POSTS.includes(c.post) && s.hold[c.post] < mostOf(s, c.post) ? null : 'not-here')
            : null
    }
    case 'strike': {
      if (s.over) return 'over'
      if (!s.perks?.[c.her]?.trueLove || !round) return 'not-now'
      if (s.struck || s.striking) return 'used'
      const at = postOf(round, c.her)
      return !at || s.hold[at] <= 0 ? 'away' : (s.focus[at] ?? 0) < ON_THE_WALLS.strike ? 'too-little' : null
    }
    case 'hold': return s.over ? 'over' : null
    case 'again': return s.over === 'lost' ? null : 'over'
  }
}

export function siegeStep(s: Siege, c: SiegeCommand): Siege {
  if (siegeRefusal(s, c)) return s
  switch (c.do) {
    case 'swap': return { ...s, posts: { ...s.posts, [c.a]: s.posts[c.b], [c.b]: s.posts[c.a] } }
    case 'focus': return { ...s, focus: { ...s.focus, [c.post]: c.n } }
    case 'sign': return { ...s, walls: { ...s.walls!, signed: true } }
    case 'lunch': return { ...s, walls: { ...s.walls!, fed: s.round } }
    case 'move': {
      const raise = MOVES[sheetOf(c.her, s.sheets).way] === 'raise' && c.post
      // Raise the wall comes before the wave: a fallen post stands again with 4, a standing one gets 4 back.
      const hold = raise ? { ...s.hold, [raise]: Math.min(mostOf(s, raise), Math.max(0, s.hold[raise]) + ON_THE_WALLS.raise) } : s.hold
      return { ...s, hold, moved: [...(s.moved ?? []), c.her], now: [...(s.now ?? []), { her: c.her, ...(c.post && { post: c.post }) }] }
    }
    case 'strike': return { ...s, striking: c.her }
    case 'again': return {
      ...startSiege(s.party, s.seed, s.cracks, { ...(s.sheets && { sheets: s.sheets }), guests: s.guests, tries: s.tries + 1, ...(s.power && { power: s.power }), ...(s.lunch && { lunch: true }), ...(s.perks && { perks: s.perks }), ...(s.sturdy && { levy: true }), ...(s.weak && { short: s.weak / UPKEEP.short }) }),
      posts: { ...s.posts }, ...(s.moments && { moments: s.moments }),
    }
    case 'hold': {
      const r = roundOf(s)!, wave = { ...r.comes }, hold = { ...s.hold }, last: NonNullable<Siege['last']> = {}
      // Whatever comes at a post that's fallen goes on to the gate.
      for (const post of POSTS) if (post !== 'gate' && hold[post] <= 0) { wave.gate += wave[post]; wave[post] = 0 }
      // Guests stand wherever it's heaviest. Called from town, every guest holds off more, and one comes if there's none.
      const town = (s.now ?? []).some(({ her }) => MOVES[sheetOf(her, s.sheets).way] === 'town'), guests = town ? Math.max(1, s.guests) : s.guests
      for (let g = 0; g < guests; g++) { const worst = [...POSTS].filter((p) => hold[p] > 0).sort((a, b) => wave[b] - wave[a])[0]; if (worst) wave[worst] = Math.max(0, wave[worst] - SIEGE.guest - (town ? ON_THE_WALLS.town : 0)) }
      const moments: Moment[] = []
      for (const { her } of s.now ?? []) { const at = postOf(r, her); if (MOVES[sheetOf(her, s.sheets).way] === 'sally' && at && r.comes[at] > 0) moments.push({ kind: 'stopped-it-in-time', by: her }) }
      const through: Partial<Record<PostId, number>> = {}
      for (const post of POSTS) if (hold[post] > 0) through[post] = Math.max(0, wave[post] - r.holds[post] - (s.focus[post] ?? 0) * SIEGE.perFocus)
      // The dance: half of what gets past one comes off the other too, unless the Crown's Focus is on both and somebody's cut in.
      if (r.dance && !(WALLS.dance.either ? s.focus[r.dance[0]] || s.focus[r.dance[1]] : s.focus[r.dance[0]] && s.focus[r.dance[1]])) {
        const [a, b] = r.dance, ta = through[a] ?? 0, tb = through[b] ?? 0
        if (through[a] !== undefined) through[a] = ta + Math.floor(tb / WALLS.dance.share)
        if (through[b] !== undefined) through[b] = tb + Math.floor(ta / WALLS.dance.share)
      }
      // The Crowned Strike: nothing gets past her post, and the Crown rings.
      const strikeAt = s.striking ? postOf(r, s.striking) : undefined, struck = !!strikeAt && (s.focus[strikeAt] ?? 0) >= ON_THE_WALLS.strike
      if (struck) { through[strikeAt!] = 0; moments.push({ kind: 'stopped-it-in-time', by: s.striking! }) }
      // Got Your Back: once a round, she takes some of what gets past a neighbour's post onto her own, if hers has more left.
      for (const p of POSTS) {
        const her = r.posts[p], way = sheetOf(her, s.sheets).way
        if (!s.perks?.[her]?.friend || through[p] === undefined || p === r.taken || p === r.ring) continue
        const left = (q: PostId) => hold[q] - (through[q] ?? 0)
        const q = NEIGHBOURS[p].filter((n) => (through[n] ?? 0) > 0).sort((a, b) => through[b]! - through[a]!)[0]
        if (!q) continue
        const take = Math.min(way === 'warrior' || way === 'healer' ? ON_THE_WALLS.friendStrong : ON_THE_WALLS.friend, through[q]!)
        if (left(p) <= left(q)) continue
        through[q] = through[q]! - take; through[p] = through[p]! + take
        moments.push({ kind: 'stood-in-front', by: her, whom: r.posts[q] })
      }
      for (const post of POSTS) {
        if (through[post] === undefined) continue
        hold[post] = Math.max(0, hold[post] - through[post]!)
        last[post] = { came: wave[post], through: through[post]! }
      }
      const clean = (p: PostId | null): boolean => !!p && through[p] === 0
      const leaderClean = !!r.hook && (clean(r.leader) || struck)
      // The offer: the collector takes her due off the weakest post still standing, unless the leader's post was held clean.
      if (r.hook === 'offer' && s.walls?.signed && !leaderClean) {
        const weakest = [...POSTS].filter((p) => hold[p] > 0).sort((a, b) => hold[a] / mostOf(s, a) - hold[b] / mostOf(s, b))[0]
        if (weakest) { hold[weakest] = Math.max(0, hold[weakest] - WALLS.offer.collects); last[weakest] = { came: last[weakest]?.came ?? 0, through: (last[weakest]?.through ?? 0) + WALLS.offer.collects } }
      }
      const lost = hold.gate <= 0 || fallen({ hold }).length >= SIEGE.fallen
      // The Healer mends the weakest post still standing, unless the song says nothing mends.
      if (!lost && r.mends && healerOf(s)) { const weakest = [...POSTS].filter((p) => hold[p] > 0).sort((a, b) => hold[a] / mostOf(s, a) - hold[b] / mostOf(s, b))[0]; if (weakest) hold[weakest] = Math.min(mostOf(s, weakest), hold[weakest] + SIEGE.mend) }
      const held = !lost && s.round >= roundsOf(s)
      // Held: whoever let nothing past on the last round held the wall, and whoever held the throne kept the Crown.
      if (held) for (const p of POSTS) if (clean(p)) moments.push({ kind: p === 'throne' ? 'kept-the-crown' : 'held-the-wall', by: r.posts[p] })
      // Shared Break: a post held clean by a woman who trusts you gives the Crown more next round.
      const shared = POSTS.some((p) => clean(p) && s.perks?.[r.posts[p]]?.trusted && p !== r.taken && p !== r.ring) ? ON_THE_WALLS.trusted : 0
      return {
        ...s, hold, last, focus: {}, round: lost || held ? s.round : s.round + 1, over: lost ? 'lost' : held ? 'held' : null,
        ...(s.walls && { walls: wallsAfter(s, s.walls, r, through, leaderClean, (p) => hold[p] <= 0) }),
        now: [], striking: null, ...(struck && { struck: s.striking! }), shared, ...((s.moments?.length || moments.length) && { moments: [...(s.moments ?? []), ...moments] }),
      }
    }
  }
}
/** What the castle's power is doing after a round. */
function wallsAfter(s: Siege, w: Walls, r: Round, through: Partial<Record<PostId, number>>, leaderClean: boolean, fallen: (p: PostId) => boolean): Walls {
  const round = s.round, clean = (p: PostId) => through[p] === 0
  const next: Walls = { ...w, was: r.leader, signed: false, more: 0 }
  // The dare, held clean anyway: she's won it, and the Crown has more next round.
  if (r.dared && clean(r.dared)) next.more = WALLS.dare.won
  // A tail for every point of the Crown's Focus on a copy.
  if (r.faces) {
    // Focus beyond what really comes at the copy's post was aimed at her face: a tail for each point of it.
    const needed = Math.max(0, Math.ceil((r.comes[r.faces.copy] - r.holds[r.faces.copy]) / SIEGE.perFocus))
    next.tails = Math.min(WALLS.faces.tails, w.tails + Math.max(0, (s.focus[r.faces.copy] ?? 0) - needed))
  }
  // Treasure: named this round, and taken next, unless the Crown's Focus at the leader's post made her drop her.
  if (w.taken && round >= w.taken.until) { next.taken = null; next.from = Math.max(next.from, round + 1 + WALLS.treasure.rest) }
  // Her hook never takes a woman from a post that's fallen (docs/siege.md): if hers fell this round, the hook drops.
  if (r.hook === 'treasure' && r.named && r.leader) {
    if ((s.focus[r.leader] ?? 0) < WALLS.treasure.drop && !fallen(r.named)) next.taken = { post: r.named, until: round + WALLS.treasure.away }
    else next.from = Math.max(next.from, round + WALLS.back)
  }
  // The proposal: three rounds to object, and her own post held clean is her no. Then the ring.
  const proposal = r.hook === 'proposal' && r.named ? { post: r.named, until: round + WALLS.proposal.rounds - 1 } : w.proposal
  next.proposal = proposal
  if (proposal) {
    if (clean(proposal.post) || fallen(proposal.post)) { next.proposal = null; next.from = round + WALLS.back }
    else if (round >= proposal.until) { next.proposal = null; next.ring = proposal.post }
  }
  // The chase goes on after the same one, unless the lunch was thrown.
  next.chase = r.chased ? { post: r.chased.post, run: (w.chase?.run ?? 0) + 1 } : w.fed === round ? null : w.chase
  next.swap = r.swap
  // Found: she hides again three rounds later.
  if (r.hook === 'hide' && r.leader && (s.focus[r.leader] ?? 0) >= 1) next.from = Math.max(next.from, round + WALLS.hide.back)
  // Her leader's post held clean ends any hook at once.
  if (leaderClean) Object.assign(next, { from: Math.max(next.from, round + (r.hook === 'faces' ? WALLS.faces.back : WALLS.back)), taken: null, proposal: null, ring: null, chase: null, swap: null })
  return next
}

/** A sensible place for the Crown's Focus this round. Where the castle's power is at the walls: find her if she's hiding, hold the
 * proposed-to woman's post clean, and her leader's where that ends a hook worth ending, cut in on a dance, never on the dared post;
 * then wherever the most would get through, a point at a time, which never aims at a copy's face. */
export function adviseFocus(s: Siege): Partial<Record<PostId, number>> {
  const r = roundOf(s)
  if (!r) return {}
  const focus: Partial<Record<PostId, number>> = {}
  let budget = r.focus
  const give = (p: PostId, n = 1) => { focus[p] = (focus[p] ?? 0) + n; budget -= n }
  const through = (p: PostId) => (s.hold[p] <= 0 ? -1 : r.comes[p] - r.holds[p] - (focus[p] ?? 0) * SIEGE.perFocus)
  // A copy only gets the Crown's Focus when what really comes there would hurt.
  const may = (p: PostId) => s.hold[p] > 0 && p !== r.dared
  const needs = (p: PostId) => Math.max(0, Math.ceil(through(p) / SIEGE.perFocus))
  if (r.hidden && r.leader && may(r.leader) && budget) give(r.leader)
  // Ending the hook is worth it where it goes on hurting. The song's used, she's found by a point at her post, the offer's answered
  // once it's signed, and a careful player lets a treasure be taken: two rounds without her costs less than the three it takes to stop.
  const worthEnding = r.hook && r.hook !== 'song' && r.hook !== 'hide' && r.hook !== 'treasure' && (r.hook !== 'offer' || s.walls?.signed)
  for (const p of [r.proposal?.post, worthEnding ? r.leader : null]) if (p && may(p) && needs(p) <= budget) give(p, needs(p))
  // The dance: a point on each cuts in, if both would let something past.
  if (r.dance && r.dance.every((p) => may(p) && through(p) > 0)) {
    const cut = WALLS.dance.either ? (r.dance.some((p) => focus[p]) ? [] : [r.dance[0]]) : r.dance.filter((p) => !focus[p])
    if (budget >= cut.length) for (const p of cut) give(p)
  }
  while (budget > 0) {
    const worst = POSTS.filter(may).sort((a, b) => through(b) - through(a) || s.hold[a] - s.hold[b])[0]
    if (!worst || through(worst) <= 0) break
    give(worst)
  }
  return focus
}
/** The wall moves a careful player makes before the wave: raise a fallen post or one nearly down, bring down the ram where most would
 * get past (or where it finds her hiding), sally where a lot's coming at the Warrior, run to a neighbour who needs it, and call the
 * town when it's heavy everywhere. */
export function adviseMoves(s: Siege): SiegeCommand[] {
  const out: SiegeCommand[] = []
  let at = s
  const use = (c: SiegeCommand) => { if (!siegeRefusal(at, c)) { out.push(c); at = siegeStep(at, c) } }
  for (const her of s.party) {
    const r = roundOf(at)
    if (!r || s.moved?.includes(her)) continue
    const leak = (p: PostId) => (at.hold[p] <= 0 ? -1 : r.comes[p] - r.holds[p]), mine = postOf(r, her), standing = POSTS.filter((p) => at.hold[p] > 0)
    const worst = [...standing].sort((a, b) => leak(b) - leak(a))[0]
    switch (MOVES[sheetOf(her, s.sheets).way]) {
      case 'raise': { const down = POSTS.find((p) => at.hold[p] <= 0) ?? standing.find((p) => at.hold[p] <= 3 && leak(p) > 0); if (down) use({ do: 'move', her, post: down }); break }
      case 'ram': if (worst && (leak(worst) >= 3 || (r.hidden && leak(worst) >= 2))) use({ do: 'move', her, post: worst }); break
      case 'sally': if (mine && leak(mine) >= 3) use({ do: 'move', her }); break
      case 'run': { const n = mine && [...NEIGHBOURS[mine]].filter((p) => at.hold[p] > 0).sort((a, b) => leak(b) - leak(a))[0]; if (n && leak(n) >= 2) use({ do: 'move', her, post: n }); break }
      case 'town': if (standing.reduce((n, p) => n + Math.max(0, leak(p)), 0) >= 6) use({ do: 'move', her }); break
    }
  }
  return out
}
/** Everything a careful player does this round, in order: sign when nobody will collect, throw the lunch at a long chase, the Crown's
 * Focus, and hold. */
export function adviseSiege(s: Siege): SiegeCommand[] {
  const r = roundOf(s)
  if (!r) return []
  const out: SiegeCommand[] = []
  let at = s
  for (const c of adviseMoves(s)) { out.push(c); at = siegeStep(at, c) }
  if (r.hook === 'offer' && !s.walls?.signed) {
    const signed = siegeStep(s, { do: 'sign' }), f = adviseFocus(signed), r2 = roundOf(signed)!
    if (r2.leader && r2.comes[r2.leader] - r2.holds[r2.leader] - (f[r2.leader] ?? 0) * SIEGE.perFocus <= 0) { out.push({ do: 'sign' }); at = signed }
  }
  if (r.chased && r.chased.more > WALLS.chase.start && !siegeRefusal(at, { do: 'lunch' })) { out.push({ do: 'lunch' }); at = siegeStep(at, { do: 'lunch' }) }
  for (const [post, n] of Object.entries(adviseFocus(at))) out.push({ do: 'focus', post: post as PostId, n: n ?? 0 })
  out.push({ do: 'hold' })
  return out
}
