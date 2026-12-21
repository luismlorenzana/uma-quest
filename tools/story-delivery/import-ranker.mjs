#!/usr/bin/env node
// Builds the private story pack from the Uma Ranker (Q57, SC1, SC2):
//   content/stories/packs/ranker-<date>/pack.json     the 100 Umas of the ten tiers, sisters included, plus the bosses
//   content/stories/packs/ranker-<date>/images/       each Uma's face (master data's per-outfit face) and art (GameTora)
//   content/stories/packs/ranker-<date>/ranker/       the plan and profiles it was built from, as pulled
// It reads uma-platform's local mirror of the Ranker (`pnpm ranker:pull` there; UMA_PLATFORM points elsewhere) and its
// master data release for outfit titles and the face index. Bosses and their images carry over from the destination or
// an earlier pack (SC20). Re-running keeps every image already downloaded.
// Usage: node tools/story-delivery/import-ranker.mjs [--check] [--offline] [--refresh] [--bosses <pack id>]
import { execFileSync } from 'node:child_process'
import { copyFile, mkdir, mkdtemp, readdir, readFile, rename, rm, stat, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { basename, dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildRankerPack, parsePack } from './lib/model.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const content = resolve(process.env.UMA_QUEST_CONTENT ?? resolve(here, '../../../uma-story-authoring/content/quest'))
const platform = resolve(process.env.UMA_PLATFORM ?? resolve(here, '../../../uma-platform'))
const args = process.argv.slice(2)
const offline = args.includes('--offline'), refresh = args.includes('--refresh'), check = args.includes('--check')
const bossPack = args.includes('--bosses') ? args[args.indexOf('--bosses') + 1] : null
const AGENT = 'uma-story-sandbox/0.1 (local research tool)'
const MAX_IMAGE = 15 * 1024 * 1024
const MASTER = 'gs://uma-platform-master-data'

const readJson = async (path) => JSON.parse(await readFile(path, 'utf8'))
const exists = (path) => stat(path).then(() => true, () => false)

function imageType(bytes) {
  if (bytes.length > 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return 'png'
  if (bytes.length > 12 && bytes.subarray(0, 4).toString('latin1') === 'RIFF' && bytes.subarray(8, 12).toString('latin1') === 'WEBP') return 'webp'
  if (bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'jpg'
  return null
}
/** Writes checked image bytes as images/<stem>.<type> (the SS import's checks: a known type, at most 15 MB). */
async function keep(bytes, folder, stem, from) {
  if (bytes.length > MAX_IMAGE) { console.warn(`  ! ${from}: too large (${bytes.length} bytes)`); return null }
  const type = imageType(bytes)
  if (!type) { console.warn(`  ! ${from}: not a PNG, WebP or JPEG`); return null }
  const name = `${stem}.${type}`
  await writeFile(join(folder, name + '.part'), bytes)
  await rename(join(folder, name + '.part'), join(folder, name))
  return `images/${name}`
}

async function get(url) {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const response = await fetch(url, { headers: { 'user-agent': AGENT, accept: 'image/*' }, signal: AbortSignal.timeout(45_000), redirect: 'follow' })
      if (response.status === 404) return null
      if (!response.ok) throw new Error(`HTTP ${response.status}`)
      return Buffer.from(await response.arrayBuffer())
    } catch (error) {
      if (attempt === 2) { console.warn(`  ! ${url}: ${error.message}`); return null }
      await new Promise((r) => setTimeout(r, 800 * (attempt + 1)))
    }
  }
  return null
}

/** gcloud storage, scoped to the owner's default configuration and the master data project; never `config set`. On
 *  Windows gcloud is a .cmd, run through the shell with every argument quoted. */
function gcloud(list) {
  const win = process.platform === 'win32'
  if (win && list.some((a) => a.includes('"'))) throw new Error('A gcloud argument with a quote cannot pass through cmd.exe.')
  execFileSync(win ? 'gcloud.cmd' : 'gcloud', win ? ['storage', ...list].map((a) => `"${a}"`) : ['storage', ...list], {
    env: { ...process.env, CLOUDSDK_ACTIVE_CONFIG_NAME: 'default', CLOUDSDK_CORE_PROJECT: 'uma-platform-lm' },
    stdio: ['ignore', 'ignore', 'inherit'], shell: win,
  })
}

async function pool(items, size, work) {
  let next = 0
  await Promise.all(Array.from({ length: size }, async () => { while (next < items.length) { const i = next++; await work(items[i], i) } }))
}

async function main() {
  // The Ranker, as uma-platform's last `pnpm ranker:pull` left it, and the master data release it was built on.
  const mirror = join(platform, 'content/authoring/ranker')
  const plan = await readJson(join(mirror, 'plan.json')), profiles = await readJson(join(mirror, 'profiles.json'))
  let releaseDir = join(platform, 'content/release')
  let manifest = await readJson(join(releaseDir, 'manifest.json')).catch((error) => {
    if (error.code !== 'ENOENT') throw error
    return null
  })
  if (manifest?.version !== plan.release) {
    if (typeof plan.release !== 'string' || !/^[a-f0-9]{12}$/.test(plan.release)) throw new Error('The Ranker plan has an invalid master-data release.')
    releaseDir = join(mirror, 'master-releases', plan.release)
    manifest = await readJson(join(releaseDir, 'manifest.json')).catch((error) => {
      if (error.code !== 'ENOENT') throw error
      throw new Error('Quest needs master-data release ' + plan.release + ' in ' + releaseDir + '.')
    })
    if (manifest.version !== plan.release) throw new Error('Quest needs master-data release ' + plan.release + ' in ' + releaseDir + '.')
  }
  const outfits = (await readJson(join(releaseDir, manifest.sets.outfits))).items
  const characters = (await readJson(join(releaseDir, manifest.sets.characters))).items
  const faces = (await readJson(join(releaseDir, manifest.art))).images['outfit-faces']

  const pack = buildRankerPack({ plan, profiles, outfits, characters, bosses: null, importedAt: new Date().toISOString() })
  if (check) {
    console.log('Quest Ranker revision ' + (plan.rankerCanon?.revision ?? 'legacy') + ', release ' + manifest.version + ', ' + pack.characters.length + ' ranked Umas.')
    return
  }

  // Carry over bosses from an explicit pack or the existing destination before consulting other packs.
  const packsDir = join(content, 'stories', 'packs')
  const packs = []
  for (const id of await readdir(packsDir).catch(() => [])) {
    try { packs.push(parsePack(await readJson(join(packsDir, id, 'pack.json')))) } catch { /* not a pack */ }
  }
  const others = packs.filter((p) => p.id !== pack.id).sort((a, b) => String(b.exportedAt).localeCompare(String(a.exportedAt)))
  const existing = packs.find((p) => p.id === pack.id)
  const hasBosses = (p) => p?.characters.some((c) => c.role === 'boss')
  const carryOver = hasBosses(existing) ? existing : others.find(hasBosses) ?? existing
  const source = bossPack ? packs.find((p) => p.id === bossPack) : carryOver
  if (!source) throw new Error(bossPack ? `No pack ${bossPack}.` : 'No pack with bosses to carry over.')
  const built = buildRankerPack({ plan, profiles, outfits, characters, bosses: source, importedAt: pack.importedAt })

  const folder = join(packsDir, built.id), images = join(folder, 'images')
  await mkdir(images, { recursive: true })
  await mkdir(join(folder, 'ranker'), { recursive: true })
  for (const f of ['plan.json', 'profiles.json']) await copyFile(join(mirror, f), join(folder, 'ranker', f))
  let previous = null
  try { previous = parsePack(await readJson(join(folder, 'pack.json'))) } catch { /* first import */ }
  const before = new Map((previous?.characters ?? []).map((c) => [c.id, c]))
  const has = async (path) => path && await exists(join(folder, path))
  console.log(`Pack ${built.id}: ${built.characters.filter((c) => c.role === 'hero').length} Umas (board revision ${built.ranker.boardRevision}, profiles revision ${built.ranker.profilesRevision}) and ${built.characters.filter((c) => c.role === 'boss').length} bosses from ${source.id} → ${folder}`)

  // The bosses: their records and images exactly as in the source pack.
  for (const c of built.characters.filter((x) => x.role === 'boss')) {
    for (const path of Object.values(c.images)) {
      if (!(await has(path)) || refresh) await copyFile(join(packsDir, source.id, path), join(folder, path)).catch(() => console.warn(`  ! ${c.id}: ${path} is missing in ${source.id}`))
    }
  }

  // The Umas: a face per outfit from master data (GameTora has one face per character, and a sister needs her own) and
  // the outfit's standing art from GameTora, as the SS import does. An image already here is kept.
  const heroes = built.characters.filter((c) => c.role === 'hero')
  const wantFace = [], wantArt = []
  for (const c of heroes) {
    const old = before.get(c.id), face = faces?.[String(c.outfit.id)]
    c.sources.imageUrls = { face: face ? `${MASTER}/files/${face.path}` : '', art: `https://gametora.com/images/umamusume/characters/chara_stand_${c.characterId}_${c.outfit.id}.png` }
    for (const kind of ['face', 'art']) {
      const kept = old?.images?.[kind]
      if (!refresh && kept && old.sources?.imageUrls?.[kind] === c.sources.imageUrls[kind] && await has(kept)) c.images[kind] = kept
      else if (c.sources.imageUrls[kind]) (kind === 'face' ? wantFace : wantArt).push(c)
    }
  }
  if (!offline && wantFace.length) {
    const temp = await mkdtemp(join(tmpdir(), 'story-faces-'))
    try {
      for (let i = 0; i < wantFace.length; i += 25) gcloud(['cp', ...wantFace.slice(i, i + 25).map((c) => c.sources.imageUrls.face), `${temp}/`])
      for (const c of wantFace) {
        const file = join(temp, basename(c.sources.imageUrls.face))
        const saved = await readFile(file).then((bytes) => keep(bytes, images, `${c.id}-face`, c.sources.imageUrls.face), () => null)
        if (saved) c.images.face = saved
      }
    } finally { await rm(temp, { recursive: true, force: true }) }
  }
  if (!offline) {
    let done = 0
    await pool(wantArt, 6, async (c) => {
      const bytes = await get(c.sources.imageUrls.art)
      const saved = bytes ? await keep(bytes, images, `${c.id}-art`, c.sources.imageUrls.art) : null
      if (saved) c.images.art = saved
      if (++done % 20 === 0) console.log(`  art ${done}/${wantArt.length}`)
    })
  }

  await writeFile(join(folder, 'pack.json.part'), JSON.stringify(built, null, 2) + '\n')
  await rename(join(folder, 'pack.json.part'), join(folder, 'pack.json'))
  const missing = built.characters.filter((c) => !c.images.face || !c.images.art).map((c) => `${c.id} (${['face', 'art'].filter((k) => !c.images[k]).join(', ')})`)
  console.log(`Wrote ${join(folder, 'pack.json')}: ${wantFace.length} faces and ${wantArt.length} art ${offline ? 'skipped (offline)' : 'fetched'}.`)
  if (missing.length) console.log(`Missing images: ${missing.join('; ')}`)
}

main().catch((error) => { console.error(error instanceof Error ? error.message : error); process.exitCode = 1 })
