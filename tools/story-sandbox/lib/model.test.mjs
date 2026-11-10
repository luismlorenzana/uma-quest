// The Story Sandbox's model, on invented records only: no real names, no story text.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { deflateRawSync } from 'node:zlib'
import { buildPack, crossCheck, parseBundle, parseSetting, wordCount } from './model.mjs'
import { readZip } from './zip.mjs'

const board = (id, franchise, n) => ({
  kind: 'tier-board-ss-export', board: id, title: id, franchise,
  characters: Array.from({ length: n }, (_, i) => ({ id: `${franchise}-${i + 1}`, name: `${franchise} unit ${i + 1}`, franchiseId: franchise, rank: i + 1, imageUrls: {} })),
})
const exportOf = (bosses = 2) => {
  const files = [['umas.json', board('umas', 'umas', 2)], ...['sea', 'court', 'march', 'path', 'blight'].map((f) => [`${f}.json`, board(`${f}-bosses`, f, bosses)])]
  const manifest = { schemaVersion: 1, kind: 'tier-ss-export', exportedAt: '2026-01-02T03:04:05Z', tier: 'SS', files: files.map(([file, b]) => ({ file, board: b.board, franchise: b.franchise })) }
  return { manifest, boards: new Map(files) }
}
const setting = parseSetting({ schemaVersion: 1, kind: 'story-setting', finale: 'sea', themes: [{ id: 'revenge', name: 'Revenge' }], factions: [], regions: [], cities: [{ id: 'town-1', name: 'Town One' }] })
const bundleFor = (hero, n, change = {}) => ({
  schemaVersion: 1, kind: 'story-bundle', hero, status: 'skeleton', title: 'A title', theme: 'revenge', logline: 'A logline.',
  bosses: ['court', 'march', 'path', 'blight', 'sea'].map((f, i) => ({ id: `${f}-${n}`, chapter: i + 1, tie: { kind: 'rival', summary: 'A tie.' } })),
  ...change,
})

test('a Studio export becomes a pack, heroes and bosses apart', () => {
  const { manifest, boards } = exportOf()
  const pack = buildPack(manifest, boards, { importedAt: 'now', source: 'x.zip' })
  assert.equal(pack.id, 'ss-2026-01-02')
  assert.equal(pack.characters.length, 12)
  assert.deepEqual(pack.franchises.map((f) => f.role), ['hero', 'boss', 'boss', 'boss', 'boss', 'boss'])
  assert.throws(() => buildPack({ ...manifest, kind: 'other' }, boards, {}), /tier-ss-export/)
})

test('a full bundle has no issues; a broken one names each problem', () => {
  const { manifest, boards } = exportOf()
  const pack = buildPack(manifest, boards, { importedAt: 'now', source: 'x' })
  assert.deepEqual(parseBundle(bundleFor('umas-1', 1), { pack, setting }).issues, [])
  const swapped = bundleFor('umas-1', 1)
  swapped.bosses[4].chapter = 1; swapped.bosses[0].chapter = 5
  const { issues } = parseBundle(swapped, { pack, setting })
  assert.ok(issues.some((i) => /final boss should come from sea/.test(i)))
  const doubled = bundleFor('umas-1', 1)
  doubled.bosses[1] = { id: 'court-2', chapter: 2, tie: { kind: 'x', summary: 'y' } }
  const second = parseBundle(doubled, { pack, setting }).issues
  assert.ok(second.some((i) => /two bosses from court/.test(i)))
  assert.ok(second.some((i) => /no boss from march/.test(i)))
})

test('scenes are checked: speakers in the cast, known steps, choices of two to four', () => {
  const { manifest, boards } = exportOf()
  const pack = buildPack(manifest, boards, { importedAt: 'now', source: 'x' })
  const scene = { id: 'one', title: 'A scene', cast: ['umas-1'], steps: [
    { t: 'line', speaker: 'umas-1', text: 'Fine.' },
    { t: 'line', speaker: 'court-1', text: 'Not in the cast.' },
    { t: 'dance', text: 'Unknown.' },
    { t: 'choice', options: [{ text: 'Only one' }] },
  ] }
  const { issues } = parseBundle(bundleFor('umas-1', 1, { scenes: [scene] }), { pack, setting })
  assert.equal(issues.length, 3)
  assert.match(issues.join('\n'), /court-1 is not in the cast/)
  assert.match(issues.join('\n'), /unknown step dance/)
  assert.match(issues.join('\n'), /2–4 options/)
})

// A small world: two regions of two bands each, plus the hub.
const world = parseSetting({ schemaVersion: 1, kind: 'story-setting', finale: 'sea', themes: [{ id: 'revenge', name: 'Revenge' }], factions: [], regions: [{ id: 'warrior' }, { id: 'mage' }],
  cities: [{ id: 'hub', name: 'Hub', band: null }, ...['warrior', 'mage'].flatMap((r) => [1, 2, 3, 4, 5].map((band) => ({ id: `${r}-${band}`, name: `${r} ${band}`, region: r, band })))] })
const road = (n, region = 'warrior', change = {}) => Array.from({ length: 5 }, (_, i) => ({ n: i + 1, title: 'A chapter', city: `${i === 0 ? region : 'mage'}-${i + 1}`, boss: `${['court', 'march', 'path', 'blight', 'sea'][i]}-${n}`,
  careerBeat: 'A beat from her record.', summary: 'What happens.', beats: ['One.', 'Two.', 'Three.'], ...(change[i + 1] ?? {}) }))

test('an outline is checked: towns by band, chapter 1 in her Way, the chapter’s boss, three to six beats, checked crossings', () => {
  const { manifest, boards } = exportOf()
  const pack = buildPack(manifest, boards, { importedAt: 'now', source: 'x' })
  pack.characters.find((c) => c.id === 'umas-1').playstyle = 'front'
  const good = bundleFor('umas-1', 1, { status: 'outline', chapters: road(1), crossings: [{ hero: 'umas-2', kind: 'rival', checked: true, summary: 'A race.' }] })
  assert.deepEqual(parseBundle(good, { pack, setting: world }).issues, [])
  const bad = bundleFor('umas-1', 1, { status: 'outline', chapters: road(1, 'mage', { 2: { city: 'mage-3' }, 3: { boss: 'path-2' }, 4: { beats: ['Only one.'] } }).filter((ch) => ch.n !== 5),
    crossings: [{ hero: 'umas-2', kind: 'rival', summary: 'A race.' }] })
  const issues = parseBundle(bad, { pack, setting: world }).issues.join('\n')
  assert.match(issues, /chapter 1 should be in her Way's first town \(the warrior region/)
  assert.match(issues, /chapter 2 is in mage 3, a band-3 town; it should be in band 2/)
  assert.match(issues, /chapter 3's boss should be path-1/)
  assert.match(issues, /chapter 4 needs three to six beats/)
  assert.match(issues, /chapter 5 is missing/)
  assert.match(issues, /crossing with umas-2 is not checked/)
  assert.deepEqual(parseBundle({ ...bad, status: 'skeleton' }, { pack, setting: world }).issues.filter((i) => /chapter \d (is|should|needs)|crossing/.test(i)), [], 'a skeleton is not held to the outline')
})

test('across bundles: the towns spread, at most four stories in one, and every town visited once the roads are done', () => {
  const { manifest, boards } = exportOf(6)
  const pack = buildPack(manifest, boards, { importedAt: 'now', source: 'x' })
  const five = [1, 2, 3, 4, 5].map((n) => ({ ...bundleFor(`umas-${n}`, n), chapters: road(n) }))
  const crowded = crossCheck(pack, five, world)
  assert.ok(crowded.issues.some((i) => /mage 2 hosts 5 stories' chapters .*; at most 4/.test(i)))
  assert.ok(crowded.issues.some((i) => /no story visits warrior 2, warrior 3/.test(i)), 'every road is drawn, so the quiet towns are named')
  assert.deepEqual(crowded.towns['warrior-1'], ['umas-1', 'umas-2', 'umas-3', 'umas-4', 'umas-5'])
  const unfinished = crossCheck(pack, [...five.slice(0, 4), bundleFor('umas-5', 5)], world)
  assert.equal(unfinished.issues.filter((i) => /hosts|no story visits/.test(i)).length, 0, 'four is fine, and quiet towns wait until every road is drawn')
  assert.ok(unfinished.quiet.includes('warrior-2'))
})

test('across bundles: a boss in two stories, and the ones left out', () => {
  const { manifest, boards } = exportOf()
  const pack = buildPack(manifest, boards, { importedAt: 'now', source: 'x' })
  const result = crossCheck(pack, [bundleFor('umas-1', 1), bundleFor('umas-2', 1)])
  assert.equal(result.issues.length, 5)
  assert.equal(result.unassigned.length, 5)
  assert.deepEqual(result.unwritten, [])
})

test('word counts skip ids and keys', () => {
  assert.equal(wordCount({ id: 'skip me', title: 'two words', steps: [{ t: 'line', speaker: 'x', text: 'three more words' }] }), 5)
})

test('the zip reader reads stored and deflated entries', () => {
  const entries = [['a/manifest.json', Buffer.from('{"stored":true}'), 0], ['a/board.json', Buffer.from('{"deflated":true}'), 8]]
  const locals = [], centrals = []
  let offset = 0
  for (const [name, data, method] of entries) {
    const body = method ? deflateRawSync(data) : data, n = Buffer.from(name)
    const local = Buffer.alloc(30); local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(method, 8); local.writeUInt32LE(body.length, 18); local.writeUInt32LE(data.length, 22); local.writeUInt16LE(n.length, 26)
    const central = Buffer.alloc(46); central.writeUInt32LE(0x02014b50, 0); central.writeUInt16LE(method, 10); central.writeUInt32LE(body.length, 20); central.writeUInt32LE(data.length, 24); central.writeUInt16LE(n.length, 28); central.writeUInt32LE(offset, 42)
    locals.push(local, n, body); centrals.push(central, n)
    offset += 30 + n.length + body.length
  }
  const dir = Buffer.concat(centrals), end = Buffer.alloc(22)
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(entries.length, 8); end.writeUInt16LE(entries.length, 10); end.writeUInt32LE(dir.length, 12); end.writeUInt32LE(offset, 16)
  const files = readZip(Buffer.concat([...locals, dir, end]))
  assert.deepEqual(files.map((f) => [f.name, f.bytes.toString()]), [['a/manifest.json', '{"stored":true}'], ['a/board.json', '{"deflated":true}']])
})
