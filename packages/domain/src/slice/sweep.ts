// Sweeps (Q26, SP41): in a dungeon its party has cleared, an out-levelled random fight plays itself headless on Auto, from
// the same seed and input the fight screen would use and with the engine's own Auto for every Uma, exactly as the screen's
// Skip on Auto does. A win comes back to apply as the screen's would; a fight that wouldn't be won returns null, so the
// screen opens it at its start instead. On the fight subpath (the engine is lazy).
import { autoAction } from '../rpg/battle/auto'
import { applyBattleAction, battleActionsLeft, createBattle } from '../rpg/battle/engine'
import { fightCarry, type FightCarry } from '../rpg/battle/field'
import type { BattleInput } from '../rpg/battle/types'

/** The most actions a sweep plays before it gives up (the screen's Skip uses the same). */
const MAX_ACTIONS = 2_000

/** A swept fight's result, or null when it wouldn't be won. */
export function sweepFight(input: BattleInput): { outcome: 'victory'; carry: FightCarry[]; rounds: number; foes: number } | null {
  let s = createBattle(input).state
  for (let n = 0; n < MAX_ACTIONS && s.outcome === 'active'; n++) {
    const a = s.units.find((u) => u.side === 'ally' && u.hp > 0 && battleActionsLeft(s, u.id) > 0)
    if (!a) break
    const step = applyBattleAction(s, autoAction(s, a.id))
    if (step.error) break
    s = step.state
  }
  if (s.outcome !== 'victory') return null
  return { outcome: 'victory', carry: fightCarry(s), rounds: s.round, foes: input.enemies.length + (input.waves ?? []).reduce((n, w) => n + w.length, 0) }
}

/** Whether a random fight sweeps (SP41): the party has cleared the dungeon and the foes stand five levels below its average. */
export const sweeps = (input: { cleared: boolean; foeLevel: number; partyAverage: number; on: boolean }): boolean =>
  input.on && input.cleared && input.foeLevel <= input.partyAverage - 5
