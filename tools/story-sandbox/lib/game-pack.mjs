// The story pack the game reads (Q62): pure helpers for `stories:export-game`, tested on their own. The cast comes from
// the sandbox's cast pack and tags (each Uma's outfit, her Way and starting class from her story class), with whatever
// the story session adds in `game/cast.json`; the opening, place names and chapters are the story session's own files in
// `game/`, passed through as written. The game checks everything again when it reads the pack and skips what it can't
// use, so these checks only catch what would make a file useless.
import { createHash } from 'node:crypto'

export const WAY_IDS = ['warrior', 'spellblade', 'mage', 'summoner', 'healer']
const obj = (v) => typeof v === 'object' && v !== null && !Array.isArray(v)

/** The cast: every hero of the cast pack with a Way, in the pack's order, and the story session's extra fields. */
export function castFromSandbox(pack, tags, overlay = {}) {
  const issues = []
  const classes = new Map((tags?.vocabularies?.classes ?? []).map((c) => [c.id, c]))
  const heroes = (pack?.characters ?? []).filter((c) => c.role === 'hero').sort((a, b) => (a.place ?? 0) - (b.place ?? 0))
  const byHero = new Map(heroes.map((h) => [h.id, h]))
  const outfitOf = (ref) => (byHero.get(String(ref))?.outfit?.id ?? (Number.isSafeInteger(ref) ? ref : null))
  const cast = []
  for (const h of heroes) {
    const outfitId = h.outfit?.id
    const cls = classes.get(tags?.umas?.[h.id]?.class?.id)
    if (!Number.isSafeInteger(outfitId)) { issues.push(`${h.id}: no outfit`); continue }
    if (!cls || !WAY_IDS.includes(cls.way)) { issues.push(`${h.id}: no story class with a Way yet, so she isn't in the game's cast`); continue }
    const extra = obj(overlay[h.id]) ? overlay[h.id] : obj(overlay[String(outfitId)]) ? overlay[String(outfitId)] : {}
    // A sister's name is the pack's (master data has only her character's); everyone else's comes from master data.
    const e = { outfitId, way: cls.way, ...(h.sister && h.name ? { name: h.name } : {}), ...(cls.start ? { startClass: cls.start } : {}) }
    for (const k of ['intro', 'waitsAt', 'recruit']) if (extra[k] !== undefined) e[k] = extra[k]
    if (extra.sameAs !== undefined) { const s = outfitOf(extra.sameAs); if (s) e.sameAs = s; else issues.push(`${h.id}: sameAs ${extra.sameAs} isn't in the cast`) }
    cast.push(e)
  }
  return { cast, issues }
}

/** Whether an opening has something to play. */
export const openingProblems = (v) => (obj(v) && Array.isArray(v.scenes) && v.scenes.some((s) => obj(s) && Array.isArray(s.steps) && s.steps.length) ? [] : ['opening.json has no scene with steps'])

/** What keeps a chapter file out: it needs an id, a lead, an order and scenes (Q89). */
export function chapterProblems(v) {
  const out = []
  if (!obj(v)) return ['not an object']
  if (typeof v.id !== 'string' || !/^[a-z0-9.-]{1,64}$/.test(v.id)) out.push('needs an id (a-z, 0-9, dots and dashes)')
  if (!Number.isSafeInteger(v.lead)) out.push('needs a lead (an outfit id)')
  if (!Number.isSafeInteger(v.order) || v.order < 1) out.push('needs an order (1, 2, …)')
  if (!Array.isArray(v.scenes) || !v.scenes.length) out.push('needs scenes')
  return out
}

/** A file as the pack stores it: compact JSON, hash-named, with its size and SHA-256 for the index. */
export function packFile(kind, value) {
  const body = Buffer.from(JSON.stringify(value))
  const sha256 = createHash('sha256').update(body).digest('hex')
  return { path: `story/${kind}.${sha256.slice(0, 16)}.json`, bytes: body.length, sha256, body }
}

/** The index the game reads first. */
export function buildIndex({ cast, opening, world, chapters = {} }, builtAt) {
  const strip = (f) => (f ? { path: f.path, bytes: f.bytes, sha256: f.sha256 } : undefined)
  return JSON.parse(JSON.stringify({ schema: 1, builtAt, cast: strip(cast), opening: strip(opening), world: strip(world),
    chapters: Object.fromEntries(Object.entries(chapters).map(([id, f]) => [id, strip(f)])) }))
}
