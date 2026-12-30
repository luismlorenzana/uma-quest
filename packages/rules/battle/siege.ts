// The castle siege (docs/siege.md; canon `games/quest/battle.md`, "The castle and the siege"): the bigger mode, and a defence.
// Each of the five holds a post on the walls, the gate, the yard or the throne. A wave shows where it'll push before it comes, you
// give the Crown's Focus where the line is thinnest, and the five win by holding for the siege's rounds. The cracks opened in town
// change the waves. Pure and seeded: the same siege and the same choices always end the same way.
import type { HeroineId } from './contracts'
import { sheetOf, type Sheet, type Way } from './kinds'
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
/** The post each Way holds best. */
export const SUITS: Readonly<Record<Way, PostId>> = { warrior: 'gate', spellblade: 'east', mage: 'west', summoner: 'throne', healer: 'yard' }

export type Wave = Readonly<Record<PostId, number>>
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
}
export type SiegeCommand =
  /** Before the first wave: two of the five change posts. */
  | { do: 'swap'; a: PostId; b: PostId }
  /** The Crown's Focus at a post this round, from none to all of it. */
  | { do: 'focus'; post: PostId; n: number }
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
export function startSiege(party: readonly HeroineId[], seed: number, cracks: readonly Crack[], o: { sheets?: readonly Sheet[]; guests?: number; tries?: number } = {}): Siege {
  if (party.length !== 5) throw new RangeError('A siege takes five')
  return {
    seed: seed | 0, party: [...party], ...(o.sheets?.length && { sheets: [...o.sheets] }), posts: postsFor(party, o.sheets), hold: { ...SIEGE.hold }, cracks: [...cracks], guests: o.guests ?? 0,
    round: 1, focus: {}, last: null, over: null, tries: o.tries ?? 0,
  }
}

/** How many rounds it lasts: one fewer if you came up from below, before the first wave could form. */
export const roundsOf = (s: Pick<Siege, 'cracks'>): number => SIEGE.rounds - (s.cracks.includes('below') ? 1 : 0)
/** Every wave of it, in order. It's known from the start: each shows where it'll push before it comes. */
export function wavesOf(s: Pick<Siege, 'seed' | 'cracks' | 'tries'>): Wave[] {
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
  if (!s.cracks.includes('yard')) waves[2]!.yard += SIEGE.rush
  // The hammer on the gate, in the last round, unless the gate's crack is open (the first town's Toll Hammer comes a round late).
  if (!s.cracks.includes('gate')) waves[n - 1]!.gate += SIEGE.hammer
  // The Lieutenant's last push, unless the throne's crack is open (the first town's clause four).
  if (!s.cracks.includes('throne')) for (const post of POSTS) waves[n - 1]![post] = Math.round(waves[n - 1]![post] * SIEGE.last)
  // From below, the first wave never forms.
  return s.cracks.includes('below') ? waves.slice(1) : waves
}
/** The wave to come, or none when it's over. */
export const waveOf = (s: Siege): Wave | null => (s.over ? null : wavesOf(s)[s.round - 1] ?? null)

/** What she holds off at her post, without the Crown. */
export const blockAt = (s: Pick<Siege, 'posts' | 'sheets'>, post: PostId): number => SIEGE.block + (SUITS[sheetOf(s.posts[post], s.sheets).way] === post ? SIEGE.suits : 0)
export const focusLeft = (s: Pick<Siege, 'focus'>): number => SIEGE.focus - Object.values(s.focus).reduce((n, f) => n + (f ?? 0), 0)
export const fallen = (s: Pick<Siege, 'hold'>): PostId[] => POSTS.filter((p) => s.hold[p] <= 0)
/** Who mends the line: the Healer, if there is one. */
const healerOf = (s: Siege): HeroineId | undefined => s.party.find((id) => sheetOf(id, s.sheets).way === 'healer')

export type SiegeWhy = 'over' | 'begun' | 'not-here' | 'too-much'
export function siegeRefusal(s: Siege, c: SiegeCommand): SiegeWhy | null {
  switch (c.do) {
    case 'swap': return s.over ? 'over' : s.round > 1 ? 'begun' : c.a === c.b || !POSTS.includes(c.a) || !POSTS.includes(c.b) ? 'not-here' : null
    case 'focus': return s.over ? 'over' : !POSTS.includes(c.post) || s.hold[c.post] <= 0 ? 'not-here' : c.n < 0 || !Number.isInteger(c.n) || c.n - (s.focus[c.post] ?? 0) > focusLeft(s) ? 'too-much' : null
    case 'hold': return s.over ? 'over' : null
    case 'again': return s.over === 'lost' ? null : 'over'
  }
}

export function siegeStep(s: Siege, c: SiegeCommand): Siege {
  if (siegeRefusal(s, c)) return s
  switch (c.do) {
    case 'swap': return { ...s, posts: { ...s.posts, [c.a]: s.posts[c.b], [c.b]: s.posts[c.a] } }
    case 'focus': return { ...s, focus: { ...s.focus, [c.post]: c.n } }
    case 'again': return { ...startSiege(s.party, s.seed, s.cracks, { ...(s.sheets && { sheets: s.sheets }), guests: s.guests, tries: s.tries + 1 }), posts: { ...s.posts } }
    case 'hold': {
      const wave = { ...waveOf(s)! }, hold = { ...s.hold }, last: NonNullable<Siege['last']> = {}
      // Whatever comes at a post that's fallen goes on to the gate.
      for (const post of POSTS) if (post !== 'gate' && hold[post] <= 0) { wave.gate += wave[post]; wave[post] = 0 }
      // Guests stand wherever it's heaviest.
      for (let g = 0; g < s.guests; g++) { const worst = [...POSTS].filter((p) => hold[p] > 0).sort((a, b) => wave[b] - wave[a])[0]; if (worst) wave[worst] = Math.max(0, wave[worst] - SIEGE.guest) }
      for (const post of POSTS) {
        if (hold[post] <= 0) continue
        const through = Math.max(0, wave[post] - blockAt(s, post) - (s.focus[post] ?? 0) * SIEGE.perFocus)
        hold[post] = Math.max(0, hold[post] - through)
        last[post] = { came: wave[post], through }
      }
      const lost = hold.gate <= 0 || fallen({ hold }).length >= SIEGE.fallen
      // The Healer mends the weakest post still standing.
      if (!lost && healerOf(s)) { const weakest = [...POSTS].filter((p) => hold[p] > 0).sort((a, b) => hold[a] / SIEGE.hold[a] - hold[b] / SIEGE.hold[b])[0]; if (weakest) hold[weakest] = Math.min(SIEGE.hold[weakest], hold[weakest] + SIEGE.mend) }
      const held = !lost && s.round >= roundsOf(s)
      return { ...s, hold, last, focus: {}, round: lost || held ? s.round : s.round + 1, over: lost ? 'lost' : held ? 'held' : null }
    }
  }
}

/** A sensible place for the Crown's Focus this round: wherever the most would get through, a point at a time. */
export function adviseFocus(s: Siege): Partial<Record<PostId, number>> {
  const wave = waveOf(s)
  if (!wave) return {}
  const focus: Partial<Record<PostId, number>> = {}, through = (p: PostId) => (s.hold[p] <= 0 ? -1 : wave[p] - blockAt(s, p) - (focus[p] ?? 0) * SIEGE.perFocus)
  for (let n = 0; n < SIEGE.focus; n++) {
    const worst = [...POSTS].sort((a, b) => through(b) - through(a) || s.hold[a] - s.hold[b])[0]!
    if (through(worst) <= 0) break
    focus[worst] = (focus[worst] ?? 0) + 1
  }
  return focus
}
