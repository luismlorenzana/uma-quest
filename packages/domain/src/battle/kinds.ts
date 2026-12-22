// The ten kinds of hit (QR3), the five Ways (QR5) and a Heroine's sheet (QR7).
import type { HeroineId } from './contracts'

export const WAYS = ['warrior', 'spellblade', 'mage', 'summoner', 'healer'] as const
export type Way = typeof WAYS[number]
export const ARMS = ['sword', 'axe', 'lance', 'bow', 'fist'] as const
export const ARTS = ['fire', 'ice', 'lightning', 'light', 'dark'] as const
export type Arm = typeof ARMS[number]
export type Art = typeof ARTS[number]
export type Kind = Arm | Art
export const isArm = (kind: Kind): kind is Arm => (ARMS as readonly string[]).includes(kind)

/** Her temperament, the same in every world: who falls for her in town (QR16). */
export const MANNERS = ['bold', 'sweet', 'sly', 'proud', 'earnest', 'deadpan'] as const
export type Manner = typeof MANNERS[number]

/** What makes her herself in a fight: a row of data, never a hand-made kit. Her name and words are the story's. */
export interface Sheet { id: HeroineId; way: Way; arm: Arm; art: Art; manner: Manner }

/** Which of her two kinds each Way reaches for first. */
export const LEADS: Readonly<Record<Way, 'arm' | 'art'>> = { warrior: 'arm', spellblade: 'arm', mage: 'art', summoner: 'art', healer: 'art' }
export const leadKind = (s: Pick<Sheet, 'way' | 'arm' | 'art'>): Kind => s[LEADS[s.way]]
export const otherKind = (s: Pick<Sheet, 'way' | 'arm' | 'art'>): Kind => (LEADS[s.way] === 'arm' ? s.art : s.arm)

/** The kind of hit each Way's sash adds to whoever wears it (QR6). */
export const SASH_KIND: Readonly<Record<Way, Kind>> = { warrior: 'axe', spellblade: 'fire', mage: 'ice', summoner: 'bow', healer: 'light' }
/** Every kind she can hit with: her own two, the one she reaches for first, then her sash's. */
export const handsOf = (h: Pick<Sheet, 'way' | 'arm' | 'art'> & { sash?: Way | null }): Kind[] => [...new Set([leadKind(h), otherKind(h), ...(h.sash ? [SASH_KIND[h.sash]] : [])])]

/** Five stand-ins, one a Way, who between them have all ten kinds. */
export const STAND_INS: readonly Sheet[] = [
  { id: 'stand-in-warrior', way: 'warrior', arm: 'axe', art: 'fire', manner: 'bold' },
  { id: 'stand-in-spellblade', way: 'spellblade', arm: 'sword', art: 'lightning', manner: 'sly' },
  { id: 'stand-in-mage', way: 'mage', arm: 'fist', art: 'ice', manner: 'deadpan' },
  { id: 'stand-in-summoner', way: 'summoner', arm: 'bow', art: 'dark', manner: 'sweet' },
  { id: 'stand-in-healer', way: 'healer', arm: 'lance', art: 'light', manner: 'earnest' },
]

/** A Heroine with no sheet yet gets one dealt from her id: always the same one, so she's playable the day she arrives. */
export function sheetOf(id: HeroineId, sheets: readonly Sheet[] = STAND_INS): Sheet {
  const known = sheets.find((s) => s.id === id)
  if (known) return known
  let h = 0x811c9dc5
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 0x01000193) >>> 0
  return { id, way: WAYS[h % 5]!, arm: ARMS[Math.floor(h / 5) % 5]!, art: ARTS[Math.floor(h / 25) % 5]!, manner: MANNERS[Math.floor(h / 125) % 6]! }
}
