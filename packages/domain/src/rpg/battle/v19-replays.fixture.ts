// Test-only (excluded from the build): the frozen v19 replays that pin engine v19 (Classes v3 and Halls v2, live since
// H134) under the owner's trim of the halls (engine v20). `v19-replays.fixture.json` holds eight engine v19 fights
// played on Auto, generated on the live v19 engine before the v20 rules touched it:
// - a world stage per class of healer, on the balance party, Lv 30 and Lv 50 on curve on graded gear, and a Tier 0 party;
// - a Rift Duel champion and a Rift Iron stage on v19's guided parties;
// - **what the v20 rules change**, on the Rift Horde front's stage 6 and a world boss: the Heroes and Learners of the four seats it
//   closes (`brawler-3`, `brawler-4`, `mage-3`, `mage-4`) and the three seats it re-kinds (`healer-2`, `healer-3`,
//   `healer-4`).
// Each keeps its input, its action log, its final `battleStateHash` and a digest of its cues (v14's `cueDigest`, without
// labels). `v19-replays.test.ts` replays them under the live engine.
//
// The file regenerates only with `UPDATE_V19=1 npx vitest run src/rpg/battle/v19-replays.test.ts`, which should never be
// needed: a v19 fight replays forever. To pin another fight, add a `V19Spec` and regenerate only after confirming every
// existing entry returns byte for byte.
// uma-quest (Q8): copied from uma-rpg at 35b4477 without its regeneration code, which builds these fights from
// uma-rpg's world, balance party and Rift. The JSON is frozen; it replays under uma-quest's copy of the engine.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { HeroLimitId } from '../hero-id'
import type { RpgClass } from '../kinds'
import { autoAction } from './auto'
import { applyBattleAction, battleActionsLeft, createBattle } from './engine'
import type { BattleAction, BattleAlly, BattleInput } from './types'
import { replayV14, type V14Replay } from './v14-replays.fixture'

export const V19_FIXTURE_PATH = join(__dirname, 'v19-replays.fixture.json')

/** One pinned fight, in v14's shape: what it is, its frozen input and actions, and what replaying them must give. */
export type V19Replay = V14Replay
/** What replaying a pinned fight gives now, in the fixture's terms (v14's: the same digest, labels left out). */
export const replayV19 = replayV14

export const loadV19Replays = (): V19Replay[] => JSON.parse(readFileSync(V19_FIXTURE_PATH, 'utf8')) as V19Replay[]
