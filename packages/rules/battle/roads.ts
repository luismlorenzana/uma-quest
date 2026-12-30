// The roads, as data (docs/road.md, "A road for each kingdom"): one for each of the canon's five kingdoms (`games/quest/homes.md`),
// each with its two powers on the road, cracks of its own in its town, and its own dungeon trick. A five takes its own kingdom's,
// by its home in the pack. Places go by id here; their names are the pack's.
import type { Manner } from './kinds'
import type { Power } from './powers'

export const KINGDOMS = ['aldenmark', 'sunreach', 'sylvane', 'northmarch', 'corvenna'] as const
export type Kingdom = typeof KINGDOMS[number]
/** The castle's three parts: each of a town's three cracks changes one of them in the siege. */
export const PARTS = ['gate', 'yard', 'throne'] as const
export type Part = typeof PARTS[number]
/** What the dungeon has on its floors: beer, rum, heat, the dark or spores. Each is taught on the first floor, twisted on the second
 * and used by the boss on the third. */
export const TRICKS = ['water', 'rum', 'heat', 'dark', 'spores'] as const
export type Trick = typeof TRICKS[number]

export interface RoadDef {
  kingdom: Kingdom
  /** The kingdom's outer power, at its border, and its inner power, in its court. The talker is the outer's, and the card game
   * the inner's. */
  outer: Power
  inner: Power
  /** Who the talker goes for, and who she can't stand. */
  talker: { likes: Manner; ick: Manner }
  /** The town's three cracks, by the part of the castle each changes. */
  cracks: Readonly<Record<Part, string>>
  trick: Trick
}
export const ROADS: Readonly<Record<Kingdom, RoadDef>> = {
  aldenmark: { kingdom: 'aldenmark', outer: 'horde', inner: 'covenant', talker: { likes: 'bold', ick: 'deadpan' }, cracks: { gate: 'hammer', yard: 'mum', throne: 'clause' }, trick: 'water' },
  corvenna: { kingdom: 'corvenna', outer: 'dominion', inner: 'tails', talker: { likes: 'sly', ick: 'earnest' }, cracks: { gate: 'sea-door', yard: 'shore-leave', throne: 'manifest' }, trick: 'rum' },
  sunreach: { kingdom: 'sunreach', outer: 'ember', inner: 'velvet', talker: { likes: 'proud', ick: 'sweet' }, cracks: { gate: 'water-rights', yard: 'caravan', throne: 'veil' }, trick: 'heat' },
  northmarch: { kingdom: 'northmarch', outer: 'umbral', inner: 'rime', talker: { likes: 'earnest', ick: 'sly' }, cracks: { gate: 'thaw', yard: 'mead', throne: 'oath' }, trick: 'dark' },
  sylvane: { kingdom: 'sylvane', outer: 'fang', inner: 'thorn', talker: { likes: 'sweet', ick: 'proud' }, cracks: { gate: 'bramble', yard: 'herd', throne: 'pact' }, trick: 'spores' },
}
/** Each inner power as a talker, for the second five of a pair (docs/road.md, "Each five's own road"): who she goes for, and who she
 * can't stand. The outer powers' are each road's own, above. */
export const INNER_TALKERS: Readonly<Partial<Record<Power, { likes: Manner; ick: Manner }>>> = {
  covenant: { likes: 'earnest', ick: 'sly' }, tails: { likes: 'bold', ick: 'deadpan' }, velvet: { likes: 'sweet', ick: 'proud' },
  rime: { likes: 'proud', ick: 'bold' }, thorn: { likes: 'deadpan', ick: 'earnest' },
}
/** A five's own road, dealt from its kingdom's: the first or second of its sister pair (odd fives first), and its wave, 0 to 3. */
export interface RoadDeal { side: 0 | 1; wave: number }
export function dealOf(five: number): RoadDeal {
  const n = Math.max(1, Math.floor(five) || 1)
  return { side: n % 2 ? 0 : 1, wave: Math.min(3, Math.floor((n - 1) / 10)) }
}
/** A five's kingdom, from its home in the pack. One the rules don't know takes the first road. */
export const kingdomOf = (home: string | undefined): Kingdom => KINGDOMS.find((k) => k === home?.replace(/^place\//, '')) ?? 'aldenmark'
/** Which part of the castle a crack changes, on this road. */
export function partOf(kingdom: Kingdom, crack: string): Part | undefined {
  const { cracks } = ROADS[kingdom]
  return PARTS.find((p) => cracks[p] === crack)
}
