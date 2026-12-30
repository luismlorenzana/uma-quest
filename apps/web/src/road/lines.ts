// The townsfolk's own lines from the pack (uma-platform's pieces list, "Everybody else": `town/<action>/<how>/<n>`, where how is
// `proper`, `cheeky` or `refused`). Each is a short scene; its first three lines are the set-up, the try and how it went. Where the
// pack has none, the game's own stand in (`words-town.ts`).
import type { Library } from '@luismlorenzana/uma-engine'
import { PERSON_IDS, type Action, type PersonId } from '@quest/rules/battle'

export type How = 'proper' | 'cheeky' | 'refused'
export type TownLines = Readonly<Partial<Record<`${Action}/${How}`, readonly (readonly string[])[]>>>

/** A scene's spoken and narrated lines, in order. */
export function sceneLines(data: unknown): string[] {
  const steps = data && typeof data === 'object' && 'steps' in data && Array.isArray(data.steps) ? (data.steps as Record<string, unknown>[]) : []
  return steps.flatMap((s) => (typeof s['narrate'] === 'string' ? [s['narrate']] : typeof s['line'] === 'string' ? [s['line']] : [])).slice(0, 3)
}

export async function readTownLines(library: Library): Promise<TownLines> {
  const rows = (await library.list('town').catch(() => [])).filter((row) => /^town\/[a-z]+\/(proper|cheeky|refused)\/\d+$/.test(row.id))
  const found: Record<string, string[][]> = {}
  for (const row of rows.sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true }))) {
    const piece = await library.find(row.id, 'scene').catch(() => undefined), lines = sceneLines(piece?.data)
    if (!lines.length) continue
    const key = row.id.split('/').slice(1, 3).join('/')
    ;(found[key] ??= []).push(lines)
  }
  return found
}
/** The pack's lines for this person and this try, the same ones every time, or nothing. */
export function townLinesFor(all: TownLines, who: PersonId, action: Action, how: How): readonly string[] | null {
  const some = all[`${action}/${how}`]
  return some?.length ? some[PERSON_IDS.indexOf(who) % some.length]! : null
}
