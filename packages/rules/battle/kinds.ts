// The ten kinds of hit, the five Ways and a Heroine's sheet.
import type { HeroineId } from './contracts'
import { GIFT_IDS, giftOf, type GiftId } from './gifts'

export const WAYS = ['warrior', 'spellblade', 'mage', 'summoner', 'healer'] as const
export type Way = typeof WAYS[number]
export const ARMS = ['sword', 'axe', 'lance', 'bow', 'fist'] as const
export const ARTS = ['fire', 'ice', 'lightning', 'light', 'dark'] as const
export type Arm = typeof ARMS[number]
export type Art = typeof ARTS[number]
export type Kind = Arm | Art
export const isArm = (kind: Kind): kind is Arm => (ARMS as readonly string[]).includes(kind)

/** Her temperament, the same in every world: who falls for her in town. */
export const MANNERS = ['bold', 'sweet', 'sly', 'proud', 'earnest', 'deadpan'] as const
export type Manner = typeof MANNERS[number]

/** Her build: two stats up and one down (`numbers.ts` has how much). */
export const LEANS = ['sturdy', 'quick', 'sharp', 'steady', 'fierce', 'tireless'] as const
export type Lean = typeof LEANS[number]

/** What makes her herself in a fight: a row of data, never a hand-made kit. Her name and words are the story's. */
export interface Sheet { id: HeroineId; way: Way; arm: Arm; art: Art; gift: GiftId; manner: Manner; lean: Lean }

/** Which of her two kinds each Way reaches for first. */
export const LEADS: Readonly<Record<Way, 'arm' | 'art'>> = { warrior: 'arm', spellblade: 'arm', mage: 'art', summoner: 'art', healer: 'art' }
export const leadKind = (s: Pick<Sheet, 'way' | 'arm' | 'art'>): Kind => s[LEADS[s.way]]
export const otherKind = (s: Pick<Sheet, 'way' | 'arm' | 'art'>): Kind => (LEADS[s.way] === 'arm' ? s.art : s.arm)

/** The kind of hit each Way's sash adds to whoever wears it. */
export const SASH_KIND: Readonly<Record<Way, Kind>> = { warrior: 'axe', spellblade: 'fire', mage: 'ice', summoner: 'bow', healer: 'light' }
/** Every kind she can hit with: her own two, the one she reaches for first, then her sash's. */
export const handsOf = (h: Pick<Sheet, 'way' | 'arm' | 'art'> & { sash?: Way | null }): Kind[] => [...new Set([leadKind(h), otherKind(h), ...(h.sash ? [SASH_KIND[h.sash]] : [])])]

/** Five stand-ins, one a Way, who between them have all ten kinds and a Gift from each family. */
export const STAND_INS: readonly Sheet[] = [
  { id: 'stand-in-warrior', way: 'warrior', arm: 'axe', art: 'fire', gift: 'heavy-hand', manner: 'bold', lean: 'sturdy' },
  { id: 'stand-in-spellblade', way: 'spellblade', arm: 'sword', art: 'lightning', gift: 'light-fingers', manner: 'sly', lean: 'quick' },
  { id: 'stand-in-mage', way: 'mage', arm: 'fist', art: 'ice', gift: 'early-riser', manner: 'deadpan', lean: 'sharp' },
  { id: 'stand-in-summoner', way: 'summoner', arm: 'bow', art: 'dark', gift: 'lucky-coin', manner: 'sweet', lean: 'tireless' },
  { id: 'stand-in-healer', way: 'healer', arm: 'lance', art: 'light', gift: 'warm-hands', manner: 'earnest', lean: 'steady' },
]

/** A Heroine with no sheet yet gets one dealt from her id: always the same one, so she's playable the day she arrives. */
export function sheetOf(id: HeroineId, sheets: readonly Sheet[] = []): Sheet {
  const known = sheets.find((s) => s.id === id) ?? STAND_INS.find((s) => s.id === id)
  if (known) return known
  let h = 0x811c9dc5
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 0x01000193) >>> 0
  const deal = <T>(from: readonly T[], after: number): T => from[Math.floor(h / after) % from.length]!
  return { id, way: deal(WAYS, 1), arm: deal(ARMS, 5), art: deal(ARTS, 25), manner: deal(MANNERS, 125), gift: deal(GIFT_IDS, 750), lean: deal(LEANS, 18750) }
}

/** Each party gets five Gifts from five different families (docs/rpg/definition.md, "The 25 Gifts"). The pack's sheets play as written,
 * and the pack's check reports a five that breaks it (`partyProblems`); a Heroine dealt a sheet from her id whose Gift's family somebody
 * in her five has already gets the next Gift, from her own, whose family nobody has. Returns only the dealt sheets that changed, to go
 * with the pack's. */
export function dealtForFive(five: readonly HeroineId[], sheets: readonly Sheet[] = []): Sheet[] {
  const written = (id: HeroineId) => sheets.find((s) => s.id === id) ?? STAND_INS.find((s) => s.id === id)
  const families = new Set(five.flatMap((id) => { const s = written(id); return s ? [giftOf(s.gift).family] : [] }))
  const changed: Sheet[] = []
  for (const id of five) {
    if (written(id)) continue
    const own = sheetOf(id), start = GIFT_IDS.indexOf(own.gift)
    const gift = Array.from({ length: GIFT_IDS.length }, (_, k) => GIFT_IDS[(start + k) % GIFT_IDS.length]!).find((g) => !families.has(giftOf(g).family)) ?? own.gift
    families.add(giftOf(gift).family)
    if (gift !== own.gift) changed.push({ ...own, gift })
  }
  return changed
}

