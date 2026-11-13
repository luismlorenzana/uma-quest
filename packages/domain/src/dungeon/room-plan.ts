// A room design written as its features (Q10's helper, shared by every biome since Q24): a walled box with sockets at
// the middle of its sides, and walls, voids, pillars and one raised platform with its stairs. Sockets sit at level 0 on
// the room's edge; raised parts are reached by stairs inside the room. Each design is checked by `parseRoomDesign` in tests.
import type { RoomDesign, RoomTag, Side, SpotKind } from '../world/design'

export interface Rect { x: number; z: number; w: number; d: number }
export interface Plan {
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

/** A room design from its plan, in a biome. */
export function planRoom(biome: string, p: Plan): RoomDesign {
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
    id: p.id, biome, cells: cells.map((r) => r.join('')), ...(p.platform ? { heights: heights.map((r) => r.join('')) } : {}),
    sockets: p.sockets.map((side) => ({ side, at: at[side] })),
    spots: p.spots.map(([kind, x, z]) => ({ kind, x, z })), tags: p.tags, weight: p.weight ?? 5,
  }
}


/** All four sides. */
export const ALL: Side[] = ['n', 'e', 's', 'w']
