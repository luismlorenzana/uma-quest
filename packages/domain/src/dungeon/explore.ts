// Finding the way on a floor (Q11): which room a tile is in, the shortest walk by the step rule, and Auto-explore's next
// goal (DN26): the nearest room not yet seen, then the stairs down. Pure; breadth-first over at most 72 × 72 tiles.
import { canStep, type Grid, type Side, type Tile } from '../world/design'
import type { Floor, FloorRoom } from './generate'

const STEPS: readonly [Side, number, number][] = [['n', 0, -1], ['e', 1, 0], ['s', 0, 1], ['w', -1, 0]]

/** The room a tile is in, walls and sockets included; −1 in a corridor. */
export function roomAt(rooms: readonly Pick<FloorRoom, 'x' | 'z' | 'w' | 'd'>[], x: number, z: number): number {
  return rooms.findIndex((r) => x >= r.x && x < r.x + r.w && z >= r.z && z < r.z + r.d)
}

/** Steps from `from` to every tile by the step rule (stairs climb, ledges don't); −1 where she can't go. */
export function stepsFrom(g: Grid, from: Tile): Int32Array {
  const dist = new Int32Array(g.w * g.d).fill(-1)
  if (from.x < 0 || from.z < 0 || from.x >= g.w || from.z >= g.d) return dist
  dist[from.z * g.w + from.x] = 0
  const queue = [from]
  for (let i = 0; i < queue.length; i++) {
    const t = queue[i]!, d = dist[t.z * g.w + t.x]!
    for (const [side, dx, dz] of STEPS) {
      const n = { x: t.x + dx, z: t.z + dz }
      if (n.x < 0 || n.z < 0 || n.x >= g.w || n.z >= g.d || dist[n.z * g.w + n.x] !== -1 || !canStep(g, t, side)) continue
      dist[n.z * g.w + n.x] = d + 1
      queue.push(n)
    }
  }
  return dist
}

/** The shortest walk from `from` to `goal`, both included, or null when there's none. */
export function pathTo(g: Grid, from: Tile, goal: Tile): Tile[] | null {
  const dist = stepsFrom(g, goal)
  const at = (t: Tile) => (t.x < 0 || t.z < 0 || t.x >= g.w || t.z >= g.d ? -1 : dist[t.z * g.w + t.x]!)
  if (at(from) < 0) return null
  // Walk back down the distances from the goal: each step to a neighbour one nearer that she may step to.
  const path = [from]
  let t = from
  while (at(t) > 0) {
    const next = STEPS.map(([side, dx, dz]) => ({ side, n: { x: t.x + dx, z: t.z + dz } }))
      .find(({ side, n }) => at(n) === at(t) - 1 && canStep(g, t, side))
    if (!next) return null
    t = next.n
    path.push(t)
  }
  return path
}

export type ExploreGoal =
  | { kind: 'room'; room: number; path: Tile[] }
  | { kind: 'exit'; path: Tile[] }
  | { kind: 'done' }

/**
 * Auto-explore's next goal (DN26): the nearest room not yet seen (its reachable tile nearest its middle), then the stairs
 * down, stopping beside them. `done` when every room is seen and she stands by the stairs (or the floor has none).
 */
export function exploreGoal(g: Grid, floor: Pick<Floor, 'rooms' | 'spots'>, seen: (room: number) => boolean, from: Tile): ExploreGoal {
  const dist = stepsFrom(g, from)
  const steps = (x: number, z: number) => (x < 0 || z < 0 || x >= g.w || z >= g.d ? -1 : dist[z * g.w + x]!)
  let best: { room: number; tile: Tile; d: number } | null = null
  floor.rooms.forEach((r, room) => {
    if (seen(room)) return
    const cx = r.x + (r.w - 1) / 2, cz = r.z + (r.d - 1) / 2
    let pick: { tile: Tile; off: number; d: number } | null = null
    for (let z = r.z + 1; z < r.z + r.d - 1; z++) for (let x = r.x + 1; x < r.x + r.w - 1; x++) {
      const d = steps(x, z)
      if (d < 0) continue
      const off = Math.hypot(x - cx, z - cz)
      if (!pick || off < pick.off - 1e-9 || (Math.abs(off - pick.off) < 1e-9 && d < pick.d)) pick = { tile: { x, z }, off, d }
    }
    if (pick && (!best || pick.d < best.d)) best = { room, tile: pick.tile, d: pick.d }
  })
  if (best) {
    const b = best as { room: number; tile: Tile }
    const path = pathTo(g, from, b.tile)
    if (path) return { kind: 'room', room: b.room, path }
  }
  const exit = floor.spots.find((s) => s.kind === 'exit-down')
  if (!exit) return { kind: 'done' }
  const path = pathTo(g, from, exit)
  // Stop beside the stairs: going down is the player's call.
  if (!path || path.length <= 2) return { kind: 'done' }
  return { kind: 'exit', path: path.slice(0, -1) }
}
