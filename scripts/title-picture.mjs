// Draws the title's picture: the free town's market at dusk, with the crown put down on a barrel (docs/look.md).
//   node scripts/title-picture.mjs ../uma-platform/packages/art/kit-town-warrior
// The stalls, the barrel and the lanterns are uma-art's town kit. The sky, the sea, the island and the crown are drawn here.
// Everything is drawn small, on whole pixels, then enlarged three times. Only light and focus are smooth: that's HD-2D.
import { mkdir, readFile, realpath } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

export const PICTURE = new URL('../apps/web/src/title/market.webp', import.meta.url)
/** The shape uma-engine lays a full-screen picture out in. */
export const FRAME = { width: 1672, height: 941 }

const W = 558, H = 314, BIG = 3
/** Where the sea meets the sky, and where the quay begins. */
const HORIZON = 142, QUAY = 197
const SUN = { x: 372, y: 126 }

// --- small tools -----------------------------------------------------------------------------------------------------
const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v))
const mix = (a, b, t) => a + (b - a) * t
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t) }
const hex = (h) => [1, 3, 5].map((i) => Number.parseInt(h.slice(i, i + 2), 16) / 255)
const ramp = (stops, t) => { const at = clamp(t) * (stops.length - 1), i = Math.min(stops.length - 2, Math.floor(at)); return stops[i].map((c, k) => mix(c, stops[i + 1][k], at - i)) }
const dice = (x, y = 0) => { const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return v - Math.floor(v) }
const noise = (x, y) => {
  const i = Math.floor(x), j = Math.floor(y), u = smooth(0, 1, x - i), v = smooth(0, 1, y - j)
  return mix(mix(dice(i, j), dice(i + 1, j), u), mix(dice(i, j + 1), dice(i + 1, j + 1), u), v)
}
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]
/** Two flat tones and a checker between them, as a small palette would do it. */
const dither = (x, y, t, steps) => (Math.floor(t * steps + (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16)) / steps

/** RGBA, each 0 to 1, colour not multiplied by alpha. */
const sheet = () => new Float32Array(W * H * 4)
function put(s, x, y, [r, g, b], a = 1) {
  if (x < 0 || y < 0 || x >= W || y >= H || a <= 0) return
  const i = (y * W + x) * 4, under = s[i + 3], all = a + under * (1 - a)
  for (const [k, c] of [r, g, b].entries()) s[i + k] = (c * a + s[i + k] * under * (1 - a)) / all
  s[i + 3] = all
}

// --- behind everything: the sky, the far shores, the island and the sea ----------------------------------------------
const SKY = ['#241a3d', '#3b2450', '#6b3560', '#b2505a', '#e8854a', '#ffc168', '#ffe3a0'].map(hex)
function skyAt(x, y) {
  const near = Math.exp(-(((x - SUN.x) / 190) ** 2))
  const c = ramp(SKY, dither(x, y, clamp((y / HORIZON) ** 1.25 * (0.74 + 0.26 * near)), 22))
  // Long clouds, lit from underneath.
  const cloud = (v) => noise(x / 62 + 3, v / 9) * 0.65 + noise(x / 23, v / 5 + 9) * 0.35 - Math.abs(v - 82) / 210
  if (cloud(y) > 0.52) return c.map((v, k) => mix(v, (cloud(y + 3) > 0.52 ? [0.5, 0.25, 0.42] : [1, 0.64, 0.44])[k], cloud(y + 3) > 0.52 ? 0.62 : 0.7))
  return c
}
/** The First Hall's island: rock, a colonnade, and the edge that broke. Returns how solid it is, and whether it's lit. */
function island(x, y) {
  const u = x - 400, up = HORIZON - y
  if (up < 0) return 0
  const rock = 15 * (1 - (Math.abs(u) / 74) ** 2.2) + (noise(x / 5, 2) - 0.5) * 6
  if (up <= rock) return 1
  const hall = up - 12
  // Steps, then columns under a roof line that stops short on one side.
  if (hall >= 0 && hall < 4 && Math.abs(u) < 40 - hall * 1.5) return 1
  if (hall >= 4 && hall < 25 && u > -33 && u < 31) { const c = ((u + 33) % 9 + 9) % 9; if (c < 4 && hall < 25 - Math.max(0, u - 6) * 0.85 + dice(Math.floor((u + 33) / 9), 5) * 3) return 1 }
  if (hall >= 25 && hall < 30 && u > -36 && u < 5 - (hall - 25) + dice(x, 1) * 2) return 1
  if (hall >= 30 && hall < 44 - Math.abs(u + 15) * 0.7 && u > -36 && u < 3) return 1
  return 0
}
/** Five shores, each with a town on it: a tower or two, and somebody's window. */
const shoreAt = (x) => 6 + noise(x / 46, 7) * 15 + noise(x / 11, 3) * 4
function farAt(x, y) {
  const up = HORIZON - y
  if (up < 0) return undefined
  if (up < shoreAt(x)) return [0.36, 0.2, 0.36]
  for (const [tx, tall, wide] of [[60, 24, 3], [67, 17, 4], [196, 20, 3], [203, 27, 2], [286, 20, 4], [500, 28, 3], [508, 20, 4], [541, 23, 3]]) {
    const high = shoreAt(tx) + tall - 6
    if (Math.abs(x - tx) <= wide && up < high) return Math.abs(x - tx) <= 0 && [5, 11].includes(Math.round(high - up)) ? [1, 0.8, 0.45] : [0.32, 0.17, 0.34]
    if (up >= high && up < high + 7 && Math.abs(x - tx) <= wide + 1 - (up - high) * 0.6) return [0.42, 0.17, 0.28]
  }
  return undefined
}
function above(x, y) {
  const d = Math.hypot(x - SUN.x, y - SUN.y)
  if (island(x, y)) { const edge = !island(x - 1, y) || !island(x, y - 1); return edge ? [0.98, 0.58, 0.36] : ramp([[0.2, 0.1, 0.24], [0.34, 0.17, 0.3]], (HORIZON - y) / 50) }
  const far = farAt(x, y)
  if (far) return far
  if (d < 13) return [1, 0.95, 0.76]
  return skyAt(x, y).map((v, k) => v + [0.5, 0.3, 0.1][k] * Math.exp(-d / 34))
}
function drawBehind(s) {
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (y < HORIZON) { put(s, x, y, above(x, y)); continue }
    // A mirror, with the wind on it: each row reads the sky from a little to one side.
    const deep = (y - HORIZON) / (QUAY - HORIZON), row = Math.floor(y / (1 + deep * 2))
    const shift = Math.round((noise(x / (9 + deep * 26), row * 1.7) - 0.5) * (2 + deep * 16))
    const c = above(clamp(x + shift, 0, W - 1), Math.max(0, Math.round(HORIZON - 1 - (y - HORIZON) * 1.35 - (dice(row) - 0.5) * deep * 8)))
    const glint = Math.exp(-(((x - SUN.x) / (10 + deep * 46)) ** 2)) * (noise(x / 5, row * 2.3) > 0.56 ? 1 : 0)
    put(s, x, y, c.map((v, k) => mix(v * [0.78, 0.7, 0.86][k], [1, 0.86, 0.58][k], glint * 0.85)))
  }
}

// --- the quay, and what's standing on it -------------------------------------------------------------------------------
async function kit(folder) {
  const { frames } = JSON.parse(await readFile(join(folder, 'atlas.json'), 'utf8')), art = sharp(join(folder, 'atlas.png'))
  return async (name, scale = 1, flip = false) => {
    const f = frames[name]
    if (!f) throw new Error(`The kit has no ${name}`)
    let cut = art.clone().extract({ left: f.x, top: f.y, width: f.w, height: f.h })
    if (flip) cut = cut.flop()
    const w = Math.round(f.w * scale), h = Math.round(f.h * scale)
    const { data } = await cut.resize(w, h, { kernel: 'lanczos3', fit: 'fill' }).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
    const foot = f.foot ?? { x: f.w / 2, y: f.h }
    return { w, h, fx: Math.round((flip ? f.w - foot.x : foot.x) * scale), fy: Math.round(foot.y * scale), at: (x, y) => { const i = (y * w + x) * 4; return [data[i] / 255, data[i + 1] / 255, data[i + 2] / 255, data[i + 3] / 255] } }
  }
}

/** The light on the quay: what's left of the day, and each flame's. */
const FLAMES = [{ x: 441, y: 157, r: 118, c: [1.25, 0.74, 0.3] }, { x: 262, y: 167, r: 62, c: [0.95, 0.5, 0.2] }, { x: 396, y: 210, r: 66, c: [1.15, 0.86, 0.4] }]
const lightAt = (x, y, flat = 1) => {
  const l = [0.46, 0.36, 0.52]
  for (const f of FLAMES) { const d = Math.hypot(x - f.x, (y - f.y) * flat) / f.r, g = 1 / (1 + 5.5 * d * d) * smooth(1.9, 0.9, d); for (let k = 0; k < 3; k++) l[k] += f.c[k] * g }
  return l
}
const lit = (c, l) => c.map((v, k) => 1 - Math.exp(-(v ** 1.25) * l[k] * 1.55))

function drawQuay(s, floor, shade) {
  for (let y = QUAY; y < H; y++) for (let x = 0; x < W; x++) {
    if (y < QUAY + 3) { put(s, x, y, y === QUAY ? [0.95, 0.6, 0.42] : [0.26, 0.17, 0.25]); continue }
    // The ground runs away from you: a row nearer the sea covers more of it.
    const z = 5200 / (y - QUAY + 46), u = (x - W / 2) * z * 0.021, v = z * 2.6
    const m = floor.at(((Math.floor(u) % floor.w) + floor.w) % floor.w, ((Math.floor(v) % floor.h) + floor.h) % floor.h)
    const l = lightAt(x, y, 1.9), wet = smooth(0.5, 0.72, noise(x / 34 + 5, y / 9)) * 0.2
    const c = lit(m.slice(0, 3).map((v) => v * 1.05), l), sky = [0.95, 0.52, 0.36]
    put(s, x, y, c.map((v, k) => mix(v, sky[k], wet) * (1 - 0.62 * shade[y * W + x])))
  }
}

function castShadow(shade, it, x, y) {
  // The sun's behind them, so their shadows come toward you.
  const lean = (x - SUN.x) / 330
  for (let j = 0; j < it.fy; j++) for (let i = 0; i < it.w; i++) {
    if (it.at(i, j)[3] < 0.5) continue
    const up = it.fy - j, sx = Math.round(x - it.fx + i + up * lean * 0.5), sy = Math.round(y + up * 0.42)
    if (sx >= 0 && sx < W && sy >= QUAY + 3 && sy < H) shade[sy * W + sx] = Math.max(shade[sy * W + sx], 1 - up / (it.fy * 1.35))
  }
}
function stand(s, it, x, y, { dim = 1 } = {}) {
  const toSun = x > SUN.x ? -1 : 1, solid = (i, j) => i >= 0 && j >= 0 && i < it.w && j < it.h && it.at(i, j)[3] > 0.5
  for (let j = 0; j < it.h; j++) for (let i = 0; i < it.w; i++) {
    if (!solid(i, j)) continue
    const px = x - it.fx + i, py = y - it.fy + j, m = it.at(i, j)
    let c = lit(m.slice(0, 3), lightAt(px, py).map((v) => v * dim))
    if (!solid(i + toSun, j) || !solid(i, j - 1)) c = c.map((v, k) => mix(v, [1, 0.66, 0.4][k], 0.55 * dim))
    put(s, px, py, c)
  }
}

/** The Empty Crown: a band, five points, a stone on each, and nobody under it. Thirty-eight pixels of gold. */
function crown() {
  const w = 39, h = 30, mid = 19, art = new Map(), gold = ['#5a2c10', '#a35f1c', '#dc9a34', '#ffd466', '#fff6c4'].map(hex), red = ['#5c1026', '#c22a48', '#ff8f98'].map(hex)
  const dot = (x, y, c) => art.set(`${Math.round(x)},${Math.round(y)}`, c)
  for (let x = 0; x < w; x++) {
    const u = (x - mid) / mid, curve = Math.sqrt(Math.max(0, 1 - u * u)), shine = clamp(0.62 - Math.abs(u + 0.35) * 0.62 + (x % 9 === 4 ? 0.12 : 0))
    // The far side of the rim, seen over the near one.
    for (let y = 0; y < 4; y++) dot(x, 18 - curve * 3 + y, ramp(gold, 0.18 + y * 0.03))
    for (let y = 0; y < 8; y++) dot(x, 18 + curve * 3 + y, y === 0 || y === 7 ? ramp(gold, shine + 0.28) : y === 1 || y === 6 ? ramp(gold, 0.12) : ramp(gold, shine))
  }
  for (const [n, u] of [-0.93, -0.55, 0, 0.55, 0.93].entries()) {
    const cx = mid + u * mid, base = 18 + Math.sqrt(1 - u * u) * 3, tall = [12, 15, 18, 15, 12][n], half = [3, 4.4, 5, 4.4, 3][n]
    for (let y = 0; y < tall; y++) for (let x = -half; x <= half; x++) if (Math.abs(x) <= half * (1 - y / tall) + 0.3) dot(cx + x, base - y, ramp(gold, (x < 0 ? 0.72 : 0.42) - Math.abs(u) * 0.2 + (Math.abs(x) > half * (1 - y / tall) - 0.7 ? 0.14 : 0)))
    for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) if (Math.hypot(x, y) < 2.3) dot(cx + x, base - tall - 1 + y, x + y < -1 ? gold[4] : ramp(gold, 0.66 - (x + y) * 0.1))
    if (n % 4) for (let y = -1; y <= 2; y++) for (let x = -1; x <= 1; x++) dot(cx + x, base + 2 + y, red[x < 0 && y < 1 ? 2 : y > 1 ? 0 : 1])
  }
  return { w, h: h + 2, fx: mid, fy: h, at: (x, y) => { const c = art.get(`${x},${y}`); return c ? [...c, 1] : [0, 0, 0, 0] } }
}

// --- the picture ---------------------------------------------------------------------------------------------------------
async function enlarge(s, blur = 0) {
  // Colour goes in multiplied by alpha, so a blurred edge doesn't pick up the empty pixels beside it.
  const w = W * BIG, h = H * BIG
  return Promise.all([0, 1, 2, 3].map(async (k) => {
    const bytes = Buffer.alloc(w * h)
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (Math.floor(y / BIG) * W + Math.floor(x / BIG)) * 4; bytes[y * w + x] = Math.round((k < 3 ? clamp(s[i + k]) : 1) * s[i + 3] * 255) }
    return blur ? sharp(bytes, { raw: { width: w, height: h, channels: 1 } }).blur(blur).extractChannel(0).raw().toBuffer() : bytes
  }))
}

export async function draw(folder) {
  const get = await kit(folder), behind = sheet(), quay = sheet(), near = sheet(), shade = new Float32Array(W * H)
  drawBehind(behind)
  const [floor, stallA, stallB, farStall, lamp, farLamp, barrel, keg, crate, crateB, banner, board, tree] = await Promise.all([
    get('floor-2', 0.5), get('stall-1', 0.5), get('stall-2', 0.46), get('stall-2', 0.27, true), get('lantern', 0.45), get('lantern', 0.25), get('barrel', 0.46), get('barrel', 0.34), get('crate', 0.4), get('crate', 0.34), get('banner', 0.4), get('noticeboard', 0.3), get('tree-1', 0.95)])
  // Far to near. The crown isn't in the middle: the menu has the left.
  const there = [[farLamp, 262, 212], [farStall, 306, 214], [board, 222, 216], [banner, 531, 222], [lamp, 441, 238], [stallB, 545, 246], [stallA, 486, 268], [crateB, 424, 262], [barrel, 396, 272], [keg, 361, 270], [crate, 432, 283]]
  for (const [it, x, y] of there) castShadow(shade, it, x, y)
  drawQuay(quay, floor, shade)
  for (const [it, x, y] of there) {
    stand(quay, it, x, y)
    if (it === barrel) { const gold = crown(); for (let j = 0; j < gold.h; j++) for (let i = 0; i < gold.w; i++) { const [r, g, b, a] = gold.at(i, j); if (a) put(quay, x - gold.fx + i, y - 46 - gold.fy + j, [r, g, b].map((v) => v * 1.06)) } }
  }
  // Leaves over your shoulder. The trunk is out of the picture.
  stand(near, tree, 604, 206, { dim: 0.42 })

  const layers = [await enlarge(behind, 2.1), await enlarge(quay), await enlarge(near, 6)]
  const w = W * BIG, h = H * BIG, out = new Float32Array(w * h * 3)
  for (const layer of layers) for (let i = 0; i < w * h; i++) { const a = layer[3][i] / 255; for (let k = 0; k < 3; k++) out[i * 3 + k] = out[i * 3 + k] * (1 - a) + layer[k][i] / 255 }

  // Each lamp's own flame, so it has something to spill.
  for (const f of FLAMES.slice(0, 2)) for (let y = -30; y <= 30; y++) for (let x = -30; x <= 30; x++) {
    const i = ((f.y * BIG + y) * w + f.x * BIG + x) * 3, a = Math.exp(-Math.hypot(x, y * 0.8) / (f.r / 9)) * 0.9
    for (let k = 0; k < 3; k++) out[i + k] = mix(out[i + k], [1, 0.9, 0.62][k], a)
  }

  // Light spills: the bright parts, blurred wide, laid over.
  const bright = Buffer.alloc(w * h * 3)
  for (let i = 0; i < w * h; i++) { const top = Math.max(out[i * 3], out[i * 3 + 1], out[i * 3 + 2]), keep = smooth(0.72, 1, top); for (let k = 0; k < 3; k++) bright[i * 3 + k] = Math.round(clamp(out[i * 3 + k] * keep) * 255) }
  const raw = { raw: { width: w, height: h, channels: 3 } }
  const [tight, wide] = await Promise.all([9, 42].map((r) => sharp(bright, raw).blur(r).raw().toBuffer()))
  const done = Buffer.alloc(w * h * 3), halo = { x: 396 * BIG, y: 209 * BIG }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 3, edge = 1 - 0.42 * smooth(0.55, 1.15, Math.hypot((x / w - 0.62) / 0.78, (y / h - 0.52) / 0.7)), warm = Math.exp(-Math.hypot(x - halo.x, y - halo.y) / 62) * 0.34
    for (let k = 0; k < 3; k++) {
      const v = out[i + k] * edge, glow = tight[i + k] / 255 * 0.34 + wide[i + k] / 255 * 0.42 + [1, 0.78, 0.36][k] * warm
      done[i + k] = Math.round(clamp(1 - (1 - clamp(v)) * (1 - clamp(glow))) * 255)
    }
  }
  return sharp(done, raw).extract({ left: 1, top: 0, ...FRAME })
}

if (process.argv[1] && await realpath(process.argv[1]) === await realpath(fileURLToPath(import.meta.url))) {
  if (!process.argv[2]) throw new Error('Usage: node scripts/title-picture.mjs <uma-art town kit folder>')
  const to = fileURLToPath(PICTURE)
  await mkdir(dirname(to), { recursive: true })
  const { size } = await (await draw(process.argv[2])).webp({ quality: 82, effort: 6 }).toFile(to)
  console.log(`Drew the title: ${Math.round(size / 1000)} KB.`)
}
