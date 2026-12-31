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
/** The road's own pieces (uma-platform's pieces list): the talker's offer and how she takes each answer, told as one narrated line,
 * and the five's vote on the bad idea, their talk at the campfire and a line as they come into a place, one spoken line by Manner.
 * The castle's moments are narrated too (`road/castle/<moment>/<n>`): somebody on the drawbridge, the throne room, the power come
 * back for a crowned castle, its gate lost, and its home. Keyed by the id without its number: `road/talker/offer`, `road/idea/bold`. */
export type RoadLines = Readonly<Record<string, readonly string[]>>
const ROAD_PIECE = /^road\/(talker\/((horde|covenant|dominion|tails|ember|velvet|umbral|rime|fang|thorn)\/)?(offer|paid|charmed|cross|beaten)|(idea|fire|arrive)\/(bold|sweet|sly|proud|earnest|deadpan)|castle\/(drawbridge|throne|defended|lost|home|steward))\/\d+$/
export async function readRoadLines(library: Library): Promise<RoadLines> {
  const rows = (await library.list('road').catch(() => [])).filter((row) => ROAD_PIECE.test(row.id)).sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true }))
  const found: Record<string, string[]> = {}
  for (const row of rows) {
    const line = sceneLines((await library.find(row.id, 'scene').catch(() => undefined))?.data)[0]
    if (line) (found[row.id.replace(/\/\d+$/, '')] ??= []).push(line)
  }
  return found
}
/** One of the pack's road lines for this key, the same one for the same `n`, or nothing. */
export const roadLine = (all: RoadLines, key: string, n = 0): string | undefined => { const some = all[key]; return some?.length ? some[Math.abs(n) % some.length] : undefined }
/** A talker's line is her power's, whoever's side she's on (docs/road.md): `road/talker/<power>/<moment>/<n>` first, then the plain
 * `road/talker/<moment>/<n>`. */
export const talkerLine = (all: RoadLines, power: string, moment: 'offer' | 'paid' | 'charmed' | 'cross' | 'beaten', n = 0): string | undefined =>
  roadLine(all, `road/talker/${power}/${moment}`, n) ?? roadLine(all, `road/talker/${moment}`, n)

/** The pack's lines for this person and this try, the same ones every time, or nothing. */
export function townLinesFor(all: TownLines, who: PersonId, action: Action, how: How): readonly string[] | null {
  const some = all[`${action}/${how}`]
  return some?.length ? some[PERSON_IDS.indexOf(who) % some.length]! : null
}
