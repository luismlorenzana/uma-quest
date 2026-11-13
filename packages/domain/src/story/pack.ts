// The story pack (Q62): story content that lands in the game as data while it's still being written. The story session
// publishes it to the private content bucket (`story/index.json` and hash-named files); the game reads it at run time,
// checks every file and every entry, and keeps a plain placeholder in any slot whose content is missing or unreadable.
// Nothing here throws on content: a bad entry is skipped and named in `issues`, so a half-written pack never breaks a
// game or a save. Only the index's own shape is strict, since it says which files to trust. Pure, so it rides in the
// domain's main entry.
import { CLASS_NAME, isWay, wayClasses, WAY_START, type Way } from '../growth/ways'
import type { RpgTier1Class } from '../rpg/kinds'
import { KNOWN_ROSTER } from '../roster/roster'
import { placeById } from '../world/places'
import { looseSteps, type Step } from './script'

/** A file the index lists: its path in the bucket, its size and its SHA-256, checked when it's read. */
export interface PackFile { path: string; bytes: number; sha256: string }

/** The pack's index: which files hold which slots. */
export interface StoryIndex {
  schema: 1
  builtAt: string
  cast?: PackFile
  opening?: PackFile
  world?: PackFile
  chapters: Record<string, PackFile>
}

export class StoryPackError extends Error {
  constructor(message: string) { super(message); this.name = 'StoryPackError' }
}

const obj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
/** The hash-named paths the content server allows for a story pack. */
export const STORY_FILE = /^story\/(cast|opening|world|chapters\/[a-z0-9.-]{1,64})\.[a-f0-9]{16}\.json$/
const CHAPTER_ID = /^[a-z0-9.-]{1,64}$/

function packFile(v: unknown, at: string): PackFile {
  if (!obj(v) || typeof v.path !== 'string' || !STORY_FILE.test(v.path) || typeof v.sha256 !== 'string' || !/^[a-f0-9]{64}$/.test(v.sha256) ||
    typeof v.bytes !== 'number' || !Number.isSafeInteger(v.bytes) || v.bytes < 1 || v.bytes > 4_000_000) {
    throw new StoryPackError(`${at}: expected { path: story/….<hash16>.json, bytes, sha256 }`)
  }
  if (!v.path.includes(`.${v.sha256.slice(0, 16)}.`)) throw new StoryPackError(`${at}: the path's hash doesn't match its sha256`)
  return { path: v.path, bytes: v.bytes, sha256: v.sha256 }
}

/** The index, strictly: an unreadable index means the pack is skipped whole and every slot keeps its placeholder. */
export function parseStoryIndex(value: unknown): StoryIndex {
  if (!obj(value) || value.schema !== 1 || typeof value.builtAt !== 'string') throw new StoryPackError('not a story index (schema 1, builtAt)')
  const chapters: Record<string, PackFile> = {}
  if (value.chapters !== undefined) {
    if (!obj(value.chapters)) throw new StoryPackError('chapters: expected an object')
    for (const [id, f] of Object.entries(value.chapters)) {
      if (!CHAPTER_ID.test(id)) throw new StoryPackError(`chapters.${id}: expected a short id`)
      chapters[id] = packFile(f, `chapters.${id}`)
    }
  }
  return {
    schema: 1, builtAt: value.builtAt, chapters,
    ...(value.cast !== undefined ? { cast: packFile(value.cast, 'cast') } : {}),
    ...(value.opening !== undefined ? { opening: packFile(value.opening, 'opening') } : {}),
    ...(value.world !== undefined ? { world: packFile(value.world, 'world') } : {}),
  }
}

// --- The cast (Q88) ------------------------------------------------------------------------------------------------------

/** A traveler the game offers in Choose five and on the map: her outfit and Way, and what the story session adds. */
export interface CastEntry {
  outfitId: number
  way: Way
  /** Her name when it isn't master data's character's (a sister); absent: master data's. */
  name?: string
  /** Her first class, one of her Way's; absent: her Way's first. */
  startClass?: RpgTier1Class
  /** One or two lines for her card. */
  intro?: string
  /** Where she waits to be recruited: the Hub or a town; absent: her Way's band-1 town. */
  waitsAt?: string
  /** What plays when she's recruited. */
  recruit?: Step[]
  /** Another outfit she is the same person as: they never share a party. */
  sameAs?: number
}

const CLASS_BY_NAME: ReadonlyMap<string, RpgTier1Class> = new Map(
  (Object.entries(CLASS_NAME) as [RpgTier1Class, string][]).flatMap(([id, name]) => [[id, id], [name.toLowerCase(), id]] as const),
)
/** A class id from its id or the name players see ("Arms Spellblade"), or null. */
export const classFrom = (value: unknown): RpgTier1Class | null => (typeof value === 'string' ? CLASS_BY_NAME.get(value.trim().toLowerCase()) ?? null : null)

const outfitId = (v: unknown): number | null => (typeof v === 'number' && Number.isSafeInteger(v) && v > 0 && v < 100_000_000 ? v : null)
const prose = (v: unknown, max: number): string | null => (typeof v === 'string' && v.trim() && v.length <= max ? v.trim() : null)

/** Her starting class: the cast's when it's one of her Way's, else her Way's first. */
export const startClassOf = (e: Pick<CastEntry, 'way' | 'startClass'>): RpgTier1Class => e.startClass ?? WAY_START[e.way]

/** The cast file, entry by entry: `[...]` or `{ travelers: [...] }`. An entry needs an outfit id and a Way; a bad optional
 * field is dropped with an issue, a bad entry is skipped, a repeated outfit keeps the first. */
export function parseCast(value: unknown): { cast: CastEntry[]; issues: string[] } {
  const list = Array.isArray(value) ? value : obj(value) && Array.isArray(value.travelers) ? value.travelers : null
  if (!list) return { cast: [], issues: ['cast: expected a list of travelers'] }
  const cast: CastEntry[] = [], issues: string[] = [], seen = new Set<number>()
  list.forEach((raw, i) => {
    const at = `cast[${i}]`
    if (!obj(raw)) { issues.push(`${at}: expected an object`); return }
    const id = outfitId(raw.outfitId)
    if (id === null) { issues.push(`${at}: needs an outfitId`); return }
    if (!isWay(raw.way)) { issues.push(`${at} (${id}): needs a Way (warrior, spellblade, mage, summoner, healer)`); return }
    if (seen.has(id)) { issues.push(`${at}: ${id} is already in the cast`); return }
    seen.add(id)
    const way = raw.way
    const e: CastEntry = { outfitId: id, way }
    if (raw.startClass !== undefined) {
      const c = classFrom(raw.startClass)
      if (c && wayClasses(way).includes(c)) e.startClass = c
      else issues.push(`${at} (${id}): ${String(raw.startClass)} isn't one of the ${way} Way's classes`)
    }
    if (raw.name !== undefined) { const t = prose(raw.name, 40); if (t) e.name = t; else issues.push(`${at} (${id}): name should be up to 40 characters`) }
    if (raw.intro !== undefined) { const t = prose(raw.intro, 400); if (t) e.intro = t; else issues.push(`${at} (${id}): intro should be up to 400 characters`) }
    if (raw.waitsAt !== undefined) {
      const p = typeof raw.waitsAt === 'string' ? placeById(raw.waitsAt) : undefined
      if (p && (p.kind === 'town' || p.kind === 'hub')) e.waitsAt = p.id
      else issues.push(`${at} (${id}): waitsAt ${String(raw.waitsAt)} isn't the Hub or a town`)
    }
    if (raw.recruit !== undefined) {
      const r = typeof raw.recruit === 'string' ? looseSteps([{ kind: 'line', speaker: id, text: raw.recruit }], `${at}.recruit`)
        : looseSteps(obj(raw.recruit) ? raw.recruit.steps : raw.recruit, `${at}.recruit`)
      if (r.steps.length) e.recruit = r.steps
      issues.push(...r.issues)
    }
    if (raw.sameAs !== undefined) { const s = outfitId(raw.sameAs); if (s !== null && s !== id) e.sameAs = s; else issues.push(`${at} (${id}): sameAs should be another outfit id`) }
    cast.push(e)
  })
  return { cast, issues }
}

/** The cast before the story pack's lands: the ten travelers the game knows, their Ways from the owner's board. */
export const PLACEHOLDER_CAST: readonly CastEntry[] = KNOWN_ROSTER.map((e) => ({ outfitId: e.outfitId, way: e.way }))

/** Whether two cast travelers are one Uma (the cast's `sameAs`, either way round). */
export function sameUma(cast: readonly CastEntry[], a: number, b: number): boolean {
  if (a === b) return true
  const of = (id: number) => cast.find((e) => e.outfitId === id)?.sameAs
  return of(a) === b || of(b) === a || (of(a) !== undefined && of(a) === of(b))
}

// --- The opening (Q87) ---------------------------------------------------------------------------------------------------

export interface Opening { scenes: { id: string; steps: Step[] }[] }

/** The opening: `{ scenes: [{ id?, steps }] }` or a bare list of steps. Unreadable steps are skipped; an opening with no
 * step left to play is no opening (the placeholder plays). */
export function parseOpening(value: unknown): { opening: Opening | null; issues: string[] } {
  const scenesRaw = obj(value) && Array.isArray(value.scenes) ? value.scenes : Array.isArray(value) ? [{ steps: value }] : null
  if (!scenesRaw) return { opening: null, issues: ['opening: expected { scenes: [...] }'] }
  const issues: string[] = []
  const scenes = scenesRaw.flatMap((s, i) => {
    const r = looseSteps(obj(s) ? s.steps : null, `opening.scenes[${i}].steps`)
    issues.push(...r.issues)
    const sid = obj(s) && typeof s.id === 'string' && CHAPTER_ID.test(s.id) ? s.id : `scene-${i + 1}`
    return r.steps.length ? [{ id: sid, steps: r.steps }] : []
  })
  return { opening: scenes.length ? { scenes } : null, issues: scenes.length ? issues : [...issues, 'opening: no step to play'] }
}

/** The opening before the story pack's lands: three plain narrated lines. */
export const PLACEHOLDER_OPENING: Opening = {
  scenes: [{ id: 'placeholder', steps: [
    { kind: 'narrate', text: 'Travelers gather at the Hub, from every road of the five regions.' },
    { kind: 'narrate', text: 'Some come for the tourneys, some for the roads beyond, some for reasons of their own.' },
    { kind: 'narrate', text: 'Five of them will set out together. Choose them.' },
  ] }],
}

// --- Place names (Q55) ---------------------------------------------------------------------------------------------------

export interface WorldNames { places: Record<string, { name: string; about?: string }> }

/** Names for the world's places: `{ places: { <id>: { name, about? } } }`; an unknown place or a bad name is skipped. */
export function parseWorldNames(value: unknown): { world: WorldNames; issues: string[] } {
  const places: WorldNames['places'] = {}, issues: string[] = []
  if (!obj(value) || !obj(value.places)) return { world: { places }, issues: ['world: expected { places: { … } }'] }
  for (const [id, v] of Object.entries(value.places)) {
    if (!placeById(id)) { issues.push(`world.places.${id}: no such place`); continue }
    const name = obj(v) ? prose(v.name, 48) : null
    if (!name) { issues.push(`world.places.${id}: needs a name of up to 48 characters`); continue }
    const about = obj(v) ? prose(v.about, 400) : null
    places[id] = { name, ...(about ? { about } : {}) }
  }
  return { world: { places }, issues }
}
