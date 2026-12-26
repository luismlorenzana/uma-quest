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

test('every deploy names the site, and only live.yml goes live', () => {
  const deploys = read('infra/deploy-web.sh').split('\n').filter((line) => /\bfirebase (?:deploy|hosting:)/.test(line))
  assert.ok(deploys.length > 0)
  for (const line of deploys) assert.match(line, /--only "(?:hosting:)?\$\{SITE\}"/)
  const workflows = readdirSync(new URL('../.github/workflows', import.meta.url))
  assert.deepEqual(workflows.filter((name) => /deploy-web\.sh live|GO_LIVE|firebase-tools/.test(read(`.github/workflows/${name}`))), ['live.yml'])
})
