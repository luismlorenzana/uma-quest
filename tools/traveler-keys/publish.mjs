#!/usr/bin/env node
// Uploads the built key pack (Q45, D42) to the private content bucket that quest-api serves at /api/content/…: the
// hash-named sets and pages first, never overwriting one already there, then the index, then reads the index back.
// Nothing is deleted, so a phone holding an older index still finds its files. Uses the scoped gcloud (never `config set`).
//
//   node tools/traveler-keys/publish.mjs [--bucket uma-quest-content]
import { execFileSync } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'

const arg = (name, fallback) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : fallback }
const BUCKET = arg('--bucket', process.env.CONTENT_BUCKET ?? 'uma-quest-content')
const PACK = resolve('content/traveler-keys')
const env = { ...process.env, CLOUDSDK_ACTIVE_CONFIG_NAME: 'default', CLOUDSDK_CORE_PROJECT: process.env.CLOUDSDK_CORE_PROJECT ?? 'uma-rpg' }
const gcloud = (...args) => execFileSync('gcloud', ['storage', ...args], { env, stdio: ['ignore', 'pipe', 'inherit'] }).toString()

const index = await readFile(join(PACK, 'index.json'), 'utf8')
for (const dir of ['sets', 'pages', 'stills']) gcloud('cp', '--no-clobber', '--recursive', join(PACK, dir), `gs://${BUCKET}/traveler-keys/`)
gcloud('cp', '--cache-control=private, no-cache', join(PACK, 'index.json'), `gs://${BUCKET}/traveler-keys/index.json`)
const back = gcloud('cat', `gs://${BUCKET}/traveler-keys/index.json`)
if (back.trim() !== index.trim()) throw new Error('The index read back differs from the one built')
const listed = gcloud('ls', `gs://${BUCKET}/traveler-keys/**`).trim().split('\n')
const wanted = Object.values(JSON.parse(index).sets).length
console.log(`Published ${wanted} sets to gs://${BUCKET}/traveler-keys/ (${listed.length} files); index read back.`)
