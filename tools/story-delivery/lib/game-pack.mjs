// The story pack the game reads (Q62): pure helpers for `stories:export-game`, tested on their own. The cast comes from
// the sandbox's cast pack and tags (each Uma's outfit, her Way and starting class from her story class), with whatever
// the story session adds in `game/cast.json`; the opening and place names are the story session's own files in `game/`,
// passed through as written. Chapters come from the stories themselves (Q89, SB34): every chapter marked `scripted`, with
// its scenes, plus any file the story session writes by hand in `game/chapters/`. The game checks everything again when
// it reads the pack and skips what it can't use, so these checks only catch what would make a file useless.
import { createHash } from 'node:crypto'
import { isDungeonId, PLACE_IDS } from './model.mjs'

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

/** The sandbox's bubbles as the game names them. */
const GAME_BUBBLE = { '!': 'exclaim', '?': 'question', '…': 'ellipsis', '♪': 'music', sweat: 'sweat', anger: 'anger', heart: 'heart', zzz: 'zzz' }
const GAME_ID = /^[a-z0-9.-]{1,32}$/
/** The game's chapter title fits its quest log at this length (its own chapters' limit). */
export const GAME_TITLE_MAX = 48

/** A scene's trigger in the game: its own, else the default (SB34): a chapter's first town scene opens at the town's
 *  chapter marker, a dungeon scene with a boss step plays at the boss, and any other scene plays on arriving. */
export function triggerOf(scene, firstInTown) {
  if (obj(scene.trigger)) return scene.trigger
  if (isDungeonId(scene.place)) return (scene.steps ?? []).some((st) => st?.t === 'boss') ? { kind: 'boss' } : { kind: 'arrive' }
  return firstInTown ? { kind: 'talk', marker: 'chapter' } : { kind: 'arrive' }
}

/**
 * The chapter files the game reads (Q89), from the story bundles: one for each chapter marked `scripted`, with its scenes.
 * An Uma speaks and acts by her outfit id; anyone else (a boss, an extra) keeps her sandbox id with her name beside it,
 * and plays as narration until the game names other speakers. The sandbox's steps are kept as written (`t`), so the game
 * plays what it can and narrates the rest.
 */
export function chaptersFromBundles(bundles, pack) {
  const issues = [], chapters = []
  const byId = new Map((pack?.characters ?? []).map((c) => [String(c.id), c]))
  const outfitOf = (id) => { const c = byId.get(String(id)); return c?.role === 'hero' && Number.isSafeInteger(c.outfit?.id) ? c.outfit.id : null }
  for (const b of bundles) {
    const lead = outfitOf(b.hero)
    const extras = new Map((b.extras ?? []).filter(obj).map((e) => [String(e.id), e]))
    const nameOf = (id) => extras.get(String(id))?.name ?? byId.get(String(id))?.name ?? null
    const who = (id) => { const o = outfitOf(id); return o ? { outfitId: o } : { id: String(id), ...(nameOf(id) ? { name: nameOf(id) } : {}) } }
    const step = (st) => {
      if (!obj(st)) return st
      const out = { ...st }
      for (const k of ['speaker', 'actor']) {
        if (out[k] === undefined) continue
        const o = outfitOf(out[k])
        if (o) out[k] = o
        else { out[`${k}Id`] = String(out[k]); const n = nameOf(out[k]); if (n) out[`${k}Name`] = n; delete out[k] }
      }
      if (out.bubble !== undefined) out.bubble = GAME_BUBBLE[out.bubble] ?? out.bubble
      if (st.t === 'boss') {
        const boss = (b.bosses ?? []).find((x) => x?.id === st.id)
        const name = nameOf(st.id)
        if (name) out.name = name
        if (boss?.epithet) out.epithet = boss.epithet
        const card = [name, boss?.epithet].filter(Boolean).join(', ')
        if (out.text === undefined && card) out.text = card
      }
      if (Array.isArray(st.options)) out.options = st.options.map((o) => (obj(o) && obj(o.reply) ? { ...o, reply: step({ t: 'line', ...o.reply }) } : o))
      return out
    }
    for (const ch of b.chapters ?? []) {
      if (!obj(ch) || ch.scripted !== true) continue
      const where = `${b.hero} chapter ${ch.n}`
      if (!lead) { issues.push(`${where}: her outfit isn't in the cast pack`); continue }
      const own = (b.scenes ?? []).filter((s) => obj(s) && s.chapter === ch.n)
      const scenes = []
      let townSeen = false
      for (const s of own) {
        if (!PLACE_IDS.has(s.place)) { issues.push(`${where}: scene ${s.id} has no place in the game (${s.place})`); continue }
        if (!GAME_ID.test(String(s.id))) { issues.push(`${where}: scene id ${s.id} isn't a game id (a-z, 0-9, dots and dashes, up to 32)`); continue }
        const firstInTown = !isDungeonId(s.place) && !townSeen
        if (!isDungeonId(s.place)) townSeen = true
        scenes.push({ id: s.id, ...(s.title ? { title: s.title } : {}), place: s.place, trigger: triggerOf(s, firstInTown),
          cast: (Array.isArray(s.cast) ? s.cast : []).map(who), steps: (s.steps ?? []).map(step) })
      }
      if (!scenes.length) { issues.push(`${where}: no scene to play`); continue }
      if (ch.title && ch.title.length > GAME_TITLE_MAX) issues.push(`${where}: the title is over ${GAME_TITLE_MAX} characters, so the quest log may cut it`)
      const dungeon = ch.dungeon ?? scenes.find((s) => isDungeonId(s.place))?.place
      const boss = ch.boss ? (b.bosses ?? []).find((x) => x?.id === ch.boss) : null
      chapters.push({
        id: `${b.hero}-${ch.n}`.toLowerCase(), lead, order: ch.n, ...(ch.title ? { title: ch.title } : {}),
        ...(PLACE_IDS.has(ch.city) ? { town: ch.city } : {}), ...(dungeon ? { dungeon } : {}),
        ...(ch.boss ? { boss: ch.boss, ...(nameOf(ch.boss) ? { bossName: nameOf(ch.boss) } : {}), ...(boss?.epithet ? { bossEpithet: boss.epithet } : {}) } : {}),
        scenes,
      })
    }
  }
  return { chapters, issues }
}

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
