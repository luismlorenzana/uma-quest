// The battle shapes the three games share, copied from uma-engine so these rules need no package. The bar contract
// (luismlorenzana/uma-platform#283) replaces this file: import the shapes from there once it's released.
export type HeroineId = string
export type Tier = 'met' | 'friend' | 'trusted' | 'dating' | 'true-love'
export type PerkName = 'friend' | 'trusted' | 'dating' | 'trueLove'

/** What a battle may know about a bond. Life makes it, and decides which perks are lit: read them, never work them out. */
export interface BondView { heroine: HeroineId; tier: Tier; bar: number; perks: Record<PerkName, boolean> }
export interface BattleOrder { party: HeroineId[]; bonds: BondView[]; encounter: string; seed: number }
/** Who did what for whom. The words are the story's. */
export interface Moment { kind: string; by: HeroineId; whom?: HeroineId; foe?: string }
export interface BattleReport { encounter: string; won: boolean; fought: HeroineId[]; barSpent: Record<HeroineId, number>; moments: Moment[] }

/** A game's battle: pure, seeded and replayable. */
export interface Battle<State, Move> {
  prepare(order: BattleOrder): State
  step(state: State, move: Move): State
  /** Null while it's still being fought. */
  result(state: State): BattleReport | null
}
