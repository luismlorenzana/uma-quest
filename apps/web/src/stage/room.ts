// The test room (Q4): stand-in blocks to walk around, with walls, pillars and a dais up a few steps. Q5's builder replaces
// it with a room built from a kit. Pure: the grid, heights, walking with collisions, and Auto-walk's loop.
import type { Move } from './input'

export type Cell = 'floor' | 'wall' | 'dais' | 'steps'
export interface Spot { x: number; z: number }

/** Rows from the back (z = 0) to the front; each character a tile: # wall, . floor, D dais, S steps (climbing toward the back). */
const PLAN = [
  '##############',
  '#....DDDD....#',
  '#....DDDD....#',
  '#....DDDD....#',
  '#.....SS.....#',
  '#............#',
  '#..#......#..#',
  '#............#',
  '#............#',
  '#............#',
]
export const ROOM_WIDTH = PLAN[0]!.length
export const ROOM_DEPTH = PLAN.length
export const DAIS_HEIGHT = 0.5
export const START: Spot = { x: 6.5, z: 7.5 }
/** Tiles a second, walking and dashing. */
export const WALK_SPEED = 3
export const DASH_SPEED = 5.4
/** How close to a wall her middle may come. */
const RADIUS = 0.3

export function cellAt(x: number, z: number): Cell {
  const row = PLAN[Math.floor(z)]
  const c = row?.[Math.floor(x)]
  return c === '.' ? 'floor' : c === 'D' ? 'dais' : c === 'S' ? 'steps' : 'wall'
}
export const blocked = (x: number, z: number): boolean => cellAt(x, z) === 'wall'

/** The ground's height at a point: the dais, or partway up the steps. */
export function heightAt(x: number, z: number): number {
  const cell = cellAt(x, z)
  if (cell === 'dais') return DAIS_HEIGHT
  if (cell === 'steps') return DAIS_HEIGHT * (1 - (z - Math.floor(z)))
  return 0
}

/** Every tile and its kind, for the scene builder. */
export function roomCells(): { x: number; z: number; cell: Cell }[] {
  return PLAN.flatMap((row, z) => [...row].map((_, x) => ({ x, z, cell: cellAt(x, z) })))
}

const clear = (x: number, z: number): boolean =>
  !blocked(x - RADIUS, z - RADIUS) && !blocked(x + RADIUS, z - RADIUS) && !blocked(x - RADIUS, z + RADIUS) && !blocked(x + RADIUS, z + RADIUS) &&
  // The dais's sides are a ledge: up and down only by the steps.
  ledgeOk(x, z)
function ledgeOk(x: number, z: number): boolean {
  const corners = [[x - RADIUS, z - RADIUS], [x + RADIUS, z - RADIUS], [x - RADIUS, z + RADIUS], [x + RADIUS, z + RADIUS]] as const
  const kinds = new Set(corners.map(([cx, cz]) => cellAt(cx, cz)))
  return !(kinds.has('dais') && kinds.has('floor'))
}

/** One step of walking: the move (stage up is into the room, -z) at walking or dashing speed, sliding along walls. */
export function walk(at: Spot, move: Move, dt: number, dash: boolean): Spot {
  const speed = (dash ? DASH_SPEED : WALK_SPEED) * dt
  let { x, z } = at
  const nx = x + move.x * speed
  if (clear(nx, z)) x = nx
  const nz = z + move.y * speed
  if (clear(x, nz)) z = nz
  return { x, z }
}

/** Auto-walk's loop for a measured play: round the room, up the steps, across the dais and back down. */
export const AUTO_LOOP: readonly Spot[] = [
  { x: 2, z: 8.5 }, { x: 11.5, z: 8.5 }, { x: 11.5, z: 5 }, { x: 7.3, z: 5.5 }, { x: 7.3, z: 2 }, { x: 6.7, z: 2 }, { x: 6.7, z: 5.5 },
  { x: 2, z: 5 },
]

/** The move toward Auto-walk's next waypoint, and which waypoint that is (advancing within 0.2 tiles of it). */
export function autoMove(at: Spot, target: number): { move: Move; target: number } {
  let i = target % AUTO_LOOP.length
  let p = AUTO_LOOP[i]!
  if (Math.hypot(p.x - at.x, p.z - at.z) < 0.2) { i = (i + 1) % AUTO_LOOP.length; p = AUTO_LOOP[i]! }
  const dx = p.x - at.x, dz = p.z - at.z, d = Math.hypot(dx, dz) || 1
  return { move: { x: dx / d, y: dz / d }, target: i }
}
