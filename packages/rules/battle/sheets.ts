// Her sheet as a pack holds it: a piece of kind `sheet`, id `sheet/<her id>`. It's a row of data, so a new Heroine is one row.
import type { HeroineId } from './contracts'
import { giftOf, GIFT_IDS } from './gifts'
import { ARMS, ARTS, LEANS, MANNERS, WAYS, type Sheet } from './kinds'

export type SheetData = Omit<Sheet, 'id'>
declare module '@luismlorenzana/uma-engine' {
  interface PieceKinds { sheet: SheetData }
}

const FIELDS = { way: WAYS, arm: ARMS, art: ARTS, gift: GIFT_IDS, manner: MANNERS, lean: LEANS } as const satisfies Record<keyof SheetData, readonly string[]>
/** What's wrong with one, in words for whoever wrote it. */
export function sheetProblems(data: unknown): string[] {
  if (!data || typeof data !== 'object') return ['A sheet is an object']
  const row = data as Record<string, unknown>
  return [
    ...Object.entries(FIELDS).flatMap(([field, may]) => ((may as readonly unknown[]).includes(row[field]) ? [] : [`${field} is ${JSON.stringify(row[field]) ?? 'missing'}: it's one of ${may.join(', ')}`])),
    ...Object.keys(row).filter((k) => !Object.hasOwn(FIELDS, k)).map((k) => `${k} isn't part of a sheet`),
  ]
}
/** Reads one, or says why it can't. */
export function readSheet(id: HeroineId, data: unknown): Sheet {
  const wrong = sheetProblems(data)
  if (wrong.length) throw new RangeError(`${id}: ${wrong.join('. ')}`)
  return { id, ...(data as SheetData) }
}
/** What a five should have between them: a Gift from each family, and enough kinds that nobody they meet is safe. */
export function partyProblems(five: readonly Sheet[]): string[] {
  const families = new Set(five.map((s) => giftOf(s.gift).family)), kinds = new Set(five.flatMap((s) => [s.arm, s.art]))
  return [...(families.size < five.length ? ['Two of them have a Gift from the same family'] : []), ...(kinds.size < 10 ? [`Between them they're missing ${[...ARMS, ...ARTS].filter((k) => !kinds.has(k)).join(', ')}`] : [])]
}
