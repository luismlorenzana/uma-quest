// Test-only (excluded from the build): the frozen v18 replays that pin engine v18 (weaknesses v2, live since H116, D237)
// while Classes v3 and Halls v2 are built dark at engine v19 (H126, D240–D241). `v18-replays.fixture.json` holds eight
// engine v18 fights played on Auto, generated on the live v18 engine before H126 touched it:
// - one world stage per Tier 1 continent: R2's balance party on curve on graded gear, with a Paladin in two and a
//   Cleric in three; the Brawler's preset Bell, and an Insignia on the Mage in w3;
// - a Rift Duel champion (a third act, mixed locks) and a Rift Iron stage (the ward), each front's guided party on v18's
//   tuning;
// - **what H128 and H129 change**, on the Rift Horde front's stage 6: a Brawler on Bow, Katana and Greatsword with her Bow on line
//   B (the splash), a Mage on Light, Dark and Fire Tomes learning under a `cleric-*` seat, a Spell Blade (her Arms half's
//   extra hit), a Summoner (her farewell; Dark, Light and Bow summons) and a Paladin, the Hero of a `paladin-*` seat.
// Each keeps its input, its action log, its final `battleStateHash` and a digest of its cues (v14's `cueDigest`, without
// labels). `v18-replays.test.ts` replays them under the live engine and `v18-replays-live19.test.ts` with the switch
// mocked to 19.
//
// The file regenerates only with `UPDATE_V18=1 npx vitest run src/rpg/battle/v18-replays.test.ts`, which should never be
// needed: a v18 fight replays forever. To pin another fight, add a `V18Spec` and regenerate only after confirming every
// existing entry returns byte for byte.
// uma-quest (Q8, D13): copied from uma-rpg at 35b4477 without its regeneration code, which builds these fights from
// uma-rpg's world, balance party and Rift. The JSON is frozen; it replays under uma-quest's copy of the engine.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { HeroLimitId } from '../hero-id'
import type { RpgClass } from '../kinds'
import { autoAction } from './auto'
import { applyBattleAction, battleActionsLeft, createBattle } from './engine'
import type { BattleAction, BattleAlly, BattleInput } from './types'
import { replayV14, type V14Replay } from './v14-replays.fixture'

export const V18_FIXTURE_PATH = join(__dirname, 'v18-replays.fixture.json')

/** One pinned fight, in v14's shape: what it is, its frozen input and actions, and what replaying them must give. */
export type V18Replay = V14Replay
/** What replaying a pinned fight gives now, in the fixture's terms (v14's: the same digest, labels left out). */
export const replayV18 = replayV14

export const loadV18Replays = (): V18Replay[] => JSON.parse(readFileSync(V18_FIXTURE_PATH, 'utf8')) as V18Replay[]
