// Her own street: the set of the first fight, on uma-stage's look path. Built in code at the figures' pixel scale until the
// kingdoms' kits land: a pub with its door off, houses, a lane out to the hills and the castle nobody's taken back yet.
import {
  BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, Color, CylinderGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, NearestFilter, PlaneGeometry, PointLight,
  RepeatWrapping, SRGBColorSpace, type Material, type Object3D, type Texture,
} from 'three'
import { batchStatic, type SceneLight } from '@luismlorenzana/uma-stage/look'

/** Texels a metre, for everything built here. */
const TEXELS = 38

type G = CanvasRenderingContext2D
export const seeded = (seed: number) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }

/** A hard-edged texture, drawn a texel at a time. */
export function drawn(w: number, h: number, draw: (g: G) => void, repeat?: readonly [number, number]): CanvasTexture {
  const c = document.createElement('canvas')
  c.width = w; c.height = h
  draw(c.getContext('2d')!)
  const t = new CanvasTexture(c)
  t.colorSpace = SRGBColorSpace
  t.magFilter = NearestFilter
  if (repeat) { t.wrapS = t.wrapT = RepeatWrapping; t.repeat.set(...repeat) }
  return t
}
export const flat = (map: Texture | null, colour = '#ffffff', more: ConstructorParameters<typeof MeshStandardMaterial>[0] = {}) => new MeshStandardMaterial({ map, color: colour, roughness: 0.95, ...more })
export const box = (w: number, h: number, d: number, material: Material | Material[], x: number, y: number, z: number): Mesh => {
  const m = new Mesh(new BoxGeometry(w, h, d), material)
  m.position.set(x, y, z); m.castShadow = m.receiveShadow = true
  return m
}
export const speckle = (g: G, w: number, h: number, colours: readonly string[], n: number, next: () => number) => { for (let i = 0; i < n; i++) { g.fillStyle = colours[Math.floor(next() * colours.length)]!; g.fillRect(Math.floor(next() * w), Math.floor(next() * h), next() > 0.6 ? 2 : 1, 1) } }

export const planks = (seed: number, w = 32, h = 32, base = '#8a5c37'): CanvasTexture => drawn(w, h, (g) => {
  const next = seeded(seed)
  g.fillStyle = base; g.fillRect(0, 0, w, h)
  for (let x = 0; x < w; x += 8) { g.fillStyle = `rgba(30,12,8,${0.1 + next() * 0.2})`; g.fillRect(x, 0, 8, h); g.fillStyle = 'rgba(25,10,8,.65)'; g.fillRect(x, 0, 1, h); g.fillStyle = 'rgba(255,215,160,.22)'; g.fillRect(x + 1, 0, 1, h) }
  for (let i = 0; i < w * h * 0.02; i++) { g.fillStyle = 'rgba(40,18,10,.35)'; g.fillRect(Math.floor(next() * w), Math.floor(next() * h), 1, 3 + next() * 5) }
}, [1, 1])

export function cobbles(): CanvasTexture {
  const n = 152
  return drawn(n, n, (g) => {
    const next = seeded(41), tones = ['#9a8478', '#a68e7e', '#8d7a72', '#b09a86', '#82706c', '#a0897c']
    g.fillStyle = '#5e4d4c'; g.fillRect(0, 0, n, n)
    for (let row = 0; row < n / 8; row++) for (let x = -(row % 2) * 6; x < n;) {
      const w = 8 + Math.floor(next() * 6)
      g.fillStyle = tones[Math.floor(next() * tones.length)]!; g.fillRect(x + 1, row * 8 + 1, w - 2, 6); g.fillRect(x + 2, row * 8, w - 4, 8)
      g.fillStyle = 'rgba(255,235,205,.28)'; g.fillRect(x + 2, row * 8 + 1, w - 4, 1)
      g.fillStyle = 'rgba(40,20,35,.25)'; g.fillRect(x + 2, row * 8 + 6, w - 4, 1)
      x += w
    }
    speckle(g, n, n, ['rgba(70,90,50,.5)', 'rgba(60,40,40,.35)', 'rgba(255,240,210,.18)'], 420, next)
  }, [10, 7])
}
export const tiles = (tone: string): CanvasTexture => drawn(48, 48, (g) => {
  const next = seeded(9)
  g.fillStyle = tone; g.fillRect(0, 0, 48, 48)
  for (let y = 0; y < 48; y += 8) for (let x = (y / 8) % 2 ? -4 : 0; x < 48; x += 8) {
    g.fillStyle = `rgba(${next() > 0.5 ? '255,220,180' : '40,10,20'},${next() * 0.2})`; g.fillRect(x, y, 8, 8)
    g.fillStyle = 'rgba(35,10,15,.6)'; g.fillRect(x, y + 7, 8, 1); g.fillRect(x, y + 1, 1, 6)
    g.fillStyle = 'rgba(255,225,190,.3)'; g.fillRect(x + 1, y, 6, 1)
  }
}, [1, 1])

interface Front { w: number; h: number; wall: string; beam: string; door?: number; open?: boolean; sign?: string; seed: number; shutters: string }
/** A house front, painted whole: beams, plaster, windows with somebody home, and a door or the hole where one was. */
function front(o: Front): { map: CanvasTexture; glow: CanvasTexture } {
  const W = Math.round(o.w * TEXELS), H = Math.round(o.h * TEXELS), next = seeded(o.seed), storey = Math.round(H / 2)
  const windows: [number, number][] = []
  for (let s = 0; s < 2; s++) for (let i = 0, n = Math.max(2, Math.round(o.w / 1.9)); i < n; i++) {
    const x = Math.round(((i + 0.5) / n) * W) - 14, y = s ? storey + 26 : 28
    if (s && o.door !== undefined && Math.abs(x + 14 - o.door * TEXELS) < 46) continue
    windows.push([x, y])
  }
  const map = drawn(W, H, (g) => {
    g.fillStyle = o.wall; g.fillRect(0, 0, W, H)
    speckle(g, W, H, ['rgba(120,80,60,.22)', 'rgba(255,245,220,.35)', 'rgba(90,60,70,.16)'], W * H * 0.03, next)
    // Stone at the foot, then the beams.
    for (let y = H - 22; y < H; y += 7) for (let x = (y % 2) * -5; x < W; x += 13) { g.fillStyle = ['#8b7a76', '#9c8a80', '#7b6b6c'][Math.floor(next() * 3)]!; g.fillRect(x, y, 12, 6); g.fillStyle = 'rgba(255,235,210,.25)'; g.fillRect(x, y, 12, 1) }
    const beam = (x: number, y: number, w: number, h: number) => { g.fillStyle = o.beam; g.fillRect(x, y, w, h); g.fillStyle = 'rgba(255,210,160,.22)'; g.fillRect(x, y, w, 1); g.fillStyle = 'rgba(20,5,10,.4)'; g.fillRect(x, y + h - 1, w, 1) }
    beam(0, 0, W, 6); beam(0, storey - 4, W, 8); beam(0, H - 26, W, 5)
    for (let x = 0; x <= W - 6; x += Math.round((W - 6) / Math.max(2, Math.round(o.w / 1.5)))) beam(x, 0, 6, H - 22)
    g.strokeStyle = o.beam; g.lineWidth = 5; g.beginPath(); g.moveTo(4, storey - 4); g.lineTo(34, 8); g.moveTo(W - 4, storey - 4); g.lineTo(W - 34, 8); g.stroke()
    for (const [x, y] of windows) {
      g.fillStyle = o.beam; g.fillRect(x - 3, y - 3, 34, 38)
      g.fillStyle = '#ffce7a'; g.fillRect(x, y, 28, 32); g.fillStyle = '#ffe9b0'; g.fillRect(x + 3, y + 3, 9, 11)
      g.fillStyle = o.beam; g.fillRect(x + 13, y, 2, 32); g.fillRect(x, y + 15, 28, 2)
      g.fillStyle = o.shutters; g.fillRect(x - 13, y - 2, 10, 36); g.fillRect(x + 31, y - 2, 10, 36)
      g.fillStyle = 'rgba(20,5,20,.35)'; for (let i = 0; i < 36; i += 4) { g.fillRect(x - 13, y - 2 + i, 10, 1); g.fillRect(x + 31, y - 2 + i, 10, 1) }
      g.fillStyle = '#5a3a2a'; g.fillRect(x - 4, y + 34, 36, 6)
      for (let i = 0; i < 26; i++) { g.fillStyle = ['#d8425a', '#f0a53a', '#4f8a48', '#3e7440', '#f3e2c8'][Math.floor(next() * 5)]!; g.fillRect(x - 3 + Math.floor(next() * 33), y + 29 + Math.floor(next() * 7), 2, 2) }
    }
    if (o.door !== undefined) {
      const x = Math.round(o.door * TEXELS) - 23, h = 84
      beam(x - 6, H - h - 6, 58, 6); beam(x - 6, H - h, 6, h); beam(x + 46, H - h, 6, h)
      if (o.open) {
        const g2 = g.createLinearGradient(0, H - h, 0, H); g2.addColorStop(0, '#3a1c1c'); g2.addColorStop(1, '#b8683a')
        g.fillStyle = g2; g.fillRect(x, H - h, 46, h)
        g.fillStyle = '#231016'; g.fillRect(x + 6, H - 34, 18, 34); g.fillRect(x + 27, H - 26, 14, 26)
        // Two hinges, still surprised.
        g.fillStyle = '#d8dfe8'; g.fillRect(x, H - h + 12, 8, 3); g.fillRect(x, H - 24, 7, 3)
      } else { g.fillStyle = '#6d3f2a'; g.fillRect(x, H - h, 46, h); g.fillStyle = 'rgba(20,5,10,.5)'; for (let i = 0; i < 46; i += 9) g.fillRect(x + i, H - h, 1, h); g.fillStyle = '#e0b355'; g.fillRect(x + 36, H - 42, 4, 4) }
    }
  })
  const glow = drawn(W, H, (g) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H)
    for (const [x, y] of windows) { g.fillStyle = '#c8873a'; g.fillRect(x, y, 13, 15); g.fillRect(x + 15, y, 13, 15); g.fillRect(x, y + 17, 13, 15); g.fillRect(x + 15, y + 17, 13, 15) }
    if (o.open && o.door !== undefined) { const x = Math.round(o.door * TEXELS) - 23; const l = g.createLinearGradient(0, H - 84, 0, H); l.addColorStop(0, '#1a0a06'); l.addColorStop(1, '#a8602c'); g.fillStyle = l; g.fillRect(x, H - 84, 46, 84); g.fillStyle = '#0a0304'; g.fillRect(x + 6, H - 34, 18, 34); g.fillRect(x + 27, H - 26, 14, 26) }
  })
  return { map, glow }
}

/** A whole house on its spot, its front facing the street. */
export function house(o: Front & { x: number; z: number; depth?: number; roof: string; turn?: number }): Group {
  const g = new Group(), depth = o.depth ?? 5, { map, glow } = front(o)
  const face = flat(map, '#fff', { emissive: new Color('#ffffff'), emissiveMap: glow, emissiveIntensity: 0.4 }), side = flat(null, o.wall)
  g.add(box(o.w, o.h, depth, [side, side, side, side, face, side], 0, o.h / 2, -depth / 2))
  // Beams that stand out from the wall, so the sun catches them.
  const wood = flat(null, o.beam)
  g.add(box(o.w + 0.16, 0.2, 0.16, wood, 0, o.h / 2, 0.05), box(o.w + 0.3, 0.16, 0.5, wood, 0, o.h, 0.18))
  for (const s of [-1, 1]) g.add(box(0.2, o.h, 0.14, wood, s * (o.w / 2 - 0.02), o.h / 2, 0.05))
  const rise = 2.1, slope = Math.hypot(rise, depth / 2 + 0.5), cover = tiles(o.roof)
  cover.repeat.set(o.w / 1.26, slope / 1.26)
  for (const s of [-1, 1]) {
    const r = box(o.w + 0.7, 0.14, slope, flat(cover), 0, o.h + rise / 2 - 0.02, -depth / 2 + s * (depth / 4 + 0.25))
    r.rotation.x = s * Math.atan2(rise, depth / 2 + 0.5)
    g.add(r)
  }
  const chimney = box(0.6, 1.5, 0.6, flat(null, '#8f6a62'), o.w * 0.28, o.h + rise * 0.9, -depth * 0.42)
  g.add(chimney)
  g.position.set(o.x, 0, o.z); g.rotation.y = o.turn ?? 0
  return g
}

export function barrel(x: number, z: number, h = 0.95): Mesh {
  const staves = drawn(48, 32, (g) => { for (let i = 0; i < 48; i += 6) { g.fillStyle = i % 12 ? '#8f6038' : '#7d5230'; g.fillRect(i, 0, 6, 32); g.fillStyle = 'rgba(25,8,5,.5)'; g.fillRect(i, 0, 1, 32) } g.fillStyle = '#4d4a50'; g.fillRect(0, 5, 48, 3); g.fillRect(0, 24, 48, 3); g.fillStyle = '#8d8a94'; g.fillRect(0, 5, 48, 1); g.fillRect(0, 24, 48, 1) })
  staves.name = 'staves'
  const m = new Mesh(new CylinderGeometry(0.34, 0.34, h, 12), [flat(staves), flat(null, '#9a6b40'), flat(null, '#6b4526')])
  m.position.set(x, h / 2, z); m.castShadow = m.receiveShadow = true
  return m
}
export function lamp(x: number, z: number, lights: PointLight[] | null): Group {
  const g = new Group(), iron = flat(null, '#2f2a35', { roughness: 0.6 })
  g.add(box(0.12, 2.9, 0.12, iron, 0, 1.45, 0), box(0.34, 0.1, 0.34, iron, 0, 0.05, 0), box(0.36, 0.08, 0.36, iron, 0, 3.32, 0))
  const glass = new Mesh(new BoxGeometry(0.24, 0.36, 0.24), new MeshBasicMaterial({ color: '#ffd98a' }))
  glass.position.y = 3.1; g.add(glass)
  if (lights) { const l = new PointLight('#ffb35c', 1.6, 7, 1.6); l.position.y = 3.1; g.add(l); lights.push(l) }
  g.position.set(x, 0, z)
  return g
}
/** Strings of flags, each turning on its own. One mesh a colour, however many strings there are. */
export function bunting(...strings: readonly (readonly [from: readonly [number, number, number], to: readonly [number, number, number]])[]): Group {
  const g = new Group(), n = 13, flags = strings.flatMap(([from, to]) => Array.from({ length: n }, (_, i) => { const t = i / (n - 1); return { x: from[0] + (to[0] - from[0]) * t, y: from[1] + (to[1] - from[1]) * t - Math.sin(t * Math.PI) * 0.75, z: from[2] + (to[2] - from[2]) * t, i } }))
  const all = ['#c23a46', '#e8b545', '#3f6fb0', '#4b8f58', '#efe2c4'].map((colour, c) => {
    const mine = flags.filter((f) => f.i % 5 === c), shape = new BufferGeometry(), at = new BufferAttribute(new Float32Array(mine.length * 9), 3), facing = new BufferAttribute(new Float32Array(mine.length * 9), 3)
    for (let k = 0; k < mine.length * 3; k++) facing.setXYZ(k, 0, 0, 1)
    shape.setAttribute('position', at); shape.setAttribute('normal', facing)
    const mesh = new Mesh(shape, flat(null, colour, { side: DoubleSide, roughness: 1 }))
    mesh.frustumCulled = false
    g.add(mesh)
    return { mine, at }
  })
  g.userData['sways'] = (t: number) => {
    for (const { mine, at } of all) {
      mine.forEach(({ x, y, z, i }, k) => { const turn = 0.35 * Math.sin(t * 1.7 + i * 0.8), c = Math.cos(turn) * 0.17, s = Math.sin(turn) * 0.17; at.setXYZ(k * 3, x - c, y + 0.2, z + s); at.setXYZ(k * 3 + 1, x, y - 0.2, z); at.setXYZ(k * 3 + 2, x + c, y + 0.2, z - s) })
      at.needsUpdate = true
    }
  }
  ;(g.userData['sways'] as (t: number) => void)(0)
  return g
}

/** Far away: hills, and a castle with somebody else's banner on it. */
export function distance(castle = true, tint = '#ffffff'): Group {
  const g = new Group()
  const card = (map: CanvasTexture, w: number, h: number, x: number, y: number, z: number) => { const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ map, color: tint, transparent: true, alphaTest: 0.4, fog: false })); m.position.set(x, y, z); g.add(m) }
  card(drawn(420, 150, (c) => {
    c.fillStyle = '#b98a96'; c.beginPath(); c.moveTo(0, 150); for (let x = 0; x <= 420; x += 6) c.lineTo(x, 96 - 30 * Math.sin(x / 74) - 12 * Math.sin(x / 23)); c.lineTo(420, 150); c.fill()
    const t = '#8d6a82', at = 232
    if (castle) {
    c.fillStyle = t; c.fillRect(at, 38, 62, 40); for (const [x, w, y] of [[-8, 14, 22], [16, 12, 12], [40, 16, 20], [58, 12, 30]] as const) { c.fillRect(at + x, y, w, 60); for (let i = 0; i < w; i += 4) c.fillRect(at + x + i, y - 3, 2, 3) }
    c.fillStyle = '#ffd9a0'; for (const [x, y] of [[20, 26], [44, 34], [8, 52], [32, 56], [2, 34]] as const) c.fillRect(at + x, y, 2, 4)
    c.fillStyle = '#5c3b52'; c.fillRect(at + 21, 0, 1, 12); c.fillStyle = '#4f7a42'; c.fillRect(at + 22, 1, 11, 6)
    }
    c.fillStyle = '#9a6b80'; c.beginPath(); c.moveTo(0, 150); for (let x = 0; x <= 420; x += 6) c.lineTo(x, 118 - 16 * Math.sin(x / 48 + 2) - 7 * Math.sin(x / 15)); c.lineTo(420, 150); c.fill()
  }), 26.6, 9.5, 8.4, 0.5, -48)
  card(drawn(300, 60, (c) => { const next = seeded(5); for (let i = 0; i < 9; i++) { const x = next() * 260, y = 10 + next() * 36; c.fillStyle = i % 2 ? '#ffd3b4' : '#f7b9a4'; for (let k = 0; k < 6; k++) c.fillRect(Math.round(x + k * 6 - 8), Math.round(y - (k % 3) * 3), 18, 5) } }), 60, 12, 8, 4.4, -60)
  return g
}

/** One material for everything that looks the same. A barrel's staves are the same staves on every barrel. */
const sameAs = (m: MeshStandardMaterial): string => [m.color.getHex(), m.roughness, m.metalness, m.emissive.getHex(), m.emissiveIntensity, m.alphaTest, m.side, m.map?.name || m.map?.uuid, m.emissiveMap?.uuid].join('|')
/** Everything that never moves, drawn a material at a time instead of a barrel at a time: a phone has a budget for how many things it
 * draws. `moving` is what's left as it is. */
export function settles(root: Group, moving: readonly Object3D[]): void {
  for (const o of moving) o.userData['batch'] = false
  const kept = new Map<string, MeshStandardMaterial>(), still: Mesh[] = [], moves = (o: Object3D | null): boolean => !!o && (o.userData['batch'] === false || moves(o.parent))
  root.traverse((o) => { if ((o as Mesh).isMesh && !moves(o)) still.push(o as Mesh) })
  const one = (m: Material): Material => {
    if (!(m instanceof MeshStandardMaterial)) return m
    const key = sameAs(m), had = kept.get(key)
    if (!had) kept.set(key, m)
    else if (had !== m) { if (m.map !== had.map) m.map?.dispose(); m.dispose() }
    return had ?? m
  }
  for (const mesh of still) {
    if (!Array.isArray(mesh.material)) { mesh.material = one(mesh.material); mesh.userData['static'] = true; continue }
    // A box or a barrel with a material a side becomes a mesh a material.
    const whole = mesh.geometry.toNonIndexed(), sides = mesh.material
    for (const { start, count, materialIndex = 0 } of mesh.geometry.groups) {
      const part = new BufferGeometry()
      for (const name of ['position', 'normal', 'uv']) { const from = whole.getAttribute(name); part.setAttribute(name, new BufferAttribute((from.array as Float32Array).slice(start * from.itemSize, (start + count) * from.itemSize), from.itemSize)) }
      const side = new Mesh(part, one(sides[materialIndex]!))
      side.position.copy(mesh.position); side.quaternion.copy(mesh.quaternion); side.scale.copy(mesh.scale)
      side.castShadow = mesh.castShadow; side.receiveShadow = mesh.receiveShadow; side.userData['static'] = true
      mesh.parent!.add(side)
    }
    mesh.removeFromParent(); mesh.geometry.dispose(); whole.dispose()
  }
  batchStatic(root)
}

/** One thing made of several, drawn a material at a time. It moves as one from here on. */
export function whole<T extends Object3D>(thing: T): T { thing.traverse((o) => { if ((o as Mesh).isMesh) o.userData['static'] = true }); batchStatic(thing); return thing }

/** A place to fight in: what's there, and what in it moves. A flag either turns, or `sways` by itself. */
export interface FightSet { root: Group; light: SceneLight; /** Each lamp and how bright it is before it flickers. */ lamps: { light: PointLight; steady: number }[]; flags: Object3D[]; sign: Object3D | null }
/** Where the pub's trough stands. */
export const TROUGH_AT = [-6.0, 0.3, -2.35] as const

export function buildStreet(): FightSet {
  const root = new Group(), lights: PointLight[] = []
  const ground = new Mesh(new PlaneGeometry(40, 28), flat(cobbles()))
  ground.rotation.x = -Math.PI / 2; ground.position.set(0, 0, -2); ground.receiveShadow = true
  root.add(ground)
  root.add(
    house({ x: -5.1, z: -4.3, w: 6.2, h: 5.6, wall: '#ecd9b8', beam: '#5b3326', door: 4.55, open: true, seed: 3, shutters: '#a83c40', roof: '#a3453c' }),
    house({ x: 1.0, z: -5.4, w: 4.6, h: 5.1, wall: '#e6cfc0', beam: '#4c3038', door: 1.2, seed: 8, shutters: '#3f6f8f', roof: '#7a4b62' }),
    house({ x: 9.1, z: -3.9, w: 5.4, h: 5.4, wall: '#dfd0a8', beam: '#54352a', door: 3.9, seed: 14, shutters: '#4f7f55', roof: '#94503f' }),
    house({ x: -11.7, z: -3.1, w: 5.4, h: 6.2, wall: '#dcc3b4', beam: '#4a2c30', seed: 21, shutters: '#7a5a93', roof: '#8c3f45' }),
  )
  // The kerb in front of the houses, and what people have left on it.
  root.add(box(40, 0.16, 1.5, flat(planks(2, 48, 32, '#a08c80')), 0, 0.08, -3.75))
  root.add(barrel(-7.4, -3.1), barrel(-6.7, -3.4, 0.8), barrel(2.9, -4.4), barrel(6.5, -3.0), barrel(7.2, -2.7, 0.75))
  const crate = flat(planks(6, 32, 32, '#a67445'))
  root.add(box(0.8, 0.7, 0.7, crate, 3.6, 0.35, -4.1), box(0.6, 0.55, 0.6, crate, 3.45, 0.97, -4.15), box(0.85, 0.7, 0.7, crate, -9.2, 0.35, -2.3))
  // Three stools and a table, abandoned in a hurry.
  const stool = flat(planks(12, 24, 24, '#7d5030'))
  for (const [x, z, turn] of [[-1.9, -2.7, 0], [-1.1, -3.0, 0], [-1.5, -2.2, 1.4]] as const) { const s = box(0.4, 0.44, 0.4, stool, x, turn ? 0.2 : 0.22, z); s.rotation.z = turn; root.add(s) }
  root.add(lamp(-2.3, -3.2, lights), lamp(5.6, -3.4, lights), lamp(-8.9, -2.6, null))
  // The pub's sign: a mug on a board.
  const sign = new Group()
  const board = box(1.05, 0.8, 0.08, flat(drawn(40, 30, (g) => { g.fillStyle = '#4b2a22'; g.fillRect(0, 0, 40, 30); g.strokeStyle = '#e0b355'; g.strokeRect(1.5, 1.5, 37, 27); g.fillStyle = '#f0c25a'; g.fillRect(12, 9, 13, 15); g.fillStyle = '#fff4dc'; g.fillRect(10, 6, 17, 5); g.fillStyle = '#f0c25a'; g.fillRect(26, 12, 4, 2); g.fillRect(28, 12, 2, 8); g.fillRect(26, 18, 4, 2) })), 0, -0.55, 0)
  sign.add(board); sign.position.set(-6.9, 3.35, -3.6)
  root.add(sign, box(0.09, 0.09, 0.9, flat(null, '#2f2a35'), -6.9, 3.4, -3.95))
  const flags = bunting([[-8.4, 4.8, -2.2], [-0.2, 4.7, -3.4]], [[-0.2, 4.7, -3.4], [6.6, 4.9, -2.4]])
  root.add(flags)
  // Something close to the lens on either side, for the focus to soften.
  const near = new Group()
  near.add(barrel(8.0, 5.6, 1.1), barrel(-8.2, 6.0, 1.0))
  const awning = box(4.4, 0.12, 1.6, flat(drawn(64, 16, (g) => { for (let i = 0; i < 64; i += 8) { g.fillStyle = (i / 8) % 2 ? '#efe2c4' : '#b8323e'; g.fillRect(i, 0, 8, 16) } })), -8.8, 4.6, 5.2)
  awning.rotation.x = 0.35; near.add(awning)
  root.add(near, distance())
  const hearth = new PointLight('#ff9a4a', 4, 5, 1.8)
  hearth.position.set(-3.65, 1.3, -3.6); root.add(hearth); lights.push(hearth)
  settles(root, [flags, sign])
  return { root, light: EVENING, lamps: lights.map((light) => ({ light, steady: light === hearth ? 4 : 1.6 })), flags: [flags], sign }
}

/** Late sun over your left shoulder, a cool sky in the shadows. */
export const EVENING: SceneLight = {
  key: { colour: '#ffcf96', intensity: 4.1, from: [-11, 13, 16], to: [-1, 0, -1], box: 17 },
  hemi: { sky: '#a9a4e6', ground: '#6b4a50', intensity: 1.25 },
  fog: { colour: '#f0b69c', density: 0.0035 },
  sky: ['#6f7fc0', '#c79ab4', '#ffc79a', '#ffe3b4'],
  exposure: 1.02,
  post: { focus: 20, aperture: 0.0011, maxblur: 0.0055, bloomStrength: 0.3, bloomThreshold: 0.92, vignette: 0.36, saturation: 1.1, contrast: 1.16, split: 0.24, aberration: 0.0016 },
  rim: { strength: 0.8, dir: [-0.7, 0.7], colour: '#ffdca6' },
}
