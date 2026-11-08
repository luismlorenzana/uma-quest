import { describe, expect, it } from 'vitest'
import { gridOf, parseRoomDesign, socketTile } from '../world/design'
import { FOREST_ROOMS } from './forest-rooms'

const has = (id: string, kind: string) => FOREST_ROOMS.find((r) => r.id === id)!.spots.some((s) => s.kind === kind)

describe("the forest's room designs (DN6)", () => {
  it('are 15–25, each a valid design with a unique id', () => {
    expect(FOREST_ROOMS.length).toBeGreaterThanOrEqual(15)
    expect(FOREST_ROOMS.length).toBeLessThanOrEqual(25)
    expect(new Set(FOREST_ROOMS.map((r) => r.id)).size).toBe(FOREST_ROOMS.length)
    for (const r of FOREST_ROOMS) expect(parseRoomDesign(structuredClone(r)), r.id).toEqual(r)
  })
  it('put every socket at level 0, so corridors join flat', () => {
    for (const r of FOREST_ROOMS) {
      const g = gridOf(r)
      for (const s of r.sockets) { const t = socketTile(g, s); expect(g.level(t.x, t.z), `${r.id} ${s.side}`).toBe(0) }
    }
  })
  it('give each kind of room what it holds', () => {
    for (const r of FOREST_ROOMS) {
      if (r.tags.includes('start')) for (const k of ['entrance', 'waystone', 'spring']) expect(has(r.id, k), `${r.id} ${k}`).toBe(true)
      if (r.tags.includes('end')) for (const k of ['exit-down', 'miniboss']) expect(has(r.id, k), `${r.id} ${k}`).toBe(true)
      if (r.tags.includes('boss-room')) expect(has(r.id, 'boss'), r.id).toBe(true)
      if (!r.tags.some((t) => t === 'start' || t === 'end' || t === 'boss-room')) expect(has(r.id, 'chest'), r.id).toBe(true)
    }
  })
  it('offer every kind with sockets on all four sides', () => {
    for (const tag of ['start', 'end', 'boss-room'] as const) expect(FOREST_ROOMS.some((r) => r.tags.includes(tag) && r.sockets.length === 4), tag).toBe(true)
  })
})
