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
  | { kind: 'line'; speaker: number; text: string; expression?: string }
  /** Narration in the text box, with no speaker (the opening, a chapter's narrator). */
  | { kind: 'narrate'; text: string }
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
    case 'line': {
      const o = object(value, path, ['kind', 'speaker', 'text'], ['expression'])
      const expression = o.expression === undefined ? undefined : text(o.expression, path + '.expression', 64)
      if (expression && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(expression)) throw new ScriptParseError(path, 'invalid expression ID')
      return { kind, speaker: outfit(o.speaker, path + '.speaker'), text: text(o.text, path + '.text', LINE_MAX),
        ...(expression && { expression }) }
    }
    case 'narrate': { const o = object(value, path, ['kind', 'text']); return { kind, text: text(o.text, `${path}.text`, LINE_MAX) } }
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
    default: throw new ScriptParseError(`${path}.kind`, 'expected line, narrate, emote, walk, face, camera, wait or flag')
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

/** The story with a flag set or cleared; the same story when nothing changes. */
export function withFlag(story: Story, flag: string, set: boolean): Story {
  if (story.flags.includes(flag) === set) return story
  return { ...story, flags: set ? [...story.flags, flag] : story.flags.filter((f) => f !== flag) }
}

/** A chapter's state, read from its flags (save v4 keeps no other, SP67): done once its ending flag is set, open once its
 * opening one is. */
export function chapterState(chapter: Pick<Chapter, 'opens' | 'ends'>, story: Pick<Story, 'flags'>): 'none' | 'open' | 'done' {
  return story.flags.includes(chapter.ends) ? 'done' : story.flags.includes(chapter.opens) ? 'open' : 'none'
}

// --- Story-pack steps (Q62): content that lands while it's still being written ----------------------------------------

/** Text cut into text-box pieces of at most `max` characters, at sentence ends where it can, else at spaces. */
export function splitText(value: string, max = LINE_MAX): string[] {
  const words = value.replace(/\s+/g, ' ').trim()
  if (!words) return []
  const sentences = words.match(/[^.!?…]+[.!?…]+["'”’)]*\s*|[^.!?…]+$/g) ?? [words]
  const out: string[] = []
  let cur = ''
  const push = () => { if (cur.trim()) out.push(cur.trim()); cur = '' }
  for (const sentence of sentences) {
    if ((cur + sentence).trim().length <= max) { cur += sentence; continue }
    push()
    if (sentence.trim().length <= max) { cur = sentence; continue }
    for (const word of sentence.trim().split(' ')) {
      if ((cur ? `${cur} ${word}` : word).length > max) push()
      cur = cur ? `${cur} ${word}` : word.slice(0, max)
    }
  }
  push()
  return out
}

/**
 * Steps from a story pack, forward-compatible: a step the game plays is read as the format says (`kind`, or the
 * sandbox's `t`), with any extra keys ignored; a line or narration longer than a text box is split into several; a step
 * the game doesn't play yet becomes narration when it has text and is skipped when it hasn't. Nothing here throws: what
 * can't be read is skipped and named in `issues`.
 */
export function looseSteps(value: unknown, path: string): { steps: Step[]; issues: string[] } {
  const steps: Step[] = [], issues: string[] = []
  if (!Array.isArray(value)) return { steps, issues: [`${path}: expected a list of steps`] }
  value.forEach((raw, i) => {
    const at = `${path}[${i}]`
    if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) { issues.push(`${at}: expected a step`); return }
    const o = raw as Record<string, unknown>
    const kind = typeof o.kind === 'string' ? o.kind : typeof o.t === 'string' ? o.t : null
    const words = typeof o.text === 'string' ? o.text : null
    if ((kind === 'line' || kind === 'narrate') && words !== null) {
      const speaker = kind === 'line' && typeof o.speaker === 'number' && Number.isSafeInteger(o.speaker) && o.speaker > 0 ? o.speaker : null
      for (const piece of splitText(words)) steps.push(speaker !== null ? { kind: 'line', speaker, text: piece } : { kind: 'narrate', text: piece })
      if (kind === 'line' && speaker === null) issues.push(`${at}: a line without a speaker plays as narration`)
      return
    }
    const known = { emote: ['actor', 'emote', 'bubble'], walk: ['actor', 'to'], face: ['actor', 'facing'], camera: ['to', 'ms'], wait: ['ms'], flag: ['flag', 'set'] } as const
    if (kind !== null && kind in known) {
      const picked = Object.fromEntries([['kind', kind], ...known[kind as keyof typeof known].filter((k) => k in o).map((k) => [k, o[k]])])
      try { steps.push(step(picked, at)); return } catch (e) { issues.push(e instanceof Error ? e.message : `${at}: unreadable`); return }
    }
    if (words !== null) {
      for (const piece of splitText(words)) steps.push({ kind: 'narrate', text: piece })
      if (kind !== null) issues.push(`${at}: ${kind} plays as narration until the game builds it`)
      return
    }
    issues.push(`${at}: ${kind ?? 'a step'} is skipped (the game doesn't play it yet)`)
  })
  return { steps, issues }
}

