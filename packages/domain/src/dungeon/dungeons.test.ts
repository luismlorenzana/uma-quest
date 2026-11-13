import { describe, expect, it } from 'vitest'
import { BATCH_1 } from '../roster/batch1'
import { WAY_START } from '../growth/ways'
import { SLICE_PARTY } from '../slice/party'
import { autoAction } from '../rpg/battle/auto'
import { applyBattleAction, battleActionsLeft, createBattle } from '../rpg/battle/engine'
import type { BattleInput, BattleState } from '../rpg/battle/types'
import { forestFight } from '../slice/foes'
import { sliceParty } from '../slice/party'
import { floorLevel } from '../slice/run'
import { placeById } from '../world/places'
import { BAND_1_DUNGEONS, DUNGEONS, dungeonInfo, FOREST_DUNGEON, HOME_TOWN, roomsOf } from './dungeons'
import { FOREST_ROOMS } from './forest-rooms'
import { floorProblems, generateDungeon } from './generate'

function auto(input: BattleInput): BattleState {
  let s = createBattle(input).state
  for (let n = 0; n < 2_000 && s.outcome === 'active'; n++) {
    const actor = s.units.find((u) => u.side === 'ally' && u.hp > 0 && battleActionsLeft(s, u.id) > 0)!
    s = applyBattleAction(s, autoAction(s, actor.id)).state
  }
  return s
}

describe('the dungeons (SP38)', () => {
  it('builds the forest’s five floors from its one seed, every floor sound, the same every time', () => {
    const build = () => generateDungeon({ ...FOREST_DUNGEON, designs: FOREST_ROOMS })
    const forest = build()
    expect(forest.floors).toHaveLength(5)
    for (const floor of forest.floors) expect(floorProblems(floor)).toEqual([])
    expect(build()).toEqual(forest)
  })
  it('names the forest by the spec’s ids, in the Warrior town’s zone', () => {
    expect(FOREST_DUNGEON).toMatchObject({ id: 'warrior-1a', town: HOME_TOWN, level: 1, seed: 20_261_108, kind: 'greatsword', name: 'The forest' })
    expect(Object.keys(DUNGEONS)).toHaveLength(10)
    expect(() => dungeonInfo('forest')).toThrow(/unknown dungeon/)
  })
  it('holds band 1’s ten (Q24), Lv 1–10, each from its place, on seeds of their own', () => {
    expect(BAND_1_DUNGEONS.map((d) => d.level).sort((a, b) => a - b)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10])
    expect(new Set(BAND_1_DUNGEONS.map((d) => d.seed)).size).toBe(10)
    for (const d of BAND_1_DUNGEONS) {
      const p = placeById(d.id)!
      expect([d.level, d.kind, d.biome, d.town, d.name]).toEqual([p.level, p.weapon, p.biome, p.town, p.name])
    }
    expect(BAND_1_DUNGEONS.map((d) => [d.id, d.kind])).toContainEqual(['healer-1b', 'tome-light'])
  })
  it('builds each one’s five floors from its seed and biome, every floor sound', () => {
    for (const d of BAND_1_DUNGEONS) {
      const built = generateDungeon({ ...d, designs: roomsOf(d) })
      for (const floor of built.floors) expect(floorProblems(floor), `${d.id} floor ${floor.floor}`).toEqual([])
    }
  })
  it('meets the balance bar at each one’s level: random fights won 80% of 200, the mini-boss and boss on three seeds', () => {
    for (const d of BAND_1_DUNGEONS) {
      const party = sliceParty(d.level)
      let wins = 0
      for (let seed = 1; seed <= 200; seed++) if (auto(forestFight('random', floorLevel(d.level, 1 + (seed % 5)), seed * 13 + d.level, party)).outcome === 'victory') wins++
      expect(wins / 200, `${d.id} random`).toBeGreaterThanOrEqual(0.8)
      for (const seed of [1, 2, 3]) {
        expect(auto(forestFight('miniboss', floorLevel(d.level, 3), seed, party)).outcome, `${d.id} mini-boss ${seed}`).toBe('victory')
        expect(auto(forestFight('boss', floorLevel(d.level, 5), seed, party)).outcome, `${d.id} boss ${seed}`).toBe('victory')
      }
    }
  }, 120_000)
  it('keeps batch 1’s Ways in step with the slice’s party', () => {
    expect(BATCH_1.map((b) => [b.outfitId, b.way, WAY_START[b.way]])).toEqual(SLICE_PARTY.map((p) => [p.outfitId, p.calling, p.classId]))
  })
})
