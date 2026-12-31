// Everything anybody says in a fight. The pack's lines come first, by the ids the story lane writes them under, and the game's own
// (words.ts) fill in for every moment the pack hasn't got:
//   teller/<when>/<n>               the storyteller: `weakness` found, a big turn's `focus`, and any other moment by its own name (TOLD)
//   hint/<n>                        what to try after a loss
//   heroine/<id>/battle/<when>/<n>  her own: strike, break, finisher, fall, rise, win, together
//   foe/<slot>/<when>/<n>           a foe with a name: flirt, answered when a Break has the last word, and losing when you do
//   foe/<slot>/ally/<n>             an ally called on in Act IV, the first time she helps (docs/foes.md, "Allies")
import type { Library, PieceKinds } from '@luismlorenzana/uma-engine'
import { GIFTS, type Fight, type Foe, type GiftId } from '@quest/rules/battle'
import { endingOf, FIRST_HINT, foeName, ORDINALS, scriptOf, type Cue, type Ending } from './words'

export const WHENS = ['strike', 'break', 'finisher', 'fall', 'rise', 'win', 'together'] as const
export type When = typeof WHENS[number]
const FOE_SAYS = ['flirt', 'answered', 'losing'] as const
export type FoeSays = typeof FOE_SAYS[number]
export interface Lines {
  /** What anybody's called: hers from the pack, and a foe's from there too when she has one. */
  name(id: string): string
  /** The storyteller's line for a moment, with the names filled in. Nothing when she has none. */
  tells(cue: Cue, o?: { her?: string | undefined; who?: string | undefined; whom?: string | undefined; left?: number | undefined }): string | undefined
  cry(id: string, when: When): string | undefined
  /** A named foe's line for the moment, each in turn; with `n`, the `n`th, the same one every time (a loss's, by how many before it). */
  foe(f: Pick<Foe, 'slot'>, when: FoeSays | 'ally', n?: number): string | undefined
  gift(id: GiftId | null): string
  /** Whether a new idea is worth holding the screen for. */
  teaches(key: string): boolean
  ending: Ending
  /** One hint for what went wrong. */
  hint(fight: Fight, losses: number): string | undefined
}
/** What the pack has, read before the fight begins. */
export interface Written { teller: Partial<Record<Cue, readonly string[]>>; hints: readonly string[]; cries: ReadonlyMap<string, readonly string[]>; foes: ReadonlyMap<string, readonly string[]>; names: ReadonlyMap<string, string> }
export const NOTHING_WRITTEN: Written = { teller: {}, hints: [], cries: new Map(), foes: new Map(), names: new Map() }

/** The storyteller's moments that the story can write, by the name it writes them under. Two have a name of their own there. */
export const TOLD = [
  'break', 'stopped', 'many', 'miss', 'kneel', 'stand', 'beaten', 'back', 'stepped-in', 'kept', 'knocked', 'bright', 'gives', 'flourish', 'strike', 'party-crown', 'raised', 'hammer', 'heal', 'might', 'guard', 'dares',
  'dared', 'offered', 'collects', 'claim', 'propose', 'taken', 'objected', 'traded', 'song', 'lunch', 'spotted', 'gone', 'unmasked', 'changes', 'opening', 'won', 'lost',
] as const satisfies readonly Cue[]
const TELLER: Readonly<Record<string, Cue>> = { ...Object.fromEntries(TOLD.map((cue) => [cue, cue])), weakness: 'found', focus: 'big-turn' }
const said = (data: PieceKinds['scene'] | PieceKinds['line'] | undefined): string | undefined => {
  if (!data) return undefined
  if ('line' in data) return data.line
  const first = data.steps[0]
  return first && 'narrate' in first ? first.narrate : undefined
}

export async function readLines(library: Library, fight: Fight): Promise<Written> {
  /** `<of>/1`, `<of>/2` and on, until there isn't one. */
  const all = async (of: string, kind: 'scene' | 'line'): Promise<string[]> => {
    const found: string[] = []
    for (let n = 1; n <= 6; n++) { const line = said((await library.find(`${of}/${n}`, kind))?.data); if (!line) break; found.push(line) }
    return found
  }
  const teller: Partial<Record<Cue, readonly string[]>> = {}, cries = new Map<string, readonly string[]>(), foes = new Map<string, readonly string[]>(), names = new Map<string, string>()
  const put = async (into: Map<string, readonly string[]>, key: string, of: string) => { const lines = await all(of, 'line'); if (lines.length) into.set(key, lines) }
  const [hints] = await Promise.all([
    all('hint', 'scene'),
    ...Object.entries(TELLER).map(async ([when, cue]) => { const lines = await all(`teller/${when}`, 'scene'); if (lines.length) teller[cue] = lines }),
    ...fight.heroines.flatMap(({ id }) => WHENS.map((when) => put(cries, `${id}/${when}`, `heroine/${id}/battle/${when}`))),
    ...fight.foes.flatMap(({ id, slot }) => (slot ? [
      ...FOE_SAYS.map((when) => put(foes, `${slot}/${when}`, `foe/${slot}/${when}`)),
      library.find(`foe/${slot}`, 'foe').then((piece) => { if (piece) names.set(id, piece.data.name) }),
    ] : [])),
    ...fight.allies.map((slot) => put(foes, `${slot}/ally`, `foe/${slot}/ally`)),
  ])
  return { teller, hints, cries, foes, names }
}

/** Two of the same are told apart by where they stand. */
export function foeNames(foes: Fight['foes'], given: ReadonlyMap<string, string> = new Map()): Map<string, string> {
  const plain = foes.map((f) => given.get(f.id) ?? foeName(f))
  return new Map(foes.map((f, i) => {
    const same = plain.flatMap((n, at) => (n === plain[i] ? [at] : []))
    return [f.id, same.length < 2 || !plain[i]!.startsWith('the ') ? plain[i]! : `the ${ORDINALS[same.indexOf(i)]} ${plain[i]!.slice(4)}`]
  }))
}
/** Puts the names in. One that starts a sentence starts with a capital. */
export const fill = (line: string, names: Readonly<Record<string, string>>): string => line.replace(/\{(\w+)\}/g, (_, key: string, at: number) => {
  const name = names[key] ?? 'somebody', starts = /(?:^|[.!?]\s+)[“*]*$/.test(line.slice(0, at))
  return starts ? name.charAt(0).toUpperCase() + name.slice(1) : name
})

export function linesOf(fight: Fight, person: (id: string) => string | undefined, written: Written = NOTHING_WRITTEN): Lines {
  const { encounter } = fight.order, script = scriptOf(encounter), first = encounter.startsWith('first.'), foes = foeNames(fight.foes, written.names), turn = new Map<string, number>()
  /** Each in turn, so nothing's said twice while there's something new. */
  const next = (key: string, all: readonly string[] | undefined): string | undefined => { if (!all?.length) return undefined; const n = turn.get(key) ?? 0; turn.set(key, n + 1); return all[n % all.length] }
  const name = (id: string) => foes.get(id) ?? person(id) ?? 'She'
  return {
    name,
    tells(cue, { her, who, whom, left } = {}) {
      // The first fight's lines teach it, so they're its own.
      const own = script[cue], all = (!first && written.teller[cue]) || (typeof own === 'string' ? [own] : own)
      const line = left === undefined ? next(cue, all) : all?.[Math.min(left, all.length - 1)]
      if (!line) return undefined
      return fill(line, { her: name(her ?? who ?? fight.heroines[0]!.id), who: who === undefined ? 'somebody' : name(who), whom: whom === undefined ? 'her' : name(whom) })
    },
    cry: (id, when) => next(`${id}/${when}`, written.cries.get(`${id}/${when}`)),
    foe: ({ slot }, when, n) => {
      const all = slot ? written.foes.get(`${slot}/${when}`) : undefined
      return n === undefined ? (slot ? next(`${slot}/${when}`, all) : undefined) : all?.length ? all[n % all.length] : undefined
    },
    gift: (id) => (id ? GIFTS[id].name : ''),
    teaches: (key) => LESSONS.has(key),
    ending: endingOf(fight),
    hint(now, losses) {
      const { hint } = endingOf(now)
      // The first fight is two halves of one trick. Say whichever's missing.
      if (first) return now.foes[0]!.known.length ? hint : FIRST_HINT
      return hint && losses < 2 ? hint : next('hint', written.hints) ?? hint
    },
  }
}
const LESSONS = new Set(['bounced', 'chip', 'lift', 'hold', 'break', 'crown', 'bright', 'knocked', 'ring', 'heave', 'fish', 'raised', 'claim', 'propose'])
