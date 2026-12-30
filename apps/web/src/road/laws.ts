// A castle's Law (docs/realm.md, "A castle's Law"; docs/siege.md, "A castle's Law"): chosen at its crowning from the two kinds its seat
// offers, and lived with in its kingdom afterwards. A pack law (`law/<n>`, uma-platform's pieces list) names the kind it does in a
// `does` field; for each kind offered, the castle takes the first pack law that does it, or the game's own words. The save keeps the
// Law's id and its kind: the words are always read again.
import type { Library } from '@luismlorenzana/uma-engine'
import { isLawKind, type LawKind } from '@quest/rules/battle'
import { sceneLines } from './lines'

export interface Law { id: string; text: string; does?: LawKind }
/** The game's own, one for each kind, for a pack that has none for it yet. The first two are the definition's (docs/rpg/definition.md). */
export const OWN_LAWS: readonly Law[] = [
  { id: 'law/own-1', text: 'Tolls are illegal.', does: 'tolls' }, { id: 'law/own-2', text: 'Everyone gets lunch.', does: 'lunch' },
  { id: 'law/own-3', text: 'The market is open to all.', does: 'market' }, { id: 'law/own-4', text: 'Lessons are free.', does: 'schooling' },
  { id: 'law/own-5', text: 'The watch looks the other way.', does: 'watch' }, { id: 'law/own-6', text: 'Every house sends one to the walls.', does: 'levy' },
]
/** What each kind does, in a line, on the crowning and the Crown's table. */
export const LAW_WORDS: Readonly<Record<LawKind, { name: string; does: string }>> = {
  tolls: { name: 'No tolls', does: 'The toll gate waves later fives through.' },
  lunch: { name: 'Lunch for all', does: 'Fights below ground start a little better, and the first Packed Lunch is free.' },
  market: { name: 'Open market', does: 'The shop sells for a quarter less.' },
  schooling: { name: 'Free schooling', does: 'Lessons cost a fifth less.' },
  watch: { name: 'The kind watch', does: 'Scandal never goes past two.' },
  levy: { name: 'The levy', does: 'Sieges start with a sturdier gate and more of the Crown’s Focus.' },
}

/** A piece's one line, written as a line or as a scene, and the kind it says it does. */
function read(data: unknown): { text?: string; does?: LawKind } {
  const does = data && typeof data === 'object' && 'does' in data && isLawKind(data.does) ? data.does : undefined
  const text = data && typeof data === 'object' && 'line' in data && typeof data.line === 'string' ? data.line : sceneLines(data)[0]
  return { ...(text && { text }), ...(does && { does }) }
}
export async function readLaws(library: Library): Promise<Law[]> {
  const rows = (await library.list('law').catch(() => [])).filter((row) => /^law\/\d+$/.test(row.id)).sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true }))
  const found = await Promise.all(rows.map(async (row): Promise<Law | null> => {
    const piece = await library.find(row.id, 'line').catch(() => undefined) ?? await library.find(row.id, 'scene').catch(() => undefined)
    const { text, does } = read(piece?.data)
    return text ? { id: row.id, text, ...(does && { does }) } : null
  }))
  return found.filter((law): law is Law => !!law)
}
/** The two a castle offers, by the kinds its seat deals: the first pack law that does each, or the game's own. */
export const lawsFor = (all: readonly Law[], kinds: readonly LawKind[]): Law[] => kinds.map((kind) => all.find((law) => law.does === kind) ?? OWN_LAWS.find((law) => law.does === kind)!)
/** A Law's words, by its id. */
export const lawText = (all: readonly Law[], id: string | null | undefined): string | undefined => (id ? [...all, ...OWN_LAWS].find((law) => law.id === id)?.text : undefined)
