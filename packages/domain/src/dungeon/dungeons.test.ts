import { describe, expect, it } from 'vitest'
import { BATCH_1 } from '../roster/batch1'
import { WAY_START } from '../growth/ways'
import { SLICE_PARTY } from '../slice/party'
import { DUNGEONS, dungeonInfo, FOREST_DUNGEON, HOME_TOWN } from './dungeons'
import { FOREST_ROOMS } from './forest-rooms'
import { floorProblems, generateDungeon } from './generate'

describe('the dungeons (SP38)', () => {
  it('builds the forest’s five floors from its one seed, every floor sound, the same every time', () => {
    const build = () => generateDungeon({ ...FOREST_DUNGEON, designs: FOREST_ROOMS })
    const forest = build()
    expect(forest.floors).toHaveLength(5)
    for (const floor of forest.floors) expect(floorProblems(floor)).toEqual([])
    expect(build()).toEqual(forest)
  })
  it('names the forest by the spec’s ids, in the Warrior town’s zone', () => {
    expect(FOREST_DUNGEON).toMatchObject({ id: 'warrior-1a', town: HOME_TOWN, level: 1 })
    expect(Object.keys(DUNGEONS)).toEqual(['warrior-1a'])
    expect(() => dungeonInfo('forest')).toThrow(/unknown dungeon/)
  })
  it('keeps batch 1’s Ways in step with the slice’s party', () => {
    expect(BATCH_1.map((b) => [b.outfitId, b.way, WAY_START[b.way]])).toEqual(SLICE_PARTY.map((p) => [p.outfitId, p.calling, p.classId]))
  })
})
