#!/usr/bin/env node
// Uploads the story pack built by `stories:export-game` (Q62) to the private content bucket that quest-api serves at
// /api/content/story/…: the hash-named files first, never overwriting one already there, then the index (no-cache),
// then reads the index back. Nothing is deleted, so a phone holding an older index still finds its files. Uses the
// scoped gcloud (never `config set`).
//
//   node tools/story-delivery/publish-game.mjs [--bucket uma-quest-content] [--pack content/story]
// The pack is where `stories:export-game` writes it (uma-quest's content/story), whatever UMA_QUEST_CONTENT says: that
// variable names the private stories the export reads, not the pack.
import { execFileSync } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const arg = (name, fallback) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : fallback }
const BUCKET = arg('--bucket', process.env.CONTENT_BUCKET ?? 'uma-quest-content')
const PACK = resolve(arg('--pack', resolve(here, '../../content/story')))
const env = { ...process.env, CLOUDSDK_ACTIVE_CONFIG_NAME: 'default', CLOUDSDK_CORE_PROJECT: process.env.CLOUDSDK_CORE_PROJECT ?? 'uma-rpg' }
// On Windows gcloud is a .cmd script, which only runs through the shell, so each argument is quoted there.
const win = process.platform === 'win32'
const quote = (a) => (/^[\w@%+=:,./-]+$/.test(a) ? a : `"${a.replace(/"/g, '\\"')}"`)
const gcloud = (...args) => (win
  ? execFileSync('gcloud.cmd', ['storage', ...args].map(quote), { env, shell: true, stdio: ['ignore', 'pipe', 'inherit'] })
  : execFileSync('gcloud', ['storage', ...args], { env, stdio: ['ignore', 'pipe', 'inherit'] })).toString()

const raw = await readFile(join(PACK, 'index.json'), 'utf8')
const index = JSON.parse(raw)
const listed = [index.cast, index.opening, index.world, ...Object.values(index.chapters ?? {})].filter(Boolean)
for (const f of listed) gcloud('cp', '--no-clobber', join(PACK, f.path.slice('story/'.length)), `gs://${BUCKET}/${f.path}`)
gcloud('cp', '--cache-control=private, no-cache', join(PACK, 'index.json'), `gs://${BUCKET}/story/index.json`)
const back = gcloud('cat', `gs://${BUCKET}/story/index.json`)
if (back.trim() !== raw.trim()) throw new Error('The index read back differs from the one built')
console.log(`Published the story pack to gs://${BUCKET}/story/ (${listed.length} files); index read back. The game reads it the next time it opens.`)
