// The deployer may deploy any site in the shared project, so every deploy names this game's, and only live.yml goes live. Checked here
// on every pull request, before anything's put anywhere. infra/deploy-web.sh checks the site again as it runs.
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { test } from 'node:test'

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8')
const { hosting } = JSON.parse(read('firebase.json'))

test('firebase.json is this game’s site and its build, with /api on its own service', () => {
  assert.equal(hosting.site, 'uma-quest')
  assert.equal(hosting.public, 'apps/web/dist')
  assert.deepEqual(hosting.rewrites.map((r) => [r.source, r.run?.serviceId ?? r.destination]), [['/api/**', 'quest-api'], ['**', '/index.html']])
})

test('the site never clears a save, and a new version is always asked for', () => {
  const headers = hosting.headers.flatMap((h) => h.headers.map(({ key, value }) => [h.source, key.toLowerCase(), value]))
  // The placeholder sent this one to clear the old game off a device. Here it would take the save with it.
  assert.ok(!headers.some(([, key]) => key === 'clear-site-data'))
  assert.ok(headers.some(([source, key, value]) => source === '**' && key === 'cache-control' && value === 'no-cache'))
})

test('there’s one deploy: it names the site, and it’s live.yml’s, by hand', () => {
  const deploys = read('infra/deploy-web.sh').split('\n').filter((line) => /\bfirebase(?:-tools\S*)? (?:deploy|hosting:)/.test(line))
  assert.equal(deploys.length, 1)
  assert.match(deploys[0], / deploy --only "hosting:\$\{SITE\}" /)
  const workflows = Object.fromEntries(readdirSync(new URL('../.github/workflows', import.meta.url)).map((name) => [name, read(`.github/workflows/${name}`)]))
  // Anything that could deploy, or be let into the cloud. A pull request and a merge do neither.
  assert.deepEqual(Object.keys(workflows).filter((name) => /infra\/\w[\w-]*\.sh|firebase|gcloud|google-github-actions|id-token/.test(workflows[name])), ['live.yml'])
  assert.match(workflows['live.yml'], /^on:\n {2}workflow_dispatch:\n(?: {4,}.*\n)+\n/m)
})

test('every script live.yml runs is here', () => {
  const named = [...read('.github/workflows/live.yml').matchAll(/bash (infra\/[\w-]+\.sh)/g)].map((m) => m[1])
  assert.ok(named.includes('infra/deploy-web.sh'))
  for (const path of named) assert.ok(read(path).startsWith('#!/usr/bin/env bash'), path)
})
