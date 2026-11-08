// Test-only (excluded from the build): the frozen v16 replays that pin engine v16 (R1, the Tier rework's fight, live from
// H72 to H82) under R2's economy (engine v17, H82, D218; R2's build decision 3, D208). `v16-replays.fixture.json` holds
// seven engine v16 fights played on Auto, generated on the live v16 engine before H82 flipped it:
// - one world stage per Tier 1 continent: R1's balance party on curve on today's gear (`BALANCE_KIT_V16`: the Brawler's
//   and the Spell Blade's Vampire Talisman, the Cleric's Spring Amulet, the Paladin's Thorn Talisman, two Siphon Amulets,
//   each Orb on her first slot's kind), with inherited Limit Breaks, healed by a Paladin in two and a Cleric in three, so
//   the supports run beside both kits;
// - a Rift Duel champion (a third act, mixed locks) and a Rift Iron stage (the ward), each front's guided party on v16's
//   tuning.
// Each keeps its input, its action log, its final `battleStateHash` and a digest of its cues (v14's `cueDigest`, without
// labels). `v16-replays.test.ts` replays them under the live engine, engine v17 since H82.
//
// The file regenerates only with `UPDATE_V16=1 npx vitest run src/rpg/battle/v16-replays.test.ts`, which should never be
// needed: a v16 fight replays forever. To pin another fight, add a `V16Spec` to `V16_SPECS` and regenerate once, on a
// commit where the existing fights still pass, so their entries come back byte for byte.
// uma-quest (Q8, D13): copied from uma-rpg at 35b4477 without its regeneration code, which builds these fights from
// uma-rpg's world, balance party and Rift. The JSON is frozen; it replays under uma-quest's copy of the engine.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { autoAction } from './auto'
import { applyBattleAction, battleActionsLeft, createBattle } from './engine'
import type { BattleAction, BattleAlly, BattleInput } from './types'
import { replayV14, type V14Replay } from './v14-replays.fixture'

export const V16_FIXTURE_PATH = join(__dirname, 'v16-replays.fixture.json')

/** One pinned fight, in v14's shape: what it is, its frozen input and actions, and what replaying them must give. */
export type V16Replay = V14Replay
/** What replaying a pinned fight gives now, in the fixture's terms (v14's: the same digest, labels left out). */
export const replayV16 = replayV14

export const loadV16Replays = (): V16Replay[] => JSON.parse(readFileSync(V16_FIXTURE_PATH, 'utf8')) as V16Replay[]
