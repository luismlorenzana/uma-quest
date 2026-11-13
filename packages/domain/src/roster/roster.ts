// The roster (Q27; the campaign's CM1, CM3, DN1): every traveler whose art is ready, each with her Way and her character.
// Which outfits are travelers is read at run time (the web's roster loader: the approved adult key sets, batch 1 and the
// save's travelers); this module holds the rules. Her Way is the owner's board where this game has it (batch 1, wave 2),
// else Classes v3's calling by running style (CV19), copied from uma-rpg's `packages/domain/src/roster/template.ts` at
// c91d000 (`umaCallingRowV3`) with its tests. Her character is master data's `characterId`, never stored.
import type { Way } from '../growth/ways'
import { BATCH_1 } from './batch1'

/** Wave 2's leads by Way (Q46's second batch, the owner's board, D62). */
export const WAVE_2: Readonly<Record<Way, number>> = { warrior: 108101, healer: 111801, mage: 111601, summoner: 111401, spellblade: 113301 }

/** The Ways this game already knows from the owner's board: batch 1's and wave 2's. */
export const KNOWN_WAYS: ReadonlyMap<number, Way> = new Map([
  ...BATCH_1.map((b) => [b.outfitId, b.way] as const),
  ...(Object.entries(WAVE_2) as [Way, number][]).map(([way, id]) => [id, way] as const),
])

export type AptitudeGrade = 'S' | 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G'
export interface StrategyGrades { front: AptitudeGrade; pace: AptitudeGrade; late: AptitudeGrade; end: AptitudeGrade }

const STYLES = ['front', 'pace', 'late', 'end'] as const
const GRADES: readonly AptitudeGrade[] = ['S', 'A', 'B', 'C', 'D', 'E', 'F', 'G']
const grade = (g: AptitudeGrade): number => GRADES.indexOf(g)

/** Classes v3's calling row (CV19), the first that fits, from her best running styles alone (every style at her top grade):
 * 1 Front among them; 2 Pace alone; 3 Pace with Late or End; 4 End among them; 5 Late alone. (uma-rpg c91d000.) */
export function callingRowV3(strategy: StrategyGrades): 1 | 2 | 3 | 4 | 5 {
  const top = Math.min(...STYLES.map((s) => grade(strategy[s])))
  const styles = STYLES.filter((s) => grade(strategy[s]) === top)
  if (styles.includes('front')) return 1
  if (styles.includes('pace')) return styles.length === 1 ? 2 : 3
  if (styles.includes('end')) return 4
  return 5
}

/** Each row's Way: its Tier 0 is the calling (recruit, duelist, apprentice, caller, acolyte). */
const ROW_WAY: Readonly<Record<1 | 2 | 3 | 4 | 5, Way>> = { 1: 'warrior', 2: 'spellblade', 3: 'mage', 4: 'summoner', 5: 'healer' }

/** Her Way: the board's where known, else her calling by running style; null when neither is to hand. */
export function wayOf(outfitId: number, strategy?: StrategyGrades | null): Way | null {
  return KNOWN_WAYS.get(outfitId) ?? (strategy ? ROW_WAY[callingRowV3(strategy)] : null)
}

/** A traveler in the roster: her Way and, once master data is in, her character. */
export interface RosterEntry {
  outfitId: number
  way: Way
  /** Her Uma: the one-Uma rule's key (the cast's grouping, else master data's character); absent: unchecked. */
  characterId?: number
  /** Her own name when it isn't master data's (a sister's, from the cast). */
  name?: string
}
export type Roster = readonly RosterEntry[]

/** The roster before master data loads: batch 1 and wave 2, by the board. */
export const KNOWN_ROSTER: Roster = [...KNOWN_WAYS].map(([outfitId, way]) => ({ outfitId, way }))

/** The roster from the outfits whose art is ready and what master data says of them, in a stable order: batch 1 first (the
 * slice's order), then by outfit id. An outfit with no Way to hand is left out. */
export function buildRoster(ids: Iterable<number>, outfit: (id: number) => { characterId: number; strategy: StrategyGrades } | undefined): RosterEntry[] {
  const out = new Map<number, RosterEntry>()
  for (const id of ids) {
    if (out.has(id)) continue
    const o = outfit(id)
    const way = wayOf(id, o?.strategy)
    if (way) out.set(id, { outfitId: id, way, ...(o ? { characterId: o.characterId } : {}) })
  }
  const first = BATCH_1.map((b) => b.outfitId as number)
  return [...out.values()].sort((a, b) => {
    const ia = first.indexOf(a.outfitId), ib = first.indexOf(b.outfitId)
    if (ia >= 0 || ib >= 0) return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib)
    return a.outfitId - b.outfitId
  })
}
