// Chapters as data (Q12, CM16, CM17): a chapter is scenes, and a scene is steps a runner plays on the stage: a line by a
// speaker (her outfit id; her name and portrait come from master data at run time), an emote with its bubble, a walk, a
// facing, a camera beat, a wait, and a flag set or cleared. Scenes start on a trigger (talking at a town marker, arriving
// in a town, meeting a boss) once their flags allow. The parser is strict and path-reporting, as the save's is. Written
// stories are private content (CM16): only the format and the stand-in chapter are in git.
import type { MarkerKind, Tile } from '../world/design'
import type { Story } from '../save/save'

/** The sprite format's emotes (format.md §7.4), each played facing the camera. */
export const EMOTES = ['nod', 'surprise', 'laugh', 'sad', 'angry', 'wave'] as const
export type Emote = (typeof EMOTES)[number]
/** uma-art's bubbles (UA8), drawn over her head. */
export const BUBBLES = ['exclaim', 'question', 'ellipsis', 'music', 'sweat', 'anger', 'heart', 'zzz'] as const
export type Bubble = (typeof BUBBLES)[number]
/** The bubble an emote brings when the step names none. */
export const EMOTE_BUBBLE: Readonly<Record<Emote, Bubble | null>> = { nod: null, surprise: 'exclaim', laugh: 'music', sad: 'ellipsis', angry: 'anger', wave: null }
export const SCENE_FACINGS = ['front', 'back', 'left', 'right'] as const
export type SceneFacing = (typeof SCENE_FACINGS)[number]
/** A line's longest text: player-facing text stays short (N11). */
export const LINE_MAX = 160

export type Step =
  | { kind: 'line'; speaker: number; text: string }
  | { kind: 'emote'; actor: number; emote?: Emote; bubble?: Bubble }
  | { kind: 'walk'; actor: number; to: Tile }
  | { kind: 'face'; actor: number; facing: SceneFacing }
  /** Pans to a tile and holds there; `to: null` returns to the leader. Reduced motion cuts instead of panning. */
  | { kind: 'camera'; to: Tile | null; ms: number }
  | { kind: 'wait'; ms: number }
  | { kind: 'flag'; flag: string; set: boolean }

/** Who's in a scene: an outfit id, and where she stands when it starts (none: where she already is). */
export interface CastMember { outfitId: number; at?: Tile; facing?: SceneFacing }

export type Trigger =
  /** Interact at a town marker. */
  | { kind: 'talk'; marker: MarkerKind }
  /** Arriving in the place. */
  | { kind: 'arrive' }
  /** Walking into the dungeon's boss, before the fight. */
  | { kind: 'boss' }

export interface Scene {
  id: string
  /** Where it plays: a town or a dungeon id. */
  place: string
  trigger: Trigger
  /** Flags that must be set, and flags that must be clear, for it to play. */
  needs: string[]
  unless: string[]
  cast: CastMember[]
  steps: Step[]
}

export interface Chapter {
  id: string
  title: string
  /** The lead: the chapter is hers (CM23). */
  lead: number
  town: string
  dungeon: string
  /** The foe body that takes the dungeon's boss room while the chapter is open (CM26). */
  boss: string
  /** The flag that opens the chapter, and the one that ends it. */
  opens: string
  ends: string
  /** Set when the chapter's boss is beaten, by the game. */
  bossFlag: string
  scenes: Scene[]
}

export class ScriptParseError extends Error {
  readonly path: string
  constructor(path: string, message: string) {
    super(`${path}: ${message}`)
    this.name = 'ScriptParseError'
    this.path = path
  }
}

type Obj = Record<string, unknown>
function object(value: unknown, path: string, keys: readonly string[], optional: readonly string[] = []): Obj {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) throw new ScriptParseError(path, 'expected an object')
  const extra = Object.keys(value).filter((k) => !keys.includes(k) && !optional.includes(k))
  if (extra.length) throw new ScriptParseError(path, `unknown keys ${extra.join(', ')}`)
  for (const k of keys) if (!(k in value)) throw new ScriptParseError(`${path}.${k}`, 'missing')
  return value as Obj
}
function id(value: unknown, path: string): string {
  if (typeof value !== 'string' || !/^[a-z0-9.-]{1,32}$/.test(value)) throw new ScriptParseError(path, 'expected a short id')
  return value
}
function text(value: unknown, path: string, max: number): string {
  if (typeof value !== 'string' || value.trim().length === 0 || value.length > max) throw new ScriptParseError(path, `expected text of 1–${max} characters`)
  return value
}
function int(value: unknown, path: string, min: number, max: number): number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < min || value > max) throw new ScriptParseError(path, `expected an integer ${min}–${max}`)
  return value
}
function oneOf<T extends string>(value: unknown, path: string, options: readonly T[]): T {
  if (typeof value !== 'string' || !options.includes(value as T)) throw new ScriptParseError(path, `expected one of ${options.join(', ')}`)
  return value as T
}
function tile(value: unknown, path: string): Tile {
  const o = object(value, path, ['x', 'z'])
  return { x: int(o.x, `${path}.x`, 0, 255), z: int(o.z, `${path}.z`, 0, 255) }
}
function list<T>(value: unknown, path: string, max: number, each: (v: unknown, p: string) => T): T[] {
  if (!Array.isArray(value)) throw new ScriptParseError(path, 'expected a list')
  if (value.length > max) throw new ScriptParseError(path, `expected at most ${max}`)
  return value.map((v, i) => each(v, `${path}[${i}]`))
}
const outfit = (value: unknown, path: string): number => int(value, path, 1, 99_999_999)
const MARKERS: readonly MarkerKind[] = ['inn', 'shop', 'chapter', 'world-map', 'spawn']

function step(value: unknown, path: string): Step {
  const kind = (value as { kind?: unknown } | null)?.kind
  switch (kind) {
    case 'line': { const o = object(value, path, ['kind', 'speaker', 'text']); return { kind, speaker: outfit(o.speaker, `${path}.speaker`), text: text(o.text, `${path}.text`, LINE_MAX) } }
    case 'emote': {
      const o = object(value, path, ['kind', 'actor'], ['emote', 'bubble'])
      if (o.emote === undefined && o.bubble === undefined) throw new ScriptParseError(path, 'expected an emote, a bubble or both')
      return { kind, actor: outfit(o.actor, `${path}.actor`), ...(o.emote !== undefined ? { emote: oneOf(o.emote, `${path}.emote`, EMOTES) } : {}),
        ...(o.bubble !== undefined ? { bubble: oneOf(o.bubble, `${path}.bubble`, BUBBLES) } : {}) }
    }
    case 'walk': { const o = object(value, path, ['kind', 'actor', 'to']); return { kind, actor: outfit(o.actor, `${path}.actor`), to: tile(o.to, `${path}.to`) } }
    case 'face': { const o = object(value, path, ['kind', 'actor', 'facing']); return { kind, actor: outfit(o.actor, `${path}.actor`), facing: oneOf(o.facing, `${path}.facing`, SCENE_FACINGS) } }
    case 'camera': { const o = object(value, path, ['kind', 'to', 'ms']); return { kind, to: o.to === null ? null : tile(o.to, `${path}.to`), ms: int(o.ms, `${path}.ms`, 0, 10_000) } }
    case 'wait': { const o = object(value, path, ['kind', 'ms']); return { kind, ms: int(o.ms, `${path}.ms`, 0, 10_000) } }
    case 'flag': {
      const o = object(value, path, ['kind', 'flag', 'set'])
      if (typeof o.set !== 'boolean') throw new ScriptParseError(`${path}.set`, 'expected true or false')
      return { kind, flag: id(o.flag, `${path}.flag`), set: o.set }
    }
    default: throw new ScriptParseError(`${path}.kind`, 'expected line, emote, walk, face, camera, wait or flag')
  }
}

function trigger(value: unknown, path: string): Trigger {
  const kind = (value as { kind?: unknown } | null)?.kind
  if (kind === 'talk') { const o = object(value, path, ['kind', 'marker']); return { kind, marker: oneOf(o.marker, `${path}.marker`, MARKERS) } }
  if (kind === 'arrive' || kind === 'boss') { object(value, path, ['kind']); return { kind } }
  throw new ScriptParseError(`${path}.kind`, 'expected talk, arrive or boss')
}

function scene(value: unknown, path: string): Scene {
  const o = object(value, path, ['id', 'place', 'trigger', 'needs', 'unless', 'cast', 'steps'])
  const cast = list(o.cast, `${path}.cast`, 16, (v, p) => {
    const c = object(v, p, ['outfitId'], ['at', 'facing'])
    return { outfitId: outfit(c.outfitId, `${p}.outfitId`), ...(c.at !== undefined ? { at: tile(c.at, `${p}.at`) } : {}),
      ...(c.facing !== undefined ? { facing: oneOf(c.facing, `${p}.facing`, SCENE_FACINGS) } : {}) }
  })
  const steps = list(o.steps, `${path}.steps`, 200, step)
  if (steps.length === 0) throw new ScriptParseError(`${path}.steps`, 'expected at least one step')
  // Everyone who speaks or acts is in the cast, so the runner knows where each one is.
  const inCast = new Set(cast.map((c) => c.outfitId))
  steps.forEach((s, i) => {
    const who = s.kind === 'line' ? s.speaker : s.kind === 'emote' || s.kind === 'walk' || s.kind === 'face' ? s.actor : null
    if (who !== null && !inCast.has(who)) throw new ScriptParseError(`${path}.steps[${i}]`, `${who} isn't in the cast`)
  })
  return { id: id(o.id, `${path}.id`), place: id(o.place, `${path}.place`), trigger: trigger(o.trigger, `${path}.trigger`),
    needs: list(o.needs, `${path}.needs`, 16, id), unless: list(o.unless, `${path}.unless`, 16, id), cast, steps }
}

/** A chapter checked whole: every scene's ids unique, and every flag a scene needs set by some scene or by the game. */
export function parseChapter(value: unknown): Chapter {
  const o = object(value, 'chapter', ['id', 'title', 'lead', 'town', 'dungeon', 'boss', 'opens', 'ends', 'bossFlag', 'scenes'])
  const chapter: Chapter = {
    id: id(o.id, 'chapter.id'), title: text(o.title, 'chapter.title', 48), lead: outfit(o.lead, 'chapter.lead'), town: id(o.town, 'chapter.town'),
    dungeon: id(o.dungeon, 'chapter.dungeon'), boss: id(o.boss, 'chapter.boss'), opens: id(o.opens, 'chapter.opens'), ends: id(o.ends, 'chapter.ends'),
    bossFlag: id(o.bossFlag, 'chapter.bossFlag'), scenes: list(o.scenes, 'chapter.scenes', 32, scene),
  }
  const ids = chapter.scenes.map((s) => s.id)
  if (new Set(ids).size !== ids.length) throw new ScriptParseError('chapter.scenes', 'expected unique scene ids')
  const set = new Set([chapter.bossFlag, ...chapter.scenes.flatMap((s) => s.steps.flatMap((t) => (t.kind === 'flag' && t.set ? [t.flag] : [])))])
  for (const flag of [chapter.opens, chapter.ends]) if (!set.has(flag)) throw new ScriptParseError('chapter', `no scene sets ${flag}`)
  chapter.scenes.forEach((s, i) => s.needs.forEach((f) => { if (!set.has(f)) throw new ScriptParseError(`chapter.scenes[${i}].needs`, `nothing sets ${f}`) }))
  return chapter
}

/** The scene a trigger plays now, if any: the first whose place, trigger and flags match. */
export function dueScene(chapter: Chapter, story: Pick<Story, 'flags'>, at: { place: string; trigger: Trigger }): Scene | null {
  const has = (f: string) => story.flags.includes(f)
  return chapter.scenes.find((s) => s.place === at.place && s.trigger.kind === at.trigger.kind
    && (s.trigger.kind !== 'talk' || (at.trigger.kind === 'talk' && s.trigger.marker === at.trigger.marker))
    && s.needs.every(has) && !s.unless.some(has)) ?? null
}

/** The story with a flag set or cleared; the chapter opens with its opening flag and is done with its ending one. */
export function withFlag(story: Story, chapter: Pick<Chapter, 'id' | 'opens' | 'ends'>, flag: string, set: boolean): Story {
  const flags = set ? (story.flags.includes(flag) ? story.flags : [...story.flags, flag]) : story.flags.filter((f) => f !== flag)
  const state = story.chapters[chapter.id]
  const chapters = set && flag === chapter.ends ? { ...story.chapters, [chapter.id]: 'done' as const }
    : set && flag === chapter.opens && state !== 'done' ? { ...story.chapters, [chapter.id]: 'open' as const } : story.chapters
  return flags === story.flags && chapters === story.chapters ? story : { ...story, flags, chapters }
}
