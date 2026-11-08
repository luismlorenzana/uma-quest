// A run's floor pieces (Q11): the entrance, the stairs down, the Spring, the waystone, the chests and the visible foes,
// with their run ids; which one is in reach; and where the party arrives beside one. Pure.
import { gridOf, type Floor, type SpotKind, type Tile } from '@quest/domain'

export type PieceKind = Exclude<SpotKind, 'prop'>
export interface Piece { kind: PieceKind; x: number; z: number; id: string }
interface Point { x: number; z: number }

/** Every piece of a floor; a chest's id is its floor and its place among the floor's chests (`3.0`, `3.1` …). */
export function floorPieces(floor: Pick<Floor, 'floor' | 'spots'>): Piece[] {
  let chest = 0
  return floor.spots.flatMap((s) => (s.kind === 'prop' ? [] : [{
    kind: s.kind, x: s.x, z: s.z, id: s.kind === 'chest' ? `${floor.floor}.${chest++}` : `${floor.floor}.${s.kind}`,
  }]))
}

/** How far the leader stands from a piece's middle, in tiles. */
export const reachOf = (p: Point & { kind?: string }, at: Point): number => Math.hypot(p.x + 0.5 - at.x, p.z + 0.5 - at.z)

/** The piece nearest the leader within `reach` tiles that `usable` allows, or null. */
export function pieceNear(pieces: readonly Piece[], at: Point, reach: number, usable: (p: Piece) => boolean = () => true): Piece | null {
  let best: Piece | null = null
  for (const p of pieces) if (usable(p) && reachOf(p, at) <= reach && (!best || reachOf(p, at) < reachOf(best, at))) best = p
  return best
}

/** A free floor tile beside a piece to arrive on: in front of it first (toward the camera), then the sides, then behind;
 * never on another piece or decoration. */
export function besideTile(floor: Pick<Floor, 'cells' | 'heights' | 'spots'>, at: Tile): Tile {
  const g = gridOf(floor)
  const taken = new Set(floor.spots.map((s) => `${s.x},${s.z}`))
  for (const [dx, dz] of [[0, 1], [1, 0], [-1, 0], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]] as const) {
    const t = { x: at.x + dx, z: at.z + dz }
    if (g.kind(t.x, t.z) === 'floor' && g.level(t.x, t.z) === g.level(at.x, at.z) && !taken.has(`${t.x},${t.z}`)) return t
  }
  return at
}
