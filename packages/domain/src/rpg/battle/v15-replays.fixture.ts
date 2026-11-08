// Test-only (excluded from the build): the frozen v15 replays that pin engine v15 under the Tier rework's fight (engine
// v16, R1: built dark from H64, D200, live since H72, D210). `v15-replays.fixture.json` holds eight engine v15 fights played on Auto:
// - one world stage per Tier 1 continent: the v15 balance party on curve with inherited Limit Breaks, healed by a
//   Paladin in two of them and a Cleric in three, so both kits run (Barriers on every Uma, Aegis, Regen, drain);
// - a Rift Duel champion (a third act, mixed locks) and a Rift Iron stage (the ward) on v15's tuning;
// - **what R1 changes:** one fight whose party holds every node and Limit Break R1 moves: a Spell Blade with her Katana
//   Flurry line (3B–5B, Pierce's ids in v16), a Paladin on Greatsword, Axe, Lance, Light and Blizzard Tomes with
//   Valkyrie's Oath (`paladin-lance.4b`) and her Light tree's 3B, a Summoner with her two Axe summons (renamed in v16),
//   a Learner of Choir of Angels (`cleric-1`) and one of Rampart Charge (`paladin-3`); a revive and both Limit Breaks fire.
// Each keeps its input, its action log, its final `battleStateHash` and a digest of its cues (v14's `cueDigest`, without
// labels: v16 renames some nodes). It was generated on the engine before H64 touched it. `v15-replays.test.ts` replays
// them under the live engine, engine v16 since H72 (R1's packets also replayed them with the switch mocked to 16, the
// twin H72 merged into it).
//
// The file regenerates only with `UPDATE_V15=1 npx vitest run src/rpg/battle/v15-replays.test.ts`, which should never be
// needed: a v15 fight replays forever. To pin another fight, add a `V15Spec` to `V15_SPECS` and regenerate once, on a
// commit where the existing fights still pass, so their entries come back byte for byte.
// uma-quest (Q8, D13): copied from uma-rpg at 35b4477 without its regeneration code, which builds these fights from
// uma-rpg's world, balance party and Rift. The JSON is frozen; it replays under uma-quest's copy of the engine.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { HeroLimitId } from '../hero-id'
import { rpgNodeIdentity as rpgNode } from '../node-identity'
import {
  learnRpgNode, rpgActiveSlots, rpgLearnBlock, rpgLearnedSkills, rpgNodeKey, rpgProfileTrees, validRpgTree, type RpgClass, type RpgDamageKind, type RpgNodeRef, type RpgWeapon,
} from '../rules'
import { autoAction } from './auto'
import { applyBattleAction, battleActionsLeft, createBattle } from './engine'
import type { BattleAction, BattleAlly, BattleInput } from './types'
import { replayV14, type V14Replay } from './v14-replays.fixture'

export const V15_FIXTURE_PATH = join(__dirname, 'v15-replays.fixture.json')

/** One pinned fight, in v14's shape: what it is, its frozen input and actions, and what replaying them must give. */
export type V15Replay = V14Replay
/** What replaying a pinned fight gives now, in the fixture's terms (v14's: the same digest, labels left out). */
export const replayV15 = replayV14

export const loadV15Replays = (): V15Replay[] => JSON.parse(readFileSync(V15_FIXTURE_PATH, 'utf8')) as V15Replay[]
