// A backdrop for every place on a road (docs/road.md, "A backdrop for each place"; QR28): the road out of town, the town, the
// dungeon and the castle, each in its kingdom's colours, built in code at the figures' pixel scale like her street. Everything stands
// behind the fight and to its sides, so nobody's in front of anybody.
import { BoxGeometry, ConeGeometry, Group, Mesh, MeshStandardMaterial, PlaneGeometry, PointLight } from 'three'
import type { SceneLight } from '@luismlorenzana/uma-stage/look'
import type { Kingdom, Trick } from '@quest/rules/battle'
import { barrel, box, cobbles, distance, drawn, EVENING, flat, house, lamp, planks, seeded, settles, speckle, type FightSet } from './street'

/** Where a fight on a road is. */
export type FightPlace = 'road' | 'town' | 'dungeon' | 'castle'
interface Colours { grass: readonly string[]; dirt: readonly string[]; wall: string; beam: string; roof: string; shutters: string; stone: string; leaf: string; sky: SceneLight['sky'] }
/** Each kingdom's ground, walls and sky. */
const COLOURS: Readonly<Record<Kingdom, Colours>> = {
  aldenmark: { grass: ['#6f9a4a', '#7fa956', '#5f8a3f'], dirt: ['#a8865c', '#b8966a', '#93734d'], wall: '#ecd9b8', beam: '#5b3326', roof: '#a3453c', shutters: '#3f6f8f', stone: '#9c9488', leaf: '#4f8a3c', sky: EVENING.sky },
  corvenna: { grass: ['#86a35a', '#93ae66', '#7a9550'], dirt: ['#d8c59a', '#e4d3aa', '#c9b385'], wall: '#f1e9d8', beam: '#3f5a6e', roof: '#3f7f9a', shutters: '#d8a03a', stone: '#b7b3a6', leaf: '#5d9a52', sky: ['#5f8fc8', '#8fb6d8', '#ffd7a8', '#ffeacc'] },
  sunreach: { grass: ['#b69a5a', '#c4a866', '#a68a4c'], dirt: ['#d9a86a', '#e3b67a', '#c8945a'], wall: '#f0d4a8', beam: '#7a3a22', roof: '#c4683a', shutters: '#2f7f7a', stone: '#c9a27a', leaf: '#7c9a3a', sky: ['#8a5fa8', '#d98a7a', '#ffb46a', '#ffe0a0'] },
  northmarch: { grass: ['#9aa8a6', '#aab6b4', '#8a9896'], dirt: ['#8a8a92', '#9a9aa2', '#7a7a82'], wall: '#d8d4cc', beam: '#3a3036', roof: '#4a5a6a', shutters: '#8a2f3a', stone: '#7f8088', leaf: '#3f6a5a', sky: ['#3f4f7a', '#7a86a8', '#c8b8c8', '#e8e0e8'] },
  sylvane: { grass: ['#4f8a3f', '#5f9a4a', '#447a36'], dirt: ['#7a6a4a', '#8a7a56', '#6a5a3e'], wall: '#dccfa8', beam: '#4a3a22', roof: '#6a7a3a', shutters: '#7a4a8a', stone: '#8a8a72', leaf: '#3a7a3a', sky: ['#4f7a6a', '#8ab89a', '#e8d8a0', '#f4ecc8'] },
}
/** Down below: torchlight, low and warm, and not much else. */
const BELOW_LIGHT: SceneLight = {
  key: { colour: '#ffc488', intensity: 3.8, from: [-6, 11, 10], to: [0, 0, -1], box: 16 },
  hemi: { sky: '#9a8aaa', ground: '#4a3a3a', intensity: 1.5 },
  fog: { colour: '#3a2e34', density: 0.006 },
  sky: ['#1a1218', '#241820', '#2e1e24', '#3a2628'],
  exposure: 1.15,
  post: { focus: 18, aperture: 0.0012, maxblur: 0.006, bloomStrength: 0.45, bloomThreshold: 0.85, vignette: 0.5, saturation: 1.05, contrast: 1.2, split: 0.2, aberration: 0.0016 },
  rim: { strength: 0.6, dir: [-0.7, 0.7], colour: '#ffb46a' },
}
/** What's on a dungeon's floor, by its trick. */
const SPILL: Readonly<Record<Trick, { colour: string; glow?: string }>> = {
  water: { colour: '#c8913a' }, rum: { colour: '#9a4a2a' }, heat: { colour: '#5a2a1a', glow: '#ff7a2a' }, dark: { colour: '#14101a' }, spores: { colour: '#5a7a3a', glow: '#b8e06a' },
}

const ground = (tex: ReturnType<typeof drawn>, w = 40, d = 28) => { const m = new Mesh(new PlaneGeometry(w, d), flat(tex)); m.rotation.x = -Math.PI / 2; m.position.set(0, 0, -2); m.receiveShadow = true; return m }
const patch = (colours: readonly string[], seed: number, repeat: readonly [number, number]) => drawn(32, 32, (g) => { g.fillStyle = colours[0]!; g.fillRect(0, 0, 32, 32); speckle(g, 32, 32, colours, 220, seeded(seed)) }, repeat)
/** A tree, or a pine: blocks and a cone, at the figures' scale. */
function tree(x: number, z: number, c: Colours, pine: boolean, h = 3.2): Group {
  const g = new Group(), leaf = flat(null, c.leaf)
  g.add(box(0.36, h * 0.45, 0.36, flat(null, '#5a3a26'), 0, h * 0.22, 0))
  if (pine) { const cone = new Mesh(new ConeGeometry(1.1, h * 0.8, 6), leaf); cone.position.y = h * 0.62; cone.castShadow = true; g.add(cone) }
  else g.add(box(1.8, 1.4, 1.6, leaf, 0, h * 0.62, 0), box(1.2, 0.9, 1.1, leaf, 0.2, h * 0.88, -0.1))
  g.position.set(x, 0, z)
  return g
}
const hedge = (x: number, z: number, w: number, c: Colours) => box(w, 1.1, 0.9, flat(null, c.leaf), x, 0.55, z)

/** The road out of town: grass, a dirt road under the fight, hedges and trees behind, and the castle a long way off. */
function road(k: Kingdom): FightSet {
  const c = COLOURS[k], root = new Group(), pine = k === 'northmarch'
  root.add(ground(patch(c.grass, 3, [10, 7])))
  const lane = new Mesh(new PlaneGeometry(40, 5), flat(patch(c.dirt, 7, [10, 1.4]))); lane.rotation.x = -Math.PI / 2; lane.position.set(0, 0.01, 0.2); lane.receiveShadow = true; root.add(lane)
  for (const [x, w] of [[-13, 9], [-3, 7], [7, 8], [15, 6]] as const) root.add(hedge(x, -4.6, w, c))
  for (const x of [-15, -8, 1, 10, 17]) root.add(tree(x, -6.2 + (x % 3) * 0.4, c, pine))
  const fence = flat(planks(9, 32, 16, '#8a6a42'))
  for (let x = -11; x <= 11; x += 2.2) root.add(box(0.12, 0.9, 0.12, fence, x, 0.45, -3.4))
  root.add(box(24, 0.1, 0.08, fence, 0, 0.72, -3.4))
  root.add(barrel(9.4, -2.9), distance(true))
  settles(root, [])
  return { root, light: { ...EVENING, sky: c.sky }, lamps: [], flags: [], sign: null }
}
/** The town: a square with houses in the kingdom's colours, lamps, and the castle over the roofs. */
function town(k: Kingdom): FightSet {
  const c = COLOURS[k], root = new Group(), lights: PointLight[] = []
  root.add(ground(cobbles()))
  root.add(
    house({ x: -7, z: -4.4, w: 5.6, h: 5.2, wall: c.wall, beam: c.beam, door: 2.2, seed: 31, shutters: c.shutters, roof: c.roof }),
    house({ x: 0.6, z: -5.2, w: 5.0, h: 5.6, wall: c.wall, beam: c.beam, door: 1.4, seed: 37, shutters: c.shutters, roof: c.roof }),
    house({ x: 8.2, z: -4.2, w: 5.2, h: 5.0, wall: c.wall, beam: c.beam, door: 3.2, seed: 41, shutters: c.shutters, roof: c.roof }),
  )
  root.add(lamp(-3.4, -3.3, lights), lamp(4.4, -3.4, lights), barrel(-9.6, -2.8), barrel(10.6, -2.6, 0.8), distance(true))
  settles(root, [])
  return { root, light: { ...EVENING, sky: c.sky }, lamps: lights.map((light) => ({ light, steady: 1.6 })), flags: [], sign: null }
}
/** The dungeon: stone walls, barrels, torches, and its trick on the floor. */
function dungeon(k: Kingdom, trick: Trick): FightSet {
  const c = COLOURS[k], root = new Group(), lights: PointLight[] = [], stone = patch([c.stone, '#6a6670', '#7a7680', '#58545e'], 11, [10, 7])
  root.add(ground(stone))
  const wall = flat(patch([c.stone, '#5a5660', '#6e6a74'], 17, [8, 2]))
  root.add(box(40, 7, 0.6, wall, 0, 3.5, -5.6), box(0.6, 7, 14, wall, -16, 3.5, 0), box(0.6, 7, 14, wall, 16, 3.5, 0))
  for (const x of [-12, -10.8, 11.4]) root.add(barrel(x, -4.6))
  const crate = flat(planks(6, 32, 32, '#7a5a38'))
  root.add(box(1, 0.9, 0.9, crate, 9.6, 0.45, -4.6), box(0.8, 0.7, 0.8, crate, 9.5, 1.25, -4.6))
  for (const x of [-6, 6]) {
    const torch = new Group(), fire = new Mesh(new BoxGeometry(0.2, 0.3, 0.2), new MeshStandardMaterial({ color: '#ffb46a', emissive: '#ff8a2a', emissiveIntensity: 2 }))
    torch.add(box(0.12, 0.6, 0.12, flat(null, '#3a2a22'), 0, 0, 0)); fire.position.y = 0.42; torch.add(fire)
    torch.position.set(x, 3, -5.2); root.add(torch)
    const l = new PointLight('#ffa050', 3, 9, 1.6); l.position.set(x, 3.2, -4.6); root.add(l); lights.push(l)
  }
  const spill = SPILL[trick], pool = new Mesh(new PlaneGeometry(30, 9), new MeshStandardMaterial({ color: spill.colour, roughness: 0.15, metalness: 0.2, transparent: true, opacity: trick === 'dark' ? 0.75 : 0.55, ...(spill.glow && { emissive: spill.glow, emissiveIntensity: 0.25 }) }))
  pool.rotation.x = -Math.PI / 2; pool.position.set(0, 0.02, -0.4); root.add(pool)
  settles(root, [])
  return { root, light: trick === 'dark' ? { ...BELOW_LIGHT, hemi: { ...BELOW_LIGHT.hemi, intensity: 0.95 } } : BELOW_LIGHT, lamps: lights.map((light) => ({ light, steady: 3 })), flags: [], sign: null }
}
/** The castle: its wall and gate right behind the fight, towers at either end, and its banners. */
function castle(k: Kingdom): FightSet {
  const c = COLOURS[k], root = new Group(), stone = flat(patch([c.stone, '#8a8692', '#a8a4ae', '#7a7682'], 23, [8, 2]))
  root.add(ground(patch(c.dirt, 29, [10, 7])))
  root.add(box(30, 6.5, 1.4, stone, 0, 3.25, -6), box(3.6, 9, 3.6, stone, -10, 4.5, -6), box(3.6, 9, 3.6, stone, 10, 4.5, -6))
  root.add(box(3.4, 4.4, 0.4, flat(planks(13, 32, 48, '#5a3a22')), 0, 2.2, -5.2))
  for (const x of [-10, 10]) { const roof = new Mesh(new ConeGeometry(2.8, 3, 4), flat(null, c.roof)); roof.position.set(x, 10.5, -6); roof.rotation.y = Math.PI / 4; root.add(roof) }
  for (const x of [-4.4, 4.4]) root.add(box(1.2, 2.4, 0.06, flat(null, c.shutters), x, 4.4, -5.25))
  root.add(distance(false))
  settles(root, [])
  return { root, light: { ...EVENING, sky: c.sky }, lamps: [], flags: [], sign: null }
}

/** The backdrop for a fight at this place, on this kingdom's road. */
export function setFor(place: FightPlace, kingdom: Kingdom, trick: Trick): () => FightSet {
  if (place === 'town') return () => town(kingdom)
  if (place === 'dungeon') return () => dungeon(kingdom, trick)
  if (place === 'castle') return () => castle(kingdom)
  return () => road(kingdom)
}
