// docs/life.md, "Vow, on Quest's own pace": Quest passes its own numbers to Life, and nobody else's change.
import { describe, expect, it } from 'vitest'
import { DEFAULT_TUNING, TUNINGS } from '@luismlorenzana/uma-life'
import { QUEST_BAR, questTuning } from './vow'

describe('Vow on Quest’s own pace', () => {
  it('a talk, a feast or a tourney restores a little, and a night still fills it', () => {
    const tuned = questTuning()
    expect(tuned.bar).toMatchObject(QUEST_BAR)
    expect(TUNINGS.quest.bar).toMatchObject({ talk: 5, supper: 10, outing: 10 })
    for (const kind of Object.keys(QUEST_BAR) as (keyof typeof QUEST_BAR)[]) expect(QUEST_BAR[kind]).toBeLessThanOrEqual(DEFAULT_TUNING.bar[kind])
  })
  it('leaves the other games’ bars as they were, and everything Quest doesn’t name at the shared value', () => {
    questTuning()
    expect(TUNINGS.farm.bar).toEqual(DEFAULT_TUNING.bar)
    expect(TUNINGS.cyberpunk.bar).toEqual(DEFAULT_TUNING.bar)
    expect(TUNINGS.quest.visits).toBe(DEFAULT_TUNING.visits)
  })
})
