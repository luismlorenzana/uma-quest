import { FOREST_ROOMS, generateDungeon } from '@quest/domain'
import { heightAt, roomGeometry, standInKitAtlas, walkWorld } from '@luismlorenzana/uma-stage'
import { describe, expect, it } from 'vitest'

describe('a generated floor', () => {
  it('builds from the biome kit and walks from its entrance', () => {
    const floor = generateDungeon({ id: 'f', biome: 'forest', level: 1, seed: 7, designs: FOREST_ROOMS }).floors[0]!
    const geo = roomGeometry(floor, standInKitAtlas('biome'))
    expect(geo.faces.length).toBeGreaterThan(500)
    expect(geo.props.map((p) => p.frame)).toEqual(expect.arrayContaining(['stairs-up', 'waystone', 'spring', 'stairs-down']))
    const w = walkWorld(floor, geo.blocked)
    expect(w.grid.walkable(floor.start.x, floor.start.z)).toBe(true)
    expect(heightAt(w, floor.start.x + 0.5, floor.start.z + 0.5)).toBe(0)
  })
})
