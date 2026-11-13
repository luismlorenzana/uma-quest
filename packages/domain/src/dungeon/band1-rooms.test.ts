import { describe, expect, it } from 'vitest'
import { gridOf, parseRoomDesign, socketTile, type RoomDesign } from '../world/design'
import { COAST_ROOMS, MARSH_ROOMS, MEADOW_ROOMS, RUINS_ROOMS } from './band1-rooms'
import { FLOOR_PLAN, floorProblems, generateDungeon, MAX_ATTEMPTS } from './generate'

const BIOMES: [string, readonly RoomDesign[], number][] = [['meadow', MEADOW_ROOMS, 16], ['ruins', RUINS_ROOMS, 18], ['marsh', MARSH_ROOMS, 16], ['coast', COAST_ROOMS, 16]]
const has = (r: RoomDesign, kind: string) => r.spots.some((s) => s.kind === kind)

describe.each(BIOMES)("the %s's room designs (Q24, SP42)", (biome, rooms, count) => {
  it(`are ${count}, each a valid design of its biome with a unique id`, () => {
    expect(rooms).toHaveLength(count)
    expect(new Set(rooms.map((r) => r.id)).size).toBe(count)
    for (const r of rooms) {
      expect(r.biome).toBe(biome)
      expect(parseRoomDesign(structuredClone(r)), r.id).toEqual(r)
    }
  })
  it('hold the forest’s mix: 4 start, 4 end, 2 boss rooms, then a large, a rest, a small corridor and the rest', () => {
    const tagged = (t: string) => rooms.filter((r) => r.tags.includes(t as never)).length
    expect([tagged('start'), tagged('end'), tagged('boss-room')]).toEqual([4, 4, 2])
    for (const t of ['large', 'rest', 'corridor']) expect(tagged(t), t).toBeGreaterThanOrEqual(1)
  })
  it('put every socket at level 0 and give each kind of room what it holds', () => {
    for (const r of rooms) {
      const g = gridOf(r)
      for (const s of r.sockets) expect(g.level(socketTile(g, s).x, socketTile(g, s).z), `${r.id} ${s.side}`).toBe(0)
      if (r.tags.includes('start')) for (const k of ['entrance', 'waystone', 'spring']) expect(has(r, k), `${r.id} ${k}`).toBe(true)
      if (r.tags.includes('end')) for (const k of ['exit-down', 'miniboss']) expect(has(r, k), `${r.id} ${k}`).toBe(true)
      if (r.tags.includes('boss-room')) expect(has(r, 'boss'), r.id).toBe(true)
      if (!r.tags.some((t) => t === 'start' || t === 'end' || t === 'boss-room')) expect(has(r, 'chest'), r.id).toBe(true)
    }
    for (const tag of ['start', 'end', 'boss-room'] as const) expect(rooms.some((r) => r.tags.includes(tag) && r.sockets.length === 4), tag).toBe(true)
  })
  it('generate sound floors on 500 seeds, every tile and piece reachable, never on the last attempt', () => {
    let worst = 0
    for (let seed = 1; seed <= 500; seed++) {
      const d = generateDungeon({ id: `${biome}-test`, biome, level: 1, seed: seed * 7_919, designs: rooms })
      d.floors.forEach((f, i) => {
        expect(floorProblems(f), `${biome} seed ${seed} floor ${f.floor}`).toEqual([])
        expect(f.rooms).toHaveLength(FLOOR_PLAN[i]!.rooms)
        worst = Math.max(worst, f.attempt)
      })
    }
    expect(worst).toBeLessThan(MAX_ATTEMPTS - 1)
  }, 120_000)
})
