// Test-only (excluded from the build): the frozen v14 replays that pin classes v1 while classes v2 is built dark (H53,
// D179). `v14-replays.fixture.json` holds seven engine v14 fights played on Auto: one world stage per Tier 1 continent
// (the balance party on curve with inherited Limit Breaks and the presets' Orbs: Clerics' and Summoners' supports, Spell
// Blade pairs, Orb kinds and Limit Breaks all run), a Rift Duel champion (a third act, mixed locks) and a Rift Iron stage
// (the ward). Each keeps its input, its action log, its final `battleStateHash` and a digest of its cues. It was generated
// on the engine before H53 touched it. `v14-replays.test.ts` replays them under the live engine and
// `v14-replays-live15.test.ts` with the switch mocked to 15: every packet of classes v2 keeps both green.
//
// The file regenerates only with `UPDATE_V14=1 npx vitest run src/rpg/battle/v14-replays.test.ts`, which should never be
// needed: a v14 fight replays forever. To pin another fight, add a `V14Spec` to `V14_SPECS` and regenerate once, on a
// commit where the existing fights still pass, so their entries come back byte for byte.
// uma-quest (Q8, D13): copied from uma-rpg at 35b4477 without its regeneration code, which builds these fights from
// uma-rpg's world, balance party and Rift. The JSON is frozen; it replays under uma-quest's copy of the engine.
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { autoAction } from './auto'
import { applyBattleAction, battleActionsLeft, createBattle, replayBattle } from './engine'
import type { BattleAction, BattleAlly, BattleCue, BattleInput } from './types'

export const V14_FIXTURE_PATH = join(__dirname, 'v14-replays.fixture.json')

/** One pinned fight: what it is, its frozen input and actions, and what replaying them must give. */
export interface V14Replay {
  name: string
  input: BattleInput
  actions: BattleAction[]
  outcome: 'active' | 'victory' | 'loss'
  rounds: number
  hash: string
  cues: number
  /** sha256 of each cue's kind, actor, target, amount, channel, element and weak flag, in order. Labels are presentation
   * (a summon may be renamed by the live generation, H55), so they're left out. */
  cueDigest: string
}

/** A cue as the digest reads it. */
function cueRow(c: BattleCue): unknown[] {
  const f = c as Partial<Record<'actorId' | 'targetId' | 'amount' | 'channel' | 'element' | 'weak', unknown>>
  return [c.kind, f.actorId ?? null, f.targetId ?? null, f.amount ?? null, f.channel ?? null, f.element ?? null, f.weak ?? null]
}
export const cueDigest = (cues: readonly BattleCue[]): string =>
  createHash('sha256').update(JSON.stringify(cues.map(cueRow))).digest('hex').slice(0, 32)

/** What replaying a pinned fight gives now, in the fixture's terms. */
export function replayV14(input: BattleInput, actions: readonly BattleAction[]): Omit<V14Replay, 'name' | 'input' | 'actions'> & { error?: string } {
  const step = replayBattle(input, actions)
  return { outcome: step.state.outcome, rounds: step.state.round, hash: step.hash, cues: step.cues.length, cueDigest: cueDigest(step.cues),
    ...(step.error ? { error: step.error } : {}) }
}

export const loadV14Replays = (): V14Replay[] => JSON.parse(readFileSync(V14_FIXTURE_PATH, 'utf8')) as V14Replay[]
