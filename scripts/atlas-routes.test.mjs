// Uma Design shows every Quest screen (uma-platform's pillars call U1): the playthrough's record names a picture for each of the
// atlas's 26 routes (uma-platform's docs/atlas/routes.json), between what uma-kit's playthrough records itself, this game's own steps
// (apps/web/scripts/check-play.mjs) and the week's pass (apps/web/scripts/week.mjs). A name that isn't an atlas id is dropped by the
// design page, so this keeps every name one of them, or more of one (`chapters-hers`).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
/** The atlas's routes, as uma-platform's docs/atlas/routes.json lists them. */
const ATLAS = ['title', 'new-game', 'menu', 'settings', 'journal', 'scene', 'road', 'chapters', 'ending', 'light', 'her', 'album', 'sheet', 'day', 'calendar',
  'evening', 'date', 'festival', 'messages', 'hub', 'place', 'travel', 'fight', 'party', 'run', 'siege']
const read = (path) => readFileSync(join(root, path), 'utf8')
const kit = readFileSync(join(dirname(createRequire(join(root, 'apps/web/package.json')).resolve('@luismlorenzana/uma-kit/checks')), 'playthrough.js'), 'utf8')
const named = (source, call) => [...source.matchAll(new RegExp(`${call}\\('([a-z-]+)'`, 'g'))].map((m) => m[1])

test('the record names a picture for every atlas route, and only atlas routes or more of one', () => {
  const ours = [...named(read('apps/web/scripts/check-play.mjs'), 'page\\.at'), ...named(read('apps/web/scripts/week.mjs'), 'picture')]
  const all = new Set([...named(kit, 'page\\.at'), ...ours])
  assert.deepEqual(ATLAS.filter((id) => !all.has(id)), [])
  const stray = ours.filter((id) => !ATLAS.includes(id) && !ATLAS.some((r) => id.startsWith(`${r}-`)))
  assert.deepEqual(stray, [])
})
