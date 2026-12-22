// Stand-in figures, drawn in code until Stand-in Art's sets and then the real ones: one atlas a person, one cell a pose, at
// the look bible's one pixel scale (about 38 texels a metre, hard edges, a dark outline, one light from the left).
import type { PersonId, Way } from '@quest/domain/battle'

/** Texels a metre, for every figure and texture on this stage. */
export const TEXELS = 38
export const CELL = 128
export const FOOT = { x: 64, y: 118 } as const

export const HEROINE_POSES = ['ready', 'windup', 'strike', 'cast', 'hurt', 'kneel', 'win', 'guard', 'walk-1', 'walk-2', 'walk-3', 'walk-4'] as const
export const ORC_POSES = ['ready', 'shove', 'lift', 'broken', 'hurt', 'win', 'down', 'eat', 'walk-1', 'walk-2'] as const
export type HeroinePose = typeof HEROINE_POSES[number]
export type OrcPose = typeof ORC_POSES[number]

interface Body {
  /** Metres from the soles to the top of the head. */
  height: number
  bulk: number
  skin: string; hair: string; top: string; trim: string; hem: string; boots: string
  ears: 'horse' | 'orc' | 'imp'
  style: 'long' | 'tail' | 'bob' | 'braids'
  tusks?: boolean
  held?: 'axe' | 'sword' | 'bow' | 'lance' | 'fist'
  extra?: 'pauldrons' | 'cape' | 'hat' | 'hood' | 'veil' | 'helmet' | 'scarf' | 'apron' | 'glasses' | 'beret' | 'kerchief'
}
type Point = readonly [number, number]
interface Pose {
  lean: number; drop: number
  feet: readonly [Point, Point]; knees?: readonly [Point, Point]
  /** Elbow and hand of the far arm, then the near one, from her shoulder. */
  far: readonly [Point, Point]; near: readonly [Point, Point]
  held?: number; head?: number; eyes?: 'open' | 'fierce' | 'shut' | 'happy'; mouth?: 'line' | 'open' | 'smile'
}

// Units: a figure is 100 tall, feet at 0, up is negative, facing left. The orc is the same body, turned round.
const READY: Pose = { lean: 0, drop: 0, feet: [[-9, 0], [10, 0]], far: [[-9, 9], [-17, 2]], near: [[10, 11], [6, 21]], held: 27, eyes: 'fierce' }
const HEROINE: Record<HeroinePose, Pose> = {
  ready: READY,
  windup: { lean: 9, drop: 2, feet: [[-13, 0], [13, 0]], far: [[-9, 6], [-15, -4]], near: [[12, 3], [19, -9]], held: 48, eyes: 'fierce' },
  strike: { lean: -20, drop: 5, feet: [[-21, 0], [15, 0]], far: [[-6, 10], [2, 17]], near: [[-12, 5], [-24, 4]], held: -82, eyes: 'fierce', mouth: 'open' },
  cast: { lean: -4, drop: 0, feet: [[-10, 0], [10, 0]], far: [[-11, -2], [-23, -9]], near: [[10, 9], [15, 19]], held: 25, eyes: 'fierce', mouth: 'open' },
  hurt: { lean: 17, drop: 3, feet: [[-6, 0], [16, 0]], far: [[-4, 12], [4, 19]], near: [[11, 8], [20, 3]], held: 60, head: 8, eyes: 'shut', mouth: 'open' },
  kneel: { lean: -9, drop: 21, feet: [[-13, 0], [21, -1]], knees: [[-15, -24], [6, -2]], far: [[-9, 11], [-14, 24]], near: [[10, 11], [9, 23]], held: 24, head: -9, eyes: 'shut' },
  guard: { lean: 6, drop: 6, feet: [[-14, 0], [14, 0]], far: [[-11, 5], [-13, -9]], near: [[-2, 10], [-15, 3]], held: -4, head: 4, eyes: 'fierce' },
  'walk-1': { lean: -4, drop: 1, feet: [[-15, 0], [14, -2]], far: [[4, 12], [11, 19]], near: [[2, 12], [-7, 19]], held: 34, eyes: 'open' },
  'walk-2': { lean: -4, drop: -1, feet: [[-1, 0], [8, -8]], far: [[0, 13], [1, 23]], near: [[4, 12], [3, 22]], held: 30, eyes: 'open' },
  'walk-3': { lean: -4, drop: 1, feet: [[13, -2], [-14, 0]], far: [[-6, 11], [-15, 17]], near: [[9, 11], [13, 19]], held: 26, eyes: 'open' },
  'walk-4': { lean: -4, drop: -1, feet: [[7, -8], [0, 0]], far: [[0, 13], [1, 23]], near: [[4, 12], [3, 22]], held: 30, eyes: 'open' },
  win: { lean: 3, drop: 0, feet: [[-7, 0], [8, 0]], far: [[-9, 10], [-3, 20]], near: [[8, -8], [10, -25]], held: 4, eyes: 'happy', mouth: 'smile' },
}
const ORC: Record<OrcPose, Pose> = {
  ready: { lean: -3, drop: 0, feet: [[-11, 0], [12, 0]], far: [[-14, 6], [-22, -3]], near: [[-4, 14], [-19, 15]], eyes: 'open', mouth: 'smile' },
  shove: { lean: -15, drop: 4, feet: [[-20, 0], [16, 0]], far: [[-15, 1], [-30, -1]], near: [[-9, 8], [-28, 9]], eyes: 'happy', mouth: 'open' },
  lift: { lean: 2, drop: 2, feet: [[-13, 0], [13, 0]], far: [[-14, -9], [-12, -31]], near: [[13, -9], [12, -31]], eyes: 'open', mouth: 'smile' },
  broken: { lean: 13, drop: 27, feet: [[-27, -1], [-19, 0]], knees: [[-19, -20], [-8, -21]], far: [[-9, 11], [-16, 20]], near: [[11, 11], [16, 23]], head: 10, eyes: 'shut', mouth: 'open' },
  hurt: { lean: 12, drop: 2, feet: [[-8, 0], [16, 0]], far: [[-14, 4], [-21, -6]], near: [[4, 13], [-9, 17]], eyes: 'shut', mouth: 'open' },
  win: { lean: 0, drop: 0, feet: [[-11, 0], [11, 0]], far: [[-15, -2], [-14, -18]], near: [[13, 9], [6, 21]], eyes: 'happy', mouth: 'smile' },
  eat: { lean: -5, drop: 24, feet: [[-25, -1], [-17, 0]], knees: [[-18, -19], [-8, -20]], far: [[-11, 5], [-15, -5]], near: [[-2, 11], [-13, 0]], eyes: 'happy', mouth: 'open' },
  'walk-1': { lean: -11, drop: 2, feet: [[-17, 0], [17, -3]], far: [[-11, 6], [-20, -2]], near: [[8, 11], [14, 17]], eyes: 'open', mouth: 'open' },
  'walk-2': { lean: -11, drop: 0, feet: [[9, -8], [-3, 0]], far: [[-6, 11], [-13, 16]], near: [[2, 12], [-6, 18]], eyes: 'open', mouth: 'open' },
  down: { lean: 6, drop: 27, feet: [[-27, -1], [-18, 0]], knees: [[-19, -20], [-8, -21]], far: [[-13, 3], [-16, -12]], near: [[11, 11], [15, 23]], eyes: 'happy', mouth: 'smile' },
}

const LOOKS: Readonly<Record<Way, Body>> = {
  warrior: { height: 1.76, bulk: 1.05, skin: '#f6c9a8', hair: '#8f2f2b', top: '#c8402f', trim: '#f0c25a', hem: '#7a2424', boots: '#4a2b26', ears: 'horse', style: 'tail', held: 'axe', extra: 'pauldrons' },
  spellblade: { height: 1.72, bulk: 0.96, skin: '#f8d3b6', hair: '#2f5f9e', top: '#3a7fc2', trim: '#e8eef6', hem: '#23406e', boots: '#2a2f45', ears: 'horse', style: 'long', held: 'sword', extra: 'cape' },
  mage: { height: 1.66, bulk: 0.92, skin: '#fbd9c2', hair: '#c7a6e8', top: '#7a4db0', trim: '#f0d58a', hem: '#4b2c78', boots: '#35213f', ears: 'horse', style: 'bob', held: 'fist', extra: 'hat' },
  summoner: { height: 1.7, bulk: 0.95, skin: '#e9b48c', hair: '#5d3a22', top: '#3f8d5a', trim: '#e9cf8a', hem: '#255a3b', boots: '#4b3524', ears: 'horse', style: 'braids', held: 'bow', extra: 'hood' },
  healer: { height: 1.7, bulk: 0.95, skin: '#f9d0ac', hair: '#e8b04a', top: '#f3ead8', trim: '#d9902f', hem: '#c9893a', boots: '#6b4a34', ears: 'horse', style: 'long', held: 'lance', extra: 'veil' },
}
const BRUISER: Body = { height: 2.34, bulk: 1.5, skin: '#86ac63', hair: '#43285a', top: '#8a4a34', trim: '#d8b070', hem: '#5a3b50', boots: '#3f2c26', ears: 'orc', style: 'braids', tusks: true }

/** The toll gate's crew: one people, nobody the same. */
const CREW: Readonly<Record<string, Body>> = {
  bruiser: BRUISER,
  'hand-1': { ...BRUISER, height: 2.08, bulk: 1.3, hair: '#a8483a', top: '#5d6f8a', trim: '#c9d2de', hem: '#3a4458', style: 'tail', extra: 'scarf' },
  'hand-2': { ...BRUISER, height: 2.16, bulk: 1.42, skin: '#9ab86a', hair: '#2c2a38', top: '#a87a3a', trim: '#f0dca8', hem: '#6a4426', style: 'bob' },
  'hand-3': { ...BRUISER, height: 2.0, bulk: 1.26, skin: '#74a070', hair: '#d6b25c', top: '#6d4a7e', trim: '#e2c7f0', hem: '#402a4c', style: 'braids', extra: 'scarf' },
  brewer: { ...BRUISER, height: 2.26, bulk: 1.46, skin: '#8fb26a', hair: '#e8e0d0', top: '#7a4a2a', trim: '#f0dfba', hem: '#4a2f22', style: 'braids', extra: 'apron' },
  cooper: { ...BRUISER, height: 2.3, bulk: 1.52, skin: '#a3b878', hair: '#7a3a2a', top: '#4f6a4a', trim: '#e8c26a', hem: '#2f3f34', style: 'bob', extra: 'kerchief' },
  sergeant: { ...BRUISER, height: 2.42, bulk: 1.55, skin: '#7f9f52', hair: '#6a2430', top: '#8f2f35', trim: '#f0c25a', hem: '#3c2430', style: 'tail', extra: 'helmet' },
}

/** The town by the bridge: eight people worth meeting, and nobody the same shape. */
const plain = { bulk: 0.98, skin: '#f6c9a8', boots: '#4a3428', ears: 'horse' } as const
const FOLK: Readonly<Record<PersonId, Body>> = {
  porter: { ...plain, height: 1.98, bulk: 1.36, skin: '#c98a5e', hair: '#3a2a26', top: '#8a6a45', trim: '#e6d3a8', hem: '#4c3a3a', style: 'tail', extra: 'scarf' },
  barkeep: { ...plain, height: 1.74, bulk: 1.02, hair: '#7d3b4c', top: '#4a3f63', trim: '#f0e6d2', hem: '#33294a', style: 'bob', extra: 'apron' },
  clerk: { ...plain, height: 1.6, bulk: 0.9, skin: '#e79aa6', hair: '#2f2338', top: '#b8894a', trim: '#f6e7c0', hem: '#5a2f45', boots: '#3a2030', ears: 'imp', style: 'bob', extra: 'glasses' },
  smith: { ...plain, height: 1.86, bulk: 1.28, skin: '#9c6240', hair: '#2a2430', top: '#3f6a8a', trim: '#e0c79a', hem: '#28455e', style: 'braids', extra: 'apron' },
  washerwoman: { ...plain, height: 1.7, bulk: 1.12, skin: '#fbdcc6', hair: '#b9853c', top: '#6f9fc0', trim: '#f4f0e4', hem: '#46688a', style: 'bob', extra: 'kerchief' },
  mum: { ...BRUISER, height: 1.98, bulk: 1.42, skin: '#93b06e', hair: '#d8d3cc', top: '#a8566a', trim: '#fbf0dc', hem: '#6b3548', style: 'bob', extra: 'kerchief' },
  artist: { ...plain, height: 1.68, bulk: 0.92, skin: '#d99a6c', hair: '#e7e2ea', top: '#e2d6c0', trim: '#b8323e', hem: '#3f3a58', style: 'long', extra: 'beret' },
  guard: { ...BRUISER, height: 2.12, bulk: 1.36, skin: '#7fa668', hair: '#2f3a5a', top: '#5b6a86', trim: '#d9b45a', hem: '#33405a', style: 'braids', extra: 'helmet' },
}

type G = CanvasRenderingContext2D
const path = (g: G, d: string, fill: string) => { g.fillStyle = fill; g.fill(new Path2D(d)) }
function limb(g: G, points: readonly Point[], width: number, colour: string) {
  g.strokeStyle = colour; g.lineWidth = width; g.lineCap = 'round'; g.lineJoin = 'round'
  g.beginPath(); points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke()
}

function person(g: G, b: Body, p: Pose): void {
  const k = b.bulk, hip = -47 + p.drop, shoulder = hip - 29
  const mid = (hipX: number, foot: Point, i: 0 | 1): Point => p.knees?.[i] ?? [(hipX + foot[0]) / 2 - 3, (hip + foot[1]) / 2]
  if (b.ears === 'imp') { limb(g, [[4, hip], [17, hip + 9], [22, hip - 3], [19, hip - 12]], 2.6, '#7a3348'); path(g, `M14 ${hip - 11}L19 ${hip - 20}L24 ${hip - 11}Z`, '#7a3348') }
  // The tail and the long hair go behind everything.
  if (b.ears === 'horse') path(g, `M5 ${hip - 1}C22 ${hip - 6} 31 ${hip + 13} 25 ${Math.min(-3, hip + 37)}C21 ${hip + 26} 15 ${hip + 13} 4 ${hip + 7}Z`, b.hair)
  const legs = (i: 0 | 1, shade: number) => {
    const hx = (i ? 4.5 : -4.5) * k, foot = p.feet[i], knee = mid(hx, foot, i)
    limb(g, [[hx, hip], knee], 10.5 * k, mixed(b.skin, '#5a2f3a', shade))
    const boot: Point = [knee[0] + (foot[0] - knee[0]) * 0.12, knee[1] + (foot[1] - knee[1]) * 0.12]
    limb(g, [boot, [foot[0], foot[1] - 3]], 9 * k, mixed(b.boots, '#000', shade * 0.6))
    limb(g, [[foot[0] - 4 * k, foot[1] - 2.5], [foot[0] + 1, foot[1] - 2.5]], 5, mixed(b.boots, '#000', shade * 0.6))
    limb(g, [[boot[0] - 4 * k, boot[1]], [boot[0] + 4 * k, boot[1]]], 2.5, b.trim)
  }
  legs(1, 0.28)
  legs(0, 0)
  g.save()
  g.translate(0, hip); g.rotate((p.lean * Math.PI) / 180); g.translate(0, -hip)
  const S = shoulder
  if (b.extra === 'cape') path(g, `M-6 ${S - 1}L9 ${S - 1}C19 ${S + 18} 23 ${S + 36} 20 ${S + 54}L6 ${S + 50}Z`, b.hem)
  if (b.style === 'long') path(g, `M-9 ${S - 18}C-3 ${S - 30} 13 ${S - 27} 14 ${S - 12}C17 ${S + 6} 15 ${S + 20} 11 ${S + 30}L2 ${S + 22}Z`, b.hair)
  if (b.style === 'tail') path(g, `M4 ${S - 24}C20 ${S - 30} 25 ${S - 10} 19 ${S + 14}C16 ${S + 2} 12 ${S - 8} 3 ${S - 14}Z`, b.hair)
  if (b.style === 'braids') { limb(g, [[8, S - 10], [12, S + 4], [11, S + 19]], 5, b.hair); limb(g, [[10, S + 16], [12, S + 17]], 5.5, b.trim) }
  const arm = (points: readonly [Point, Point], sx: number, shade: number) => {
    const from: Point = [sx, S + 3], elbow: Point = [sx + points[0][0] * k, S + 3 + points[0][1]], hand: Point = [sx + points[1][0] * k, S + 3 + points[1][1]]
    limb(g, [from, elbow, hand], 7 * k, mixed(b.skin, '#5a2f3a', shade))
    limb(g, [[elbow[0] + (hand[0] - elbow[0]) * 0.35, elbow[1] + (hand[1] - elbow[1]) * 0.35], hand], 7.5 * k, mixed(b.boots, '#000', shade * 0.5))
    return hand
  }
  arm(p.far, -6 * k, 0.26)
  // Her body: shoulders, a waist, hips, then a short split skirt.
  path(g, `M${-9 * k} ${S}Q0 ${S - 4} ${9 * k} ${S}L${8 * k} ${S + 9}L${5.5 * k} ${S + 18}L${10 * k} ${hip + 1}L${-10 * k} ${hip + 1}L${-6 * k} ${S + 18}L${-11 * k} ${S + 9}Z`, b.top)
  path(g, `M${-9 * k} ${S + 0.5}Q${-3 * k} ${S + 6} ${3 * k} ${S - 1}L${-1 * k} ${S - 5}L${-6 * k} ${S - 3}Z`, b.skin)
  path(g, `M${-6.5 * k} ${S + 14}L${6 * k} ${S + 14}L${6 * k} ${S + 18}L${-6.5 * k} ${S + 18}Z`, b.trim)
  path(g, `M${-10.5 * k} ${hip - 3}L${10.5 * k} ${hip - 3}L${13.5 * k} ${hip + 10}L${4 * k} ${hip + 11}L${1 * k} ${hip + 3}L${-4 * k} ${hip + 11}L${-13 * k} ${hip + 9}Z`, b.hem)
  if (b.extra === 'pauldrons') { path(g, `M${5 * k} ${S - 4}h9l2 9h-11z`, '#c3ccd8'); path(g, `M${-13 * k} ${S - 3}h8v7h-9z`, '#a7b1bf') }
  if (b.extra === 'apron' || b.extra === 'kerchief') { path(g, `M${-7 * k} ${S + 7}L${3.5 * k} ${S + 7}L${4 * k} ${S + 17}L${6.5 * k} ${hip + 13}L${-11 * k} ${hip + 13}L${-7 * k} ${S + 17}Z`, b.trim) }
  if (b.extra === 'hood') path(g, `M-10 ${S - 3}Q0 ${S + 7} 11 ${S - 3}L13 ${S + 4}Q0 ${S + 12} -12 ${S + 3}Z`, b.hem)
  if (b.extra === 'scarf') { path(g, `M${-8 * k} ${S - 4}Q0 ${S + 5} ${8 * k} ${S - 4}L${9 * k} ${S + 2}Q0 ${S + 11} ${-9 * k} ${S + 2}Z`, b.trim); path(g, `M${5 * k} ${S + 2}l6 14l-6 1z`, b.trim) }
  // Her head.
  g.save()
  g.translate(-1, S - 4); g.rotate((((p.head ?? 0) - p.lean * 0.7) * Math.PI) / 180)
  limb(g, [[0, 2], [0, -4]], 5.5 * k, mixed(b.skin, '#5a2f3a', 0.2))
  if (b.ears === 'horse') {
    path(g, 'M1 -19C1 -28 7 -33 11 -34C13 -28 12 -22 9 -16Z', b.hair); path(g, 'M4 -21C4.5 -27 8 -30 10 -31C11 -27 10 -23 8 -19Z', '#f2b8b0')
    path(g, 'M-9 -18C-12 -26 -11 -31 -9 -34C-4 -31 -1 -26 -1 -20Z', b.hair); path(g, 'M-7.5 -21C-9.5 -26 -9 -29 -8 -31C-5 -29 -3 -25 -3 -21Z', '#f2b8b0')
  } else if (b.ears === 'imp') {
    path(g, 'M5 -13L15 -17L8 -8Z', b.skin)
    path(g, 'M4 -21C4 -29 9 -33 15 -32C11 -30 10 -26 10 -20Z', '#5a2436'); path(g, 'M-8 -20C-9 -28 -6 -32 -1 -33C-4 -29 -4 -25 -3 -21Z', '#7a3348')
  } else path(g, 'M5 -13L18 -18L8 -7Z', b.skin)
  path(g, 'M-9.5 -12C-10 -24 9 -24 9 -12C9 -4 3 -1 -2 -1C-7 -1 -9.5 -5 -9.5 -12Z', b.skin)
  path(g, 'M-10.5 -13C-12 -28 13 -28 11 -9C10 -5 8 -3 6 -4C8 -9 6 -14 2 -16C-2 -13 -7 -12 -10.5 -13Z', b.hair)
  if (b.style === 'bob') path(g, 'M5 -16C13 -14 13 -3 9 1L4 -2Z', b.hair)
  if (b.extra === 'hat') { path(g, 'M-17 -17Q0 -25 17 -16Q14 -12 0 -15Q-12 -14 -17 -17Z', b.hem); path(g, 'M-8 -19L-2 -37L13 -43L8 -18Z', b.hem); path(g, 'M-8 -19L8 -18L7.5 -22L-7 -23Z', b.trim) }
  if (b.extra === 'veil') path(g, 'M-8 -21C0 -26 11 -24 12 -14L15 8L9 4L7 -12C4 -18 -2 -20 -8 -21Z', '#fff6e2')
  if (b.extra === 'helmet') { path(g, 'M-11 -14C-12 -29 12 -29 11 -13L7 -15L-7 -16Z', '#8f98a6'); path(g, 'M-11 -14L11 -13L11 -16L-11 -17.5Z', b.trim); path(g, 'M-1 -27L1 -36L4 -27Z', b.trim) }
  if (b.extra === 'beret') { path(g, 'M-12 -19C-13 -28 5 -33 14 -25C17 -21 13 -17 8 -18Z', b.trim); path(g, 'M2 -29L4 -34L6 -29Z', b.trim) }
  if (b.extra === 'kerchief') { path(g, 'M-10 -16C-11 -28 11 -28 11 -14L6 -19Z', b.trim); path(g, 'M9 -18L18 -20L15 -13Z', b.trim) }
  const ink = '#2a1622'
  const eye = (x: number) => {
    if (p.eyes === 'shut') path(g, `M${x - 1.5} -10h4v1.7h-4z`, ink)
    else if (p.eyes === 'happy') path(g, `M${x - 1.5} -9l2 -2.5 2 2.5 -0.8 0.9 -1.2 -1.3 -1.2 1.3z`, ink)
    else { path(g, `M${x} -13h2.9v5.5h-2.9z`, ink); path(g, `M${x + 1.6} -12.5h1.3v2h-1.3z`, '#fff') }
    if (p.eyes === 'fierce') path(g, `M${x - 1.5} -15.5l5 1.3v1.5l-5 -1.3z`, ink)
  }
  eye(-7.5); eye(-0.5)
  if (b.extra === 'glasses') { g.strokeStyle = '#2a1622'; g.lineWidth = 1.4; g.strokeRect(-9, -14, 5.5, 6); g.strokeRect(-2, -14, 5.5, 6); path(g, 'M-3.5 -12h1.5v1.2h-1.5z', ink) }
  if (p.mouth === 'open') path(g, 'M-5 -5.5h4v2.8h-4z', '#8c2f3a')
  else path(g, p.mouth === 'smile' ? 'M-6 -5.5l2.5 1.7 3-1.7v1.5l-3 1.7-2.5-1.7z' : 'M-5 -5h3.5v1.3h-3.5z', '#8c3a3a')
  if (b.tusks) { path(g, 'M-7 -3.5l1.2-4.5 1.6 4.5z', '#fff8e8'); path(g, 'M-1.5 -3l1.4-4.5 1.6 4.5z', '#fff8e8') }
  g.restore()
  const hand = near()
  function near(): Point {
    if (b.held && b.held !== 'fist') {
      // What she holds goes under her near hand.
      const at: Point = [6 * k + p.near[1][0] * k, S + 3 + p.near[1][1]]
      g.save(); g.translate(at[0], at[1]); g.rotate(((p.held ?? 0) * Math.PI) / 180); HELD[b.held](g); g.restore()
    }
    return arm(p.near, 6 * k, 0)
  }
  if (b.held === 'fist') { g.fillStyle = b.trim; g.fillRect(hand[0] - 4.5, hand[1] - 4.5, 9, 9) }
  g.restore()
}

const HELD: Record<'axe' | 'sword' | 'bow' | 'lance', (g: G) => void> = {
  axe: (g) => { limb(g, [[0, 22], [0, -44]], 4, '#7b5230'); path(g, 'M-2 -46L3 -46L3 -26L-2 -28C-9 -20 -20 -22 -23 -30C-19 -33 -19 -41 -22 -46C-16 -51 -7 -51 -2 -46Z', '#aeb9c8'); path(g, 'M-22 -46C-19 -41 -19 -33 -23 -30L-19 -30C-16 -34 -16 -41 -18 -46Z', '#eef3fa') },
  sword: (g) => { path(g, 'M-2.5 -6L-2.5 -46L0 -52L2.5 -46L2.5 -6Z', '#dfe8f4'); path(g, 'M-2.5 -6L-2.5 -46L0 -52L0 -6Z', '#fff'); path(g, 'M-8 -8h16v4h-16z', '#e0b049'); limb(g, [[0, -3], [0, 7]], 4, '#3a2a4a') },
  bow: (g) => { g.strokeStyle = '#8a5a30'; g.lineWidth = 4; g.beginPath(); g.moveTo(5, -31); g.quadraticCurveTo(-15, 0, 5, 31); g.stroke(); g.strokeStyle = '#f3ead8'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(5, -31); g.lineTo(5, 31); g.stroke() },
  lance: (g) => { limb(g, [[0, 30], [0, -48]], 3.6, '#8a6238'); path(g, 'M-5 -46L0 -64L5 -46Z', '#dfe8f4'); path(g, 'M0 -64L5 -46L0 -46Z', '#fff'); path(g, 'M-6 -46h12v3.5h-12z', '#d9902f') },
}

function mixed(a: string, b: string, t: number): string {
  if (!t) return a
  const [p, q] = [a, b].map((c) => { const h = c.length === 4 ? [...c.slice(1)].map((x) => x + x).join('') : c.slice(1); return [0, 2, 4].map((i) => Number.parseInt(h.slice(i, i + 2), 16)) })
  return `rgb(${p!.map((v, i) => Math.round(v + (q![i]! - v) * t)).join(' ')})`
}

/** Hard edges, a lit side, a shaded side and a dark outline: what makes a drawing read as pixel art beside the world. */
function pixelate(g: G, x0: number): void {
  const image = g.getImageData(x0, 0, CELL, CELL), px = image.data, solid = new Uint8Array(CELL * CELL)
  for (let i = 0; i < solid.length; i++) solid[i] = px[i * 4 + 3]! > 120 ? 1 : 0
  const at = (x: number, y: number) => (x < 0 || y < 0 || x >= CELL || y >= CELL ? 0 : solid[y * CELL + x]!)
  for (let y = 0; y < CELL; y++) {
    for (let x = 0; x < CELL; x++) {
      const i = (y * CELL + x) * 4
      if (!solid[y * CELL + x]) {
        const edge = at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1)
        if (edge) { px[i] = 38; px[i + 1] = 20; px[i + 2] = 32 }
        px[i + 3] = edge ? 255 : 0
        continue
      }
      const lit = !at(x - 2, y - 1) || !at(x - 1, y - 2), dark = !at(x + 3, y + 1) || !at(x + 1, y + 3)
      const by = lit ? 1.2 : dark ? 0.76 : 1, warm = lit ? 12 : dark ? -6 : 0
      px[i] = Math.min(255, px[i]! * by + warm); px[i + 1] = Math.min(255, px[i + 1]! * by); px[i + 2] = Math.min(255, px[i + 2]! * by + (dark ? 14 : 0))
      px[i + 3] = 255
    }
  }
  g.putImageData(image, x0, 0)
}

export interface FigureAtlas<P extends string> { image: HTMLCanvasElement; frame: Readonly<Record<P, { x: number; y: number }>>; height: number }

function atlas<P extends string>(b: Body, poses: readonly P[], table: Record<P, Pose>, faces: 'left' | 'right'): FigureAtlas<P> {
  const image = document.createElement('canvas')
  image.width = CELL * poses.length; image.height = CELL
  const g = image.getContext('2d', { willReadFrequently: true })!
  const scale = (b.height * TEXELS) / 100
  poses.forEach((pose, i) => {
    g.save()
    g.beginPath(); g.rect(i * CELL, 0, CELL, CELL); g.clip()
    g.translate(i * CELL + FOOT.x, FOOT.y); g.scale(faces === 'left' ? scale : -scale, scale)
    person(g, b, table[pose])
    g.restore()
    pixelate(g, i * CELL)
  })
  return { image, frame: Object.fromEntries(poses.map((p, i) => [p, { x: i * CELL, y: 0 }])) as Record<P, { x: number; y: number }>, height: CELL / TEXELS }
}

export const heroineAtlas = (way: Way): FigureAtlas<HeroinePose> => atlas(LOOKS[way], HEROINE_POSES, HEROINE, 'left')
export const foeAtlas = (id: string): FigureAtlas<OrcPose> => atlas(CREW[id] ?? FOLK[id as PersonId] ?? BRUISER, ORC_POSES, ORC, 'right')
export const foeHeight = (id: string): number => (CREW[id] ?? FOLK[id as PersonId] ?? BRUISER).height

/** Somebody in town: she stands easy, and takes things well or badly. */
const FOLK_POSES = ['ready', 'win', 'hurt', 'guard', 'kneel', 'cast'] as const
export function folkAtlas(id: PersonId): FigureAtlas<typeof FOLK_POSES[number]> {
  const easy = Object.fromEntries(FOLK_POSES.map((p) => [p, p === 'ready' ? { ...HEROINE.ready, far: [[-8, 10], [-5, 21]], eyes: 'open', mouth: 'smile' } : HEROINE[p]])) as Record<typeof FOLK_POSES[number], Pose>
  return atlas(FOLK[id], FOLK_POSES, easy, 'left')
}
export const folkHeight = (id: PersonId): number => FOLK[id].height

/** Neighbours who came to watch. */
export function neighbourAtlas(n: number): FigureAtlas<'ready' | 'win'> {
  const pick = <T,>(list: readonly T[]) => list[n % list.length]!
  const look: Body = { height: 1.6 + (n % 3) * 0.06, bulk: 0.95, skin: pick(['#f6c9a8', '#d99a6c', '#fbdcc6', '#a9683f']), hair: pick(['#5a3a2a', '#d8b25a', '#7f8c9a', '#2c2430']), top: pick(['#b9835a', '#7f97b8', '#c9b06a', '#a4586a']), trim: '#efe3c8', hem: pick(['#6d4a3a', '#4c5c7a', '#7d6a35', '#6a3444']), boots: '#4a3428', ears: 'horse', style: pick(['bob', 'long', 'braids', 'tail']) }
  return atlas(look, ['ready', 'win'], { ready: { ...HEROINE.ready, eyes: 'open', held: 0 }, win: { ...HEROINE.win } }, n % 2 ? 'left' : 'right')
}

/** Her head, cropped from her own figure, for the ribbon and her card. */
export function faceOf(a: FigureAtlas<string>, height: number, pose = 'ready'): string {
  const c = document.createElement('canvas'), size = 30, tall = height * TEXELS
  c.width = c.height = size
  c.getContext('2d')!.drawImage(a.image, a.frame[pose]!.x + FOOT.x - size / 2, FOOT.y - tall * 0.9 - size / 2, size, size, 0, 0, size, size)
  return c.toDataURL()
}
export const HEROINE_HEIGHT = (way: Way): number => LOOKS[way].height
/** One whole pose, trimmed to a tall picture, for a menu. */
export function stillOf(a: FigureAtlas<string>, pose = 'ready'): string {
  const c = document.createElement('canvas')
  c.width = 56; c.height = 88
  c.getContext('2d')!.drawImage(a.image, a.frame[pose]!.x + FOOT.x - 26, FOOT.y - 85, 56, 88, 0, 0, 56, 88)
  return c.toDataURL()
}
