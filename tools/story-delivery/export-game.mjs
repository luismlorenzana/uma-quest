#!/usr/bin/env node
// Builds the story pack the game reads (Q62) from the Story Sandbox's private files, into `content/story/` (served as is
// by the local API, and uploaded by `stories:publish-game`):
//   - the cast: the newest cast pack's heroes with their Way and starting class from `tags.json`, plus anything the story
//     session writes in `game/cast.json` (by hero id or outfit id: intro, waitsAt, recruit, sameAs);
//   - `game/opening.json` and `game/world.json` as the story session writes them;
//   - the chapters (Q89, SB34): every chapter marked `scripted` in a story bundle, with its scenes, and any file the story
//     session writes by hand in `game/chapters/*.json` (a hand-written file wins over a bundle's chapter of the same id).
// Hash-named files, never overwritten; the index last. Nothing goes in git (`content/` is ignored).
//
//   node tools/story-delivery/export-game.mjs [--stories content/stories] [--out content/story] [--pack <id>]
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildIndex, castFromSandbox, chapterProblems, chaptersFromBundles, openingProblems, packFile } from './lib/game-pack.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const arg = (name, fallback) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : fallback }
const content = resolve(process.env.UMA_QUEST_CONTENT ?? resolve(here, '../../../uma-story-authoring/content/quest'))
const stories = resolve(arg('--stories', join(content, 'stories')))
const out = resolve(arg('--out', resolve(here, '../../content/story')))
const readJson = async (p) => JSON.parse(await readFile(p, 'utf8'))
const maybe = async (p) => { try { return await readJson(p) } catch (e) { if (e.code === 'ENOENT') return null; throw e } }

// The cast pack: the one named, else the newest.
const packIds = await readdir(join(stories, 'packs')).catch(() => [])
const packs = (await Promise.all(packIds.map(async (id) => ({ id, pack: await maybe(join(stories, 'packs', id, 'pack.json')) })))).filter((p) => p.pack)
packs.sort((a, b) => String(b.pack.exportedAt).localeCompare(String(a.pack.exportedAt)))
const chosen = arg('--pack', null) ? packs.find((p) => p.id === arg('--pack')) : packs[0]
const report = []
const files = {}

if (chosen) {
  const { cast, issues } = castFromSandbox(chosen.pack, await maybe(join(stories, 'tags.json')), (await maybe(join(stories, 'game', 'cast.json'))) ?? {})
  report.push(`cast: ${cast.length} travelers from ${chosen.id}`, ...issues.map((i) => `  skipped ${i}`))
  if (cast.length) files.cast = packFile('cast', cast)
} else report.push('cast: no cast pack yet (the game keeps its ten known travelers)')

const opening = await maybe(join(stories, 'game', 'opening.json'))
if (opening) {
  const problems = openingProblems(opening)
  if (problems.length) report.push(...problems.map((p) => `opening: ${p}`))
  else { files.opening = packFile('opening', opening); report.push('opening: in') }
} else report.push('opening: none written (the game plays its placeholder)')

const world = await maybe(join(stories, 'game', 'world.json'))
if (world) { files.world = packFile('world', world); report.push('place names: in') }

const chapters = {}
const bundleNames = (await readdir(join(stories, 'bundles')).catch(() => [])).filter((n) => n.endsWith('.json')).sort()
const bundles = (await Promise.all(bundleNames.map((n) => maybe(join(stories, 'bundles', n))))).filter(Boolean)
const fromStories = chaptersFromBundles(bundles, chosen?.pack)
report.push(...fromStories.issues.map((i) => `  chapter skipped or noted: ${i}`))
for (const ch of fromStories.chapters) chapters[ch.id] = packFile(`chapters/${ch.id}`, ch)
for (const name of (await readdir(join(stories, 'game', 'chapters')).catch(() => [])).filter((n) => n.endsWith('.json')).sort()) {
  const ch = await readJson(join(stories, 'game', 'chapters', name))
  const problems = chapterProblems(ch)
  if (problems.length) { report.push(`chapters/${name}: ${problems.join('; ')}`); continue }
  chapters[ch.id] = packFile(`chapters/${ch.id}`, ch)
}
report.push(`chapters: ${Object.keys(chapters).length}${Object.keys(chapters).length ? ` (${Object.keys(chapters).sort().join(', ')})` : ''}`)

for (const f of [files.cast, files.opening, files.world, ...Object.values(chapters)].filter(Boolean)) {
  const target = join(out, f.path.slice('story/'.length))
  await mkdir(dirname(target), { recursive: true })
  await writeFile(target, f.body, { flag: 'w' })
}
const index = buildIndex({ ...files, chapters }, new Date().toISOString())
await mkdir(out, { recursive: true })
await writeFile(join(out, 'index.json'), `${JSON.stringify(index, null, 2)}\n`)
console.log([`Story pack written to ${out}`, ...report].join('\n'))
