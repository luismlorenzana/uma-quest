// docs/life.md, "Vow, on Quest's own pace": Quest passes its own numbers to Life, and nobody else's change.
import { describe, expect, it } from 'vitest'
import type { World } from '@luismlorenzana/uma-engine'
import { DEFAULT_TUNING, life, STRANGER, tuneLife, TUNINGS, viewOf, type LifeState } from '@luismlorenzana/uma-life'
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
  it('keeps an older save’s bars, and fills only what comes next by Quest’s numbers, with nothing new in the save', () => {
    const world: World = { game: 'quest', player: { name: 'Rook' }, at: 0, seq: 1, random: () => () => 0.5, read: () => undefined, bond: (her) => viewOf(her, STRANGER) }
    const older: LifeState = { ...life.start(world), cast: { 'her-1': { area: 'mirrorgate' } }, bonds: { 'her-1': { ...STRANGER, tier: 'met', steps: 1, bar: 37 } } }
    const kept = JSON.stringify(older)
    questTuning()
    expect(JSON.stringify(older)).toBe(kept)
    const talk = () => life.apply(older, { type: 'life/visit', with: ['her-1'], as: 'talk' }, world).state
    const after = talk()
    expect(after.bonds['her-1']!.bar).toBe(37 + QUEST_BAR.talk)
    // The same talk under the shared table saves the same things: only the bar it fills differs.
    tuneLife('quest')
    const shared = talk()
    questTuning()
    expect(shared.bonds['her-1']!.bar).toBe(37 + DEFAULT_TUNING.bar.talk)
    expect({ ...after, bonds: { 'her-1': { ...after.bonds['her-1'], bar: 0 } }, last: { ...after.last, lit: {} } })
      .toEqual({ ...shared, bonds: { 'her-1': { ...shared.bonds['her-1'], bar: 0 } }, last: { ...shared.last, lit: {} } })
  })
})

