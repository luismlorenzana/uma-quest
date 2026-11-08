import { describe, expect, it } from 'vitest'
import { gridOf } from '../world/design'
import { FOREST_ROOMS } from './forest-rooms'
import { FLOOR_PLAN, floorProblems, generateDungeon, MAX_ATTEMPTS } from './generate'
import { fightSeed, mix, rng } from './rng'

const forest = (seed: number) => generateDungeon({ id: 'forest-1', biome: 'forest', level: 1, seed, designs: FOREST_ROOMS })
const count = (f: { spots: { kind: string }[] }, kind: string) => f.spots.filter((s) => s.kind === kind).length

describe('seeded randomness', () => {
  it('repeats for a seed and differs between seeds', () => {
    const a = rng(42), b = rng(42), c = rng(43)
    const xs = [a.next(), a.next(), a.next()]
    expect([b.next(), b.next(), b.next()]).toEqual(xs)
    expect(c.next()).not.toBe(xs[0])
    expect(mix(1, 2)).not.toBe(mix(2, 1))
    expect(fightSeed(7, 1, 3)).toBe(fightSeed(7, 1, 3))
    expect(fightSeed(7, 1, 3)).not.toBe(fightSeed(7, 1, 4))
  })
})

describe('the dungeon generator (DN6, R11)', () => {
  it('makes the same five floors from the same seed', () => {
    expect(forest(12345)).toEqual(forest(12345))
    expect(forest(12345).floors).toHaveLength(5)
  })

  it('follows the floor table: rooms, the Springs, the mini-boss, the boss and the chests', () => {
    const d = forest(2026)
    d.floors.forEach((f, i) => {
      const plan = FLOOR_PLAN[i]!
      expect(f.rooms, `floor ${i + 1}`).toHaveLength(plan.rooms)
      expect(count(f, 'entrance')).toBe(1)
      expect(count(f, 'waystone')).toBe(1)
      expect(count(f, 'spring')).toBe(plan.spring ? 1 : 0)
      expect(count(f, 'miniboss')).toBe(plan.miniboss ? 1 : 0)
      expect(count(f, 'boss')).toBe(plan.boss ? 1 : 0)
      expect(count(f, 'exit-down')).toBe(plan.boss ? 0 : 1)
      expect(count(f, 'chest')).toBe(plan.chests)
      expect(f.rooms.filter((r) => r.role === 'start')).toHaveLength(1)
      expect(f.rooms.filter((r) => r.role === 'end')).toHaveLength(1)
    })
  })

  it('reaches every tile and every piece on 2,000 seeds, never needing its last attempt', () => {
    let worst = 0
    for (let seed = 1; seed <= 2_000; seed++) {
      for (const f of forest(seed * 7_919).floors) {
        expect(floorProblems(f), `seed ${seed} floor ${f.floor}`).toEqual([])
        worst = Math.max(worst, f.attempt)
      }
    }
    expect(worst).toBeLessThan(MAX_ATTEMPTS - 1)
  }, 120_000)

  it('starts each floor on its entrance, and keeps pieces off the corridors', () => {
    const f = forest(99).floors[2]!
    const g = gridOf(f)
    expect(f.spots.find((s) => s.kind === 'entrance')).toMatchObject(f.start)
    const inRoom = (x: number, z: number) => f.rooms.some((r) => x >= r.x && x < r.x + r.w && z >= r.z && z < r.z + r.d)
    for (const s of f.spots) expect(inRoom(s.x, s.z), `${s.kind} ${s.x},${s.z}`).toBe(true)
    expect(g.w).toBeLessThanOrEqual(72)
  })

  it('makes different dungeons from different seeds', () => {
    const shapes = new Set(Array.from({ length: 50 }, (_, i) => forest(i + 1).floors.map((f) => f.cells.join('/')).join('|')))
    expect(shapes.size).toBe(50)
  })

  it("uses only the biome's designs", () => {
    expect(() => generateDungeon({ id: 'x', biome: 'desert', level: 1, seed: 1, designs: FOREST_ROOMS })).toThrow(/no layout/)
  })
})
