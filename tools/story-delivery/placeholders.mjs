#!/usr/bin/env node
// Writes a placeholder bundle (SC3) for every Uma of the newest pack who has no story yet:
//   content/stories/bundles/<heroId>.json   every section present and empty, the bosses to be decided
// It never touches a bundle that exists, so a written story is never replaced.
// Usage: node tools/story-delivery/placeholders.mjs [--dry-run]   (UMA_STORY_PACK picks a pack other than the newest)
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parsePack, placeholderBundle } from './lib/model.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const stories = join(resolve(process.env.UMA_QUEST_CONTENT ?? resolve(here, '../../../uma-story-authoring/content/quest')), 'stories')
const dry = process.argv.includes('--dry-run')

const packs = []
for (const id of await readdir(join(stories, 'packs')).catch(() => [])) {
  try { packs.push(parsePack(JSON.parse(await readFile(join(stories, 'packs', id, 'pack.json'), 'utf8')))) } catch { /* not a pack */ }
}
packs.sort((a, b) => String(b.exportedAt).localeCompare(String(a.exportedAt)))
const pack = (process.env.UMA_STORY_PACK && packs.find((p) => p.id === process.env.UMA_STORY_PACK)) || packs[0]
if (!pack) throw new Error('No story pack is installed. Install the current canon handoff first.')

const folder = join(stories, 'bundles')
await mkdir(folder, { recursive: true })
const have = new Set((await readdir(folder)).filter((n) => n.endsWith('.json')).map((n) => n.slice(0, -5)))
const heroes = pack.characters.filter((c) => c.role === 'hero')
const missing = heroes.filter((c) => !have.has(c.id))
for (const c of missing) {
  if (dry) continue
  // `wx` fails if the file appeared meanwhile: a story is never overwritten.
  await writeFile(join(folder, `${c.id}.json`), JSON.stringify(placeholderBundle(c.id), null, 2) + '\n', { flag: 'wx' })
}
console.log(`Pack ${pack.id}: ${heroes.length} Umas, ${heroes.length - missing.length} with a bundle; ${dry ? 'would write' : 'wrote'} ${missing.length} placeholders.`)
