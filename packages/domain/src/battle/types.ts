// A fight's state. It's plain data that JSON can hold, so a save keeps it and a replay compares it.
import type { BattleOrder, HeroineId, Moment } from './contracts'
import type { Kind, Sheet } from './kinds'
import type { Stats } from './numbers'
import type { SkillId } from './skills'

export type FoeId = string
export type UnitId = HeroineId | FoeId
/** Who draws her and how she thinks. */
export type FoeLook = 'bruiser' | 'hand' | 'sergeant'

export interface Heroine extends Sheet, Stats {
  maxHp: number
  maxSp: number
  focus: number
  /** She spent Focus on her last turn, so she gains none on this one. */
  spent: boolean
  /** Her turn has begun: she's had this turn's Focus. */
  ready: boolean
  guard: boolean
  skills: SkillId[]
  /** Rounds left of more Might. */
  might: number
  /** Rounds left of daring every foe to aim at her. */
  dares: number
}

/** What a foe is about to do, shown before she does it. */
export type Intent =
  | { move: 'shove'; target: HeroineId; share: number }
  /** A big move, raised rounds ahead: it lands when `rounds` reaches 0. */
  | { move: 'lift'; rounds: number }
  | { move: 'hold'; rounds: number }
  | { move: 'trough'; target: HeroineId; share: number }
  | { move: 'swing'; target: HeroineId; power: number }
  /** The sergeant picks up a barrel and says whose it is. It lands next round. */
  | { move: 'heave'; target: HeroineId }
  | { move: 'barrel'; target: HeroineId; power: number }

export interface Foe extends Stats {
  id: FoeId
  look: FoeLook
  maxHp: number
  shield: number
  maxShield: number
  weak: Kind[]
  /** Which of `weak` the player has found. */
  known: Kind[]
  /** Rounds she stays Broken, this one included. */
  broken: number
  /** She came back this round, so she goes first. */
  back: boolean
  /** Rounds until her raised move lands; 0 when nothing's raised. */
  raised: number
  /** Who the raised move is for. */
  aim: HeroineId | null
  /** Rounds she's too busy to fight. */
  eating: number
  intent: Intent | null
}

export type Move =
  | { do: 'attack'; kind: Kind; target: FoeId; focus: number }
  | { do: 'skill'; skill: SkillId; target?: UnitId; focus: number }
  | { do: 'guard' }

/** What happened, in order: the screen plays these and works nothing out for itself. */
export type BattleEvent =
  | { kind: 'round'; round: number }
  /** The Crown arrives, and Focus with it (QR32). */
  | { kind: 'crown' }
  | { kind: 'turn'; id: HeroineId; focus: number }
  | { kind: 'act'; id: HeroineId; do: Move['do']; with?: Kind; skill?: SkillId; sp?: number; focus: number }
  | { kind: 'hit'; id: FoeId; by: HeroineId; amount: number; with: Kind; weak: boolean; broken: boolean; shield: number }
  | { kind: 'break'; id: FoeId; by: HeroineId; raised: boolean }
  | { kind: 'move'; id: FoeId; intent: Intent }
  | { kind: 'hurt'; id: HeroineId; by: FoeId; amount: number; guarded: boolean }
  | { kind: 'kneel'; id: HeroineId }
  | { kind: 'skip'; id: FoeId; why: 'broken' | 'eating' }
  | { kind: 'heal'; id: HeroineId; by: HeroineId; amount: number }
  | { kind: 'might'; id: HeroineId; by: HeroineId; rounds: number }
  /** Every foe who was aiming at a friend now aims at her. */
  | { kind: 'dares'; id: HeroineId; rounds: number; foes: FoeId[] }
  | { kind: 'back'; id: FoeId }
  | { kind: 'beaten'; id: FoeId; by: HeroineId }
  | { kind: 'over'; won: boolean }

export interface Fight {
  order: BattleOrder
  /** The generator's state. */
  dice: number
  round: number
  /** How far through `turns` this round is. */
  turn: number
  turns: UnitId[]
  /** The next round's order, shown on the ribbon. */
  upcoming: UnitId[]
  heroines: Heroine[]
  foes: Foe[]
  /** You're there with the Crown, so there's Focus. */
  crown: boolean
  /** Every move so far: with `order`, the whole fight. */
  moves: Move[]
  /** What the last move caused. */
  events: BattleEvent[]
  moments: Moment[]
  over: 'won' | 'lost' | null
}
