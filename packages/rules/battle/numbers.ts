// Every number of the fight, in one place. Starting points from docs/rpg/definition.md, checked by battle.test.ts's bots.
import type { Lean, Sheet, Way } from './kinds'

export const FOCUS = { start: 1, perTurn: 1, max: 5, spend: 3, /** What an All In can spend at once. */ purse: 5 } as const
/** The Crown's own light, which you give to one woman at a time. */
export const CROWN = {
  /** What it gathers a round, and the most it holds. */
  gathers: 1, holds: 3,
  /** With this much in it, a foe may go for it. When it's full, one always does. */
  tempts: 2, tries: 0.5,
  /** Rounds it gathers nothing after somebody's knocked it, and how hard she shoulders past on her way there. */
  knocked: 1, shoulder: 0.7,
} as const
export const HIT = {
  /** A hit she's weak to. */
  weak: 1.3,
  /** Any hit on a Broken foe. */
  broken: 2,
  /** What a guard lets through. */
  guard: 0.5,
  /** What Might adds. */
  might: 1.25,
  /** What a Heroine daring them all lets through. */
  dares: 0.7,
  /** What a jump of lightning does, beside a whole hit. */
  jump: 0.6,
  /** What the eel does to somebody dry, beside somebody Soaked. */
  dry: 0.35,
  /** Your guest's towel. */
  towel: 60,
  /** An ally's blow, at the end of each round (docs/foes.md, "Allies"). */
  ally: 60,
  /** One hit in this many is critical, once Flourishes are taught, and how much more it does. */
  crit: { chance: 1 / 16, more: 1.5 },
  /** Each hit lands within this share of its number, either way. */
  spread: 0.05,
} as const
/** A Break takes the rest of this round and all of the next. */
export const BREAK_ROUNDS = 2
/** The dice added to Speed when a round's order is rolled. */
export const ORDER_DICE = 14
/** Might, Guard and Haste: how long each lasts, the most she can save up, and what more and less of each do. */
export const STAT = { rounds: 3, most: 6, might: { up: 1.25, down: 0.8 }, ward: { up: 0.8, down: 1.25 }, haste: { up: 1.3, down: 0.75 } } as const
/** The statuses: what each does to a number, and for how long. */
export const TROUBLE = { tipsy: 1.33, unbuckled: 1.25, /** A Flustered foe's plain blow. */ flustered: 0.5, rounds: { flustered: 1, smitten: 2, tipsy: 2, unbuckled: 3, dozing: 3 } } as const
/** Her Flourish's ring, out of 100: what fills it. A foe who flirts fills it too. */
export const RING = { full: 100, hurt: 10, /** On top, for losing all her HP at once; less for less. */ share: 60, breaks: 35, flirt: 25, crit: 25 } as const
/** What her bond with you does, perk by perk. */
export const BOND = {
  /** Got Your Back: how hard she follows up, and how much of a friend's blow reaches her. */
  followUp: 0.8, stepIn: 0.5,
  /** Shared Break, and Head Over Heels: the Focus each gives. */
  sent: 1, dating: 1,
  /** Head Over Heels: how much better she is, above and below this much of her bar. */
  love: { more: 0.1, less: 0.05, above: 75 },
  /** The Crowned Strike: what it costs, what it takes off a shield, and how hard each of its two hits is. */
  strike: { focus: 3, shields: 3, power: 4.4 },
} as const
/** The party crown: every kind each of the five has, on every foe. */
export const PARTY_CROWN = 0.6
/** The ten powers' hooks (docs/foes.md). */
export const HOOK = {
  dare: { rounds: 2, focus: 1 },
  /** What signing gives, and how hard the clerk's friend collects. */
  offer: { focus: 3, collects: 1.7 },
  /** Shields to take before she puts somebody down. */
  treasure: 3,
  /** How much harder each blow of a chase is than the last. */
  chase: 0.25,
  /** What each tail adds, what each hit that doesn't count adds to a Herald's temper, and what a copy's blow is worth. */
  tail: 0.1, temper: 0.05, copy: 0.35,
  /** Rounds before she hides again, or puts another face on; and how long a tune lasts, and a proposal waits. */
  hides: 3, song: 2, propose: 3,
  /** What a flower heals. */
  tend: 0.08,
} as const
/** Act IV's allies: how many can be called on for one fight. */
export const ALLY = { most: 2 } as const
/** A boss's second turn comes later in the round, at this share of her Speed. */
export const SECOND_TURN = 0.45
/** What guarding gives back of her SP. */
export const GUARD_SP = 0.08
/** Ten side by side: what the second row gets back each round, of her HP and her SP. */
export const BENCH = { hp: 0.06, sp: 0.1 } as const
/** How the story's told: what it does to a foe's blows. `how-she-tells-it` also has a boss show her second trick sooner (`TELLING_CHANGE`). */
export const TELLINGS = { kindly: 0.67, 'as-it-happened': 1, 'how-she-tells-it': 1.05 } as const
/** How she tells it: a boss changes her question at this much of her health, not half (docs/rpg/definition.md). */
export const TELLING_CHANGE = 0.75
export type Telling = keyof typeof TELLINGS
/** What a fight takes from each bar. Paid once for each encounter; trying again is free. */
export const VOW_COST = { fight: 1, hard: 2, boss: 4 } as const

export interface Stats { hp: number; sp: number; atk: number; mag: number; def: number; res: number; spd: number }
/** Each Way at level 1. */
const BASE: Readonly<Record<Way, Stats>> = {
  warrior: { hp: 460, sp: 46, atk: 96, mag: 60, def: 62, res: 44, spd: 40 },
  spellblade: { hp: 360, sp: 60, atk: 84, mag: 84, def: 44, res: 46, spd: 62 },
  mage: { hp: 300, sp: 84, atk: 62, mag: 102, def: 34, res: 60, spd: 48 },
  summoner: { hp: 330, sp: 74, atk: 78, mag: 86, def: 40, res: 52, spd: 54 },
  healer: { hp: 380, sp: 80, atk: 74, mag: 80, def: 48, res: 58, spd: 45 },
}
/** Her build, on top of her Way: two up, one down. */
const LEAN: Readonly<Record<Lean, { up: readonly [keyof Stats, keyof Stats]; down: keyof Stats }>> = {
  sturdy: { up: ['hp', 'def'], down: 'spd' }, quick: { up: ['spd', 'atk'], down: 'def' }, sharp: { up: ['mag', 'spd'], down: 'hp' },
  steady: { up: ['def', 'res'], down: 'atk' }, fierce: { up: ['atk', 'mag'], down: 'res' }, tireless: { up: ['sp', 'hp'], down: 'mag' },
}
export const LEAN_SHARE = 0.08
/** The Crown's level is everybody's, 1 to 50. */
export const LEVELS = 50
/** What she's like in a fight, at the Crown's level. */
export function statsOf({ way, lean }: Pick<Sheet, 'way' | 'lean'>, level = 1): Stats {
  const s = statsAt(way, Math.min(LEVELS, Math.max(1, Math.round(level)))), { up, down } = LEAN[lean]
  for (const k of up) s[k] = Math.round(s[k] * (1 + LEAN_SHARE))
  s[down] = Math.round(s[down] * (1 - LEAN_SHARE))
  return s
}
export function statsAt(way: Way, level: number): Stats {
  const b = BASE[way], grow = 1 + 0.06 * (level - 1)
  const up = (n: number) => Math.round(n * grow)
  return { hp: up(b.hp), sp: Math.round(b.sp * (1 + 0.02 * (level - 1))), atk: up(b.atk), mag: up(b.mag), def: up(b.def), res: up(b.res), spd: Math.round(b.spd * (1 + 0.01 * (level - 1))) }
}
