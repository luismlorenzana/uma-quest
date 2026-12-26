// The tavern storyteller, who is the battle log (docs/rpg/definition.md, "The narrator"). The rules say which moment gets the line;
// the words are the story's.
import type { BattleEvent, Fight, UnitId } from './types'

/** Always, except at a crowning and with the Dimmed. A funny boss stays funny to the end. */
export const narratorJokes = (at: { dimmed: boolean; crowning: boolean }): boolean => !at.dimmed && !at.crowning

export type Line = 'won' | 'lost' | 'strike' | 'party-crown' | 'big-turn' | 'stopped' | 'break' | 'kneel' | 'stand' | 'knocked' | 'kept' | 'stepped-in' | 'flourish' | 'found' | 'miss' | 'raised' | Hooked
/** The powers' hooks, as they catch somebody: most of the jokes are here. */
const HOOKED = ['changes', 'taken', 'objected', 'unmasked', 'gone', 'collects', 'dared', 'offered', 'traded', 'song', 'lunch', 'spotted'] as const
export type Hooked = typeof HOOKED[number]
export interface Cue { line: Line; who?: UnitId; whom?: UnitId }
/** One line for what a move caused: the biggest thing in it, or none. */
export function cueOf(s: Pick<Fight, 'events'>, at = { dimmed: false, crowning: false }): Cue | null {
  if (!narratorJokes(at)) return null
  const find = <K extends BattleEvent['kind']>(kind: K, is: (e: Extract<BattleEvent, { kind: K }>) => boolean = () => true) =>
    s.events.find((e): e is Extract<BattleEvent, { kind: K }> => e.kind === kind && is(e as Extract<BattleEvent, { kind: K }>))
  const over = find('over'), act = find('act'), broke = find('break')
  if (over) return { line: over.won ? 'won' : 'lost' }
  if (act?.do === 'strike' || act?.do === 'party-crown') return { line: act.do, who: act.id }
  // Three Focus into somebody who's already down.
  const into = act && act.focus >= 3 ? find('hit', (e) => e.broken && e.by === act.id) : undefined
  if (act && into) return { line: 'big-turn', who: act.id, whom: into.id }
  if (broke) return { line: broke.raised ? 'stopped' : 'break', who: broke.by, whom: broke.id }
  const kneels = find('kneel'), stands = find('stand')
  if (kneels && !stands) return { line: 'kneel', who: kneels.id }
  if (stands) return { line: 'stand', who: stands.by, whom: stands.id }
  const lost = find('knocked'), kept = find('kept'), front = find('covers'), miss = find('miss')
  if (lost) return { line: 'knocked', who: lost.by }
  if (kept) return { line: 'kept', who: kept.id, whom: kept.from }
  if (front) return { line: 'stepped-in', who: front.id, whom: front.whom }
  const hook = HOOKED.map((kind) => s.events.find((e) => e.kind === kind && !(e.kind === 'song' && e.song === null))).find((e) => e)
  if (hook) return { line: hook.kind as Hooked, ...('by' in hook && hook.by && { who: hook.by }), ...('id' in hook && { whom: hook.id }) }
  if (act?.do === 'flourish') return { line: 'flourish', who: act.id }
  // The first right hit on her: it's in what she's weak to, and it's the one that found it.
  const right = find('hit', (e) => e.weak && !e.soaked)
  if (right && !s.events.some((e) => e.kind === 'hit' && e !== right && e.weak && e.id !== right.id)) return { line: 'found', who: right.by, whom: right.id }
  if (miss) return { line: 'miss', who: miss.id, whom: miss.by }
  const raise = find('move', (e) => ['lift', 'heave', 'fish', 'raise'].includes(e.intent.move))
  return raise ? { line: 'raised', who: raise.id } : null
}
