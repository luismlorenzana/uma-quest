// A fight's state. It's plain data that JSON can hold, so a save keeps it and a replay compares it.
import type { BattleOrder, HeroineId, Moment, PerkName } from './contracts'
import type { GiftId } from './gifts'
import type { HabitId } from './habits'
import type { Arm, Art, Kind, Sheet, Way } from './kinds'
import type { Lesson } from './lessons'
import type { Stats, Telling } from './numbers'
import type { FoeSheet, Power, Rank } from './powers'
import type { SkillId } from './skills'

export type FoeId = string
/** How she comes into a fight, when it isn't fresh. */
export interface Vitals { hp: number; sp: number; /** How full her ring is. */ ring?: number }
/** What Quest adds to the order the three games share: how everybody is, what they know and wear, and who came along. All of it
 * is in the order, so a fight still replays from it. */
export interface QuestOrder extends BattleOrder {
  /** Lunch for all (docs/realm.md): how much of her health everybody starts better by, below ground. */
  fed?: number
  /** The kingdom's upkeep (docs/upkeep.md): how much of her health everybody starts down, hungry; the two who had supper; worn gear. */
  hungry?: number
  supper?: readonly HeroineId[]
  /** Two who forged together at their castle's home (docs/upkeep.md, "Forging together"): a moment they shared, told in this fight. */
  forged?: readonly HeroineId[]
  worn?: boolean
  /** The Crown's level, which is everybody's. */
  level?: number
  /** Her sheets, from the pack. Anyone without one is dealt one from her id. */
  sheets?: readonly Sheet[]
  vitals?: Readonly<Record<HeroineId, Vitals>>
  sashes?: Readonly<Partial<Record<HeroineId, Way>>>
  /** What each has learned, past her Way's first two. A sash uses what she's learned of its Way. */
  learned?: Readonly<Partial<Record<HeroineId, readonly SkillId[]>>>
  /** The Habits she wears: three at most, and only ones she's earned. */
  habits?: Readonly<Partial<Record<HeroineId, readonly HabitId[]>>>
  /** Borrowed Blade: the arm she picked for this fight. */
  arms?: Readonly<Partial<Record<HeroineId, Arm>>>
  /** The charms each wears: two at most. */
  charms?: Readonly<Partial<Record<HeroineId, readonly Charm[]>>>
  /** The armoury's grades, everybody's: each kind of hit, and armour, 1 to 10 (`smith.ts`). */
  armoury?: Readonly<Partial<Record<Kind | 'armour', number>>>
  /** The washerwoman's with you: whoever can Invite can call her. */
  guest?: boolean
  /** How many people you've invited on this road. */
  invited?: number
  /** A crowned five has its party crown, and hasn't used it on this road. */
  partyCrown?: boolean
  telling?: Telling
  /** How far the player's been taught (QR33): whatever comes later isn't in the fight. Left out, everything is. */
  taught?: Lesson
  /** Ten side by side (docs/rpg/definition.md, "Ten side by side"): each of the five's partner in the second row, from the sister five. */
  partners?: Readonly<Record<HeroineId, HeroineId>>
  /** What the pack says about a lead foe, by slot. */
  foes?: Readonly<Record<string, FoeSheet>>
  /** Act IV: beaten foes whose fate is to be an ally, by slot, called on for this fight (docs/foes.md, "Allies"). */
  allies?: readonly string[]
  /** Lunches in the bag: a pack will stop for one. */
  lunch?: number
  /** This is another try, and the first one paid: it takes no Vow. */
  paid?: boolean
}
/** Small, odd things she wears, two each. `wet-towel`: the first foe starts Soaked. `garter`: she starts with 1 more Focus.
 * `lucky-spoon`: her first hit is critical. `odd-socks`: she's first in round one. `love-letter`: the first foe to aim at her is
 * Flustered. `spare-plaster`: the first time she'd kneel, she's left on 1 HP. */
export type Charm = 'wet-towel' | 'garter' | 'lucky-spoon' | 'odd-socks' | 'love-letter' | 'spare-plaster'
export type UnitId = HeroineId | FoeId
/** Who draws her and how she thinks. */
export type FoeLook = 'bruiser' | 'hand' | 'sergeant' | 'brewer' | 'champion'
  // The ten powers' own, two or three each.
  | 'darer' | 'bailiff' | 'clerk' | 'dragon' | 'servant' | 'dancer' | 'leader' | 'pack' | 'gardener' | 'flower' | 'shade' | 'bride' | 'maid' | 'singer' | 'chorus' | 'face'
  // The first release's bosses.
  | 'toll' | 'horde-lieutenant' | 'covenant-lieutenant' | 'notary' | 'horde-herald'
  // The Gloaming's own: no hook, no flirt and no thread.
  | 'dimmed'
/** The Dominion's two tunes: the slow go first, and nothing heals. */
export type Song = 'slow-first' | 'nothing-heals'

/** The three stats that go up and down. `ward` is the one the screen calls Guard. */
export type Stat = 'might' | 'ward' | 'haste'
/** What can be the matter with either side, by rounds. Soaked is the sixth, and lasts until something uses it. */
export const TROUBLES = ['flustered', 'smitten', 'tipsy', 'unbuckled', 'dozing'] as const
export type Trouble = typeof TROUBLES[number]
/** What both sides have. */
export interface Body extends Stats, Record<Stat, number> {
  maxHp: number
  /** Rounds left of each thing that's the matter with her. Being Flustered goes by her own turns. */
  is: Partial<Record<Trouble, number>>
  /** Who she's Smitten with, so she won't aim at her. */
  fancies: UnitId | null
  /** Wet through: the next ice or lightning counts as a weakness, and lightning jumps to everybody else on her side who is. */
  soaked: boolean
}

export interface Heroine extends Omit<Sheet, 'gift'>, Body {
  /** Null until Flourishes are taught. */
  gift: GiftId | null
  maxSp: number
  focus: number
  /** She spent Focus on her last turn, so she gains none on this one. */
  spent: boolean
  /** Her turn has begun: she's had this turn's Focus. */
  ready: boolean
  guard: boolean
  skills: SkillId[]
  habits: HabitId[]
  /** Her partner in the other row, when ten fight side by side. */
  partner: HeroineId | null
  /** The two charms she wears. */
  charms: Charm[]
  sash: Way | null
  /** Rounds left of daring every foe to aim at her. */
  dares: number
  /** Which of her four perks are lit, and how much better love makes her. */
  perks: Record<PerkName, boolean>
  love: number
  /** Her Flourish's, 0 to 100. */
  ring: number
  /** Blows land on this before her. */
  cushion: number
  /** Rounds left of healing a little, of taking her friends' blows, and of a Break filling her ring. */
  mends: number
  holds: number
  showing: number
  /** A friend's art on her blade. */
  edge: { kind: Art; rounds: number } | null
  riposte: boolean
  heat: boolean
  /** Until her next turn: she takes every blow, or half of them miss her. */
  covers: boolean
  dodges: boolean
  /** Turns she still has before the next woman's. */
  extra: number
  /** Blows she's taken, who hit her last, and what she last hit with. */
  blows: number
  grudge: FoeId | null
  last: Kind | null
  next: Next
  had: Had
  /** Somebody's got her: on a pile of treasure, or admiring a ring. She's safe, and out of the fight. */
  away: { by: FoeId; why: 'treasure' | 'ring' } | null
  /** She can only aim at whoever dared her. */
  dared: { by: FoeId; rounds: number } | null
  /** A contract in front of her, and one she's signed this round. */
  offer: FoeId | null
  signed: FoeId | null
  /** Her own skills, while somebody else has them, and the foe who swapped them, whose Break swaps them back. */
  own: SkillId[] | null
  swappedBy?: FoeId
}
/** What's waiting for her next hit, attack, heal or turn. */
export interface Next { sure?: true; heavy?: true; arms?: true; wide?: true; crits?: number; heals?: true; purse?: true }
/** What she's had already: once a fight, and `back` once a round. */
export interface Had { stubborn?: true; heavy?: true; heart?: true; strike?: true; back?: true; letter?: true; plaster?: true }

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
  /** The champion lifts her hammer. It lands next round, on everybody. */
  | { move: 'raise' }
  | { move: 'hammer'; power: number }
  /** She's going for the Crown. */
  | { move: 'grab' }
  /** The powers' hooks (hooks.ts). */
  | { move: 'dare'; target: HeroineId; other?: HeroineId }
  | { move: 'clause'; on: FoeId }
  | { move: 'offer'; target: HeroineId }
  /** She says who she wants, and then she takes her. */
  | { move: 'claim'; target: HeroineId }
  | { move: 'carry'; target: HeroineId }
  | { move: 'propose'; target: HeroineId }
  | { move: 'wed'; target: HeroineId }
  | { move: 'trade'; target: HeroineId; other: HeroineId }
  | { move: 'sing'; song: Song }
  | { move: 'tend'; on: FoeId }
  | { move: 'hide' }
  | { move: 'faces' }
  /** A castle defended: her blow's meant for the gate. */
  | { move: 'ram'; power: number }

export interface Foe extends Body {
  id: FoeId
  look: FoeLook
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
  /** Her move for round two, when somebody Reads Ahead. */
  planned: Intent | null
  /** Her door's been kicked in: she only ever gets 1 shield back. */
  bare: boolean
  power: Power | null
  /** One of the canon's ninety, and which rank; null for everybody else. */
  slot: string | null
  rank: Rank | null
  /** The Heroine her thread's tied to. */
  thread: HeroineId | null
  /** A boss: she has two turns a round, and her question's changed once `phase` is 2. `then` is what she'll do with the second. A `tame`
   * one has lost her big move at half health to a crack. */
  boss: { phase: 1 | 2; tame?: true } | null
  then: Intent | null
  /** Weaknesses a clause has locked, and who wrote it. */
  locked: { kind: Kind; by: FoeId }[]
  partner: FoeId | null
  leader: boolean
  /** Nobody can see what she means to do, and nothing counts. `seen` is the rounds since somebody found her. */
  hidden: boolean
  seen: number
  /** Whose face she has on, and the arm she's holding. A copy's `fake`, which only the rules know. */
  guise: { who: HeroineId; arm: Arm } | null
  fake: boolean
  /** Shields left to take before she puts somebody down. */
  hoard: number
  /** Tails, or temper: each makes her hit harder. */
  stacks: number
  /** A castle defended: some of them mean their blows for the gate. */
  rams?: boolean
}

export type Move =
  | { do: 'attack'; kind: Kind; target: FoeId; focus: number }
  | { do: 'skill'; skill: SkillId; target?: UnitId; /** After You: the second friend. */ other?: UnitId; focus: number }
  | { do: 'guard'; /** A castle defended: she guards the gate as she'd guard herself. */ gate?: true }
  /** You give the Crown's light to one of them. It costs nobody's turn. */
  | { do: 'crown'; to: HeroineId }
  /** Her ring's full. It costs no turn either. */
  | { do: 'flourish'; target?: UnitId }
  /** The Crowned Strike, and the party crown. Each is her turn. */
  | { do: 'strike'; target: FoeId }
  | { do: 'party-crown' }
  /** She signs what's in front of her, or somebody throws the pack a lunch. Neither costs a turn. */
  | { do: 'sign' }
  | { do: 'lunch' }
  /** Ten side by side: her partner in the second row acts instead. Free, and once a round for each pair. */
  | { do: 'tag' }

/** What happened, in order: the screen plays these and works nothing out for itself. */
export type BattleEvent =
  | { kind: 'round'; round: number }
  /** The Crown arrives, and Focus with it. */
  | { kind: 'crown' }
  | { kind: 'turn'; id: HeroineId; focus: number }
  | { kind: 'act'; id: HeroineId; do: Exclude<Move['do'], 'crown' | 'sign' | 'lunch'>; with?: Kind; skill?: SkillId; sp?: number; focus: number }
  /** `hp` is always what's left after it. */
  | { kind: 'hit'; id: FoeId; by: HeroineId; amount: number; hp: number; with: Kind; weak: boolean; broken: boolean; shield: number; /** It counted because she was Soaked. */ soaked?: true; /** It jumped here from somebody else. */ jumped?: true; crit?: true }
  | { kind: 'break'; id: FoeId; by: UnitId; raised: boolean }
  | { kind: 'move'; id: FoeId; intent: Intent }
  | { kind: 'hurt'; id: HeroineId; by: FoeId; amount: number; hp: number; guarded: boolean; /** What her cushion took of it. */ soft?: number }
  | { kind: 'kneel'; id: HeroineId }
  /** Up again, and how she comes to be. */
  | { kind: 'stand'; id: HeroineId; by: HeroineId; hp: number }
  /** It should have put her on her knees, and she's still up. */
  | { kind: 'still-up'; id: HeroineId }
  /** She tags her partner in: the partner's in the front row now, and she's in the second. */
  | { kind: 'tag'; id: HeroineId; partner: HeroineId }
  /** The second row gets its breath back, a little each round. */
  | { kind: 'rests'; id: HeroineId; hp: number; sp: number }
  /** A castle defended: a blow on the gate, and somebody guarding it. */
  | { kind: 'rammed'; by: FoeId; amount: number; hp: number; guarded: boolean }
  | { kind: 'guards-gate'; id: HeroineId }
  | { kind: 'skip'; id: UnitId; why: 'broken' | 'eating' | 'flustered' | 'smitten' | 'dozing' }
  | { kind: 'heal'; id: HeroineId; by: HeroineId; amount: number; hp: number }
  /** More of a stat, or less when `rounds` is negative: what she has left of it now. */
  | { kind: 'shift'; id: UnitId; by: UnitId; stat: Stat; rounds: number }
  | { kind: 'trouble'; id: UnitId; by: UnitId; is: Trouble; rounds: number }
  /** It didn't take: she's Clean Living, or somebody is for her. */
  | { kind: 'shrugs'; id: UnitId; is: Trouble }
  | { kind: 'cleared'; id: HeroineId; by: HeroineId }
  /** Blows land on this before her. */
  | { kind: 'cushioned'; id: HeroineId; by: HeroineId; cushion: number }
  /** A point or more off a shield without a hit. */
  | { kind: 'chip'; id: FoeId; by: HeroineId; shield: number }
  /** Not Now, Dear: her big move waits, for this many rounds in all. */
  | { kind: 'delayed'; id: FoeId; by: HeroineId; rounds: number }
  | { kind: 'spill'; id: FoeId; by: HeroineId; amount: number; hp: number }
  /** The Crown's light: what it holds now; who you gave it to; who went for it; and who kept it. */
  | { kind: 'light'; light: number }
  | { kind: 'gives'; to: HeroineId; focus: number }
  | { kind: 'knocked'; by: FoeId; lost: number }
  | { kind: 'kept'; id: HeroineId; from: FoeId }
  /** She's in front of a friend, by a skill or by herself. */
  | { kind: 'covers'; id: HeroineId; whom: HeroineId }
  | { kind: 'miss'; id: HeroineId; by: FoeId }
  | { kind: 'decoyed'; by: FoeId }
  /** Got Your Back; a Shared Break; and a turn that isn't over. */
  | { kind: 'follows'; id: HeroineId; whom: HeroineId }
  | { kind: 'sends'; id: HeroineId; whom: HeroineId }
  | { kind: 'again'; id: HeroineId; left: number }
  | { kind: 'ring'; id: HeroineId }
  | { kind: 'focus'; id: HeroineId; by: HeroineId; focus: number }
  | { kind: 'moves'; id: UnitId; to: 'next' | 'last' }
  /** The hooks, as they catch and as they let go. */
  | { kind: 'dared'; id: HeroineId; by: FoeId; rounds: number }
  | { kind: 'answered'; id: HeroineId; by: FoeId }
  | { kind: 'clause'; id: FoeId; by: FoeId; weak: Kind }
  | { kind: 'struck'; id: FoeId; weak: Kind[] }
  | { kind: 'offered'; id: HeroineId; by: FoeId }
  | { kind: 'signed'; id: HeroineId; by: FoeId }
  /** The clerk's friend collects, or there's nobody to. */
  | { kind: 'collects'; id: HeroineId; by: FoeId | null }
  | { kind: 'taken'; id: HeroineId; by: FoeId; why: 'treasure' | 'ring' }
  | { kind: 'freed'; id: HeroineId; from: FoeId }
  | { kind: 'objected'; id: FoeId; by: HeroineId }
  | { kind: 'shares'; id: FoeId; with: FoeId; amount: number; hp: number }
  | { kind: 'chase'; id: HeroineId }
  | { kind: 'lunch'; foes: FoeId[] }
  | { kind: 'traded'; ids: [HeroineId, HeroineId] }
  | { kind: 'untraded'; ids: HeroineId[] }
  | { kind: 'song'; song: Song | null; by: FoeId }
  | { kind: 'tended'; id: FoeId; by: FoeId; amount: number; hp: number }
  | { kind: 'hides'; id: FoeId }
  | { kind: 'spotted'; id: FoeId; by: HeroineId }
  | { kind: 'faces'; ids: FoeId[] }
  /** That one was a copy. */
  | { kind: 'gone'; id: FoeId; by: HeroineId }
  | { kind: 'unmasked'; id: FoeId; by: HeroineId }
  /** A boss has changed her question. */
  | { kind: 'changes'; id: FoeId }
  | { kind: 'shown'; id: FoeId; weak: Kind[] }
  | { kind: 'found'; by: HeroineId; id: string }
  /** Every foe who was aiming at a friend now aims at her. */
  | { kind: 'dares'; id: HeroineId; rounds: number; foes: FoeId[] }
  | { kind: 'back'; id: FoeId }
  /** Wet through, and by what. */
  | { kind: 'soaked'; ids: UnitId[]; by: 'floor' | 'towel' }
  | { kind: 'guest'; by: HeroineId; rounds: number }
  /** The eel isn't on anybody's side: it took a point off one of hers. */
  | { kind: 'zapped'; id: FoeId; shield: number }
  /** Your guest's towel, at the end of a round. */
  | { kind: 'towel'; id: FoeId; amount: number; hp: number; left: number }
  /** An ally's help at the end of a round: a blow, and a point off a shield if there's more than one left. */
  | { kind: 'ally'; slot: string; id: FoeId; amount: number; hp: number; shield: number }
  | { kind: 'beaten'; id: FoeId; by: HeroineId }
  | { kind: 'over'; won: boolean }

export interface Fight {
  order: QuestOrder
  /** Rounds your guest has left, and whether she's in the way of the next blow. */
  guest: number
  /** Act IV: whoever came to help, by slot (docs/foes.md, "Allies"). */
  allies: string[]
  decoy: boolean
  /** What’s in the Crown, and rounds until it gathers again. */
  light: number
  out: number
  /** Rounds left of nobody kneeling, and of nobody being Tipsy or Flustered. */
  nobody: number
  clean: number
  /** A Muse has just had her turn. */
  inspired: boolean
  /** The party crown, and somebody's spare, haven't been used. */
  partyCrown: boolean
  spare: boolean
  /** Who goes first and who goes last next round. */
  first: UnitId[]
  late: UnitId[]
  found: { id: string; count: number }[]
  /** Who the pack's after this round, and how often it's hit her. `calm` is rounds without a chase. */
  quarry: { who: HeroineId; hits: number } | null
  calm: number
  song: { id: Song; by: FoeId; rounds: number } | null
  lunch: number
  /** The generator's state. */
  dice: number
  round: number
  /** How far through `turns` this round is. */
  turn: number
  turns: UnitId[]
  /** The next round's order, shown on the ribbon. */
  upcoming: UnitId[]
  heroines: Heroine[]
  /** Ten side by side: the second row, who can't be hit, and who's tagged in or out this round. */
  bench: Heroine[]
  tagged: HeroineId[]
  /** A castle defended (docs/rpg/definition.md, "Defended"): the gate's own HP, whoever's guarding it, and the round it's held after. */
  gate: { hp: number; maxHp: number; guard: HeroineId | null; rounds: number } | null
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
