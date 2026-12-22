// A fight's state. It's plain data that JSON can hold, so a save keeps it and a replay compares it.
import type { BattleOrder, HeroineId, Moment } from './contracts'
import type { Kind, Sheet, Way } from './kinds'
import type { Stats } from './numbers'
import type { SkillId } from './skills'

export type FoeId = string
/** How she comes into a fight, when it isn't fresh. */
export interface Vitals { hp: number; sp: number }
/** What Quest adds to the order the three games share: how everybody is, what they wear, and who came along. All of it is in the
 * order, so a fight still replays from it. */
export interface QuestOrder extends BattleOrder {
  vitals?: Readonly<Record<HeroineId, Vitals>>
  sashes?: Readonly<Partial<Record<HeroineId, Way>>>
  charms?: readonly Charm[]
  /** The washerwoman's with you: whoever can Invite can call her. */
  guest?: boolean
}
/** `wet-towel`: the first foe starts Soaked. `garter`: whoever leads starts with 1 more Focus. */
export type Charm = 'wet-towel' | 'garter'
export type UnitId = HeroineId | FoeId
/** Who draws her and how she thinks. */
export type FoeLook = 'bruiser' | 'hand' | 'sergeant' | 'brewer'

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
  sash: Way | null
  /** Wet through: the next lightning finds her. */
  soaked: boolean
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
  /** The brewer fishes out her eel. It lands next round, on everybody, and far harder on anyone Soaked. */
  | { move: 'fish' }
  | { move: 'eel'; power: number }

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
  /** The next ice or lightning counts as a weakness, and lightning jumps to everybody else who's Soaked. */
  soaked: boolean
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
  | { kind: 'hit'; id: FoeId; by: HeroineId; amount: number; with: Kind; weak: boolean; broken: boolean; shield: number; /** It counted because she was Soaked. */ soaked?: true; /** It jumped here from somebody else. */ jumped?: true }
  | { kind: 'break'; id: FoeId; by: UnitId; raised: boolean }
  | { kind: 'move'; id: FoeId; intent: Intent }
  | { kind: 'hurt'; id: HeroineId; by: FoeId; amount: number; guarded: boolean }
  | { kind: 'kneel'; id: HeroineId }
  | { kind: 'skip'; id: FoeId; why: 'broken' | 'eating' }
  | { kind: 'heal'; id: HeroineId; by: HeroineId; amount: number }
  | { kind: 'might'; id: HeroineId; by: HeroineId; rounds: number }
  /** Every foe who was aiming at a friend now aims at her. */
  | { kind: 'dares'; id: HeroineId; rounds: number; foes: FoeId[] }
  | { kind: 'back'; id: FoeId }
  /** Wet through, and by what. */
  | { kind: 'soaked'; ids: UnitId[]; by: 'floor' | 'towel' }
  | { kind: 'guest'; by: HeroineId; rounds: number }
  /** The eel isn't on anybody's side: it took a point off one of hers. */
  | { kind: 'zapped'; id: FoeId; shield: number }
  /** Your guest's towel, at the end of a round. */
  | { kind: 'towel'; id: FoeId; amount: number; left: number }
  | { kind: 'beaten'; id: FoeId; by: HeroineId }
  | { kind: 'over'; won: boolean }

export interface Fight {
  order: QuestOrder
  /** Rounds your guest has left. */
  guest: number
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
