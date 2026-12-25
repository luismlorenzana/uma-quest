// The brewery under the bridge: two vaulted floors of enormous barrels, laid out from the domain's own map (CELLAR_MAPS). The
// first has a tap over a gutter; the second's up to its ankles in beer. The same pieces make the ground a fight happens on.
import { AdditiveBlending, CylinderGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, PointLight, SphereGeometry, type Object3D } from 'three'
import type { SceneLight } from '@luismlorenzana/uma-stage-dialogue/look'
import { CELLAR_MAPS, flooded, type Cellar, type Floor } from '@quest/domain/battle'
import { barrel, box, cobbles, drawn, EVENING, flat, planks, seeded, speckle, type FightSet } from './street'

export interface CellarSet extends FightSet {
  /** The beer on the floor: its opacity is how much there is. */
  water: Mesh | null
  stream: Object3D | null
  chain: Object3D | null
  chest: Object3D | null
  flames: Object3D[]
  /** Where the eel lives. */
  eel: { light: PointLight; glow: Object3D; at: readonly [number, number, number] } | null
  steam: readonly [number, number, number] | null
}
export interface CellarSetOptions { floor: Floor; from: number; to: number; origin?: number; fight?: boolean; cellar: Pick<Cellar, 'floor' | 'tap' | 'plug' | 'chest' | 'won'> }
export const BEER = { opacity: 0.62, drops: ['#ffe9a8', '#e8a83a', '#c97f22', '#fff8e0'] } as const

const board = (w: number, h: number, lines: readonly (readonly [string, number, string])[], back = '#f3e6c6', ink = '#5a2430') => flat(drawn(w, h, (g) => {
  g.fillStyle = back; g.fillRect(0, 0, w, h); g.strokeStyle = ink; g.strokeRect(0.5, 0.5, w - 1, h - 1); g.fillStyle = ink; g.textAlign = 'center'
  for (const [text, y, font] of lines) { g.font = font; g.fillText(text, w / 2, y) }
}))
const bricks = (seed: number, tones: readonly string[], mortar: string) => drawn(152, 114, (g) => {
  const next = seeded(seed)
  g.fillStyle = mortar; g.fillRect(0, 0, 152, 114)
  for (let y = 0; y < 114; y += 9.5) for (let x = (y / 9.5) % 2 ? -9.5 : 0; x < 152; x += 19) { g.fillStyle = tones[Math.floor(next() * tones.length)]!; g.fillRect(x + 1, y + 1, 17, 7.5); g.fillStyle = 'rgba(255,220,180,.16)'; g.fillRect(x + 1, y + 1, 17, 1); g.fillStyle = 'rgba(20,5,20,.3)'; g.fillRect(x + 1, y + 7.5, 17, 1) }
  speckle(g, 152, 114, ['rgba(40,60,40,.3)', 'rgba(255,230,190,.12)'], 260, next)
}, [1, 1])

export function buildCellar(o: CellarSetOptions): CellarSet {
  const root = new Group(), origin = o.origin ?? 0, map = CELLAR_MAPS[o.floor], lamps: CellarSet['lamps'] = [], flames: Object3D[] = [], one = o.floor === 1
  const has = (x: number, pad = 5) => x > o.from - pad && x < o.to + pad
  const put = <T extends Object3D>(thing: T, x: number, y: number, z: number): T => { thing.position.set(x - origin, y, z); root.add(thing); return thing }
  const clear = (x: number, z: number) => !o.fight || Math.abs(x - origin) > 8.5 || Math.abs(z) > 3.1
  const wood = flat(planks(44, 32, 32, '#8d6a48')), dark = flat(planks(45, 32, 32, '#5f4231')), iron = flat(null, '#3c3843', { roughness: 0.5 }), brass = new MeshStandardMaterial({ color: '#e0a945', roughness: 0.35, metalness: 0.35, emissive: '#5a3608', emissiveIntensity: 0.5 })
  const glowing = (light: PointLight, steady: number, x: number, y: number, z: number) => { light.intensity = steady; put(light, x, y, z); lamps.push({ light, steady }); return light }
  const mid = (o.from + o.to) / 2, long = o.to - o.from + 34

  const paving = cobbles(); paving.repeat.set(long / 4, 6)
  const ground = new Mesh(new PlaneGeometry(long, 24), flat(paving, one ? '#b9a79c' : '#a39a9c')); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; put(ground, mid, 0, -2)
  // The back wall, arch by arch, and the vault's ribs coming down between.
  const wall = bricks(o.floor, one ? ['#8d6d62', '#80615a', '#99796b', '#775a55'] : ['#5f5a72', '#575068', '#6b647a', '#4e4a60'], one ? '#4b302e' : '#36324a')
  wall.wrapS = wall.wrapT = 1000; wall.repeat.set(long / 4, 2.6)
  put(new Mesh(new PlaneGeometry(long, 8), flat(wall)), mid, 4, -7.7)
  const stone = flat(bricks(7, ['#8f8589', '#837a80', '#9a9092'], '#57505a'))
  for (let x = Math.ceil((o.from - 14) / 6) * 6; x < o.to + 14; x += 6) {
    put(box(0.7, 7, 0.8, stone, 0, 0, 0), x, 3.5, -7.3)
    put(box(5.8, 0.4, 0.9, stone, 0, 0, 0), x + 3, 6.0, -7.25)
  }

  // Tuns taller than anybody, their ends towards you, hooped in brass.
  const end = drawn(114, 114, (g) => {
    g.clearRect(0, 0, 114, 114); g.fillStyle = '#7a4f2e'; g.beginPath(); g.arc(57, 57, 56, 0, 7); g.fill()
    g.save(); g.clip(); const next = seeded(5); for (let x = 0; x < 114; x += 12) { g.fillStyle = `rgba(${next() > 0.5 ? '255,200,130' : '30,10,8'},${0.08 + next() * 0.14})`; g.fillRect(x, 0, 12, 114); g.fillStyle = 'rgba(25,10,8,.7)'; g.fillRect(x, 0, 1, 114) }
    g.fillStyle = 'rgba(25,10,8,.35)'; g.fillRect(0, 50, 114, 14); g.fillStyle = '#c8935a'; g.fillRect(0, 52, 114, 10); g.restore()
    g.strokeStyle = '#3c3843'; g.lineWidth = 6; g.beginPath(); g.arc(57, 57, 53, 0, 7); g.stroke(); g.strokeStyle = '#8a8792'; g.lineWidth = 1.5; g.beginPath(); g.arc(57, 57, 55, 0, 7); g.stroke()
  })
  const staves = planks(61, 64, 64, '#6f4a30'), side = flat(staves)
  const tun = (x: number, z: number, r: number, letter?: string) => {
    const g = new Group(), body = new Mesh(new CylinderGeometry(r, r, 2.4, 20, 1, true), side), face = new Mesh(new PlaneGeometry(r * 2, r * 2), new MeshStandardMaterial({ map: end, alphaTest: 0.5, roughness: 0.9 }))
    body.rotation.x = Math.PI / 2; body.position.z = -1.2; body.castShadow = body.receiveShadow = true; face.receiveShadow = true
    g.add(body, face, box(0.5, 0.7, 2, dark, -r * 0.7, -r + 0.2, -1.2), box(0.5, 0.7, 2, dark, r * 0.7, -r + 0.2, -1.2), box(0.12, 0.12, 0.3, brass, 0, -r * 0.55, 0.12))
    if (letter) g.add(box(0.9, 0.42, 0.04, board(34, 16, [[letter, 11, 'bold 8px monospace']]), 0, r * 0.42, 0.03))
    put(g, x, r, z)
  }
  const named = one ? ['MILD', 'BITTER', 'SORRY', 'STOUT', 'NO', 'PORTER'] : ['OLD', 'OLDER', 'ASK', 'WHY', 'DON’T', 'GRAN'], row = -4.3
  let k = 0
  for (let x = o.from - 8; x < o.to + 9; x += 3.6) {
    k++
    // The nappers' corner is behind a gap in the row, on the first floor.
    if (one && x > 22.4 && x < 34.4) continue
    if (map.spots.kettle && Math.abs(x - map.spots.kettle.x) < 2.4) continue
    tun(x, row, 1.55, named[k % named.length]); if (k % 3 !== 1) tun(x + 1.8, row - 0.6, 1.55)
    if (k % 2) put(box(3.4, 0.16, 1.2, dark, 0, 0, 0), x + 1, 3.3, row - 0.6)
  }
  for (const x of one ? [23.1, 26.9, 27.9, 28.9, 29.9, 30.9, 31.9, 32.9] : []) if (has(x) && clear(x, -3.6)) { put(barrel(0, 0), x, 0.48, -3.65); if (Math.round(x * 10) % 3 === 0) put(barrel(0, 0, 0.6), x + 0.1, 1.2, -3.7) }

  // Lanterns on hooks, and one in the nappers' corner that's burnt low.
  const lantern = (x: number, z: number, strength: number) => {
    put(box(0.03, 1.5, 0.03, iron, 0, 0, 0), x, 5.1, z); put(box(0.34, 0.08, 0.34, iron, 0, 0, 0), x, 4.36, z)
    put(new Mesh(new CylinderGeometry(0.13, 0.13, 0.34, 8), new MeshBasicMaterial({ color: '#ffd98a' })), x, 4.14, z)
    glowing(new PointLight(one ? '#ffc684' : '#ffcf96', 0, 15, 1.5), strength, x, 3.9, z + 0.5)
  }
  for (const x of one ? [5.5, 16.5, 27.5] : [5.5, 16, 27]) if (has(x, 8)) lantern(x, -1.2, one ? 15 : 13)
  if (o.fight) for (const x of [-3.6, 3.8]) glowing(new PointLight('#ffbf7a', 0, 14, 1.5), 13, origin + x, 4.1, 2.8)

  // The beer on the floor.
  let water: Mesh | null = null, stream: Object3D | null = null, chain: Object3D | null = null, chest: Object3D | null = null, eel: CellarSet['eel'] = null, steam: CellarSet['steam'] = null
  const [wetFrom, wetTo] = map.water, wide = o.fight ? 60 : wetTo - wetFrom + (one ? 0 : 6)
  if (o.fight ? true : has((wetFrom + wetTo) / 2, 20)) {
    const foam = drawn(152, 152, (g) => {
      const next = seeded(12)
      g.fillStyle = '#c98326'; g.fillRect(0, 0, 152, 152); speckle(g, 152, 152, ['#d9983a', '#b87320', '#e2a848'], 1500, next)
      for (let i = 0; i < 26; i++) { const x = next() * 152, y = next() * 152, n = 4 + next() * 9; for (let j = 0; j < n * 3; j++) { g.fillStyle = next() > 0.4 ? '#fff3cf' : '#ffe0a0'; g.fillRect(Math.round(x + (next() - 0.5) * n * 2.6), Math.round(y + (next() - 0.5) * n), 2, 1) } }
    }, [wide / 4, 1.5])
    water = new Mesh(new PlaneGeometry(wide, o.fight || !one ? 10.6 : 6.2), new MeshStandardMaterial({ map: foam, transparent: true, opacity: flooded({ ...o.cellar, floor: o.floor }) ? BEER.opacity : 0, roughness: 0.16, metalness: 0.1, emissive: '#6b3a06', emissiveIntensity: 0.35, depthWrite: false }))
    water.rotation.x = -Math.PI / 2; put(water, o.fight ? origin : (wetFrom + wetTo) / 2 - (one ? 0 : 3), 0.045, o.fight || !one ? -0.4 : 0)
  }

  if (one) {
    if (has(1.5)) { // Up to the inn, and a bit of daylight.
      for (const x of [1.1, 1.9]) put(box(0.1, 5.4, 0.1, wood, 0, 0, 0), x, 2.7, -2.75)
      for (let y = 0.4; y < 5; y += 0.45) put(box(0.8, 0.08, 0.1, wood, 0, 0, 0), 1.5, y, -2.72)
      const ray = new Mesh(new PlaneGeometry(2.2, 6), new MeshBasicMaterial({ color: '#cfe3ff', transparent: true, opacity: 0.13, blending: AdditiveBlending, depthWrite: false, side: DoubleSide })); put(ray, 1.6, 3, -2.5)
      const day = new PointLight('#cfe0ff', 0, 10, 1.6); glowing(day, 10, 1.6, 4.4, -1.4)
    }
    if (has(8.6)) { // The tap. It has a handle that's asking for it.
      tun(8.6, -2.95, 1.2, 'TAP')
      put(box(0.16, 0.16, 0.5, brass, 0, 0, 0), 8.6, 0.72, -2.7); put(box(0.42, 0.08, 0.08, brass, 0, 0, 0), 8.6, 0.88, -2.52)
      stream = put(new Mesh(new PlaneGeometry(0.14, 0.7), new MeshBasicMaterial({ color: '#f0b040', transparent: true, opacity: 0.85 })), 8.6, 0.35, -2.44); stream.visible = o.cellar.tap
      for (let x = 9.4; x < 14.6; x += 1.04) put(box(1, 0.07, 0.3, iron, 0, 0, 0), x, 0.035, -2.3)
      put(box(1.3, 0.62, 0.06, board(50, 24, [['PLEASE DO', 9, 'bold 7px monospace'], ['NOT', 18, 'bold 8px monospace']]), 0, 0, 0), 10.4, 1.5, -2.7); put(box(0.08, 1.5, 0.08, wood, 0, 0, 0), 10.4, 0.75, -2.74)
    }
    if (has(12.2) && clear(12.2, 2)) { put(barrel(0, 0), 11.9, 0.48, 2); put(barrel(0, 0, 0.7), 12.6, 0.35, 2.2) }
    if (has(30.6) && clear(30.6, 1.8)) { put(box(1.1, 0.9, 1, wood, 0, 0, 0), 30.1, 0.45, 1.8); put(box(0.9, 0.7, 0.8, dark, 0, 0, 0), 31.2, 0.35, 1.9); put(barrel(0, 0, 0.7), 30.2, 1.25, 1.8) }
    if (has(31.4) && !o.fight) {
      const g = new Group(), lid = new Group(); lid.name = 'lid'
      g.add(box(1, 0.48, 0.62, flat(planks(61, 32, 16, '#7a3f2c')), 0, 0.24, 0), box(0.13, 0.5, 0.65, brass, 0, 0.25, 0.01)); lid.add(box(1.02, 0.22, 0.64, flat(planks(62, 32, 16, '#8a4a33')), 0, 0.11, 0.32), box(0.15, 0.24, 0.67, brass, 0, 0.11, 0.32)); lid.position.set(0, 0.48, -0.32); lid.rotation.x = o.cellar.chest ? -1.9 : 0
      g.add(lid); chest = put(g, 31.4, 0, -6.4)
      glowing(new PointLight('#ff9a4a', 0, 7, 1.7), 7, 29.4, 1.5, -5.6)
      put(new Mesh(new CylinderGeometry(0.05, 0.06, 0.22, 8), new MeshStandardMaterial({ color: '#fff3d6' })), 29.4, 1.06, -6.5); put(barrel(0, 0), 29.4, 0.48, -6.5)
    }
  }
  /** An arch with somewhere else on the other side of it. */
  const arch = (x: number, lines: readonly (readonly [string, number, string])[], glow: string) => {
    put(box(2.4, 3.3, 0.5, stone, 0, 0, 0), x, 1.65, -2.95); put(box(1.5, 2.5, 0.52, new MeshBasicMaterial({ color: '#160d16' }), 0, 0, 0), x, 1.25, -2.94)
    for (let i = 0; i < 4; i++) put(box(1.4, 0.14, 0.1, stone, 0, 0, 0), x, 0.1 + i * 0.24, -2.66 - i * 0.004)
    put(box(1.7, 0.6, 0.08, board(64, 23, lines), 0, 0, 0), x, 2.95, -2.66); glowing(new PointLight(glow, 0, 6, 1.7), 5, x, 2.2, -1.9)
  }
  if (one && has(34.4)) arch(34.4, [['DOWN', 10, 'bold 9px monospace'], ['mind the wet', 19, '6px monospace']], '#8fb0ff')
  if (!one) {
    if (has(1.5)) arch(1.5, [['UP', 10, 'bold 9px monospace'], ['told you', 19, '6px monospace']], '#ffc88a')
    if (has(7.6)) { // The plug.
      chain = new Group(); for (let i = 0; i < 15; i++) { const link = box(0.11, 0.2, 0.05, iron, 0, 5.2 - i * 0.24, 0); link.rotation.y = i % 2 ? 1.57 : 0; chain.add(link) }
      const ring = new Mesh(new CylinderGeometry(0.2, 0.2, 0.08, 14, 1, true), brass); ring.rotation.x = Math.PI / 2; ring.position.y = 1.52; brass.side = DoubleSide; chain.add(ring); put(chain, 7.6, o.cellar.plug === 'pulled' ? -0.5 : 0, -2.5)
      put(box(1.7, 0.72, 0.06, board(64, 28, [['PLUG', 11, 'bold 10px monospace'], ['ask the brewer', 21, '6px monospace']]), 0, 0, 0), 9.2, 1.75, -2.7); put(box(0.08, 1.7, 0.08, wood, 0, 0, 0), 9.2, 0.85, -2.74)
    }
    if (has(13.4) && clear(13.4, -2.1)) { put(barrel(0, 0), 13.0, 0.48, -2.1); put(barrel(0, 0), 13.8, 0.48, -2.3); put(barrel(0, 0, 0.8), 13.4, 1.35, -2.2) }
    if (has(24.4) && clear(24.4, 2)) { put(barrel(0, 0), 24.1, 0.48, 2); put(box(0.7, 0.6, 0.7, wood, 0, 0, 0), 24.9, 0.3, 2.1) }
    if (has(20.6) || o.fight) { // A tub, a lid, and something in it that lights the room.
      const at = o.fight ? origin - 5.6 : 20.6, z = o.fight ? -2.5 : -2.4, tub = new Mesh(new CylinderGeometry(0.72, 0.6, 1, 16), wood); tub.castShadow = true; put(tub, at, 0.5, z)
      const glow = new Mesh(new CylinderGeometry(0.62, 0.62, 0.06, 16), new MeshBasicMaterial({ color: '#8ff4ff' })); put(glow, at, 0.98, z)
      const light = glowing(new PointLight('#6fe6ff', 0, 9, 1.6), 9, at, 1.7, z + 0.5)
      put(box(1.1, 0.5, 0.06, board(42, 19, [['GERALD', 8, 'bold 8px monospace'], ['do not pat', 16, '6px monospace']]), 0, 0, 0), at + 1.4, 1.3, z - 0.2); put(box(0.07, 1.2, 0.07, wood, 0, 0, 0), at + 1.4, 0.6, z - 0.24)
      eel = { light, glow, at: [at - origin, 1.05, z] }
    }
    if (map.spots.kettle && has(map.spots.kettle.x) && !o.fight) { // Copper, and warm, and nobody's.
      const x = map.spots.kettle.x, copper = new MeshStandardMaterial({ color: '#d87a42', roughness: 0.3, metalness: 0.4, emissive: '#5a1f08', emissiveIntensity: 0.5 })
      put(box(2.1, 0.9, 1.6, flat(bricks(9, ['#8a5a4a', '#966553'], '#4b302e')), 0, 0, 0), x, 0.45, -2.3); put(box(0.9, 0.5, 0.1, new MeshBasicMaterial({ color: '#2a0f08' }), 0, 0, 0), x, 0.36, -1.49)
      const pot = new Mesh(new SphereGeometry(1.0, 18, 12), copper); pot.scale.y = 0.82; pot.castShadow = true; put(pot, x, 1.55, -2.3); put(new Mesh(new CylinderGeometry(0.2, 0.5, 1.5, 12), copper), x, 2.8, -2.3); put(box(2.4, 0.2, 0.2, copper, 0, 0, 0), x + 1.1, 3.5, -2.3)
      const flame = drawn(22, 26, (g) => { for (const [c, w, y] of [['#ff6a2a', 20, 4], ['#ffa63c', 14, 9], ['#ffe58a', 8, 15]] as const) { g.fillStyle = c; for (let n = y; n < 26; n++) { const span = Math.round(w * Math.sin(((n - y) / (26 - y)) * 2.4 + 0.35)); g.fillRect(11 - span / 2, n, span, 1) } } })
      for (const dx of [-0.22, 0.2]) flames.push(put(new Mesh(new PlaneGeometry(0.42, 0.46), new MeshBasicMaterial({ map: flame, transparent: true, alphaTest: 0.2 })), x + dx, 0.36, -1.42))
      glowing(new PointLight('#ff9a4a', 0, 11, 1.6), 22, x, 1.0, -0.6)
      for (const [dx, z] of [[-1.7, -0.9], [1.8, -0.9]] as const) put(barrel(0, 0, 0.5), x + dx, 0.25, z)
      steam = [x - origin, 3.6, -2.3]
    }
    if (has(34.4)) arch(34.4, [['BRIDGE', 10, 'bold 9px monospace'], ['ring for the Champion', 19, '5px monospace']], '#ffd98a')
  }
  // Something close to the lens, for the focus to soften.
  for (const x of [3.8, 14.6, 23.4, 33]) if (has(x)) put(barrel(0, 0, 0.8), x, 0.4, 5.8)
  return { root, light: one ? CELLAR : DEEP, lamps, flags: [], sign: null, water, stream, chain, chest, flames, eel, steam }
}

const CELLAR: SceneLight = {
  key: { colour: '#ffe2bd', intensity: 3.1, from: [-7, 14, 13], to: [0, 0, 0], box: 20 },
  hemi: { sky: '#b3a8cc', ground: '#6a4a3c', intensity: 2.1 },
  fog: { colour: '#2c1a1e', density: 0.012 },
  sky: ['#1a0f14', '#22141a', '#2c1a1e', '#3a2222'],
  exposure: 1.16,
  post: { ...EVENING.post, bloomStrength: 0.42, bloomThreshold: 0.84, vignette: 0.36, saturation: 1.04 },
  rim: { strength: 0.8, dir: [-0.7, 0.7], colour: '#ffd9a6' },
}
const DEEP: SceneLight = {
  ...CELLAR,
  key: { ...CELLAR.key, colour: '#dfe2ff', intensity: 2.7 },
  hemi: { sky: '#8f94c8', ground: '#7a5a3a', intensity: 1.9 },
  fog: { colour: '#1c1a2c', density: 0.012 },
  sky: ['#12101c', '#181526', '#1c1a2c', '#2a2438'],
  rim: { strength: 0.9, dir: [-0.7, 0.7], colour: '#cfe6ff' },
}
