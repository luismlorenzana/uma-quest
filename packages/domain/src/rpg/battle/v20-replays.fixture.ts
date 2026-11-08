// Test-only (excluded from the build): the frozen v20 replays that pin engine v20 (the trimmed halls, D261) under the combat
// pass (engine v21, D282). `v20-replays.fixture.json` holds six engine v20 fights played on Auto, generated before D282
// touched the engine: world bosses with guards covering their leaders, both healers and all six damage classes with their
// depth-5 riders, and a Rift stage. Each keeps its input, its action log, its final `battleStateHash` and a digest of its
// cues (v14's `cueDigest`, without labels). `v20-replays.test.ts` replays them under the live engine.
//
// The file regenerates only with `UPDATE_V20=1 npx vitest run src/rpg/battle/v20-replays.test.ts`, which should never be
// needed: a v20 fight replays forever.
// uma-quest (Q8, D13): copied from uma-rpg at 35b4477 without its regeneration code, which builds these fights from
// uma-rpg's world, balance party and Rift. The JSON is frozen; it replays under uma-quest's copy of the engine.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { RpgClass } from '../kinds'
import { autoAction } from './auto'
import { applyBattleAction, battleActionsLeft, createBattle } from './engine'
import type { BattleAction, BattleInput } from './types'
import { replayV14, type V14Replay } from './v14-replays.fixture'

export const V20_FIXTURE_PATH = join(__dirname, 'v20-replays.fixture.json')
export type V20Replay = V14Replay
export const replayV20 = replayV14
export const loadV20Replays = (): V20Replay[] => JSON.parse(readFileSync(V20_FIXTURE_PATH, 'utf8')) as V20Replay[]
