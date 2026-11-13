// The story pack at run time (Q62): `story/index.json` from the private content bucket (served at /api/content/story/…),
// then each file it lists, hash-checked by the content client and parsed by the domain's forgiving parsers. Every slot
// keeps its placeholder until its content lands and reads: the cast (the ten known travelers), the opening (three
// narrated lines), place names (the game's own). Read once a session; what landed shows the next time the app opens.
// Problems never break the game: each is kept in `problems` for the test room's Story page.
import {
  parseCast, parseOpening, parseStoryIndex, parseWorldNames, PLACEHOLDER_CAST, PLACEHOLDER_OPENING, placeName as gamePlaceName,
  type CastEntry, type Opening, type PackFile, type StoryIndex, type WorldNames,
} from '@quest/domain'
import { useSyncExternalStore } from 'react'
import { CONTENT } from '../content/client'

export interface StoryPackState {
  status: 'idle' | 'loading' | 'ready'
  /** The index as read, or null with no pack (none published, offline, unreadable). */
  index: StoryIndex | null
  cast: CastEntry[] | null
  opening: Opening | null
  world: WorldNames | null
  /** Every file or entry skipped, with why. */
  problems: { file: string; problem: string }[]
}

/** How the pack's files are fetched: the content client in the app, a stub in tests. */
export interface PackFiles { pack(path: string, file?: PackFile): Promise<Uint8Array> }

let state: StoryPackState = { status: 'idle', index: null, cast: null, opening: null, world: null, problems: [] }
let loading: Promise<void> | null = null
const listeners = new Set<() => void>()
const set = (next: StoryPackState) => { state = next; for (const l of listeners) l() }
const json = (bytes: Uint8Array): unknown => JSON.parse(new TextDecoder().decode(bytes))

/** Reads the pack into a state: the index, then each slot's file; never rejects. */
export async function readStoryPack(files: PackFiles): Promise<StoryPackState> {
  const out: StoryPackState = { status: 'ready', index: null, cast: null, opening: null, world: null, problems: [] }
  const note = (file: string, problem: string) => out.problems.push({ file, problem })
  let index: StoryIndex
  try {
    index = parseStoryIndex(json(await files.pack('story/index.json')))
  } catch (e) {
    const missing = e instanceof Error && /404|not found/i.test(e.message)
    if (!missing) note('story/index.json', e instanceof Error ? e.message : String(e))
    return out
  }
  out.index = index
  const read = async <T>(f: PackFile | undefined, parse: (v: unknown) => { issues: string[] } & T): Promise<T | null> => {
    if (!f) return null
    try {
      const r = parse(json(await files.pack(f.path, f)))
      for (const issue of r.issues) note(f.path, issue)
      return r
    } catch (e) {
      note(f.path, e instanceof Error ? e.message : String(e))
      return null
    }
  }
  const [cast, opening, world] = await Promise.all([read(index.cast, parseCast), read(index.opening, parseOpening), read(index.world, parseWorldNames)])
  out.cast = cast && cast.cast.length ? cast.cast : null
  if (index.cast && !out.cast) note(index.cast.path, 'no traveler in the cast could be read; the ten known travelers stand in')
  out.opening = opening?.opening ?? null
  out.world = world?.world ?? null
  return out
}

/** Loads the pack once a session (a failed read tries again next time). */
export function loadStoryPack(files: PackFiles = CONTENT): Promise<void> {
  loading ??= (async () => {
    set({ ...state, status: 'loading' })
    const next = await readStoryPack(files)
    if (next.problems.length) console.warn('[story pack]', next.problems)
    set(next)
    if (!next.index) loading = null
  })()
  return loading
}

export function useStoryPack(): StoryPackState {
  return useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l) }, () => state, () => state)
}

/** The cast slot: the story pack's, else the ten known travelers. */
export const castOf = (s: Pick<StoryPackState, 'cast'>): readonly CastEntry[] => s.cast ?? PLACEHOLDER_CAST
/** The opening slot: the story pack's, else the placeholder's three lines. */
export const openingOf = (s: Pick<StoryPackState, 'opening'>): Opening => s.opening ?? PLACEHOLDER_OPENING
/** A place's name: the story pack's, else the game's own. */
export const placeNameOf = (s: Pick<StoryPackState, 'world'>, id: string): string => s.world?.places[id]?.name ?? gamePlaceName(id)

/** Test seam: forget the session's pack. */
export function resetStoryPack(): void { loading = null; state = { status: 'idle', index: null, cast: null, opening: null, world: null, problems: [] } }
