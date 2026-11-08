// The dungeon generator (Q10, DN6): five floors from a seed and a biome's room designs, every room reachable. Rooms sit in
// slots on a small grid, joined by one-tile corridors between facing sockets, as a random spanning tree plus at most one
// extra link. A floor is one grid in the room format, so the world builder builds it unchanged. Pure and deterministic.
import { gridOf, reachable, socketTile, type RoomDesign, type Side, type SpotKind, type Tile } from '../world/design'
import { mix, rng, type Rng } from './rng'

/** What each floor holds (D18). */
export const FLOOR_PLAN = [
  { rooms: 6, spring: true, miniboss: false, boss: false, chests: 2 },
  { rooms: 7, spring: false, miniboss: false, boss: false, chests: 2 },
  { rooms: 8, spring: true, miniboss: true, boss: false, chests: 3 },
  { rooms: 8, spring: false, miniboss: false, boss: false, chests: 3 },
  { rooms: 5, spring: false, miniboss: false, boss: true, chests: 1 },
] as const

/** A slot's size in tiles; a room (≤ 16) is centred in it, so two of the largest rooms are two tiles apart. */
export const SLOT = 18
const GRID = 4
/** Layout attempts a floor may take before the generator gives up (the tests require far fewer). */
export const MAX_ATTEMPTS = 40

export interface FloorRoom { design: string; slot: Tile; x: number; z: number; w: number; d: number; role: 'start' | 'end' | 'room' }
export interface Floor {
  /** 1–5. */
  floor: number
  /** One string a row in the room format's characters, and the same shape of levels. */
  cells: string[]
  heights: string[]
  spots: { kind: SpotKind; x: number; z: number }[]
  rooms: FloorRoom[]
  /** Where the party arrives: the start room's entrance. */
  start: Tile
  /** Which layout attempt passed every check (0 is the first). */
  attempt: number
}
export interface Dungeon { id: string; biome: string; level: number; seed: number; floors: Floor[] }

const STEP: Record<Side, Tile> = { n: { x: 0, z: -1 }, e: { x: 1, z: 0 }, s: { x: 0, z: 1 }, w: { x: -1, z: 0 } }
const OPPOSITE: Record<Side, Side> = { n: 's', e: 'w', s: 'n', w: 'e' }
const key = (t: Tile) => `${t.x},${t.z}`
/** The tiles from a to b in a straight line, both ends included. */
function line(a: Tile, b: Tile): Tile[] {
  const dx = Math.sign(b.x - a.x), dz = Math.sign(b.z - a.z), n = Math.max(Math.abs(b.x - a.x), Math.abs(b.z - a.z))
  return Array.from({ length: n + 1 }, (_, i) => ({ x: a.x + dx * i, z: a.z + dz * i }))
}

/** A spanning tree of `count` slots grown from a random one on a 4 × 4 grid, plus at most one extra link. */
function layout(r: Rng, count: number): { slots: Tile[]; links: [number, number][] } {
  const slots: Tile[] = [{ x: r.int(GRID), z: r.int(GRID) }]
  const links: [number, number][] = []
  const index = new Map([[key(slots[0]!), 0]])
  while (slots.length < count) {
    const from = r.int(slots.length), side = (['n', 'e', 's', 'w'] as const)[r.int(4)]!
    const at = { x: slots[from]!.x + STEP[side].x, z: slots[from]!.z + STEP[side].z }
    if (at.x < 0 || at.z < 0 || at.x >= GRID || at.z >= GRID || index.has(key(at))) continue
    index.set(key(at), slots.length)
    links.push([from, slots.length])
    slots.push(at)
  }
  if (r.next() < 0.5) {
    const extra = r.shuffle(slots.flatMap((a, i) => (['e', 's'] as const).map((side) => {
      const j = index.get(key({ x: a.x + STEP[side].x, z: a.z + STEP[side].z }))
      return j === undefined || links.some(([p, q]) => (p === i && q === j) || (p === j && q === i)) ? null : [i, j] as [number, number]
    }).filter((x): x is [number, number] => x !== null)))
    if (extra[0]) links.push(extra[0])
  }
  return { slots, links }
}

const sideTo = (a: Tile, b: Tile): Side => (b.x > a.x ? 'e' : b.x < a.x ? 'w' : b.z > a.z ? 's' : 'n')

/** The slot farthest from the start along the links (the end room). */
function farthest(count: number, links: [number, number][]): number {
  const dist = new Array<number>(count).fill(-1)
  dist[0] = 0
  const queue = [0]
  while (queue.length) {
    const i = queue.shift()!
    for (const [p, q] of links) for (const [a, b] of [[p, q], [q, p]] as const) if (a === i && dist[b] === -1) { dist[b] = dist[i]! + 1; queue.push(b) }
  }
  return dist.reduce((best, d, i) => (d > dist[best]! ? i : best), 0)
}

function attempt(designs: readonly RoomDesign[], floor: number, r: Rng): Floor | null {
  const plan = FLOOR_PLAN[floor - 1]!
  const { slots, links } = layout(r, plan.rooms)
  const end = farthest(slots.length, links)
  const needs = slots.map(() => new Set<Side>())
  for (const [a, b] of links) { needs[a]!.add(sideTo(slots[a]!, slots[b]!)); needs[b]!.add(sideTo(slots[b]!, slots[a]!)) }
  // Each slot's room: a design of its role whose sockets cover the sides it's linked on.
  const special = (d: RoomDesign) => d.tags.some((t) => t === 'start' || t === 'end' || t === 'boss-room')
  const chosen: RoomDesign[] = []
  for (const [i] of slots.entries()) {
    const role = i === 0 ? 'start' : i === end ? (plan.boss ? 'boss-room' : 'end') : null
    const fits = designs.filter((d) => (role ? d.tags.includes(role) : !special(d)) && [...needs[i]!].every((s) => d.sockets.some((k) => k.side === s)))
    if (!fits.length) return null
    chosen.push(r.weighted(fits, (d) => d.weight))
  }
  // Place the rooms, then carve the corridors, then wall them.
  const W = GRID * SLOT, D = GRID * SLOT
  const cells = Array.from({ length: D }, () => new Array<string>(W).fill('_'))
  const levels = Array.from({ length: D }, () => new Array<string>(W).fill('0'))
  const rooms: FloorRoom[] = slots.map((slot, i) => {
    const d = chosen[i]!, g = gridOf(d)
    const x = slot.x * SLOT + 1 + Math.floor((16 - g.w) / 2), z = slot.z * SLOT + 1 + Math.floor((16 - g.d) / 2)
    for (let zz = 0; zz < g.d; zz++) for (let xx = 0; xx < g.w; xx++) {
      cells[z + zz]![x + xx] = d.cells[zz]![xx]!
      levels[z + zz]![x + xx] = d.heights?.[zz]![xx] ?? '0'
    }
    return { design: d.id, slot, x, z, w: g.w, d: g.d, role: i === 0 ? 'start' : i === end ? 'end' : 'room' }
  })
  const used = new Set<string>()
  const corridor = new Set<string>()
  const socketAt = (i: number, side: Side): Tile => {
    const d = chosen[i]!, t = socketTile(gridOf(d), d.sockets.find((s) => s.side === side)!)
    used.add(`${i}:${side}`)
    return { x: rooms[i]!.x + t.x, z: rooms[i]!.z + t.z }
  }
  for (const [a, b] of links) {
    const side = sideTo(slots[a]!, slots[b]!)
    const sa = socketAt(a, side), sb = socketAt(b, OPPOSITE[side])
    const p = { x: sa.x + STEP[side].x, z: sa.z + STEP[side].z }, q = { x: sb.x - STEP[side].x, z: sb.z - STEP[side].z }
    // Out of one socket, across the gap with a turn in its middle, and in at the other.
    const horizontal = side === 'e' || side === 'w'
    const mid = horizontal ? Math.floor((p.x + q.x) / 2) : Math.floor((p.z + q.z) / 2)
    const bends = horizontal ? [p, { x: mid, z: p.z }, { x: mid, z: q.z }, q] : [p, { x: p.x, z: mid }, { x: q.x, z: mid }, q]
    const path: Tile[] = []
    for (let i = 0; i + 1 < bends.length; i++) path.push(...line(bends[i]!, bends[i + 1]!))
    for (const t of path) {
      if (cells[t.z]?.[t.x] === undefined) return null
      if (cells[t.z]![t.x] !== '_' && !corridor.has(key(t))) return null // a corridor must never cut a room
      cells[t.z]![t.x] = '.'
      levels[t.z]![t.x] = '0'
      corridor.add(key(t))
    }
  }
  // Wall what a corridor runs past, and close the sockets no corridor uses.
  for (const k of corridor) {
    const [x, z] = k.split(',').map(Number) as [number, number]
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) if (cells[z + dz]?.[x + dx] === '_') cells[z + dz]![x + dx] = '#'
  }
  chosen.forEach((d, i) => {
    for (const s of d.sockets) if (!used.has(`${i}:${s.side}`)) { const t = socketTile(gridOf(d), s); cells[rooms[i]!.z + t.z]![rooms[i]!.x + t.x] = '#' }
  })
  // What the floor holds: the start room's pieces, the end room's, chests in other rooms, and every decoration.
  const spots: Floor['spots'] = []
  const take = (i: number, kind: SpotKind) => {
    const s = chosen[i]!.spots.find((p) => p.kind === kind)
    if (!s) return false
    spots.push({ kind, x: rooms[i]!.x + s.x, z: rooms[i]!.z + s.z })
    return true
  }
  if (!take(0, 'entrance') || !take(0, 'waystone') || (plan.spring && !take(0, 'spring'))) return null
  if (plan.boss ? !take(end, 'boss') : !take(end, 'exit-down') || (plan.miniboss && !take(end, 'miniboss'))) return null
  const chestSpots = chosen.flatMap((d, i) => (i === 0 ? [] : d.spots.filter((p) => p.kind === 'chest').map((p) => ({ kind: 'chest' as const, x: rooms[i]!.x + p.x, z: rooms[i]!.z + p.z }))))
  if (chestSpots.length < plan.chests) return null
  spots.push(...r.shuffle(chestSpots).slice(0, plan.chests))
  chosen.forEach((d, i) => { for (const p of d.spots) if (p.kind === 'prop') spots.push({ kind: 'prop', x: rooms[i]!.x + p.x, z: rooms[i]!.z + p.z }) })
  // Crop to what's built.
  let x0 = W, z0 = D, x1 = 0, z1 = 0
  for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) if (cells[z]![x] !== '_') { x0 = Math.min(x0, x); z0 = Math.min(z0, z); x1 = Math.max(x1, x); z1 = Math.max(z1, z) }
  const crop = (rows: string[][]) => rows.slice(z0, z1 + 1).map((row) => row.slice(x0, x1 + 1).join(''))
  const shift = <T extends Tile>(t: T): T => ({ ...t, x: t.x - x0, z: t.z - z0 })
  const entrance = spots.find((s) => s.kind === 'entrance')!
  const out: Floor = {
    floor, cells: crop(cells), heights: crop(levels), spots: spots.map(shift), rooms: rooms.map((rm) => ({ ...rm, x: rm.x - x0, z: rm.z - z0 })),
    start: shift({ x: entrance.x, z: entrance.z }), attempt: 0,
  }
  return floorProblems(out).length ? null : out
}

/** What's wrong with a floor, if anything: unreachable tiles or pieces, or a piece off the floor. Empty when it's sound. */
export function floorProblems(f: Pick<Floor, 'cells' | 'heights' | 'spots' | 'start'>): string[] {
  const g = gridOf(f)
  const seen = reachable(g, f.start)
  const problems: string[] = []
  for (let z = 0; z < g.d; z++) for (let x = 0; x < g.w; x++) if (g.walkable(x, z) && !seen.has(`${x},${z}`)) problems.push(`tile ${x},${z} unreachable`)
  for (const s of f.spots) {
    if (g.kind(s.x, s.z) !== 'floor') problems.push(`${s.kind} at ${s.x},${s.z} not on floor`)
    else if (!seen.has(`${s.x},${s.z}`)) problems.push(`${s.kind} at ${s.x},${s.z} unreachable`)
  }
  return problems
}

/** A floor of a dungeon: the first layout that passes every check, from the seed, the floor and the attempt. */
export function generateFloor(designs: readonly RoomDesign[], seed: number, floor: number): Floor {
  for (let a = 0; a < MAX_ATTEMPTS; a++) {
    const f = attempt(designs, floor, rng(mix(seed, floor, a)))
    if (f) return { ...f, attempt: a }
  }
  throw new Error(`floor ${floor} of seed ${seed}: no layout in ${MAX_ATTEMPTS} attempts`)
}

/** A dungeon's five floors from its seed (DN6). */
export function generateDungeon(input: { id: string; biome: string; level: number; seed: number; designs: readonly RoomDesign[] }): Dungeon {
  const designs = input.designs.filter((d) => d.biome === input.biome)
  return { id: input.id, biome: input.biome, level: input.level, seed: input.seed >>> 0,
    floors: FLOOR_PLAN.map((_, i) => generateFloor(designs, input.seed >>> 0, i + 1)) }
}
