// The town by the bridge, early in the morning: an inn with a cellar, a clerk's desk, a smithy, somebody's enormous laundry, a pie
// stall, a notice board and the bridge itself. Laid out from the domain's own map (@quest/domain/battle's TOWN and PEOPLE), like
// the road's country, and the porter's bout is fought in front of the same inn.
import { CylinderGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, PointLight, SphereGeometry, type Object3D } from 'three'
import type { SceneLight } from '@luismlorenzana/uma-stage-dialogue/look'
import { PEOPLE, TOWN } from '@quest/domain/battle'
import { barrel, box, bunting, cobbles, distance, drawn, EVENING, flat, house, lamp, planks, seeded, speckle, tiles, type FightSet } from './street'

export interface TownSet extends FightSet {
  /** Your picture on the notice board, once they're talking about you. */
  portrait: Object3D
  laundry: Object3D[]
  /** Where smoke and steam come from. */
  smoke: readonly (readonly [number, number, number])[]
}
export interface TownSetOptions { from: number; to: number; origin?: number; /** Built to fight on: nothing stands in the middle. */ fight?: boolean }

const words = (w: number, h: number, back: string, ink: string, lines: readonly (readonly [string, number, number, string])[]) => drawn(w, h, (g) => {
  g.fillStyle = back; g.fillRect(0, 0, w, h); g.strokeStyle = ink; g.strokeRect(0.5, 0.5, w - 1, h - 1); g.fillStyle = ink; g.textAlign = 'center'
  for (const [text, x, y, font] of lines) { g.font = font; g.fillText(text, x, y) }
})

/** All five of you, from memory, by somebody who'd had a drink. */
const likeness = () => drawn(84, 104, (g) => {
  const next = seeded(12)
  g.fillStyle = '#f3e6c6'; g.fillRect(0, 0, 84, 104); speckle(g, 84, 104, ['rgba(120,80,40,.16)', 'rgba(255,255,255,.4)'], 160, next)
  g.fillStyle = '#5a2430'; g.textAlign = 'center'; g.font = 'bold 9px monospace'; g.fillText('SEEN THEM?', 42, 11); g.font = '7px monospace'; g.fillText('you would know', 42, 99)
  const hair = ['#a8362c', '#2f5f9e', '#a884cc', '#5d3a22', '#d89a34']
  hair.forEach((c, i) => {
    const x = 9 + i * 16.5, y = 46 + (i % 2) * 5
    // Heads like eggs, ears like oars, and one very good pair of legs.
    g.fillStyle = c; g.fillRect(x - 5, y - 27, 3, 15); g.fillRect(x + 3, y - 30, 3, 18)
    g.fillStyle = '#e9b48c'; g.beginPath(); g.ellipse(x, y - 8, 7, 9, 0, 0, 7); g.fill()
    g.fillStyle = c; g.fillRect(x - 7, y - 17, 14, 6)
    g.fillStyle = '#2a1622'; g.fillRect(x - 4, y - 9, 2, 3); g.fillRect(x + 2, y - 10, 2, 5); g.fillRect(x - 3, y - 3, 7, 1)
    g.fillStyle = ['#c8402f', '#3a7fc2', '#7a4db0', '#3f8d5a', '#e8dcc0'][i]!; g.fillRect(x - 5, y + 1, 10, 17)
    g.fillStyle = '#e9b48c'; g.fillRect(x - 4, y + 18, 2, i === 3 ? 25 : 12); g.fillRect(x + 2, y + 18, 2, i === 3 ? 25 : 12)
  })
  g.fillStyle = '#d8a93a'; g.fillRect(36, 15, 12, 4); for (const x of [36, 41, 46]) g.fillRect(x, 12, 2, 4)
})

const cloth = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, x: number, y: number, z: number): Mesh => {
  const m = new Mesh(new PlaneGeometry(w, h).translate(0, -h / 2, 0), new MeshStandardMaterial({ map: drawn(Math.round(w * 38), Math.round(h * 38), draw), alphaTest: 0.5, side: DoubleSide, roughness: 1 }))
  m.position.set(x, y, z); m.castShadow = true; m.userData['sway'] = x
  return m
}

export function buildTown(o: TownSetOptions): TownSet {
  const root = new Group(), origin = o.origin ?? 0, lights: { light: PointLight; steady: number }[] = [], laundry: Object3D[] = []
  const has = (x: number, pad = 6) => x > o.from - pad && x < o.to + pad
  const put = <T extends Object3D>(thing: T, x: number, y: number, z: number): T => { thing.position.set(x - origin, y, z); root.add(thing); return thing }
  /** Out of the fighters' way. */
  const clear = (x: number, z: number) => !o.fight || Math.abs(x - origin) > 8.5 || Math.abs(z) > 3.1
  const wood = flat(planks(44, 32, 32, '#8d6a48')), dark = flat(planks(45, 32, 32, '#6b4a36')), iron = flat(null, '#3a3640', { roughness: 0.5 }), stone = flat(drawn(64, 48, (g) => {
    const next = seeded(4)
    g.fillStyle = '#6f6670'; g.fillRect(0, 0, 64, 48)
    for (let y = 0; y < 48; y += 8) for (let x = (y / 8) % 2 ? -6 : 0; x < 64; x += 12) { g.fillStyle = ['#a39a9a', '#948b90', '#b2a8a2'][Math.floor(next() * 3)]!; g.fillRect(x, y, 11, 7); g.fillStyle = 'rgba(255,240,220,.3)'; g.fillRect(x, y, 11, 1) }
  }))
  const glowing = (light: PointLight, steady: number, x: number, y: number, z: number) => { light.intensity = steady; put(light, x, y, z); lights.push({ light, steady }) }

  const paving = cobbles(); paving.repeat.set(15, 7)
  const ground = new Mesh(new PlaneGeometry(60, 28), flat(paving))
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true
  put(ground, 16, 0, -2)
  put(box(60, 0.16, 1.5, flat(planks(2, 48, 32, '#a08c80')), 0, 0, 0), 16, 0.08, -3.75)

  for (const h of [
    { x: -6.4, z: -3.6, w: 5.4, h: 5.6, wall: '#dcc3b4', beam: '#4a2c30', seed: 51, shutters: '#7a5a93', roof: '#8c3f45' },
    { x: 0.0, z: -4.6, w: 5.6, h: 5.0, wall: '#e6d3b0', beam: '#54352a', seed: 52, shutters: '#4f7f55', roof: '#94503f' },
    { x: 9.9, z: -4.3, w: 8.6, h: 5.9, wall: '#efdcb8', beam: '#5b3326', door: 6.8, open: true, seed: 53, shutters: '#a83c40', roof: '#a3453c' },
    { x: 17.6, z: -5.3, w: 5.2, h: 5.0, wall: '#d9cfc6', beam: '#46323e', door: 4.1, seed: 54, shutters: '#8a5a93', roof: '#6d4b62' },
    { x: 24.6, z: -7.6, w: 6.4, h: 5.8, wall: '#cdb7a4', beam: '#4a2c30', seed: 55, shutters: '#7c6a45', roof: '#7a4038' },
    { x: 30.3, z: -5.7, w: 4.8, h: 4.8, wall: '#e3e0d2', beam: '#4c4038', door: 3.9, seed: 56, shutters: '#3f7f9f', roof: '#5a6f86' },
    { x: 35.8, z: -5.4, w: 5.4, h: 5.4, wall: '#f0d3b4', beam: '#5b3326', door: 4.6, seed: 57, shutters: '#c2703a', roof: '#a3553c' },
    { x: 41.6, z: -5.9, w: 4.8, h: 5.1, wall: '#d6c6b0', beam: '#4a3530', seed: 58, shutters: '#4f7f8f', roof: '#84484a' },
  ]) if (has(h.x, 9)) root.add(house({ ...h, x: h.x - origin }))

  // The inn: its sign, its barrels, and the hatch the porter's sitting on, more or less.
  const sign = new Group()
  if (has(9.9)) {
    sign.add(box(1.5, 0.86, 0.08, flat(words(58, 34, '#4b2a22', '#f0c25a', [['THE', 29, 9, 'bold 7px monospace'], ['SORRY', 29, 19, 'bold 11px monospace'], ['BRIDGE', 29, 29, 'bold 9px monospace']])), 0, -0.6, 0))
    put(sign, 10.6, 3.5, -3.5); put(box(0.09, 0.09, 0.9, iron, 0, 0, 0), 10.6, 3.55, -3.9)
    glowing(new PointLight('#ff9a4a', 4, 5, 1.8), 4, 12.5, 1.3, -3.6)
    const hatch = new Group(), doors = box(1.7, 0.1, 1.15, dark, 0, 0.5, 0.05)
    doors.rotation.x = 0.42
    hatch.add(box(1.9, 0.5, 1.2, stone, 0, 0.2, -0.05), doors, box(0.34, 0.06, 0.1, iron, 0.2, 0.55, 0.32), box(0.34, 0.06, 0.1, iron, -0.2, 0.55, 0.32))
    put(hatch, TOWN.cellar.x, 0, -3.1)
    if (clear(6, -3)) for (const [x, y, z, h] of [[5.5, 0.48, -3.3, 0.95], [6.2, 0.48, -3.45, 0.95], [7.0, 0.48, -3.4, 0.95], [5.85, 1.43, -3.35, 0.95], [6.6, 1.43, -3.42, 0.95], [6.25, 2.3, -3.4, 0.8]] as const) put(barrel(0, 0, h), x, y, z)
    for (const [x, z] of [[14.2, -3.2], [14.8, -3.0], [14.5, -2.6]] as const) put(box(0.4, 0.44, 0.4, dark, 0, 0, 0), x, 0.22, z)
  }
  // Form nine, form ten, and a queue of nobody.
  if (has(18.4)) {
    put(box(1.7, 0.08, 0.75, flat(null, '#8f2f45'), 0, 0, 0), 18.6, 0.82, -3.05)
    put(box(1.66, 0.78, 0.7, flat(null, '#7a2438'), 0, 0, 0), 18.6, 0.4, -3.05)
    const paper = flat(null, '#f6ecd4')
    for (const [x, h] of [[18.05, 0.34], [18.5, 0.16], [19.15, 0.52]] as const) put(box(0.34, h, 0.42, paper, 0, 0, 0), x, 0.86 + h / 2, -3.05)
    put(box(0.1, 2.2, 0.1, wood, 0, 0, 0), 20.0, 1.1, -3.0)
    put(box(1.4, 0.66, 0.07, flat(words(56, 26, '#f3e6c6', '#5a2430', [['FORM 9 HERE', 28, 11, 'bold 7px monospace'], ['form 10: no', 28, 21, '7px monospace']])), 0, 0, 0), 20.0, 1.95, -2.94)
  }
  // The well, and something under its bucket.
  if (has(21.4) && clear(21.4, 2)) {
    const ring = new Mesh(new CylinderGeometry(0.68, 0.72, 0.62, 14), stone); ring.castShadow = ring.receiveShadow = true; put(ring, 21.4, 0.31, 2)
    const water = new Mesh(new CylinderGeometry(0.54, 0.54, 0.05, 14), new MeshStandardMaterial({ color: '#2c4a5e', roughness: 0.2 })); put(water, 21.4, 0.61, 2)
    const bucket = new Mesh(new CylinderGeometry(0.2, 0.15, 0.3, 10), wood); bucket.castShadow = true; put(bucket, 20.5, 0.15, 1.95)
  }
  // The smithy: a roof on posts, a fire, and the Toll Hammer, in for its handle.
  if (has(24.3)) {
    for (const x of [22.2, 26.9]) put(box(0.22, 3.1, 0.22, dark, 0, 0, 0), x, 1.55, -2.95)
    const roof = tiles('#6b4a4a'); roof.repeat.set(4.2, 2.3)
    const cover = put(box(5.4, 0.14, 2.9, flat(roof), 0, 0, 0), 24.55, 3.45, -4.0); cover.rotation.x = 0.26
    put(box(4.9, 3.6, 0.2, stone, 0, 0, 0), 24.55, 1.8, -5.3)
    put(box(1.5, 0.95, 1.0, stone, 0, 0, 0), 26.0, 0.47, -4.4)
    const coals = new Mesh(new SphereGeometry(0.42, 10, 6), new MeshBasicMaterial({ color: '#ff8a3a' })); coals.scale.set(1.3, 0.4, 0.8); put(coals, 26.0, 0.98, -4.4)
    glowing(new PointLight('#ff7a34', 16, 8, 1.7), 16, 25.9, 1.7, -3.6)
    put(box(0.44, 0.5, 0.4, dark, 0, 0, 0), 25.35, 0.25, -3.1); put(box(0.72, 0.24, 0.32, iron, 0, 0, 0), 25.35, 0.62, -3.1)
    const hammer = new Group(), stripes = flat(drawn(48, 28, (g) => { for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? '#efe2c4' : '#b8323e'; g.fillRect(i * 8, 0, 8, 28) } }))
    hammer.add(box(0.17, 2.7, 0.17, wood, 0, 1.35, 0), box(1.5, 0.82, 0.82, stripes, 0, 2.75, 0), box(0.12, 0.88, 0.88, iron, -0.74, 2.75, 0), box(0.12, 0.88, 0.88, iron, 0.74, 2.75, 0))
    hammer.rotation.set(-0.2, 0.15, 0.1); put(hammer, 22.95, 0, -3.75)
  }
  // A garrison's washing. The big ones are the Champion's.
  if (has(29.4)) {
    for (const x of [27.6, 32.2]) put(box(0.12, 2.9, 0.12, wood, 0, 0, 0), x, 1.45, -3.2)
    put(box(4.6, 0.03, 0.03, flat(null, '#e8dcc0'), 0, 0, 0), 29.9, 2.75, -3.2)
    const trousers = (c: string, dots: string) => (g: CanvasRenderingContext2D) => { const { width: w, height: h } = g.canvas; g.clearRect(0, 0, w, h); g.fillStyle = c; g.fillRect(0, 0, w, h * 0.3); g.fillRect(0, 0, w * 0.44, h); g.fillRect(w * 0.56, 0, w * 0.44, h); g.fillStyle = dots; for (let y = 5; y < h; y += 12) for (let x = 4 + (y % 24 ? 6 : 0); x < w; x += 12) { g.fillRect(x, y, 2, 2); g.fillRect(x + 3, y, 2, 2); g.fillRect(x, y + 2, 5, 1); g.fillRect(x + 1, y + 3, 3, 1); g.fillRect(x + 2, y + 4, 1, 1) } }
    const sheet = (c: string) => (g: CanvasRenderingContext2D) => { g.fillStyle = c; g.fillRect(0, 0, 99, 99); g.fillStyle = 'rgba(90,110,150,.22)'; for (let x = 6; x < 60; x += 13) g.fillRect(x, 0, 3, 99) }
    laundry.push(cloth(0.95, 1.2, sheet('#f4efe2'), 28.2, 2.74, -3.18), cloth(1.55, 1.75, trousers('#a83c50', '#f6d8dc'), 29.6, 2.74, -3.16), cloth(0.6, 0.62, trousers('#6f9fc0', '#ffffff'), 30.8, 2.74, -3.18), cloth(0.9, 1.1, sheet('#e6dcc8'), 31.6, 2.74, -3.18))
    for (const l of laundry) put(l, l.position.x, l.position.y, l.position.z)
    const tub = new Mesh(new CylinderGeometry(0.52, 0.44, 0.5, 14), wood); tub.castShadow = true; put(tub, 30.9, 0.25, -2.7)
    const suds = new Mesh(new SphereGeometry(0.42, 10, 6), new MeshStandardMaterial({ color: '#ffffff', roughness: 0.6 })); suds.scale.y = 0.35; put(suds, 30.9, 0.52, -2.7)
  }
  // Pies.
  if (has(34.2)) {
    put(box(3.1, 0.95, 0.75, wood, 0, 0, 0), 34.7, 0.47, -3.35)
    for (const x of [33.2, 36.2]) put(box(0.1, 2.7, 0.1, dark, 0, 0, 0), x, 1.35, -2.95)
    const awning = put(box(3.5, 0.08, 1.5, flat(drawn(96, 24, (g) => { for (let i = 0; i < 96; i += 12) { g.fillStyle = (i / 12) % 2 ? '#f6ead0' : '#d0762e'; g.fillRect(i, 0, 12, 24) } })), 0, 0, 0), 34.7, 2.72, -3.3); awning.rotation.x = 0.32
    for (let i = 0; i < 6; i++) { const pie = new Mesh(new CylinderGeometry(0.21, 0.16, 0.14, 14), new MeshStandardMaterial({ color: i % 2 ? '#dca04a' : '#c98a3a', roughness: 0.8 })); pie.castShadow = true; put(pie, 33.5 + i * 0.48, 1.02 + (i % 3 === 1 ? 0.13 : 0), -3.3) }
    put(box(1.2, 0.5, 0.06, flat(words(46, 19, '#f3e6c6', '#7a3a1c', [['PIES', 23, 9, 'bold 9px monospace'], ['eat something', 23, 16, '5px monospace']])), 0, 0, 0), 34.7, 2.15, -2.6)
  }
  // The notice board.
  const portrait = new Mesh(new PlaneGeometry(2.05, 2.54), new MeshStandardMaterial({ map: likeness(), roughness: 1 }))
  portrait.visible = false
  if (has(39.8)) {
    for (const x of [38.75, 41.05]) put(box(0.14, 3.4, 0.14, dark, 0, 0, 0), x, 1.7, -3.35)
    put(box(2.5, 2.8, 0.1, wood, 0, 0, 0), 39.9, 1.95, -3.4)
    const note = (w: number, h: number, seed: number) => new Mesh(new PlaneGeometry(w, h), new MeshStandardMaterial({ roughness: 1, map: drawn(Math.round(w * 38), Math.round(h * 38), (g) => { const next = seeded(seed); g.fillStyle = '#f3e6c6'; g.fillRect(0, 0, 60, 60); g.fillStyle = '#6a4a4a'; for (let y = 4; y < h * 38 - 3; y += 4) g.fillRect(3, y, (w * 38 - 7) * (0.5 + next() * 0.5), 1) }) }))
    for (const [x, y, w, h, s] of [[39.2, 2.7, 0.6, 0.8, 1], [40.1, 2.8, 0.7, 0.5, 2], [39.4, 1.6, 0.8, 0.6, 3], [40.4, 1.8, 0.6, 0.9, 4]] as const) put(note(w, h, s), x, y, -3.33)
    put(portrait, 39.9, 1.95, -3.31)
  }
  // The bridge, and somebody else's idea of a gate.
  if (has(48, 12)) {
    const deck = cobbles(); deck.repeat.set(4, 1.4)
    const over = new Mesh(new PlaneGeometry(18, 5.6), flat(deck)); over.rotation.x = -Math.PI / 2; over.receiveShadow = true; put(over, 54.8, 0.02, 0.1)
    for (const z of [-2.9, 3.1]) for (let x = 47; x < 63; x += 2.02) put(box(2, 0.85, 0.42, stone, 0, 0, 0), x, 0.42, z)
    const river = new Mesh(new PlaneGeometry(34, 44), new MeshStandardMaterial({ roughness: 0.35, map: drawn(96, 96, (g) => { const next = seeded(8); g.fillStyle = '#4d86a6'; g.fillRect(0, 0, 96, 96); for (let i = 0; i < 150; i++) { g.fillStyle = next() > 0.5 ? '#6fa9c2' : '#3b6f90'; g.fillRect(next() * 96, next() * 96, 5 + next() * 9, 1) } }, [5, 7]) }))
    river.rotation.x = -Math.PI / 2; put(river, 63.1, -0.5, -10)
    for (const z of [-3.4]) { put(box(2.4, 6.2, 2.0, stone, 0, 0, 0), 47.0, 3.1, z - 0.6); for (const x of [46.0, 47.0, 48.0]) put(box(0.6, 0.6, 2.2, stone, 0, 0, 0), x, 6.4, z - 0.6) }
    const beam = put(box(0.2, 0.26, 5.6, flat(drawn(16, 64, (g) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#efe2c4' : '#b8323e'; g.fillRect(0, i * 8, 16, 8) } })), 0, 0, 0), 45.8, 1.05, 0.1); beam.name = 'beam'
    put(box(0.34, 1.3, 0.34, dark, 0, 0, 0), 45.8, 0.65, 2.9)
    const flag = new Mesh(new PlaneGeometry(1.5, 2.2), new MeshStandardMaterial({ side: DoubleSide, roughness: 1, map: drawn(48, 70, (g) => { g.fillStyle = '#4f7a42'; g.fillRect(0, 0, 48, 70); g.fillStyle = '#e8dcc0'; g.fillRect(14, 20, 20, 4); g.fillRect(12, 24, 24, 12); g.fillRect(16, 36, 16, 5); g.fillStyle = '#2f4a2c'; g.fillRect(17, 27, 5, 5); g.fillRect(27, 27, 5, 5); g.fillStyle = '#fff'; g.fillRect(15, 39, 4, 8); g.fillRect(29, 39, 4, 8) }) }))
    flag.userData['sway'] = 2; flag.castShadow = true; put(flag, 47.0, 4.3, -2.95)
    put(box(1.8, 0.7, 0.08, flat(words(72, 28, '#f3e6c6', '#5a2430', [['BRIDGE SHUT', 36, 11, 'bold 8px monospace'], ['ask about our terms', 36, 21, '6px monospace']])), 0, 0, 0), 44.9, 2.0, -3.0); put(box(0.1, 2, 0.1, wood, 0, 0, 0), 44.9, 1, -3.04)
  }

  const lamps: PointLight[] = []
  for (const [x, z] of [[8.0, -3.4], [15.7, -3.3], [21.4, -3.3], [32.9, -3.3], [37.8, -3.3], [43.6, -3.2]] as const) if (has(x)) root.add(lamp(x - origin, z, x === 8.0 || x === 21.4 || x === 37.8 ? lamps : null))
  for (const light of lamps) lights.push({ light, steady: 0.9 })
  const lines = ([[[5.6, 4.6, -2.4], [15.6, 4.4, -3.4]], [[15.6, 4.4, -3.4], [22.4, 4.2, -2.6]], [[27, 4.2, -2.6], [36.6, 4.6, -3.2]], [[36.6, 4.6, -3.2], [44.6, 4.8, -2.6]]] as const).filter(([a, b]) => has((a[0] + b[0]) / 2, 9)).map(([a, b]) => bunting([a[0] - origin, a[1], a[2]], [b[0] - origin, b[1], b[2]]))
  root.add(...lines)
  // Something close to the lens, for the focus to soften. Never tall enough to hide anybody.
  for (const x of [2.6, 15.4, 27.8, 41.2]) if (has(x)) { put(barrel(0, 0, 0.85), x, 0.42, 5.7); if (!o.fight) put(box(0.8, 0.6, 0.7, wood, 0, 0, 0), x + 1, 0.3, 5.9) }
  for (let x = -20; x < 90; x += 25) if (has(x, 34)) put(distance(x === 55 || !!o.fight, '#f2e6f4'), x - 8.4, 0, 0)
  const flags = [...lines.flatMap((l) => l.children), ...root.children.filter((c) => 'sway' in c.userData && !laundry.includes(c))]
  return { root, light: MORNING, lamps: lights, flags, sign: has(9.9) ? sign : null, portrait, laundry, smoke: [[26, 1.4, -4.4], [34.9, 1.3, -3.2], [30.9, 0.7, -2.7]].map(([x, y, z]) => [x! - origin, y!, z!] as const) }
}
/** Where the porter's bout is fought: just outside the inn. */
export const YARD = PEOPLE.porter.at.x + 1.4

const MORNING: SceneLight = {
  ...EVENING,
  key: { colour: '#ffe0b8', intensity: 4.0, from: [12, 11, 15], to: [0, 0, -1], box: 20 },
  hemi: { sky: '#b9cdf4', ground: '#75635c', intensity: 1.35 },
  fog: { colour: '#f6dccb', density: 0.0042 },
  sky: ['#7fb0de', '#b5d2ea', '#f8dcc4', '#ffefd2'],
  exposure: 1.02,
  post: { ...EVENING.post, saturation: 1.08, split: 0.16 },
  rim: { strength: 0.8, dir: [0.7, 0.7], colour: '#fff0cf' },
}
