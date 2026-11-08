// The forest's room designs (Q10, DN6): 18 rooms the generator builds the forest dungeon's floors from. Generic geometry,
// written with a small helper so each room reads as its features. Sockets sit at level 0 on the room's edge; raised parts
// are reached by stairs inside the room. Each is checked by `parseRoomDesign` in tests.
import type { RoomDesign, RoomTag, Side, SpotKind } from '../world/design'

interface Rect { x: number; z: number; w: number; d: number }
interface Plan {
  id: string
  w: number
  d: number
  sockets: Side[]
  tags: RoomTag[]
  weight?: number
  pillars?: [number, number][]
  walls?: Rect[]
  voids?: Rect[]
  /** A raised part (level 1), and its stairs: a tile just outside it, climbing into it. */
  platform?: Rect & { stairs: { x: number; z: number; dir: 'N' | 'E' | 'S' | 'W' }[] }
  spots: [SpotKind, number, number][]
}

function room(p: Plan): RoomDesign {
  const cells: string[][] = Array.from({ length: p.d }, (_, z) => Array.from({ length: p.w }, (_, x) => (x === 0 || z === 0 || x === p.w - 1 || z === p.d - 1 ? '#' : '.')))
  const heights = Array.from({ length: p.d }, () => Array.from({ length: p.w }, () => '0'))
  const mid = (n: number) => Math.floor((n - 1) / 2)
  const at: Record<Side, number> = { n: mid(p.w), s: mid(p.w), e: mid(p.d), w: mid(p.d) }
  for (const side of p.sockets) {
    const [x, z] = side === 'n' ? [at.n, 0] : side === 's' ? [at.s, p.d - 1] : side === 'e' ? [p.w - 1, at.e] : [0, at.w]
    cells[z]![x] = '.'
  }
  const fill = (r: Rect, c: string) => { for (let z = r.z; z < r.z + r.d; z++) for (let x = r.x; x < r.x + r.w; x++) cells[z]![x] = c }
  for (const r of p.walls ?? []) fill(r, '#')
  for (const r of p.voids ?? []) fill(r, '_')
  for (const [x, z] of p.pillars ?? []) cells[z]![x] = '#'
  if (p.platform) {
    const q = p.platform
    for (let z = q.z; z < q.z + q.d; z++) for (let x = q.x; x < q.x + q.w; x++) heights[z]![x] = '1'
    for (const s of q.stairs) cells[s.z]![s.x] = s.dir
  }
  return {
    id: p.id, biome: 'forest', cells: cells.map((r) => r.join('')), ...(p.platform ? { heights: heights.map((r) => r.join('')) } : {}),
    sockets: p.sockets.map((side) => ({ side, at: at[side] })),
    spots: p.spots.map(([kind, x, z]) => ({ kind, x, z })), tags: p.tags, weight: p.weight ?? 5,
  }
}

const ALL: Side[] = ['n', 'e', 's', 'w']

export const FOREST_ROOMS: readonly RoomDesign[] = [
  // Start rooms: the entrance (stairs up), a waystone and a Spring.
  room({ id: 'forest-start-clearing', w: 12, d: 10, sockets: ALL, tags: ['start'],
    spots: [['entrance', 3, 2], ['waystone', 8, 2], ['spring', 5, 7], ['prop', 1, 1], ['prop', 10, 8], ['prop', 1, 8], ['prop', 10, 1]] }),
  room({ id: 'forest-start-ring', w: 13, d: 11, sockets: ALL, tags: ['start'], pillars: [[3, 3], [9, 3], [3, 7], [9, 7]],
    spots: [['entrance', 6, 2], ['waystone', 2, 5], ['spring', 10, 5], ['prop', 1, 1], ['prop', 11, 9], ['prop', 6, 8]] }),
  room({ id: 'forest-start-terrace', w: 14, d: 12, sockets: ['e', 's', 'w'], tags: ['start'],
    platform: { x: 3, z: 1, w: 8, d: 4, stairs: [{ x: 6, z: 5, dir: 'N' }, { x: 7, z: 5, dir: 'N' }] },
    spots: [['entrance', 4, 2], ['spring', 9, 2], ['waystone', 6, 8], ['prop', 1, 1], ['prop', 12, 1], ['prop', 1, 10], ['prop', 12, 10]] }),
  room({ id: 'forest-start-hollow', w: 10, d: 10, sockets: ['n', 'e', 's'], tags: ['start'], voids: [{ x: 1, z: 6, w: 2, d: 3 }],
    spots: [['entrance', 5, 2], ['waystone', 7, 5], ['spring', 4, 7], ['prop', 8, 8], ['prop', 1, 1]] }),
  // End rooms: the stairs down, and a spot for floor 3's mini-boss before them.
  room({ id: 'forest-end-gate', w: 12, d: 10, sockets: ALL, tags: ['end'],
    spots: [['exit-down', 6, 2], ['miniboss', 6, 5], ['chest', 2, 2], ['prop', 1, 8], ['prop', 10, 8], ['prop', 10, 1]] }),
  room({ id: 'forest-end-stair-hall', w: 14, d: 12, sockets: ['e', 's', 'w'], tags: ['end'],
    platform: { x: 4, z: 1, w: 6, d: 4, stairs: [{ x: 6, z: 5, dir: 'N' }, { x: 7, z: 5, dir: 'N' }] },
    spots: [['exit-down', 7, 2], ['miniboss', 6, 7], ['chest', 2, 2], ['prop', 1, 10], ['prop', 12, 10], ['prop', 12, 2]] }),
  room({ id: 'forest-end-roots', w: 11, d: 11, sockets: ALL, tags: ['end'], pillars: [[2, 2], [8, 2], [2, 8], [8, 8]],
    spots: [['exit-down', 5, 2], ['miniboss', 5, 5], ['prop', 1, 9], ['prop', 9, 9]] }),
  room({ id: 'forest-end-long', w: 15, d: 8, sockets: ['n', 'e', 'w'], tags: ['end'],
    spots: [['exit-down', 12, 3], ['miniboss', 9, 4], ['chest', 2, 5], ['prop', 1, 1], ['prop', 6, 6]] }),
  // Boss rooms: the chapter's boss stands in the middle of the far half.
  room({ id: 'forest-boss-glade', w: 16, d: 14, sockets: ALL, tags: ['boss-room'], weight: 5, pillars: [[3, 4], [12, 4], [3, 9], [12, 9]],
    spots: [['boss', 7, 4], ['prop', 1, 1], ['prop', 14, 1], ['prop', 1, 12], ['prop', 14, 12]] }),
  room({ id: 'forest-boss-dais', w: 16, d: 14, sockets: ['e', 's', 'w'], tags: ['boss-room'], weight: 5,
    platform: { x: 4, z: 1, w: 8, d: 5, stairs: [{ x: 7, z: 6, dir: 'N' }, { x: 8, z: 6, dir: 'N' }] },
    spots: [['boss', 7, 3], ['prop', 1, 1], ['prop', 14, 1], ['prop', 1, 12], ['prop', 14, 12]] }),
  // Ordinary rooms: chests and decorations, every shape.
  room({ id: 'forest-glade', w: 10, d: 9, sockets: ALL, tags: [], weight: 8, spots: [['chest', 2, 2], ['chest', 7, 6], ['prop', 1, 7], ['prop', 8, 1], ['prop', 4, 4]] }),
  room({ id: 'forest-pillared-hall', w: 14, d: 10, sockets: ALL, tags: ['large'], pillars: [[3, 3], [6, 3], [9, 3], [3, 6], [6, 6], [9, 6]],
    spots: [['chest', 12, 2], ['chest', 1, 8], ['prop', 12, 8], ['prop', 1, 1]] }),
  room({ id: 'forest-ledge', w: 13, d: 11, sockets: ['e', 's', 'w'], tags: [],
    platform: { x: 1, z: 1, w: 11, d: 3, stairs: [{ x: 3, z: 4, dir: 'N' }, { x: 9, z: 4, dir: 'N' }] },
    spots: [['chest', 6, 2], ['chest', 2, 8], ['prop', 1, 2], ['prop', 11, 2], ['prop', 10, 9]] }),
  room({ id: 'forest-ravine', w: 12, d: 10, sockets: ALL, tags: [], voids: [{ x: 1, z: 2, w: 3, d: 2 }, { x: 8, z: 6, w: 3, d: 2 }],
    spots: [['chest', 9, 2], ['chest', 2, 7], ['prop', 6, 4], ['prop', 5, 8]] }),
  room({ id: 'forest-thicket', w: 11, d: 11, sockets: ALL, tags: [], walls: [{ x: 2, z: 2, w: 2, d: 2 }, { x: 7, z: 7, w: 2, d: 2 }],
    spots: [['chest', 8, 2], ['chest', 2, 8], ['prop', 5, 5], ['prop', 1, 1], ['prop', 9, 9]] }),
  room({ id: 'forest-crossing', w: 9, d: 9, sockets: ALL, tags: ['small', 'corridor'], weight: 6, pillars: [[2, 2], [6, 2], [2, 6], [6, 6]],
    spots: [['chest', 4, 2], ['prop', 1, 1]] }),
  room({ id: 'forest-bend', w: 9, d: 9, sockets: ['n', 'e', 's'], tags: ['small'], walls: [{ x: 1, z: 1, w: 2, d: 3 }],
    spots: [['chest', 6, 6], ['prop', 6, 1]] }),
  room({ id: 'forest-dell', w: 12, d: 12, sockets: ALL, tags: ['rest'],
    platform: { x: 4, z: 4, w: 4, d: 4, stairs: [{ x: 5, z: 8, dir: 'N' }] },
    spots: [['chest', 5, 5], ['chest', 1, 1], ['prop', 10, 10], ['prop', 10, 1], ['prop', 1, 10]] }),
]
