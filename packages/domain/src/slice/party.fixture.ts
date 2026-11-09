// Test-only: save v4's party `p1` (batch 1) with every traveler at one level, standing on the average outfit (the outfits'
// own stats are master data's, never in git), and the builder that makes each a fight's ally.
import { AVERAGE_OUTFIT, partyBuilder, type PartyBuilder } from '../growth/build'
import { newSave, type Save } from '../save/save'

export const T0 = '2026-11-08T12:00:00.000Z'

/** A new save with batch 1 at `level` (EXP 0, G0 gear as v4 starts them) and its builder. */
export function partyAt(level: number, gear = 0): { save: Save; build: PartyBuilder } {
  const base = newSave('u', T0)
  const travelers = Object.fromEntries(Object.entries(base.travelers).map(([id, t]) => {
    const weapons = gear ? Object.fromEntries(['greatsword', 'axe', 'lance', 'bow', 'katana', 'tome-fire', 'tome-ice', 'tome-lightning', 'tome-light', 'tome-dark'].map((w) => [w, gear])) : {}
    return [id, { ...t, level, weapons, armor: gear }]
  }))
  const save = { ...base, travelers }
  return { save, build: partyBuilder(travelers, () => AVERAGE_OUTFIT) }
}
