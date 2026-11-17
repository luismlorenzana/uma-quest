#!/usr/bin/env node
// Imports a Studio tier export (the zip or its folder) as a private story pack:
//   content/stories/packs/<tier>-<date>/pack.json   the cast, with short public profiles
//   content/stories/packs/<tier>-<date>/images/     each character's face and art, downloaded once
// Usage: node tools/story-delivery/import-pack.mjs <export.zip | export-folder> [--offline] [--refresh] [--no-profiles]
import { mkdir, readdir, readFile, rename, stat, writeFile } from 'node:fs/promises'
import { basename, dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildPack, parsePack } from './lib/model.mjs'
import { readZip } from './lib/zip.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const content = resolve(process.env.UMA_QUEST_CONTENT ?? resolve(here, '../../../uma-story-authoring/content/quest'))
const args = process.argv.slice(2)
const flags = new Set(args.filter((a) => a.startsWith('--')))
const input = args.find((a) => !a.startsWith('--'))
if (!input) { console.error('Usage: import-pack.mjs <export.zip | export-folder> [--offline] [--refresh] [--no-profiles]'); process.exit(2) }
const offline = flags.has('--offline'), refresh = flags.has('--refresh'), profiles = !flags.has('--no-profiles')
const AGENT = 'uma-story-sandbox/0.1 (local research tool)'
const MAX_IMAGE = 15 * 1024 * 1024

async function readExport(path) {
  const info = await stat(path)
  const files = new Map()
  if (info.isDirectory()) {
    for (const name of await readdir(path)) if (name.endsWith('.json')) files.set(name, await readFile(join(path, name)))
  } else {
    for (const entry of readZip(await readFile(path))) if (entry.name.endsWith('.json')) files.set(basename(entry.name), entry.bytes)
  }
  const manifest = files.get('manifest.json')
  if (!manifest) throw new Error('The export has no manifest.json')
  const boards = new Map([...files].filter(([n]) => n !== 'manifest.json').map(([n, b]) => [n, JSON.parse(b.toString('utf8'))]))
  return { manifest: JSON.parse(manifest.toString('utf8')), boards }
}

async function get(url, accept) {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const response = await fetch(url, { headers: { 'user-agent': AGENT, accept }, signal: AbortSignal.timeout(45_000), redirect: 'follow' })
      if (response.status === 404) return null
      if (!response.ok) throw new Error(`HTTP ${response.status}`)
      return response
    } catch (error) {
      if (attempt === 2) { console.warn(`  ! ${url}: ${error.message}`); return null }
      await new Promise((r) => setTimeout(r, 800 * (attempt + 1)))
    }
  }
  return null
}
const getJson = async (url) => { const r = await get(url, 'application/json'); return r ? r.json().catch(() => null) : null }

function imageType(bytes) {
  if (bytes.length > 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return 'png'
  if (bytes.length > 12 && bytes.subarray(0, 4).toString('latin1') === 'RIFF' && bytes.subarray(8, 12).toString('latin1') === 'WEBP') return 'webp'
  if (bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'jpg'
  return null
}

const clean = (s, max = 700) => String(s ?? '').replace(/<br\s*\/?>/gi, ' ').replace(/\\n/g, ' ').replace(/<[^>]+>/g, '').replace(/\[\[(?:[^|\]]*\|)?([^\]]*)\]\]/g, '$1').replace(/'''?/g, '').replace(/\s+/g, ' ').trim().slice(0, max)

// Azur Lane has no image or profile URL in the export (its data came from uma-rpg's enemy release): the public wiki.
const AL_API = 'https://azurlane.koumakan.jp/w/api.php'
async function azurLane(name) {
  const files = [`File:${name}Icon.png`, `File:${name}.png`]
  const info = await getJson(`${AL_API}?action=query&format=json&formatversion=2&prop=imageinfo&iiprop=url&iiurlwidth=1100&titles=${encodeURIComponent(files.join('|'))}`)
  const pages = info?.query?.pages ?? []
  const normal = new Map((info?.query?.normalized ?? []).map((n) => [n.to, n.from]))
  const url = (file) => { const p = pages.find((x) => (normal.get(x.title) ?? x.title) === file || x.title === file); const i = p?.imageinfo?.[0]; return i ? (i.thumburl ?? i.url) : '' }
  const result = { images: { face: url(files[0]), art: url(files[1]) }, profile: null, pageUrl: `https://azurlane.koumakan.jp/wiki/${encodeURIComponent(name.replace(/ /g, '_'))}` }
  if (!profiles) return result
  const page = await getJson(`${AL_API}?action=parse&format=json&formatversion=2&prop=wikitext&page=${encodeURIComponent(name)}`)
  const quotes = await getJson(`${AL_API}?action=parse&format=json&formatversion=2&prop=wikitext&page=${encodeURIComponent(name + '/Quotes')}`)
  const field = (t, key) => clean(t?.match(new RegExp(`\\|\\s*${key}\\s*=([^\\n]*)`))?.[1] ?? '', 200)
  const wiki = page?.parse?.wikitext ?? ''
  const nationality = field(wiki, 'Nationality'), type = field(wiki, 'Type'), shipClass = field(wiki, 'Class')
  const intro = clean(quotes?.parse?.wikitext?.match(/\|\s*SelfIntro\s*=([^\n]*)/)?.[1] ?? '')
  result.profile = { title: [nationality, type].filter(Boolean).join(' · '), affiliation: nationality, summary: intro, extra: shipClass ? `${shipClass} class` : '', source: result.pageUrl }
  return result
}

async function profileOf(c) {
  const url = c.sources.publicUrl
  if (c.franchise === 'genshin' && url) {
    const d = (await getJson(url))?.data
    if (d?.fetter) return { title: clean(d.fetter.title, 120), affiliation: clean(d.fetter.native, 120), summary: clean(d.fetter.detail), extra: '', source: c.sources.pageUrl || url }
  }
  if (c.franchise === 'hsr' && url) {
    const d = (await getJson(url))?.data
    if (d?.fetter) return { title: '', affiliation: clean(d.fetter.faction, 120), summary: clean(d.fetter.description), extra: '', source: c.sources.pageUrl || url }
  }
  if (c.franchise === 'wuwa' && url) {
    const d = await getJson(url)
    if (d) {
      const f = d.favorRole ?? {}
      const v = (k) => { const s = clean(f[k]?.Content, 160); return s && s !== 'Unknown' ? s : '' }
      return { title: '', affiliation: [v('Influence'), v('Country')].filter(Boolean).join(' · '), summary: clean(f.Info?.Content ?? d.Introduction?.Content), extra: '', source: c.sources.pageUrl || url }
    }
  }
  if (c.franchise === 'hi3') {
    const [base, rank, type] = c.details
    return { title: base ? `A battlesuit of ${base}` : '', affiliation: base ?? '', summary: '', extra: [rank, type].filter(Boolean).join(' · '), source: c.sources.pageUrl }
  }
  return null
}

function imageUrlsOf(c) {
  if (c.role === 'hero' && c.characterId && c.outfit?.id) {
    const g = 'https://gametora.com/images/umamusume/characters'
    return { face: `${g}/icons/chr_icon_${c.characterId}.png`, art: `${g}/chara_stand_${c.characterId}_${c.outfit.id}.png` }
  }
  return { face: c.sources.imageUrls.face, art: c.sources.imageUrls.art }
}

async function download(url, folder, stem) {
  if (!url) return null
  const response = await get(url, 'image/*')
  if (!response) return null
  const bytes = Buffer.from(await response.arrayBuffer())
  if (bytes.length > MAX_IMAGE) { console.warn(`  ! ${url}: too large (${bytes.length} bytes)`); return null }
  const type = imageType(bytes)
  if (!type) { console.warn(`  ! ${url}: not a PNG, WebP or JPEG`); return null }
  const name = `${stem}.${type}`
  await writeFile(join(folder, name + '.part'), bytes)
  await rename(join(folder, name + '.part'), join(folder, name))
  return `images/${name}`
}

async function pool(items, size, work) {
  let next = 0
  await Promise.all(Array.from({ length: size }, async () => { while (next < items.length) { const i = next++; await work(items[i], i) } }))
}

async function main() {
  const { manifest, boards } = await readExport(resolve(input))
  const pack = buildPack(manifest, boards, { importedAt: new Date().toISOString(), source: basename(input) })
  const folder = join(content, 'stories', 'packs', pack.id), images = join(folder, 'images')
  await mkdir(images, { recursive: true })
  let previous = null
  try { previous = parsePack(JSON.parse(await readFile(join(folder, 'pack.json'), 'utf8'))) } catch { /* first import */ }
  const before = new Map((previous?.characters ?? []).map((c) => [c.id, c]))
  const existing = new Set(await readdir(images))
  console.log(`Pack ${pack.id}: ${pack.characters.length} characters on ${pack.franchises.length} boards → ${folder}`)
  let done = 0
  await pool(pack.characters, 6, async (c) => {
    const old = before.get(c.id)
    let urls = imageUrlsOf(c)
    if (c.franchise === 'azurlane' && !offline) {
      const al = await azurLane(c.name)
      urls = al.images; c.profile = al.profile; c.sources.pageUrl = c.sources.pageUrl || al.pageUrl
    } else if (profiles && !offline) {
      c.profile = await profileOf(c)
    }
    if (!c.profile && old?.profile) c.profile = old.profile
    if (c.role === 'hero' && !c.sources.pageUrl && c.characterId) c.sources.pageUrl = `https://gametora.com/umamusume/characters/${c.characterId}`
    for (const kind of ['face', 'art']) {
      const kept = old?.images?.[kind]
      if (kept && existing.has(kept.slice(7)) && !refresh) { c.images[kind] = kept; continue }
      if (offline) continue
      const saved = await download(urls[kind], images, `${c.id}-${kind}`)
      if (saved) { c.images[kind] = saved; c.sources.imageUrls[kind] = urls[kind] }
    }
    done++
    if (done % 20 === 0) console.log(`  ${done}/${pack.characters.length}`)
  })
  await writeFile(join(folder, 'pack.json'), JSON.stringify(pack, null, 2) + '\n')
  const missing = pack.characters.filter((c) => !c.images.face || !c.images.art).map((c) => `${c.id} (${['face', 'art'].filter((k) => !c.images[k]).join(', ')})`)
  const noProfile = pack.characters.filter((c) => c.role === 'boss' && !c.profile?.summary && c.franchise !== 'hi3').map((c) => c.id)
  console.log(`Wrote ${join(folder, 'pack.json')}`)
  if (missing.length) console.log(`Missing images: ${missing.join('; ')}`)
  if (noProfile.length) console.log(`No public profile: ${noProfile.join(', ')}`)
}

main().catch((error) => { console.error(error instanceof Error ? error.message : error); process.exitCode = 1 })
