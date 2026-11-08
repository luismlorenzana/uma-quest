// Test-only (excluded from the build): the frozen v17 replays that pin engine v17 (R2, the Tier rework's economy, live
// from H82 to H116) under weaknesses v2 (engine v18, H116, D235–D236). `v17-replays.fixture.json` holds seven engine
// v17 fights played on Auto, generated on the live v17 engine before H116 flipped it:
// - one world stage per Tier 1 continent: R2's balance party on curve on graded gear, with a Paladin in two and a
//   Cleric in three;
// - a Rift Duel champion (a third act, mixed locks) and a Rift Iron stage (the ward), each front's guided party on
//   v17's tuning.
// Each keeps its input, its action log, its final `battleStateHash` and a digest of its cues. `v17-replays.test.ts`
// replays them under the live engine, engine v18 since H116.
//
// The file regenerates only with `UPDATE_V17=1 npx vitest run src/rpg/battle/v17-replays.test.ts`, which should never
// be needed: a v17 fight replays forever. To pin another fight, add a `V17Spec` and regenerate only after confirming
// every existing entry returns byte for byte.
// uma-quest (Q8, D13): copied from uma-rpg at 35b4477 without its regeneration code, which builds these fights from
// uma-rpg's world, balance party and Rift. The JSON is frozen; it replays under uma-quest's copy of the engine.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { autoAction } from './auto'
import { applyBattleAction, battleActionsLeft, createBattle } from './engine'
import type { BattleAction, BattleAlly, BattleInput } from './types'
import { replayV14, type V14Replay } from './v14-replays.fixture'

export const V17_FIXTURE_PATH = join(__dirname, 'v17-replays.fixture.json')

export type V17Replay = V14Replay
export const replayV17 = replayV14

export const loadV17Replays = (): V17Replay[] => JSON.parse(readFileSync(V17_FIXTURE_PATH, 'utf8')) as V17Replay[]
