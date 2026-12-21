import { createHash } from 'node:crypto'
import { mkdir, readFile, realpath, writeFile } from 'node:fs/promises'
import { dirname, isAbsolute, relative, resolve, sep } from 'node:path'
import { parseArgs } from 'node:util'
import sharp from 'sharp'
import questArt from '../../packages/domain/dist/cjs/quest-art.js'

const { CONCORD_ART_INDEX, QUEST_OUTFITS, concordArtFile, isRetiredQuestArt, parseConcordArt } = questArt
const hash = bytes => createHash('sha256').update(bytes).digest('hex')
const parse = bytes => JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes))

function inside(root, path) {
  const tail = relative(root, path)
  if (tail === '..' || tail.startsWith('..' + sep) || isAbsolute(tail)) throw new Error('Quest standard art path leaves its root')
  return path
}

const get = async (root, key) => readFile(inside(root, await realpath(inside(root, resolve(root, key)))))

async function write(root, path, bytes) {
  const dest = inside(root, resolve(root, path))
  await mkdir(dirname(dest), { recursive: true })
  inside(root, await realpath(dirname(dest)))
  try {
    await writeFile(dest, bytes, { flag: 'wx' })
  } catch (error) {
    if (error.code !== 'EEXIST') throw error
  }
  if (!(await get(root, path)).equals(bytes)) throw new Error('Concord standard art stage differs from candidate bytes')
}

async function run() {
  const { values } = parseArgs({ options: { bindings: { type: 'string' }, 'platform-root': { type: 'string' }, out: { type: 'string' } } })
  if (!values.bindings || !values['platform-root'] || !values.out) throw new Error('Use --bindings, --platform-root and --out')
  const source = await realpath(values['platform-root'])
  const bindingBytes = await readFile(values.bindings)
  const binding = parseConcordArt(parse(bindingBytes))
  if (!binding.actors.length) throw new Error('Concord staging requires explicit approved bindings')
  if (binding.actors.some(actor => actor.walking)) {
    throw new Error('Stage walking media through the approved shared presentation publisher before selecting a Concord walking index')
  }
  const rankerBytes = await get(source, 'ranker/plan.json')
  const ranker = parse(rankerBytes)
  if (ranker.rankerCanon?.revision !== binding.rankerRevision || !Array.isArray(ranker.identities)) {
    throw new Error('Concord bindings require the matching published Ranker identity map')
  }
  const ownerByOutfit = new Map()
  for (const identity of ranker.identities) for (const outfit of identity.outfits ?? []) {
    if (ownerByOutfit.has(outfit.outfitId)) throw new Error('Ambiguous published Ranker outfit')
    ownerByOutfit.set(outfit.outfitId, identity.id)
  }
  for (const actor of binding.actors) for (const outfit of actor.outfitIds) {
    if (ownerByOutfit.get(outfit) !== actor.actorId) throw new Error('Concord native outfit belongs to another Ranker actor')
  }
  const catalogs = new Map()
  async function catalog(category, board) {
    const path = 'character-art/uma-quest/uma/' + category + (board ? '/board-index.json' : '/index.json')
    let result = catalogs.get(path)
    if (!result) {
      const bytes = await get(source, path)
      const data = parse(bytes)
      if (data.schemaVersion !== 1 || !Array.isArray(data.assets) || (board
        ? data.kind !== 'uma-franchise-art-catalog' || data.world !== 'uma-quest' || data.board !== 'uma'
          || data.category !== category || data.rankerRevision !== binding.rankerRevision
        : data.kind !== 'uma-art-catalog')) throw new Error('Concord staging requires current canonical Quest and Ranker catalogs')
      result = { assets: data.assets, sha256: hash(bytes) }
      catalogs.set(path, result)
    }
    return result.assets
  }

  const work = new Map()
  const slots = Object.fromEntries(QUEST_OUTFITS.map(outfit => [outfit, 0]))
  for (const actor of binding.actors) for (const [outfit, look] of Object.entries(actor.looks)) {
    slots[outfit]++
    const rows = [['base-art', look.base], ...Object.values(look.expressions ?? {}).map(asset => ['expressions', asset])]
    for (const [category, asset] of rows) {
      if (isRetiredQuestArt(asset.sha256)) throw new Error('Concord binding uses retired Quest art')
      for (const isBoard of [false, true]) {
        const candidates = (await catalog(category, isBoard)).filter(row => row.path === asset.path)
        const match = candidates[0]
        if (candidates.length !== 1 || match.actorId !== actor.actorId ||
          !['sha256', 'bytes', 'width', 'height'].every(field => match[field] === asset[field])) {
          throw new Error('Concord binding does not match the canonical Quest actor and asset')
        }
      }
      work.set(concordArtFile(asset).path, asset)
    }
  }
  await mkdir(values.out, { recursive: true })
  const out = await realpath(values.out)
  if (out === source) throw new Error('Use an output directory separate from canonical art')
  for (const [path, asset] of work) {
    const bytes = await get(source, 'character-art/' + asset.path)
    if (bytes.length !== asset.bytes || hash(bytes) !== asset.sha256) throw new Error('Concord approved art bytes do not match the binding')
    const meta = await sharp(bytes, { limitInputPixels: 24_000_000 }).metadata()
    if (meta.width !== asset.width || meta.height !== asset.height || meta.format !== (path.endsWith('.png') ? 'png' : 'webp')) {
      throw new Error('Concord approved art dimensions or format do not match the binding')
    }
    await write(out, path, bytes)
  }
  const selection = Buffer.from(JSON.stringify(binding, null, 2) + '\n')
  await write(out, CONCORD_ART_INDEX, selection)
  const readback = { rankerRevision: binding.rankerRevision, actors: binding.actors.length,
    outfits: binding.actors.reduce((sum, actor) => sum + actor.outfitIds.length, 0), slots, files: work.size,
    rankerSha256: hash(rankerBytes), bindingsSha256: hash(bindingBytes), indexSha256: hash(selection),
    catalogs: Object.fromEntries([...catalogs].map(([key, value]) => [key, value.sha256])) }
  await write(out, 'readback.json', Buffer.from(JSON.stringify(readback, null, 2) + '\n'))
  console.log(JSON.stringify(readback))
}

run().catch(error => { console.error(error.message); process.exitCode = 1 })
