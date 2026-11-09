// The forest's foes for the slice (Q9, D19): three regular bodies, a mini-boss and a boss, built at a level by the copied
// foe builder (`rpgFoe`), each body with its own element and weaknesses so the forest has a bestiary. Their art is Q16's
// (stand-ins until then); `castId` names the body. A random fight's foes come from its seed (DN7).
import { rpgFoe, rpgFoeShields, type RpgFoeRole } from '../rpg/campaign/enemies'
import type { RpgElement } from '../rpg/kinds'
import type { BattleEnemy, BattleInput, EnemyRank } from '../rpg/battle/types'
import { BATTLE_ENGINE_VERSION } from '../rpg/battle/caps'
import { rng } from '../dungeon/rng'
import { RPG_SKILL_POWER } from '../rpg/node-identity'
import { onCurveRank } from '../growth/jp'
import { depthsOpen } from '../growth/ways'

export interface FoeBody { castId: string; rank: EnemyRank; role: RpgFoeRole; element: RpgElement; weaknesses: BattleEnemy['weaknesses'] }

/** The forest's bestiary. */
export const FOREST_BODIES: Readonly<Record<string, FoeBody>> = {
  'forest-beetle': { castId: 'forest-beetle', rank: 'regular', role: 'guard', element: 'lightning', weaknesses: { weapons: ['axe'], elements: ['fire'] } },
  'forest-wolf': { castId: 'forest-wolf', rank: 'regular', role: 'skirmisher', element: 'ice', weaknesses: { weapons: ['lance'], elements: ['lightning'] } },
  'forest-sprout': { castId: 'forest-sprout', rank: 'regular', role: 'caster', element: 'light', weaknesses: { weapons: ['katana', 'greatsword'], elements: ['fire'] } },
  'forest-boar': { castId: 'forest-boar', rank: 'sub-boss', role: 'captain', element: 'fire', weaknesses: { weapons: ['lance', 'bow'], elements: ['ice'] } },
  'forest-guardian': { castId: 'forest-guardian', rank: 'boss', role: 'champion', element: 'dark', weaknesses: { weapons: ['axe', 'greatsword'], elements: ['light', 'fire'] } },
}
const REGULARS = ['forest-beetle', 'forest-wolf', 'forest-sprout'] as const

/** The skill power an on-curve party reaches at a level, against the depth 2 every traveler starts with (uma-rpg's D282, as
 * its `rpgChapterReach` from its Tier 0's depth 1; on uma-quest's Class Rank curve, Q19): a mini-boss's and a boss's HP grow
 * with it, since that is where the party's MP goes. 1 in band 1, so the slice's bosses stay as D22 measured them. */
export const foeReach = (level: number): number =>
  RPG_SKILL_POWER[depthsOpen(onCurveRank(Math.min(50, Math.max(1, level)))) - 1]! / RPG_SKILL_POWER[1]!

function foe(body: FoeBody, id: string, level: number, version: number): BattleEnemy {
  const shields = rpgFoeShields(version)
  const shield = body.rank === 'boss' ? shields.boss : body.rank === 'sub-boss' ? shields.subBoss : 3
  const reach = body.rank === 'regular' ? undefined : foeReach(level)
  return rpgFoe({ id, castId: body.castId, element: body.element, role: body.role, rank: body.rank, level, shield, weaknesses: body.weaknesses,
    ...(reach ? { reach } : {}) }, version)
}

export type FightKind = 'random' | 'miniboss' | 'boss'

/** A fight's foes: a random one is two to three regulars by its seed; the mini-boss comes with a wolf, the boss with two sprouts. */
export function forestFoes(kind: FightKind, level: number, seed: number, version = BATTLE_ENGINE_VERSION): BattleEnemy[] {
  const r = rng(seed)
  if (kind === 'miniboss') return [foe(FOREST_BODIES['forest-boar']!, 'f1', level, version), foe(FOREST_BODIES['forest-wolf']!, 'f2', level, version)]
  if (kind === 'boss') return [foe(FOREST_BODIES['forest-guardian']!, 'f1', level, version), foe(FOREST_BODIES['forest-sprout']!, 'f2', level, version), foe(FOREST_BODIES['forest-sprout']!, 'f3', level, version)]
  const n = 2 + r.int(2)
  return Array.from({ length: n }, (_, i) => foe(FOREST_BODIES[REGULARS[r.int(REGULARS.length)]!]!, `f${i + 1}`, level, version))
}

/** A whole fight's input for the slice: the five at a level against the forest's foes. */
export function forestFight(kind: FightKind, level: number, seed: number, allies: BattleInput['allies']): BattleInput {
  return { version: BATTLE_ENGINE_VERSION, seed: seed >>> 0, allies, enemies: forestFoes(kind, level, seed) }
}
