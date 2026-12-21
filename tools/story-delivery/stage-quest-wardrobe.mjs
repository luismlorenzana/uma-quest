import { createHash } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { parseArgs } from 'node:util'
import domain from '../../packages/domain/dist/cjs/quest-wardrobe.js'
import questArt from '../../packages/domain/dist/cjs/quest-art.js'

const { WARDROBE_BOARDS, WARDROBE_ROLES, QUEST_WARDROBE_INDEX, parseWardrobeIndex } = domain
const { questOutfit, concordArtFile } = questArt
const sha = bytes => createHash('sha256').update(bytes).digest('hex')
const fail = message => { throw new Error(message) }
const { values } = parseArgs({ options: { proof: { type: 'string' }, 'platform-root': { type: 'string' }, out: { type: 'string' } } })
const { proof, 'platform-root': platformRoot, out } = values
if (!proof || !platformRoot || !out) fail('Pass --proof, --platform-root and --out')

const evidence = JSON.parse(await readFile(proof, 'utf8'))
if (evidence.world !== 'quest' || !Array.isArray(evidence.slots) || evidence.plates !== evidence.slots.length
  || !Array.isArray(evidence.copies) || evidence.plates !== evidence.copies.length || !Array.isArray(evidence.sourcePins)) {
  fail('Expected the signed Quest standard media handoff')
}
const seen = new Set()
const generations = new Map(evidence.sourcePins.map(({ key, generation }) => [key, generation]))
const catalogs = {}
async function source(owner, filename, kind) {
  const path = `character-art/uma-quest/${owner}/base-art/${filename}`
  const generation = generations.get(path)
  if (!/^\d+$/.test(generation ?? '')) fail('Missing signed source generation for ' + path)
  const bytes = await readFile(join(platformRoot, path))
  const value = JSON.parse(bytes)
  if (value.kind !== kind || value.schemaVersion !== 1 || !Array.isArray(value.assets)) fail('Invalid Quest source ' + path)
  if (filename === 'board-index.json' && (value.rankerRevision !== evidence.rankerRevision || value.world !== 'uma-quest'
    || value.board !== owner || value.category !== 'base-art')) fail('Board and Ranker revision differ for ' + owner)
  catalogs[path] = { generation, sha256: sha(bytes), bytes: bytes.length }
  return value.assets
}
const roles = new Map((await Promise.all(WARDROBE_ROLES.map(role => source(role, 'index.json', 'uma-art-catalog'))))
  .flat().map(row => ['character-art/' + row.path, row]))
const boards = new Map(await Promise.all(WARDROBE_BOARDS.map(async board =>
  [board, new Map((await source(board, 'board-index.json', 'uma-franchise-art-catalog'))
    .map(row => ['character-art/' + row.path, row]))])))
const copies = new Map(evidence.copies.map(row => [row.sha256, row]))
const actors = new Map()
const exact = (asset, slot) => asset && asset.actorId === slot.actor && asset.sha256 === slot.sha256
  && asset.bytes === slot.bytes && asset.width === slot.width && asset.height === slot.height
for (const slot of evidence.slots) {
  const role = roles.get(slot.path)
  const board = boards.get(slot.board)?.get(slot.path)
  const copy = copies.get(slot.sha256)
  if (!questOutfit(slot.outfit) || seen.has(slot.sha256) || !exact(role, slot) || !exact(board, slot)) {
    fail('Standard source, board and slot evidence disagree for ' + slot.actor)
  }
  const art = { path: role.path, sha256: slot.sha256, bytes: slot.bytes, width: slot.width, height: slot.height }
  if (!copy || copy.path !== concordArtFile(art).path || !/^\d+$/.test(copy.generation)) fail('Missing verified Quest copy for ' + slot.actor)
  const row = actors.get(slot.actor) ?? { id: slot.actor, name: role.name, board: slot.board, looks: {} }
  if (row.board !== slot.board || row.name !== role.name || Object.hasOwn(row.looks, slot.outfit)) fail('Conflicting wardrobe row ' + slot.actor)
  row.looks[slot.outfit] = art
  actors.set(slot.actor, row)
  seen.add(slot.sha256)
}
if (actors.size !== evidence.actors) fail('Incomplete signed wardrobe cohort')
const catalog = parseWardrobeIndex({ schema: 1, kind: 'quest-wardrobe', rankerRevision: evidence.rankerRevision,
  actors: [...actors.values()].sort((a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id)) })
const bytes = Buffer.from(JSON.stringify(catalog) + '\n')
await mkdir(join(out, 'wardrobe'), { recursive: true })
await writeFile(join(out, QUEST_WARDROBE_INDEX), bytes, { flag: 'wx' })
const readback = { index: { path: QUEST_WARDROBE_INDEX, sha256: sha(bytes), bytes: bytes.length }, catalogs,
  rankerRevision: catalog.rankerRevision, actors: catalog.actors.length, plates: seen.size }
await writeFile(join(out, 'readback.json'), JSON.stringify(readback, null, 2) + '\n', { flag: 'wx' })
console.log(JSON.stringify(readback))
