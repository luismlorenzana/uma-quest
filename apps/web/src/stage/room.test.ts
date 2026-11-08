import { describe, expect, it } from 'vitest'
import { AUTO_LOOP, autoMove, blocked, cellAt, DAIS_HEIGHT, heightAt, ROOM_DEPTH, ROOM_WIDTH, roomCells, START, walk } from './room'

describe('the test room', () => {
  it('is walled, with a dais up its steps', () => {
    expect([ROOM_WIDTH, ROOM_DEPTH]).toEqual([14, 10])
    expect(blocked(0.5, 5)).toBe(true)
    expect(blocked(-1, 5)).toBe(true)
    expect(cellAt(6.5, 2)).toBe('dais')
    expect(heightAt(6.5, 2)).toBe(DAIS_HEIGHT)
    expect(heightAt(6.5, 4.9)).toBeCloseTo(DAIS_HEIGHT * 0.1, 9)
    expect(heightAt(6.5, 4.1)).toBeCloseTo(DAIS_HEIGHT * 0.9, 9)
    expect(roomCells()).toHaveLength(140)
    expect(blocked(START.x, START.z)).toBe(false)
  })
  it('walks and stops at walls', () => {
    let at = START
    for (let i = 0; i < 200; i++) at = walk(at, { x: 1, y: 0 }, 1 / 30, false)
    expect(at.x).toBeLessThan(13)
    expect(at.x).toBeGreaterThan(12)
  })
  it('dashes faster than it walks', () => {
    expect(walk(START, { x: -1, y: 0 }, 0.1, true).x).toBeLessThan(walk(START, { x: -1, y: 0 }, 0.1, false).x)
  })
  it('climbs the dais only by its steps', () => {
    let side = { x: 4.5, z: 2 }
    for (let i = 0; i < 60; i++) side = walk(side, { x: 1, y: 0 }, 1 / 30, false)
    expect(cellAt(side.x, side.z)).toBe('floor')
    let up = { x: 6.5, z: 6 }
    for (let i = 0; i < 90; i++) up = walk(up, { x: 0, y: -1 }, 1 / 30, false)
    expect(cellAt(up.x, up.z)).toBe('dais')
  })
  it("walks Auto-walk's loop all the way round", () => {
    let at = START, target = 0, seen = new Set<number>()
    for (let i = 0; i < 30 * 120; i++) {
      const step = autoMove(at, target)
      target = step.target
      seen.add(target)
      at = walk(at, step.move, 1 / 30, false)
    }
    expect(seen.size).toBe(AUTO_LOOP.length)
  })
})
