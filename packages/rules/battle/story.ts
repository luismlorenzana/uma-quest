// Quest's story in play (docs/story.md, "The four acts" and "What each chapter fights"): which fight a chapter's battle is, read from
// the chapter's own foe slots and its five's kingdom, and the Deed side of the record. The chapters themselves are the pack's, and open
// on their requirements; nothing here names a chapter's words.
import { kingdomOfFive } from './capitals'
import { DIMMED, isActFour } from './encounters'
import { slotOf, SLOTS, type Power } from './powers'
import { KINGDOMS, ROADS, type Kingdom } from './roads'
import { BEATS, type Trip } from './trip'

/** Whose a chapter is, as the pack's ids say: `party/3/road`, `pair/2/herald`, `home/aldenmark/node`, `story/finale`. */
export type Owner = 'party' | 'pair' | 'home' | 'story'
export interface ChapterBattle { owner: Owner; who: string; kind: string; fight: 'road' | 'objective'; chapter: string }
/** A chapter's battle word, as its scene writes it: the chapter's id, and which of its two fights. */
export function chapterBattle(word: string): ChapterBattle | undefined {
  const m = /^(party|pair|home)\/([a-z0-9-]+)\/([a-z0-9-]+)\/(road|objective)$/.exec(word)
  if (m) return { owner: m[1] as Owner, who: m[2]!, kind: m[3]!, fight: m[4] as 'road' | 'objective', chapter: `${m[1]}/${m[2]}/${m[3]}` }
  const s = /^story\/([a-z0-9-]+)\/(road|objective)$/.exec(word)
  return s ? { owner: 'story', who: '', kind: s[1]!, fight: s[2] as 'road' | 'objective', chapter: `story/${s[1]}` } : undefined
}
/** Where a chapter's people are from: a five by its number, a pair by its first five, a home by its own id. The game's own has none. */
export function kingdomOfChapter(owner: Owner, who: string): Kingdom | undefined {
  if (owner === 'party') return kingdomOfFive(Number(who) || 1)
  if (owner === 'pair') return kingdomOfFive(2 * (Number(who) || 1) - 1)
  return owner === 'home' && (KINGDOMS as readonly string[]).includes(who) ? (who as Kingdom) : undefined
}
const courtOf = (k: Kingdom): string => SLOTS.find((s) => s.power === ROADS[k].outer)!.id.split('.')[0]!
/** The kingdom whose court a foe's slot is of: the one whose outer power that court's outer power is. */
export const kingdomOfSlot = (slot: string): Kingdom | undefined => KINGDOMS.find((k) => courtOf(k) === slot.split('.')[0])
const bridgeOf = (k: Kingdom): string => (k === 'aldenmark' ? 'boss.bridge' : `boss.bridge.${k}`)
const ofRank = (foes: readonly string[], rank: 'lieutenant' | 'herald' | 'queen') => foes.filter((f) => slotOf(f)?.rank === rank)
/** The capital's Herald when the pack names none: the inner power's second, since the first is the pair's (docs/story.md). */
const heraldOf = (k: Kingdom): string => `${courtOf(k)}.inner.herald-2`

/**
 * The encounter a chapter's battle is (docs/story.md, "What each chapter fights"). `road` is an ordinary fight on the way, and
 * `objective` the one that matters. Unknown chapters have none, and the game falls back on its own.
 */
export function chapterEncounter(word: string, foes: readonly string[] = [], kingdom?: Kingdom): string | undefined {
  const at = chapterBattle(word)
  if (!at) return undefined
  const k = kingdom ?? kingdomOfChapter(at.owner, at.who) ?? 'aldenmark', { outer, inner } = ROADS[k], road = at.fight === 'road'
  const lieutenant = ofRank(foes, 'lieutenant')[0], power = (slot: string | undefined, or: Power) => (slot && slotOf(slot)?.power) || or
  switch (at.kind) {
    // Act I: the road to the academy, its bridge, and the five's first foe with a name.
    case 'road': return road ? `road.${outer}` : bridgeOf(k)
    case 'lieutenant': {
      const slot = lieutenant ?? SLOTS.find((s) => s.rank === 'lieutenant' && s.power === (Number(at.who) % 2 ? outer : inner) && s.n === ((Math.ceil((Number(at.who) || 1) / 2) - 1) % 5) + 1)!.id
      return road ? `road.${power(slot, outer)}` : `boss.${slot}`
    }
    // Act II: the board's jobs, the second not what it said, and the capital's Herald at graduation.
    case 'board-1': return road ? `road.${inner}` : `road.${outer}+caught`
    case 'board-2': return road ? `road.${outer}` : `road.${inner}+caught`
    case 'graduation': return road ? `road.${inner}` : `boss.${ofRank(foes, 'herald')[0] ?? heraldOf(k)}`
    // Act III: the pair's Herald with both fives' Lieutenants, as ten; then each five's castle held while it swears.
    case 'herald': {
      const herald = ofRank(foes, 'herald')[0], both = ofRank(foes, 'lieutenant')
      return road ? `road.${outer}` : herald && both.length === 2 ? `ten.${herald},${both[0]},${both[1]}` : `ten.${courtOf(k)}`
    }
    case 'crowning': return road ? bridgeOf(k) : `defend.${k}`
    // Act IV: each home's two Queens at their strongholds, as ten; then the Dimmed, and the last foe, at the finale.
    case 'node': {
      const queens = ofRank(foes, 'queen'), court = courtOf(k)
      return road ? `road.${inner}` : queens.length === 2 ? `queens.${queens[0]},${queens[1]}` : queens.length === 1 ? `boss.${queens[0]}` : `queens.${court}.outer.queen,${court}.inner.queen`
    }
    case 'finale': {
      const last = ofRank(foes, 'queen')[0]
      return road ? `dimmed.${Math.max(1, Object.keys(DIMMED).length - 1)}` : last ? `boss.${last}` : `dimmed.${Object.keys(DIMMED).length}`
    }
    default: return undefined
  }
}
/** Whether a chapter's fight is ten side by side, so its five's sister five stands in the second row. */
export const fightsAsTen = (encounter: string): boolean => /^(ten|queens)\./.test(encounter) || (isActFour(encounter) && encounter.startsWith('boss.'))

/** Deed, Quest's battles side of the record (`pages/soul.md`: "battles, dungeons and crownings"): a third for three different battles
 * won, a third for a dungeon cleared, and a third for a castle crowned (docs/story.md, "The two sides of the shared record"). */
export function deedOf(won: readonly string[] = [], trips: Readonly<Record<string, Trip>> = {}): number {
  const all = Object.values(trips), past = (t: Trip) => BEATS.indexOf(t.beat) > BEATS.indexOf('dungeon')
  const battles = Math.min(1, new Set(won).size / DEED.battles)
  const dungeon = all.some((t) => past(t) || !!t.below?.cellar.won.includes('eel')) ? 1 : 0
  const crowned = all.some((t) => t.beat === 'crowned') ? 1 : 0
  return Math.round(((battles + dungeon + crowned) / 3) * 1000) / 1000
}
export const DEED = { battles: 3 } as const
