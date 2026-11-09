// The Story Sandbox's data model: the cast pack (from the Studio's board export), the setting, and story bundles.
// No character, place or story text lives here: all of it is private content under content/stories/.

const object = (v) => typeof v === 'object' && v !== null && !Array.isArray(v)
const text = (v, max = 4000) => typeof v === 'string' && v.trim().length > 0 && v.length <= max
const optText = (v, max = 4000) => v === undefined || v === null || text(v, max)
const ID = /^[A-Za-z0-9][A-Za-z0-9._-]{0,99}$/

/** Step kinds a scene may use. `game` marks the ones uma-quest's runner plays today (docs/game/story.md). */
export const STEPS = {
  title: { game: false, about: 'A chapter or act title card' },
  narrate: { game: false, about: 'Narration in the text box, with no speaker' },
  line: { game: true, about: 'A spoken line with her portrait and name (≤ 160 characters in the game)' },
  thought: { game: false, about: 'An inner line, shown in italics' },
  emote: { game: true, about: 'An emote and/or bubble over her head' },
  flashback: { game: false, about: 'Starts or ends a flashback: the stage tints and the box changes' },
  letter: { game: false, about: 'A letter, notice or page read in full' },
  choice: { game: false, about: 'A flavour choice: each option gets its own reply, then the scene goes on as one' },
  boss: { game: false, about: 'The boss card: her name and epithet across the screen before the fight' },
  stage: { game: false, about: 'A stage direction in words (stands in for walk, face, camera and wait)' },
  walk: { game: true, about: 'She walks to a tile (shown here as a direction)' },
  face: { game: true, about: 'She turns (shown here as a direction)' },
  camera: { game: true, about: 'A camera beat (shown here as a direction)' },
  wait: { game: true, about: 'A pause' },
  flag: { game: true, about: 'Sets or clears a story flag' },
}
export const EMOTES = ['nod', 'surprise', 'laugh', 'sad', 'angry', 'wave']
export const BUBBLES = ['!', '?', '…', '♪', 'sweat', 'anger', 'heart', 'zzz']
export const GAME_LINE_LIMIT = 160
export const STATUSES = ['skeleton', 'outline', 'bible', 'scripted']
export const CHAPTERS = 5

/** Builds the private pack from the Studio's SS export: its manifest and its board files. */
export function buildPack(manifest, boards, { importedAt, source }) {
  if (!object(manifest) || manifest.schemaVersion !== 1 || manifest.kind !== 'tier-ss-export' || !Array.isArray(manifest.files)) {
    throw new Error('Not a Studio tier export (manifest kind tier-ss-export, schemaVersion 1).')
  }
  const exportedAt = String(manifest.exportedAt ?? '')
  const tier = String(manifest.tier ?? 'SS')
  const id = `${tier.toLowerCase()}-${exportedAt.slice(0, 10) || 'undated'}`
  const franchises = [], characters = [], seen = new Set()
  for (const entry of manifest.files) {
    const board = boards.get(entry.file)
    if (!object(board) || board.kind !== 'tier-board-ss-export' || !Array.isArray(board.characters)) throw new Error(`Missing or invalid board file ${entry.file}`)
    const franchise = board.characters[0]?.franchiseId ?? board.board
    if (!ID.test(franchise)) throw new Error(`Invalid franchise id in ${entry.file}`)
    const role = board.board === 'umas' ? 'hero' : 'boss'
    franchises.push({ id: franchise, board: board.board, title: String(board.franchise ?? entry.franchise ?? franchise), boardTitle: String(board.title ?? entry.title ?? ''), role, count: board.characters.length })
    for (const c of board.characters) {
      if (!object(c) || typeof c.id !== 'string' || !ID.test(c.id) || !text(c.name, 200)) throw new Error(`Invalid character in ${entry.file}`)
      if (seen.has(c.id)) throw new Error(`Duplicate character id ${c.id}`)
      seen.add(c.id)
      characters.push({
        id: c.id, franchise, role, rank: Number(c.rank) || 0, name: c.name,
        ...(c.nameJa ? { nameJa: String(c.nameJa) } : {}),
        details: Array.isArray(c.details) ? c.details.filter((d) => typeof d === 'string').slice(0, 8) : [],
        ...(c.playstyle ? { playstyle: String(c.playstyle) } : {}),
        ...(c.characterId ? { characterId: Number(c.characterId) } : {}),
        ...(object(c.leadOutfit) ? { outfit: { id: Number(c.leadOutfit.outfitId), title: String(c.leadOutfit.title ?? '') } } : {}),
        sources: { publicUrl: String(c.publicUrl ?? ''), pageUrl: String(c.pageUrl ?? ''), imageUrls: object(c.imageUrls) ? { face: String(c.imageUrls.face ?? ''), art: String(c.imageUrls.art ?? '') } : { face: '', art: '' } },
        images: {},
        profile: null,
      })
    }
  }
  if (!franchises.some((f) => f.role === 'hero')) throw new Error('The export has no hero board (umas).')
  return { schemaVersion: 1, kind: 'story-pack', id, tier, exportedAt, importedAt, source, franchises, characters }
}

export function parsePack(value) {
  if (!object(value) || value.schemaVersion !== 1 || value.kind !== 'story-pack' || !Array.isArray(value.characters) || !Array.isArray(value.franchises)) {
    throw new Error('Invalid story pack (schemaVersion 1).')
  }
  for (const c of value.characters) {
    if (!object(c) || !ID.test(c.id) || !text(c.name, 200)) throw new Error('Invalid pack character.')
    for (const path of Object.values(c.images ?? {})) {
      if (typeof path !== 'string' || !/^images\/[A-Za-z0-9._-]+\.(png|webp|jpg)$/.test(path)) throw new Error(`Invalid image path for ${c.id}`)
    }
  }
  return value
}

export function parseSetting(value) {
  if (!object(value) || value.schemaVersion !== 1 || value.kind !== 'story-setting') throw new Error('Invalid setting (schemaVersion 1, kind story-setting).')
  for (const key of ['themes', 'factions', 'regions', 'cities']) if (!Array.isArray(value[key])) throw new Error(`Setting is missing ${key}.`)
  for (const t of value.themes) if (!object(t) || !ID.test(t.id) || !text(t.name, 60)) throw new Error('Invalid theme.')
  for (const c of value.cities) if (!object(c) || !ID.test(c.id) || !text(c.name, 80)) throw new Error('Invalid city.')
  if (!text(value.finale, 40)) throw new Error('Setting needs its finale franchise.')
  return value
}

function stepProblems(step, where, cast) {
  const out = []
  if (!object(step) || !STEPS[step.t]) return [`${where}: unknown step ${object(step) ? step.t : step}`]
  const needsSpeaker = step.t === 'line' || step.t === 'thought'
  if (needsSpeaker && !cast.has(step.speaker)) out.push(`${where}: speaker ${step.speaker} is not in the cast`)
  if (step.t === 'emote' && !cast.has(step.actor)) out.push(`${where}: actor ${step.actor} is not in the cast`)
  if (step.t === 'boss' && !cast.has(step.id)) out.push(`${where}: boss ${step.id} is not in the cast`)
  if (['title', 'narrate', 'line', 'thought', 'letter', 'stage'].includes(step.t) && !text(step.text, 2000)) out.push(`${where}: ${step.t} needs text`)
  if (step.emote !== undefined && !EMOTES.includes(step.emote)) out.push(`${where}: unknown emote ${step.emote}`)
  if (step.bubble !== undefined && !BUBBLES.includes(step.bubble)) out.push(`${where}: unknown bubble ${step.bubble}`)
  if (step.t === 'choice') {
    if (!Array.isArray(step.options) || step.options.length < 2 || step.options.length > 4) out.push(`${where}: a choice has 2–4 options`)
    else for (const o of step.options) {
      if (!object(o) || !text(o.text, 120)) out.push(`${where}: a choice option needs text`)
      else if (o.reply && !cast.has(o.reply.speaker)) out.push(`${where}: reply speaker ${o.reply.speaker} is not in the cast`)
    }
  }
  return out
}

/** Reads one bundle. Throws on a malformed file; returns { bundle, issues } where issues are authoring checks. */
export function parseBundle(value, { pack, setting }) {
  if (!object(value) || value.schemaVersion !== 1 || value.kind !== 'story-bundle') throw new Error('Not a story bundle (schemaVersion 1, kind story-bundle).')
  if (!text(value.hero, 100) || !text(value.title, 120) || !text(value.logline, 600)) throw new Error('A bundle needs hero, title and logline.')
  if (!Array.isArray(value.bosses)) throw new Error('A bundle needs its bosses.')
  const issues = []
  const byId = new Map(pack.characters.map((c) => [c.id, c]))
  const hero = byId.get(value.hero)
  if (!hero || hero.role !== 'hero') issues.push(`hero ${value.hero} is not a hero in the pack`)
  if (!STATUSES.includes(value.status)) issues.push(`status should be one of ${STATUSES.join(', ')}`)
  if (setting && !setting.themes.some((t) => t.id === value.theme)) issues.push(`theme ${value.theme} is not in the setting`)
  const bossFranchises = pack.franchises.filter((f) => f.role === 'boss').map((f) => f.id)
  const used = new Map()
  const chapters = new Set()
  for (const b of value.bosses) {
    if (!object(b) || !text(b.id, 100)) { issues.push('a boss entry is malformed'); continue }
    const c = byId.get(b.id)
    if (!c || c.role !== 'boss') { issues.push(`boss ${b.id} is not a boss in the pack`); continue }
    if (used.has(c.franchise)) issues.push(`two bosses from ${c.franchise}`)
    used.set(c.franchise, b.id)
    if (!Number.isInteger(b.chapter) || b.chapter < 1 || b.chapter > CHAPTERS) issues.push(`boss ${b.id} needs a chapter 1–${CHAPTERS}`)
    else if (chapters.has(b.chapter)) issues.push(`two bosses in chapter ${b.chapter}`)
    else chapters.add(b.chapter)
    if (!object(b.tie) || !text(b.tie.summary, 1200)) issues.push(`boss ${b.id} needs her tie to the hero`)
    if (b.chapter === CHAPTERS && setting && c.franchise !== setting.finale) issues.push(`the final boss should come from ${setting.finale}`)
  }
  for (const f of bossFranchises) if (!used.has(f)) issues.push(`no boss from ${f}`)
  const cast = new Set([value.hero, ...value.bosses.map((b) => b.id), ...(value.extras ?? []).map((e) => e.id)])
  // A link joins two characters, at least one of them in this bundle; the other may come from another story.
  for (const l of value.links ?? []) {
    if (!object(l) || !byId.has(l.from) || !byId.has(l.to) || (!cast.has(l.from) && !cast.has(l.to)) || !text(l.summary, 1200)) issues.push(`a link is malformed or names someone outside the pack (${l?.from} → ${l?.to})`)
  }
  for (const x of value.crossings ?? []) {
    const other = byId.get(x?.hero)
    if (!other || other.role !== 'hero' || other.id === value.hero) issues.push(`crossing ${x?.hero} is not another hero`)
  }
  const cities = new Set((setting?.cities ?? []).map((c) => c.id))
  for (const ch of value.chapters ?? []) {
    if (ch.city && setting && !cities.has(ch.city)) issues.push(`chapter ${ch.n}: city ${ch.city} is not in the setting`)
    if (ch.boss && !cast.has(ch.boss)) issues.push(`chapter ${ch.n}: boss ${ch.boss} is not in the bundle`)
  }
  const sceneIds = new Set()
  for (const s of value.scenes ?? []) {
    if (!object(s) || !ID.test(s.id ?? '') || !Array.isArray(s.steps)) { issues.push('a scene is malformed'); continue }
    if (sceneIds.has(s.id)) issues.push(`scene ${s.id} repeats`)
    sceneIds.add(s.id)
    const sceneCast = new Set(Array.isArray(s.cast) ? s.cast : [])
    for (const who of sceneCast) if (!cast.has(who) && !byId.has(who)) issues.push(`scene ${s.id}: ${who} is not in the pack`)
    s.steps.forEach((step, i) => issues.push(...stepProblems(step, `scene ${s.id} step ${i + 1}`, sceneCast)))
  }
  return { bundle: value, issues }
}

/** Checks across every bundle: each boss in at most one story, every hero with one, nobody left out. */
export function crossCheck(pack, bundles) {
  const issues = [], bossUse = new Map(), heroUse = new Map()
  for (const b of bundles) {
    heroUse.set(b.hero, [...(heroUse.get(b.hero) ?? []), b.hero])
    for (const boss of b.bosses ?? []) bossUse.set(boss.id, [...(bossUse.get(boss.id) ?? []), b.hero])
  }
  for (const [boss, heroes] of bossUse) if (heroes.length > 1) issues.push(`boss ${boss} is in ${heroes.length} stories (${heroes.join(', ')})`)
  for (const [hero, list] of heroUse) if (list.length > 1) issues.push(`hero ${hero} has ${list.length} bundles`)
  const unassigned = pack.characters.filter((c) => c.role === 'boss' && !bossUse.has(c.id)).map((c) => c.id)
  const unwritten = pack.characters.filter((c) => c.role === 'hero' && !heroUse.has(c.id)).map((c) => c.id)
  return { issues, unassigned, unwritten }
}

/** Words in a bundle's prose, for the volume table. */
export function wordCount(value) {
  if (typeof value === 'string') return value.trim() ? value.trim().split(/\s+/).length : 0
  if (Array.isArray(value)) return value.reduce((n, v) => n + wordCount(v), 0)
  if (object(value)) return Object.entries(value).reduce((n, [k, v]) => (['id', 'hero', 'speaker', 'actor', 'kind', 't', 'city', 'boss', 'from', 'to', 'theme', 'status', 'schemaVersion', 'cast', 'emote', 'bubble', 'place'].includes(k) ? n : n + wordCount(v)), 0)
  return 0
}
