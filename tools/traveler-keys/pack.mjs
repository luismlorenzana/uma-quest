#!/usr/bin/env node
// Builds the adult traveler key pack (Q45, D42) from uma-platform's private authoring folder: every owner-approved set
// (Q44's pilot, Q46's batches) at one pack texel a device pixel, its twelve poses trimmed onto WebP pages, the locked
// heads' expressions as patches, the finger layers over the handle, and the shared review weapons. The pack is private:
// it's written to the ignored `content/traveler-keys/`, uploaded to `gs://uma-quest-content` by `publish.mjs`, and served
// to the signed-in owner at `/api/content/traveler-keys/…`. Nothing it makes goes in git.
//
//   node tools/traveler-keys/pack.mjs [--from <authoring dir>] [--out <dir>]
import { createHash } from 'node:crypto'
import { existsSync } from 'node:fs'
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import sharp from 'sharp'
import {
  alphaBounds, DEVICE_RATIO, diffBounds, droppedWeapon, earsFor, EXPRESSIONS, grow, hash16, packCells, posePlan, POSES, union,
} from './lib.mjs'

const arg = (name, fallback) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : fallback }
const ROOT = resolve(arg('--from', process.env.TRAVELER_KEYS_DIR ?? '../uma-platform/content/authoring/traveler-keys'))
const OUT = resolve(arg('--out', 'content/traveler-keys'))
const MASTER = 1448
/** The review's shared scale (140 CSS px for the standing figure, q46-body-standard-v1) at three device pixels a CSS one. */
const SHARED = 0.10861132660977502
const S = SHARED * DEVICE_RATIO

const sha = (bytes) => createHash('sha256').update(bytes).digest('hex')
const readJson = async (path) => JSON.parse(await readFile(path, 'utf8'))

/** A manifest path: the batches' are relative to the folder, the pilot's to her own. */
const locate = (outfit, file) => {
  for (const p of [join(ROOT, file), join(ROOT, String(outfit), file)]) if (existsSync(p)) return p
  throw new Error(`${outfit}: ${file} is missing`)
}

/** A 1448 master canvas scaled by `s`, as raw RGBA. */
async function scaled(path, s) {
  const size = Math.round(MASTER * s)
  const { data } = await sharp(path).resize(size, size, { kernel: 'lanczos3' }).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  return { data, width: size, height: size }
}

function crop(img, box) {
  const out = Buffer.alloc(box.w * box.h * 4)
  for (let y = 0; y < box.h; y++) img.data.copy(out, y * box.w * 4, ((box.y + y) * img.width + box.x) * 4, ((box.y + y) * img.width + box.x + box.w) * 4)
  return out
}

/** The owner-approved sets: the pilot by her own gate, the batches by their approval records. */
async function approvedSets() {
  const sets = []
  const pilot = await readJson(join(ROOT, '106801/manifest.json'))
  if (pilot.gates?.set?.state === 'approved') sets.push({ outfit: 106801, manifest: pilot, dir: join(ROOT, '106801') })
  for (const record of ['approvals/q46-full-sets-r1.json', 'approvals/q46-batch2-full-sets-r1.json']) {
    const path = join(ROOT, record)
    if (!existsSync(path)) continue
    const r = await readJson(path)
    if (r.state !== 'approved') continue
    for (const a of r.approvals) {
      if (a.state !== 'approved') continue
      const dir = join(ROOT, String(a.outfitId), 'revisions', a.revision)
      sets.push({ outfit: a.outfitId, manifest: await readJson(join(dir, 'manifest.json')), dir })
    }
  }
  return sets
}

/** Packs cells onto WebP pages named `<stem>-<n>.<hash16>.webp`; returns the page records and each cell's rectangle. */
async function writePages(stem, cells) {
  const { places, pages } = packCells(cells)
  const records = []
  for (let n = 0; n < pages.length; n++) {
    const { width, height } = pages[n]
    const layers = cells.flatMap((c, i) => (places[i].page === n ? [{ input: c.data, raw: { width: c.w, height: c.h, channels: 4 }, left: places[i].x, top: places[i].y }] : []))
    const bytes = await sharp({ create: { width, height, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
      .composite(layers).webp({ quality: 92, alphaQuality: 100, effort: 6, smartSubsample: true }).toBuffer()
    const digest = sha(bytes)
    const path = `traveler-keys/pages/${stem}-${n}.${hash16(digest)}.webp`
    await writeFile(join(OUT, '..', path), bytes)
    records.push({ path, width, height, bytes: bytes.byteLength, sha256: digest })
  }
  return { pages: records, rects: places.map((p, i) => ({ page: p.page, x: p.x, y: p.y, w: cells[i].w, h: cells[i].h })) }
}

async function writeJson(path, value) {
  const bytes = Buffer.from(JSON.stringify(value))
  const digest = sha(bytes)
  const named = path.replace('{hash}', hash16(digest))
  await writeFile(join(OUT, '..', named), bytes)
  return { path: named, bytes: bytes.byteLength, sha256: digest }
}

/** A still written as its own hash-named WebP: `traveler-keys/stills/<outfit>-<kind>.<hash16>.webp`. */
async function writeStill(outfit, kind, pipeline) {
  const bytes = await pipeline.webp({ quality: 92, alphaQuality: 100, effort: 6, smartSubsample: true }).toBuffer()
  const meta = await sharp(bytes).metadata()
  const digest = sha(bytes)
  const path = `traveler-keys/stills/${outfit}-${kind}.${hash16(digest)}.webp`
  await writeFile(join(OUT, '..', path), bytes)
  return { path, width: meta.width, height: meta.height, bytes: bytes.byteLength, sha256: digest }
}

/**
 * Her baseline stills for menus and other places outside fights (Q53, D47), from her approved ready key exactly as the
 * owner approved it (no weapon, her default face and ears): `stand`, her whole figure 1024 px tall on a clear border;
 * `head`, a 384 px square bust from the top of her ears to below her chin; `face`, a 192 px square face, as master
 * data's `outfit-faces`.
 */
async function buildStills(outfit, manifest) {
  const plan = posePlan(manifest, 'ready')
  const path = locate(outfit, plan.file)
  const { data, info } = await sharp(path).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  const a = alphaBounds(data, info.width, info.height, 2)
  const face = manifest.poses.ready.anchors.face
  const margin = 16
  const box = grow(a, margin, info.width, info.height)
  const stand = await writeStill(outfit, 'stand', sharp(path).extract({ left: box.x, top: box.y, width: box.w, height: box.h }).resize({ height: 1024, kernel: 'lanczos3' }))
  const k = 1024 / box.h
  // The bust: from the top of her ears to 200 master texels below her face's centre, square about her face.
  const top = Math.max(0, a.y - 8), side = Math.round(face.y + 200 - top)
  const left = Math.max(0, Math.min(info.width - side, Math.round(face.x - side / 2)))
  const head = await writeStill(outfit, 'head', sharp(path).extract({ left, top, width: side, height: Math.min(side, info.height - top) }).resize(384, 384, { kernel: 'lanczos3', fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }))
  const fs = 240, fl = Math.max(0, Math.round(face.x - fs / 2)), ft = Math.max(0, Math.round(face.y - fs * 0.55))
  const faceStill = await writeStill(outfit, 'face', sharp(path).extract({ left: fl, top: ft, width: fs, height: fs }).resize(192, 192, { kernel: 'lanczos3' }))
  return { stand: { ...stand, foot: { x: +((plan.foot.x - box.x) * k).toFixed(1), y: +((plan.foot.y - box.y) * k).toFixed(1) } }, head, face: faceStill }
}

/** One set: its poses, patches and finger layers as cells, then its pages and JSON. */
async function buildSet({ outfit, manifest, dir }) {
  const archetype = manifest.personality?.proposed ?? 'cheery'
  const kind = manifest.weapon?.kind ?? 'greatsword'
  const cells = []
  const poses = {}
  const cell = (data, box) => { cells.push({ data, w: box.w, h: box.h }); return cells.length - 1 }
  for (const id of POSES) {
    const plan = posePlan(manifest, id)
    const s = S * plan.adjust
    const ears = join(dir, 'auditions', `${id}-ears-${earsFor(id, archetype)}.png`)
    const base = await scaled(plan.locked && existsSync(ears) ? ears : locate(outfit, plan.file), s)
    const trim = alphaBounds(base.data, base.width, base.height, 2)
    const at = (pt) => (pt ? { x: +(pt.x * s - trim.x).toFixed(1), y: +(pt.y * s - trim.y).toFixed(1) } : null)
    const pose = { cell: cell(crop(base, trim), trim), foot: at(plan.foot), hit: at(plan.hit), cast: at(plan.cast), locked: plan.locked, hold: plan.hold }
    // Her expressions on a locked head: each one's pixels where any expression differs from the default (D38 call 7).
    if (plan.locked) {
      const file = (e) => plan.auditions?.[e]?.file ?? `exports/set/${id}-face-${e}.png`
      const def = await scaled(locate(outfit, file('default')), s)
      const variants = {}
      let box = null
      for (const e of EXPRESSIONS.filter((x) => x !== 'default')) {
        variants[e] = await scaled(locate(outfit, file(e)), s)
        box = union(box, diffBounds(def.data, variants[e].data, def.width, def.height))
      }
      if (box) {
        box = grow(box, 2, def.width, def.height)
        pose.faces = { at: { x: box.x - trim.x, y: box.y - trim.y }, cells: Object.fromEntries(Object.entries(variants).map(([e, img]) => [e, cell(crop(img, box), box)])) }
      }
    }
    // Her weapon at the grip (or dropped beside her), and her fingers drawn again over the handle.
    const w = plan.weapon
    if (w.state === 'dropped') {
      const d = w.grip ? { grip: w.grip, angle: w.angle } : droppedWeapon(plan.foot, kind)
      pose.weapon = { state: 'dropped', grip: at(d.grip), angle: d.angle }
    } else if (w.state === 'shown') {
      pose.weapon = { state: 'shown', grip: at(w.grip), angle: w.angle }
      if (plan.hold === 'before' && plan.hand) {
        const hand = await scaled(locate(outfit, plan.hand), s)
        const hb = alphaBounds(hand.data, hand.width, hand.height, 2)
        if (hb) pose.hand = { cell: cell(crop(hand, hb), hb), at: { x: hb.x - trim.x, y: hb.y - trim.y } }
      }
    } else pose.weapon = { state: 'hidden' }
    pose.adjust = plan.adjust
    poses[id] = pose
  }
  const { pages, rects } = await writePages(String(outfit), cells)
  const rect = (i) => rects[i]
  for (const pose of Object.values(poses)) {
    pose.cell = rect(pose.cell)
    if (pose.hand) pose.hand.cell = rect(pose.hand.cell)
    if (pose.faces) pose.faces.cells = Object.fromEntries(Object.entries(pose.faces.cells).map(([e, i]) => [e, rect(i)]))
  }
  const set = {
    schema: 1, outfitId: outfit, revision: manifest.revision, archetype, weapon: kind, texelScale: S,
    figure: Math.round(1289 * S), pages, poses, stills: await buildStills(outfit, manifest),
  }
  return { set, file: await writeJson(`traveler-keys/sets/${outfit}.{hash}.json`, set) }
}

/** The shared review weapons (Q44's greatsword, Q46's katana and tome) at each one's physical scale. */
async function buildWeapons(sets) {
  const sources = new Map()
  for (const { outfit, manifest } of sets) {
    const w = manifest.weapon
    if (!w) continue
    const kind = w.kind ?? 'greatsword'
    if (sources.has(kind)) continue
    sources.set(kind, { path: locate(outfit, w.file), grip: w.sourceGrip, scale: w.physicalScale ?? w.scale })
  }
  const cells = [], meta = []
  for (const [kind, src] of sources) {
    const m = await sharp(src.path).metadata()
    const f = S * src.scale
    const size = { w: Math.round(m.width * f), h: Math.round(m.height * f) }
    const { data } = await sharp(src.path).resize(size.w, size.h, { kernel: 'lanczos3' }).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
    const img = { data, width: size.w, height: size.h }
    const b = alphaBounds(data, size.w, size.h, 2)
    cells.push({ data: crop(img, b), w: b.w, h: b.h })
    meta.push({ kind, grip: { x: +(src.grip.x * f - b.x).toFixed(1), y: +(src.grip.y * f - b.y).toFixed(1) } })
  }
  const { pages, rects } = await writePages('weapons', cells)
  const weapons = Object.fromEntries(meta.map((m, i) => [m.kind, { cell: rects[i], grip: m.grip }]))
  return writeJson('traveler-keys/sets/weapons.{hash}.json', { schema: 1, texelScale: S, pages, weapons })
}

const sets = await approvedSets()
if (sets.length === 0) throw new Error(`No approved sets in ${ROOT}`)
await rm(OUT, { recursive: true, force: true })
await mkdir(join(OUT, 'sets'), { recursive: true })
await mkdir(join(OUT, 'pages'), { recursive: true })
await mkdir(join(OUT, 'stills'), { recursive: true })
const index = { schema: 1, builtAt: new Date().toISOString(), sets: {}, weapons: null }
let total = 0
for (const s of sets) {
  const { set, file } = await buildSet(s)
  index.sets[s.outfit] = file
  const bytes = set.pages.reduce((n, p) => n + p.bytes, 0) + Object.values(set.stills).reduce((n, p) => n + p.bytes, 0)
  total += bytes + file.bytes
  console.log(`${s.outfit} ${set.revision} ${set.archetype} ${set.weapon}: ${set.pages.length} page(s), ${(bytes / 1024).toFixed(0)} KB`)
}
index.weapons = await buildWeapons(sets)
await writeFile(join(OUT, 'index.json'), JSON.stringify(index, null, 1))
console.log(`${sets.length} sets, ${(total / 1024 / 1024).toFixed(1)} MB → ${OUT}`)
