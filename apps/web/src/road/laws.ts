// A castle's Law (docs/siege.md, "A castle's Law"): chosen at its crowning from choices the pack gives (`law/<n>`, uma-platform's
// pieces list), and lived with by the district's people afterwards. Where the pack has fewer than two, the definition's own two
// stand in. The save keeps only the id: the words are always the pack's, read again.
import type { Library } from '@luismlorenzana/uma-engine'
import { sceneLines } from './lines'

export interface Law { id: string; text: string }
/** The definition's two (docs/rpg/definition.md, "Castles"), for a pack that has none yet. */
export const OWN_LAWS: readonly Law[] = [{ id: 'law/own-1', text: 'Tolls are illegal.' }, { id: 'law/own-2', text: 'Everyone gets lunch.' }]

/** A piece's one line, written as a line or as a scene. */
function lineOf(data: unknown): string | undefined {
  if (data && typeof data === 'object' && 'line' in data && typeof data.line === 'string') return data.line
  return sceneLines(data)[0]
}
export async function readLaws(library: Library): Promise<Law[]> {
  const rows = (await library.list('law').catch(() => [])).filter((row) => /^law\/\d+$/.test(row.id)).sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true }))
  const found = await Promise.all(rows.map(async (row): Promise<Law | null> => {
    const piece = await library.find(row.id, 'line').catch(() => undefined) ?? await library.find(row.id, 'scene').catch(() => undefined)
    const text = lineOf(piece?.data)
    return text ? { id: row.id, text } : null
  }))
  return found.filter((law): law is Law => !!law)
}
/** The two a castle offers: a different pair for each road, the same pair every time. */
export function lawsFor(all: readonly Law[], road: string): Law[] {
  if (all.length < 2) return [...OWN_LAWS]
  const n = Math.max(0, Number(/(\d+)$/.exec(road)?.[1] ?? 1) - 1)
  return [all[(2 * n) % all.length]!, all[(2 * n + 1) % all.length]!]
}
/** A Law's words, by its id. */
export const lawText = (all: readonly Law[], id: string | null | undefined): string | undefined => (id ? [...all, ...OWN_LAWS].find((law) => law.id === id)?.text : undefined)
