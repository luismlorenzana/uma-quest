#!/usr/bin/env node
// Checks the built pack against the approved art (Q45): each pose put back together from the pack the way the game draws
// it (weapon behind or before her, her fingers over the handle, at the pack's scale) and compared with the pilot's own
// with-sword renders (Q44). Writes the composites to the ignored `content/traveler-keys-qa/` for a look; prints the
// difference per pose. Private art stays local.
//
//   node tools/traveler-keys/qa.mjs [--from <authoring dir>]
import { mkdir, readFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import sharp from 'sharp'

const arg = (name, fallback) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : fallback }
const ROOT = resolve(arg('--from', process.env.TRAVELER_KEYS_DIR ?? '../uma-platform/content/authoring/traveler-keys'))
const PACK = resolve('content')
const OUT = resolve('content/traveler-keys-qa')
await mkdir(OUT, { recursive: true })

const index = JSON.parse(await readFile(join(PACK, 'traveler-keys/index.json'), 'utf8'))
const weapons = JSON.parse(await readFile(join(PACK, index.weapons.path), 'utf8'))
const pageCache = new Map()
const page = (p) => { if (!pageCache.has(p.path)) pageCache.set(p.path, readFile(join(PACK, p.path))); return pageCache.get(p.path) }
const cut = async (pages, rect) => sharp(await page(pages[rect.page])).extract({ left: rect.x, top: rect.y, width: rect.w, height: rect.h }).png().toBuffer()

/** A pose drawn as the game draws it, on a canvas with her foot at (cx, cy). */
async function compose(set, id, cx, cy, size) {
  const pose = set.poses[id]
  const layers = []
  const ox = Math.round(cx - pose.foot.x), oy = Math.round(cy - pose.foot.y)
  const body = { input: await cut(set.pages, pose.cell), left: ox, top: oy }
  let weapon = null
  if (pose.weapon.state !== 'hidden') {
    const w = weapons.weapons[set.weapon]
    const art = await cut(weapons.pages, w.cell)
    const deg = (pose.weapon.angle * 180) / Math.PI
    const { data, info } = await sharp(art).rotate(deg, { background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer({ resolveWithObject: true })
    const t = pose.weapon.angle, c = Math.cos(t), s = Math.sin(t)
    const gx = w.grip.x - w.cell.w / 2, gy = w.grip.y - w.cell.h / 2
    const rx = gx * c - gy * s + info.width / 2, ry = gx * s + gy * c + info.height / 2
    weapon = { input: data, left: Math.round(ox + pose.weapon.grip.x - rx), top: Math.round(oy + pose.weapon.grip.y - ry) }
  }
  if (weapon && pose.hold === 'behind') layers.push(weapon)
  layers.push(body)
  if (weapon && pose.hold !== 'behind') layers.push(weapon)
  if (pose.hand) layers.push({ input: await cut(set.pages, pose.hand.cell), left: ox + pose.hand.at.x, top: oy + pose.hand.at.y })
  const fit = layers.map((l) => ({ ...l, left: Math.max(-4000, l.left), top: Math.max(-4000, l.top) }))
  return sharp({ create: { width: size, height: size, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite(fit).png().toBuffer()
}

for (const [outfit, file] of Object.entries(index.sets)) {
  const set = JSON.parse(await readFile(join(PACK, file.path), 'utf8'))
  const size = Math.round(1448 * set.texelScale * 1.25)
  const strip = []
  for (const id of Object.keys(set.poses)) {
    const pose = set.poses[id]
    const img = await compose(set, id, size / 2, size * 0.92, size)
    strip.push({ input: img, left: strip.length * size, top: 0 })
    // The pilot's own renders: her master scaled to the review canvas, the sword placed by Q44's builder.
    if (outfit !== '106801') continue
    const ref = join(ROOT, '106801/exports/set', `${id}-with-sword.webp`)
    const manifest = JSON.parse(await readFile(join(ROOT, '106801/manifest.json'), 'utf8'))
    const foot = manifest.poses[id].anchors.foot
    const k = set.texelScale * pose.adjust
    const refSize = Math.round(1448 * k)
    const { data: a } = await sharp(ref).resize(refSize, refSize).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
    // The same canvas: the reference's foot moved to (size/2, size*0.92).
    const placed = await sharp({ create: { width: size, height: size, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
      .composite([{ input: a, raw: { width: refSize, height: refSize, channels: 4 }, left: Math.round(size / 2 - foot.x * k), top: Math.round(size * 0.92 - foot.y * k) }])
      .raw().toBuffer()
    const mine = await sharp(img).raw().toBuffer()
    let sum = 0, n = 0, wrong = 0
    for (let i = 0; i < mine.length; i += 4) {
      if (mine[i + 3] < 8 && placed[i + 3] < 8) continue
      n++
      const d = Math.abs(mine[i + 3] - placed[i + 3])
      sum += d
      if (d > 128) wrong++
    }
    console.log(`${outfit} ${id.padEnd(13)} alpha diff ${(sum / Math.max(1, n)).toFixed(1)} · ${((100 * wrong) / Math.max(1, n)).toFixed(1)}% pixels off`)
  }
  await sharp({ create: { width: size * strip.length, height: size, channels: 4, background: { r: 40, g: 44, b: 52, alpha: 1 } } })
    .composite(strip).webp({ quality: 80 }).toFile(join(OUT, `${outfit}.webp`))
}
console.log(`Composites in ${OUT}`)
