// The Toll Road's country: fields, hedges, a cottage, a fire and the gate, laid out from the domain's own map
// (@quest/domain/battle's TOLL_ROAD). The same pieces make the road you walk and the ground a fight happens on, so a fight on
// the road is in the place you were standing.
import {
  AdditiveBlending, CylinderGeometry, DoubleSide, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, PointLight, Quaternion, Vector3, type Object3D,
} from 'three'
import type { SceneLight } from '@luismlorenzana/uma-stage-dialogue/look'
import { TOLL_ROAD, type Road } from '@quest/domain/battle'
import { TEXELS } from './figures'
import { barrel, box, distance, drawn, EVENING, flat, house, planks, seeded, speckle, type FightSet } from './street'

type G = CanvasRenderingContext2D
const grass = () => drawn(152, 152, (g) => {
  const next = seeded(17)
  g.fillStyle = '#7f9a4c'; g.fillRect(0, 0, 152, 152)
  speckle(g, 152, 152, ['#8fab55', '#718c43', '#99b35c', '#66803c'], 3400, next)
  for (let i = 0; i < 260; i++) { const x = Math.floor(next() * 152), y = Math.floor(next() * 150); g.fillStyle = next() > 0.5 ? '#a9c166' : '#5e7838'; g.fillRect(x, y, 1, 3) }
}, [30, 9])
/** Eight metres of worn road, its edges eaten into by the grass. */
const dirt = (h: number) => drawn(304, h, (g) => {
  const next = seeded(23)
  for (let x = 0; x < 304; x++) {
    // The edge repeats with the texture, so the joins don't show.
    const a = (x / 304) * Math.PI * 2, top = 7 + 4 * Math.sin(a * 3) + 2 * Math.sin(a * 11), low = 7 + 4 * Math.sin(a * 2 + 1) + 2 * Math.sin(a * 9)
    g.fillStyle = '#b08a62'; g.fillRect(x, Math.round(top), 1, Math.round(h - top - low))
  }
  g.globalCompositeOperation = 'source-atop'
  speckle(g, 304, h, ['#a17c56', '#bd9870', '#94704e', '#c7a47c'], h * 26, next)
  for (const y of [h * 0.34, h * 0.64]) { g.fillStyle = 'rgba(95,62,42,.4)'; g.fillRect(0, Math.round(y), 304, 7); g.fillStyle = 'rgba(255,225,180,.16)'; g.fillRect(0, Math.round(y) + 7, 304, 1) }
  for (let i = 0; i < 60; i++) { const x = next() * 300, y = next() * h; g.fillStyle = '#8d8078'; g.fillRect(x, y, 4, 3); g.fillStyle = '#b8aca2'; g.fillRect(x, y, 3, 1) }
}, [1, 1])
const leaves = (w: number, h: number, seed: number, tones: readonly string[], shape: (x: number, y: number) => boolean) => drawn(w, h, (g) => {
  const next = seeded(seed)
  for (let i = 0; i < w * h * 0.16; i++) {
    const x = Math.floor(next() * w), y = Math.floor(next() * h)
    if (!shape(x / w, y / h)) continue
    const lit = 1 - y / h + (0.5 - x / w) * 0.5 + (next() - 0.5) * 0.7
    g.fillStyle = tones[Math.max(0, Math.min(tones.length - 1, Math.floor(lit * tones.length)))]!
    g.fillRect(x, y, 4, 3); g.fillRect(x + 1, y - 1, 2, 5)
  }
})
const GREENS = [['#2f4a2c', '#446434', '#5f8240', '#83a350', '#aac267'], ['#4a3a22', '#7a5426', '#a8732e', '#cf9a3e', '#ecc665'], ['#24413a', '#33594a', '#4a7a58', '#6f9f6a', '#9cc383']] as const

export interface Country extends FightSet {
  fire: { flames: Object3D[]; at: Vector3 } | null
  beam: Object3D | null
  chest: Object3D | null
  pie: Object3D | null
}
export interface CountryOptions {
  from: number; to: number
  /** What sits at x = 0. */
  origin?: number
  night: boolean
  /** Built to fight on: nothing stands in the middle, and the gate goes behind the foes. */
  fight?: boolean
  road: Pick<Road, 'won' | 'opened' | 'pie'>
}

export function buildCountry(o: CountryOptions): Country {
  const root = new Group(), origin = o.origin ?? 0, lamps: Country['lamps'] = [], next = seeded(77)
  const has = (x: number, pad = 5) => x > o.from - pad && x < o.to + pad
  const put = (thing: Object3D, x: number, y: number, z: number) => { thing.position.set(x - origin, y, z); root.add(thing); return thing }
  /** Out of the fighters' way. */
  const clear = (x: number, z: number) => !o.fight || Math.abs(x - origin) > 8.5 || Math.abs(z) > 3.1
  const long = o.to - o.from + 60, mid = (o.from + o.to) / 2

  const meadow = new Mesh(new PlaneGeometry(long, 36), flat(grass()))
  ;(meadow.material as MeshStandardMaterial).map!.repeat.set(long / 4, 9)
  meadow.rotation.x = -Math.PI / 2; meadow.receiveShadow = true
  put(meadow, mid, 0, -4)
  const strip = (x: number, z: number, w: number, d: number) => {
    const map = dirt(Math.round(d * TEXELS)); map.repeat.set(w / 8, 1)
    const m = new Mesh(new PlaneGeometry(w, d), new MeshStandardMaterial({ map, roughness: 1, alphaTest: 0.5 }))
    m.rotation.x = -Math.PI / 2; m.receiveShadow = true
    put(m, x, 0.012, z)
  }
  strip(mid, 0.2, long, 6)
  if (has(44, 4)) { strip(44.5, -5.6, 7.4, 4.2); strip(43.2, -3.4, 1.9, 2.4) }
  if (has(69, 10)) { strip(69.6, -5.6, 18.6, 2.1); strip(61.6, -3.9, 2, 3); strip(77.6, -3.9, 2, 3) }

  // Hedges with gaps where the map lets you through; a fence before the fields.
  const hedge = (a: number, b: number, z: number) => {
    const from = Math.max(a, o.from - 6), to = Math.min(b, o.to + 6)
    if (to - from < 0.4) return
    const tones = GREENS[o.night ? 2 : 0], front = leaves(228, 48, 5, tones, () => true), top = leaves(228, 32, 6, tones.slice(2), () => true), base = tones[1]
    for (const t of [front, top]) { t.wrapS = 1000; t.repeat.set((to - from) / 6, 1) }
    const solid = (map: typeof front) => new MeshStandardMaterial({ map, roughness: 1, color: '#fff', transparent: false })
    for (const m of [front, top]) { const c = m.image as HTMLCanvasElement, g = c.getContext('2d')!; g.globalCompositeOperation = 'destination-over'; g.fillStyle = base; g.fillRect(0, 0, c.width, c.height); m.needsUpdate = true }
    const side = flat(null, base)
    put(box(to - from, 1.25, 0.8, [side, side, solid(top), side, solid(front), side], 0, 0, 0), (from + to) / 2, 0.62, z)
  }
  hedge(33.6, 42.4, -3.35); hedge(44, 60.7, -3.35); hedge(62.5, 76.7, -3.5); hedge(78.5, 100, -3.35)
  hedge(40.8, 48.4, -7.8)
  const wood = flat(planks(44, 32, 32, '#8d6a48'))
  if (o.from < 33) for (let x = Math.max(19, Math.ceil(o.from - 5)); x < Math.min(33, o.to + 5); x += 2) {
    put(box(0.14, 1.05, 0.14, wood, 0, 0, 0), x, 0.52, -3.3)
    for (const y of [0.42, 0.82]) put(box(2, 0.1, 0.07, wood, 0, 0, 0), x + 1, y, -3.3)
  }

  // Trees: a trunk, and leaves on cards one behind another, so they have some depth and throw a real shadow.
  const foliage = [0, 1, 2].map((k) => [0, 1, 2].map((v) => new MeshStandardMaterial({ map: leaves(112, 104, 60 + k * 7 + v, GREENS[k]!, (x, y) => Math.hypot((x - 0.5) * 1.05, (y - 0.5) * 1.1) < 0.46 + 0.05 * Math.sin(x * 19 + v) * Math.sin(y * 17)), alphaTest: 0.5, side: DoubleSide, roughness: 1 })))
  const bark = flat(planks(50, 16, 32, '#5f432f'))
  const tree = (x: number, z: number, size: number, k: number) => {
    const g = new Group()
    g.add(box(0.36 * size, 1.9 * size, 0.36 * size, bark, 0, 0.95 * size, 0))
    for (let i = 0; i < 3; i++) {
      const card = new Mesh(new PlaneGeometry(2.95 * size, 2.74 * size), foliage[k]![i])
      card.position.set((i - 1) * 0.42 * size, (2.55 + (i === 1 ? 0.45 : 0)) * size, (i - 1) * 0.4 * size); card.castShadow = true; card.receiveShadow = true
      g.add(card)
    }
    put(g, x, 0, z)
  }
  for (let x = -12; x < 112; x += 2.7 + next() * 1.6) {
    const z = -9.2 - next() * 5, size = 1.1 + next() * 0.6, k = next() < 0.24 ? 1 : next() < 0.3 ? 2 : 0
    if (has(x, 7) && !(x > 17 && x < 33 && z > -11)) tree(x, z, size, k)
  }
  for (const [x, z, s, k] of [[35.6, -4.9, 1.05, 0], [41.9, -4.7, 0.95, 1], [49.4, -4.8, 1.15, 0], [58.6, -4.9, 1.0, 2], [80.4, -4.7, 1.1, 0]] as const) if (has(x)) tree(x, z, s, k)
  // Low bushes close to the lens, for the focus to soften. Never tall enough to hide anybody.
  const bush = new MeshStandardMaterial({ map: leaves(120, 52, 88, GREENS[o.night ? 2 : 0], (x, y) => Math.hypot((x - 0.5) * 1.02, (y - 0.95) * 0.62) < 0.5), alphaTest: 0.5, side: DoubleSide, roughness: 1 })
  for (const x of [0.5, 10.8, 19, 38.4, 48.6, 60.4, 73, 82]) if (has(x) && (!o.fight || Math.abs(x - origin) > 5)) { const card = new Mesh(new PlaneGeometry(3.4, 1.5), bush); card.castShadow = true; put(card, x, 0.6, 5.4 + (x % 3) * 0.3) }

  // Wheat behind the fence, and tufts and flowers everywhere nobody walks.
  const scatter = (map: ReturnType<typeof drawn>, w: number, h: number, spots: readonly [number, number, number][]) => {
    const real = spots.filter(([x]) => has(x, 7))
    if (!real.length) return
    const mesh = new InstancedMesh(new PlaneGeometry(w, h), new MeshStandardMaterial({ map, alphaTest: 0.5, side: DoubleSide, roughness: 1 }), real.length), m = new Matrix4()
    real.forEach(([x, z, s], i) => mesh.setMatrixAt(i, m.compose(new Vector3(x - origin, (h * s) / 2, z), new Quaternion(), new Vector3(s, s, s))))
    mesh.receiveShadow = true; mesh.frustumCulled = false
    root.add(mesh)
  }
  const blades = (tones: readonly string[], heads?: readonly string[]) => drawn(24, 26, (g: G) => { const r = seeded(heads ? 31 : 32); for (let i = 0; i < 11; i++) { const x = 2 + Math.floor(r() * 20), h = 9 + Math.floor(r() * 15); g.fillStyle = tones[i % tones.length]!; g.fillRect(x, 26 - h, 1, h); if (heads) { g.fillStyle = heads[i % heads.length]!; g.fillRect(x - 1, 26 - h - 1, 3, 4) } } })
  const wheat: [number, number, number][] = []
  for (let x = 18.5; x < 33; x += 0.42) for (let z = -8.6; z < -4; z += 0.75) wheat.push([x + next() * 0.3, z + next() * 0.4, 1.5 + next() * 0.4])
  scatter(blades(['#b98f3c', '#d9b356', '#a37b30'], ['#f0cf72', '#e4b952']), 0.63, 0.68, wheat)
  const wild = (n: number, at: () => [number, number]): [number, number, number][] => Array.from({ length: n }, () => { const [x, z] = at(); return [x, z, 0.55 + next() * 0.5] })
  scatter(blades(['#6f8c40', '#8fae52', '#567034']), 0.63, 0.68, wild(260, () => [next() * 100, next() < 0.55 ? -3 + next() * 0.5 - 0.35 : 3.35 + next() * 4]))
  scatter(blades(['#5f7c3a', '#7c9a48'], ['#e8566a', '#f4d35e', '#ffffff', '#c58be0']), 0.55, 0.6, wild(120, () => [next() * 100, next() < 0.6 ? -2.95 - next() * 0.3 : 3.4 + next() * 3]))

  // What's in the way, just where the map says it is.
  const straw = drawn(48, 48, (g) => { const r = seeded(3); g.fillStyle = '#d2a94e'; g.fillRect(0, 0, 48, 48); for (let i = 0; i < 420; i++) { g.fillStyle = ['#e8c670', '#b98f3c', '#f2d88c', '#a37b30'][Math.floor(r() * 4)]!; g.fillRect(r() * 48, r() * 48, 4, 1) } })
  const bale = (x: number, y: number, z: number) => { const m = new Mesh(new CylinderGeometry(0.72, 0.72, 1.15, 14), flat(straw)); m.rotation.z = Math.PI / 2; m.rotation.y = 0.25; m.castShadow = m.receiveShadow = true; put(m, x, y, z) }
  if (has(21.5) && clear(21.5, 2.1)) {
    const cart = new Group(), wheel = (x: number) => { const w = new Mesh(new CylinderGeometry(0.55, 0.55, 0.12, 16), wood); w.rotation.x = Math.PI / 2; w.position.set(x, 0.55, 0.78); w.castShadow = true; return w }
    cart.add(box(2.8, 0.16, 1.4, wood, 0, 0.8, 0), box(2.8, 0.45, 0.08, wood, 0, 1.05, 0.68), wheel(-0.8), wheel(0.8), box(2.5, 0.8, 1.15, flat(straw), 0, 1.35, -0.05))
    put(cart, 21.5, 0, 2.1)
  }
  if (has(25) && clear(25, -2)) { bale(24.5, 0.72, -2.0); bale(25.7, 0.72, -2.0); bale(25.1, 2.0, -2.0) }
  if (has(34) && clear(34, 1.9)) { put(barrel(0, 0), 33.7, 0.48, 1.8); put(barrel(0, 0, 0.75), 34.4, 0.38, 2.2) }
  if (has(66) && clear(66, 2.4)) { put(box(1, 0.9, 1, wood, 0, 0, 0), 65.5, 0.45, 2.4); put(box(0.8, 0.7, 0.8, wood, 0, 0, 0), 66.6, 0.35, 2.5); put(barrel(0, 0), 65.6, 1.35, 2.4) }
  if (has(7)) {
    const sign = new Group()
    sign.add(box(0.14, 2, 0.14, wood, 0, 1, 0), box(1.7, 0.62, 0.1, flat(drawn(64, 24, (g) => { g.fillStyle = '#d7b27a'; g.fillRect(0, 0, 64, 24); g.strokeStyle = '#5b3a22'; g.strokeRect(0.5, 0.5, 63, 23); g.fillStyle = '#4a2a1a'; g.font = 'bold 9px monospace'; g.fillText('TOLL ROAD', 6, 11); g.font = '7px monospace'; g.fillText('sorry about it', 5, 20) })), 0.15, 1.65, 0.08))
    put(sign, 7.4, 0, -2.75)
  }

  let pie: Object3D | null = null
  if (has(15.4, 4)) {
    const cottage = house({ x: 0, z: 0, w: 4.6, h: 4.3, depth: 3.6, wall: '#ecd8bc', beam: '#5b3326', door: 3.75, seed: 33, shutters: '#4f7f8f', roof: '#a4623c' })
    put(cottage, 15.0, 0, -4.1)
    put(box(1.1, 0.08, 0.42, wood, 0, 0, 0), 15.2, 0.98, -3.85)
    if (o.road.pie === 'there') {
      const g = new Group(), crust = new MeshStandardMaterial({ color: '#dca04a', roughness: 0.8 })
      const dish = new Mesh(new CylinderGeometry(0.27, 0.2, 0.13, 16), new MeshStandardMaterial({ color: '#8fb0c4', roughness: 0.6 })), top = new Mesh(new CylinderGeometry(0.23, 0.26, 0.1, 16), crust)
      top.position.y = 0.09; dish.castShadow = true; g.add(dish, top)
      for (const a of [0, 1]) { const strip2 = new Mesh(new CylinderGeometry(0.03, 0.03, 0.44, 5), new MeshStandardMaterial({ color: '#a8682a' })); strip2.rotation.z = Math.PI / 2; strip2.rotation.y = a * 1.57; strip2.position.y = 0.15; g.add(strip2) }
      pie = put(g, 15.2, 1.1, -3.82)
    }
  }

  let chest: Object3D | null = null
  if (has(46.4) && !o.fight) {
    const g = new Group(), gold = new MeshStandardMaterial({ color: '#e0b049', roughness: 0.4, metalness: 0.3, emissive: '#6a430a', emissiveIntensity: 0.4 }), lid = new Group()
    g.add(box(0.95, 0.45, 0.6, flat(planks(61, 32, 16, '#7a3f2c')), 0, 0.23, 0), box(0.12, 0.47, 0.63, gold, 0, 0.235, 0.01))
    lid.add(box(0.97, 0.22, 0.62, flat(planks(62, 32, 16, '#8a4a33')), 0, 0.11, 0.31), box(0.14, 0.24, 0.65, gold, 0, 0.11, 0.31)); lid.position.set(0, 0.45, -0.31); lid.name = 'lid'
    lid.rotation.x = o.road.opened.includes('chest') ? -1.9 : 0
    g.add(lid)
    chest = put(g, TOLL_ROAD.spots.chest.x, 0, TOLL_ROAD.spots.chest.z - 0.6)
  }

  let fire: Country['fire'] = null
  if (has(55) && !o.fight) {
    const flames: Object3D[] = [], bark2 = flat(planks(71, 16, 32, '#4a3022'))
    for (let i = 0; i < 4; i++) { const log = box(0.9, 0.15, 0.17, bark2, 0, 0, 0); log.rotation.y = i * 0.8; put(log, 55, 0.1 + i * 0.045, -0.9) }
    const map = drawn(22, 34, (g) => { for (const [c, w, y] of [['#ff6a2a', 20, 8], ['#ffa63c', 14, 14], ['#ffe58a', 8, 21]] as const) { g.fillStyle = c; for (let k = y; k < 34; k++) { const span = Math.round(w * Math.sin(((k - y) / (34 - y)) * 2.4 + 0.35)); g.fillRect(11 - span / 2, k, span, 1) } } })
    for (let i = 0; i < 3; i++) { const f = new Mesh(new PlaneGeometry(0.8 - i * 0.14, 1.15 - i * 0.18), new MeshBasicMaterial({ map, transparent: true, alphaTest: 0.2, side: DoubleSide, blending: i ? AdditiveBlending : 1, depthWrite: !i })); f.rotation.y = (i - 1) * 0.7; put(f, 55 + (i - 1) * 0.12, 0.62, -0.9 + i * 0.03); flames.push(f) }
    for (const [x, z, turn] of [[53.3, -1.7, 0.5], [56.7, -1.7, -0.5], [55, -2.6, 0]] as const) { const log = new Mesh(new CylinderGeometry(0.22, 0.22, 1.5, 9), bark2); log.rotation.set(0, turn, Math.PI / 2); log.castShadow = true; put(log, x, 0.22, z) }
    const light = new PointLight('#ff9a4a', 26, 13, 1.7); put(light, 55, 1.1, -0.5); lamps.push({ light, steady: o.night ? 30 : 9 })
    fire = { flames, at: new Vector3(55 - origin, 0.7, -0.9) }
  }

  // A fight at night has a lantern somebody had the sense to hang.
  if (o.fight && o.night) for (const x of [-3, 3.6]) { const light = new PointLight('#ffb468', 15, 13, 1.5); put(light, origin + x, 4.1, 2.6); lamps.push({ light, steady: 15 }) }

  let beam: Object3D | null = null
  const gateX = o.fight ? origin - 7.4 : TOLL_ROAD.fights.gate.bars
  if (has(TOLL_ROAD.fights.gate.x)) {
    const post = (z: number) => {
      put(box(0.36, 2.3, 0.36, wood, 0, 0, 0), gateX, 1.15, z)
      put(box(0.5, 0.14, 0.5, wood, 0, 0, 0), gateX, 2.36, z)
      if (!o.night) return
      const flame = new Mesh(new PlaneGeometry(0.36, 0.55), new MeshBasicMaterial({ color: '#ffb04a', transparent: true, map: drawn(10, 16, (g) => { for (const [c, w, y] of [['#ff7a2a', 10, 2], ['#ffe08a', 6, 7]] as const) { g.fillStyle = c; for (let k = y; k < 16; k++) { const span = Math.round(w * Math.sin(((k - y) / (16 - y)) * 2.4 + 0.4)); g.fillRect(5 - span / 2, k, span, 1) } } }), alphaTest: 0.2 }))
      put(flame, gateX, 2.7, z)
      const light = new PointLight('#ff9a4a', 16, 10, 1.7); put(light, gateX + (o.fight ? 0.5 : -0.4), 2.7, z + 0.2); lamps.push({ light, steady: 16 })
    }
    post(-3.2); post(3.25)
    const pivot = new Group()
    pivot.add(box(0.2, 0.24, 6.6, flat(drawn(16, 64, (g) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#efe2c4' : '#b8323e'; g.fillRect(0, i * 8, 16, 8) } })), 0, 0, 3.2))
    beam = put(pivot, gateX, 1.25, -3.1)
    if (o.road.won.includes('gate')) beam.rotation.x = -1.15
    const pole = box(0.1, 4.2, 0.1, wood, 0, 0, 0); put(pole, gateX - 0.9, 2.1, -3.4)
    const flag = new Mesh(new PlaneGeometry(1.3, 1.7), new MeshStandardMaterial({ side: DoubleSide, roughness: 1, alphaTest: 0.5, map: drawn(48, 62, (g) => { g.fillStyle = '#4f7a42'; g.fillRect(0, 0, 48, 52); for (let i = 0; i < 48; i++) g.fillRect(i, 52, 1, 9 - Math.abs((i % 16) - 8)); g.fillStyle = '#e8dcc0'; g.fillRect(14, 14, 20, 4); g.fillRect(12, 18, 24, 12); g.fillRect(16, 30, 16, 5); g.fillStyle = '#2f4a2c'; g.fillRect(17, 21, 5, 5); g.fillRect(27, 21, 5, 5); g.fillStyle = '#fff'; g.fillRect(15, 33, 4, 8); g.fillRect(29, 33, 4, 8) }) }))
    flag.castShadow = true; flag.userData['sway'] = 3; put(flag, gateX - 0.2, 3.2, -3.35)
    // A table, a game of cards nobody's winning, and the toll box.
    put(box(1.3, 0.08, 0.8, wood, 0, 0, 0), gateX + 1.5, 0.78, -2.6); put(box(0.12, 0.76, 0.12, wood, 0, 0, 0), gateX + 1.5, 0.38, -2.6)
    put(box(0.4, 0.26, 0.28, new MeshStandardMaterial({ color: '#d8a93a', roughness: 0.5 }), 0, 0, 0), gateX + 1.8, 0.95, -2.65)
  }

  // The hills go with you; the castle waits near the gate.
  for (let x = -20; x < 130; x += 25) if (has(x, 34)) put(distance(x === 80 || !!o.fight, o.night ? '#4a4684' : '#ffffff'), x - 8.4, 0, 0)
  const flags = root.children.filter((c) => 'sway' in c.userData)
  return { root, light: o.night ? NIGHT : AFTERNOON, lamps, flags, sign: null, fire, beam, chest, pie }
}

const AFTERNOON: SceneLight = {
  ...EVENING,
  key: { ...EVENING.key, colour: '#ffdfae', intensity: 4.3, box: 20 },
  hemi: { sky: '#aab8ee', ground: '#6f7a48', intensity: 1.25 },
  fog: { colour: '#f3d3a8', density: 0.0045 },
  sky: ['#6e9ad8', '#a9c2e4', '#f3d9b4', '#ffe9c0'],
}
const NIGHT: SceneLight = {
  key: { colour: '#b4c2ff', intensity: 3.1, from: [-10, 15, 13], to: [0, 0, 0], box: 20 },
  hemi: { sky: '#7c88d8', ground: '#4a4058', intensity: 2.1 },
  fog: { colour: '#2e2c58', density: 0.007 },
  sky: ['#141a40', '#2a2d62', '#5d4680', '#a8637a'],
  exposure: 1.2,
  post: { focus: 20, aperture: 0.0011, maxblur: 0.0055, bloomStrength: 0.42, bloomThreshold: 0.82, vignette: 0.42, saturation: 1.12, contrast: 1.14, split: 0.16, aberration: 0.0016 },
  rim: { strength: 0.9, dir: [-0.7, 0.7], colour: '#a9baff' },
}
