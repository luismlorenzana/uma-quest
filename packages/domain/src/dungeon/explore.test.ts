import { describe, expect, it } from 'vitest'
import { canStep, gridOf, type Side } from '../world/design'
import { FOREST_ROOMS } from './forest-rooms'
import { generateDungeon } from './generate'
import { exploreGoal, pathTo, roomAt, stepsFrom } from './explore'

const dungeon = generateDungeon({ id: 'forest', biome: 'forest', level: 1, seed: 2026, designs: FOREST_ROOMS })
const SIDE: Record<string, Side> = { '0,-1': 'n', '1,0': 'e', '0,1': 's', '-1,0': 'w' }

describe('finding the way', () => {
  it('names the room a tile is in, and −1 in a corridor', () => {
    const f = dungeon.floors[0]!
    expect(roomAt(f.rooms, f.start.x, f.start.z)).toBe(0)
    const r = f.rooms[1]!
    expect(roomAt(f.rooms, r.x + 2, r.z + 2)).toBe(1)
    expect(roomAt(f.rooms, -5, -5)).toBe(-1)
  })
  it('walks to every room of every floor by the step rule', () => {
    for (const f of dungeon.floors) {
      const g = gridOf(f)
      const dist = stepsFrom(g, f.start)
      for (const r of f.rooms) {
        const goal = { x: r.x + Math.floor(r.w / 2), z: r.z + Math.floor(r.d / 2) }
        // The middle may be a pillar: take the room's first reachable tile instead.
        let target = goal
        if (dist[goal.z * g.w + goal.x]! < 0) {
          outer: for (let z = r.z; z < r.z + r.d; z++) for (let x = r.x; x < r.x + r.w; x++) if (dist[z * g.w + x]! >= 0) { target = { x, z }; break outer }
        }
        const path = pathTo(g, f.start, target)!
        expect(path[0]).toEqual(f.start)
        expect(path.at(-1)).toEqual(target)
        expect(path.length - 1).toBe(dist[target.z * g.w + target.x])
        for (let i = 1; i < path.length; i++) {
          const a = path[i - 1]!, b = path[i]!
          expect(canStep(g, a, SIDE[`${b.x - a.x},${b.z - a.z}`]!)).toBe(true)
        }
      }
    }
  })
  it('finds no way into a wall', () => {
    const f = dungeon.floors[0]!
    const g = gridOf(f)
    let wall = { x: 0, z: 0 }
    for (let z = 0; z < g.d; z++) for (let x = 0; x < g.w; x++) if (g.kind(x, z) === 'wall') wall = { x, z }
    expect(pathTo(g, f.start, wall)).toBeNull()
  })
})

describe('Auto-explore (DN26)', () => {
  it('visits every room, then stops beside the stairs down', () => {
    for (const f of dungeon.floors) {
      const g = gridOf(f)
      const seen = new Set<number>()
      let at = f.start
      seen.add(roomAt(f.rooms, at.x, at.z))
      let goals = 0
      for (; goals < 40; goals++) {
        const goal = exploreGoal(g, f, (r) => seen.has(r), at)
        if (goal.kind === 'done') break
        for (const t of goal.path) { const r = roomAt(f.rooms, t.x, t.z); if (r >= 0) seen.add(r) }
        at = goal.path.at(-1)!
      }
      expect(seen.size).toBe(f.rooms.length)
      expect(goals).toBeLessThan(40)
      const exit = f.spots.find((s) => s.kind === 'exit-down')
      if (exit) expect(Math.abs(exit.x - at.x) + Math.abs(exit.z - at.z)).toBe(1)
    }
  })
  it('goes for the nearest room not yet seen', () => {
    const f = dungeon.floors[2]!
    const g = gridOf(f)
    const goal = exploreGoal(g, f, (r) => r === 0, f.start)
    expect(goal.kind).toBe('room')
    if (goal.kind !== 'room') return
    const dist = stepsFrom(g, f.start)
    const nearest = Math.min(...f.rooms.slice(1).map((r) => {
      let best = Infinity
      for (let z = r.z + 1; z < r.z + r.d - 1; z++) for (let x = r.x + 1; x < r.x + r.w - 1; x++) { const d = dist[z * g.w + x]!; if (d >= 0) best = Math.min(best, d) }
      return best
    }))
    const r = f.rooms[goal.room]!
    let mine = Infinity
    for (let z = r.z + 1; z < r.z + r.d - 1; z++) for (let x = r.x + 1; x < r.x + r.w - 1; x++) { const d = dist[z * g.w + x]!; if (d >= 0) mine = Math.min(mine, d) }
    expect(mine).toBe(nearest)
  })
})
