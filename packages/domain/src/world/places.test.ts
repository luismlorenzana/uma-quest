import { describe, expect, it } from 'vitest'
import { newSave, withPartyAt } from '../index'
import {
  BUILT_PLACES, canTravelTo, dungeonLevel, isTravellable, placeById, placeName, REGIONS, WORLD_LINKS, WORLD_PLACES, ZONE_BIOMES,
} from './places'

// The spec's part 1 tables, written out as they stand, so the rules are checked against them, not against themselves.
const LEVELS: Record<string, [number, number][]> = {
  warrior: [[1, 6], [15, 20], [24, 29], [33, 38], [42, 47]],
  spellblade: [[2, 7], [11, 16], [25, 30], [34, 39], [43, 48]],
  mage: [[3, 8], [12, 17], [21, 26], [35, 40], [44, 49]],
  summoner: [[4, 9], [13, 18], [22, 27], [31, 36], [45, 50]],
  healer: [[5, 10], [14, 19], [23, 28], [32, 37], [41, 46]],
}

describe("the world's places (Q22, SP1–SP8)", () => {
  it('holds the Hub, 25 towns and 50 dungeons with unique ids in save v4’s patterns', () => {
    expect(WORLD_PLACES).toHaveLength(76)
    expect(WORLD_PLACES.filter((p) => p.kind === 'town')).toHaveLength(25)
    expect(WORLD_PLACES.filter((p) => p.kind === 'dungeon')).toHaveLength(50)
    expect(new Set(WORLD_PLACES.map((p) => p.id)).size).toBe(76)
    for (const p of WORLD_PLACES) expect(p.id).toMatch(/^(hub|(warrior|spellblade|mage|summoner|healer)-[1-5][ab]?)$/)
  })

  it('levels all fifty dungeons by SP7’s table, every level from 1 to 50 once', () => {
    for (const r of REGIONS) for (let b = 1; b <= 5; b++) {
      expect([dungeonLevel(r, b, 'a'), dungeonLevel(r, b, 'b')]).toEqual(LEVELS[r]![b - 1])
      expect(placeById(`${r}-${b}a`)!.level).toBe(LEVELS[r]![b - 1]![0])
    }
    const levels = WORLD_PLACES.flatMap((p) => (p.level ? [p.level] : [])).sort((a, b) => a - b)
    expect(levels).toEqual(Array.from({ length: 50 }, (_, i) => i + 1))
  })

  it('gives each region its two weapon kinds in every band (SP8) and each zone its biome (SP4)', () => {
    expect(placeById('spellblade-3b')!.weapon).toBe('tome-lightning')
    expect(placeById('healer-5a')!.weapon).toBe('lance')
    expect(WORLD_PLACES.filter((p) => p.kind === 'dungeon' && p.band === 2).map((p) => p.weapon).sort()).toEqual(
      ['axe', 'bow', 'greatsword', 'katana', 'lance', 'tome-dark', 'tome-fire', 'tome-ice', 'tome-light', 'tome-lightning'])
    expect(placeById('mage-1a')!.biome).toBe('ruins')
    for (let b = 1; b <= 5; b++) expect(new Set(REGIONS.map((r) => ZONE_BIOMES[r][b - 1])).size).toBe(5)
  })

  it('links the Hub to zone 1, a town to its dungeons and to the next town out (SP3)', () => {
    expect(WORLD_LINKS).toHaveLength(5 + 50 + 20)
    expect(isTravellable('spellblade-1', [])).toBe(true)
    expect(isTravellable('spellblade-1a', [])).toBe(false)
    expect(isTravellable('spellblade-1a', ['spellblade-1'])).toBe(true)
    expect(isTravellable('warrior-2', ['warrior-1'])).toBe(true)
    expect(isTravellable('warrior-3', ['warrior-1'])).toBe(false)
  })

  it('opens built places one tap away: a new save reaches the forest and the zone-1 towns, not the meadow yet', () => {
    const save = newSave('u', '2026-11-12T00:00:00.000Z')
    expect(save.story.places).toEqual(['warrior-1'])
    expect(canTravelTo('warrior-1a', save.story.places)).toBe(true)
    expect(canTravelTo('spellblade-1', save.story.places)).toBe(true)
    expect(canTravelTo('spellblade-1a', save.story.places)).toBe(false)
    expect(canTravelTo('warrior-2', save.story.places)).toBe(false)
    expect([...BUILT_PLACES].every((id) => placeById(id))).toBe(true)
  })

  it('names band 1 by its working names and the rest by region, zone and level', () => {
    expect(placeName('mage-1b')).toBe('The cold cloister')
    expect(placeName('mage-3')).toBe('Mage 3 town')
    expect(placeName('mage-3a')).toBe('Mage 3, Lv 21')
  })

  it('travel stands the party in a place and reaches it, once', () => {
    const save = newSave('u', '2026-11-12T00:00:00.000Z')
    const moved = withPartyAt(save, 'p1', 'warrior-1a')
    expect(moved.parties[0]!.at).toBe('warrior-1a')
    expect(moved.story.places).toEqual(['warrior-1', 'warrior-1a'])
    expect(withPartyAt(moved, 'p1', 'warrior-1a')).toBe(moved)
  })
})
