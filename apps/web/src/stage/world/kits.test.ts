import { describe, expect, it } from 'vitest'
import { kitMissing } from '@quest/domain'
import { WARRIOR_TOWN } from '@quest/domain'
import { FOREST_KIT, WARRIOR_TOWN_KIT } from './kits'

describe("the forest kit (Q7, uma-art 2.23.0; Q37)", () => {
  it('parses as a biome kit with nothing the builder needs missing', () => {
    expect(FOREST_KIT).toMatchObject({ id: 'kit-forest', kind: 'biome', tile: 128 })
    expect(kitMissing(FOREST_KIT)).toEqual([])
  })
  it('holds the battle set, the dungeon pieces and decorations to scatter', () => {
    const roles = new Set(Object.values(FOREST_KIT.frames).map((f) => f.role))
    for (const role of ['battle-back', 'battle-ground', 'battle-mid', 'floor', 'wall', 'wall-top', 'riser', 'stairs', 'void']) expect(roles, role).toContain(role)
    for (const piece of ['chest-closed', 'chest-open', 'spring', 'waystone', 'stairs-down', 'stairs-up', 'lantern']) expect(FOREST_KIT.frames[piece], piece).toBeDefined()
    expect(Object.values(FOREST_KIT.frames).filter((f) => f.role === 'prop').length).toBeGreaterThan(10)
  })
})

describe('the Warrior town kit (Q15, uma-art 2.24.0; Q38, pinned at 2.28.0)', () => {
  it('parses as a town kit with nothing the builder needs missing', () => {
    expect(WARRIOR_TOWN_KIT).toMatchObject({ id: 'kit-town-warrior', kind: 'town', tile: 128 })
    expect(kitMissing(WARRIOR_TOWN_KIT)).toEqual([])
  })
  it('has a frame for every prop the Warrior town names', () => {
    const missing = [...new Set((WARRIOR_TOWN.props ?? []).map((p) => p.name))].filter((name) => !WARRIOR_TOWN_KIT.frames[name])
    expect(missing).toEqual([])
  })
})
