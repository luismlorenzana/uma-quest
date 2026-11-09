// Levels and EXP (Q19; the spec's part 2, SP17–SP19): one climb from Lv 1 to 50 on uma-rpg's curve, 120 + 16 × level a
// level (25,480 in all), no tiers or Ascend. A random fight pays a tenth of its foes' level's step (the divisor a stand-in
// until Q13), the level gap between 0.2 and 1.5, and ×2 for an Uma below her party's average (CM6). Pure numbers: the main
// entry carries them, since the save's parse (Q20) and the screens read them.

/** The top of the climb (NG4). */
export const LEVEL_MAX = 50
/** A random fight pays the foes' level's step ÷ this (SP18). A stand-in until Q13's fights a run set it, so a run at the
 * dungeon's level is about two levels. */
export const EXP_DIVISOR = 10
/** A fight's kind: a random fight, a mini-boss or a boss (SP18's ×1, ×1.5, ×2.5). */
export type GrowthFight = 'random' | 'miniboss' | 'boss'
export const FIGHT_EXP: Readonly<Record<GrowthFight, number>> = { random: 1, miniboss: 1.5, boss: 2.5 }
/** The level gap's ends (SP18). */
export const GAP_MIN = 0.2
export const GAP_MAX = 1.5

const whole = (n: number, name: string, min: number, max: number): number => {
  if (!Number.isInteger(n) || n < min || n > max) throw new RangeError(`${name} must be a whole number from ${min} to ${max}`)
  return n
}

/** EXP from `level` to the next: 120 + 16 × level (uma-rpg's curve); none at the top. */
export function expToNext(level: number): number {
  whole(level, 'level', 1, LEVEL_MAX)
  return level >= LEVEL_MAX ? Infinity : 120 + 16 * level
}

/** EXP from Lv 1 to reach `level`: 1,800 at Lv 10, 25,480 at Lv 50. */
export function expFromOne(level: number): number {
  whole(level, 'level', 1, LEVEL_MAX)
  let total = 0
  for (let l = 1; l < level; l++) total += 120 + 16 * l
  return total
}

/** The level gap (SP18): 1 + 0.1 × (foe level − her level), between 0.2 and 1.5. */
export const levelGap = (foeLevel: number, level: number): number => Math.min(GAP_MAX, Math.max(GAP_MIN, 1 + 0.1 * (foeLevel - level)))

/**
 * A won fight's EXP for one Uma standing at its end (SP18): (120 + 16 × foe level) ÷ the divisor × the fight's kind × the
 * level gap × 2 while she is below her party's average level (rounded down), rounded. Nothing at Lv 50. The downed earn
 * nothing, and a lost fight pays nothing: the caller doesn't ask.
 */
export function fightExp(input: { foeLevel: number; kind: GrowthFight; level: number; partyAverage: number }): number {
  const foe = whole(input.foeLevel, 'foe level', 1, LEVEL_MAX + 5)
  const level = whole(input.level, 'level', 1, LEVEL_MAX)
  if (level >= LEVEL_MAX) return 0
  const catchUp = level < Math.floor(input.partyAverage) ? 2 : 1
  return Math.round(((120 + 16 * foe) / EXP_DIVISOR) * FIGHT_EXP[input.kind] * levelGap(foe, level) * catchUp)
}

/** Her party's average level, the catch-up's bar (CM6). */
export const partyAverage = (levels: readonly number[]): number => (levels.length ? levels.reduce((s, l) => s + l, 0) / levels.length : 1)

/** EXP added to her level and the EXP toward the next: her new level, the EXP left toward the one after, and how many
 * levels she gained. At Lv 50 the EXP stops (SP17). */
export function gainExp(state: { level: number; exp: number }, amount: number): { level: number; exp: number; gained: number } {
  let level = whole(state.level, 'level', 1, LEVEL_MAX)
  let exp = whole(state.exp, 'EXP', 0, Number.MAX_SAFE_INTEGER)
  whole(amount, 'EXP gained', 0, Number.MAX_SAFE_INTEGER)
  if (level >= LEVEL_MAX) return { level, exp: 0, gained: 0 }
  exp += amount
  let gained = 0
  while (level < LEVEL_MAX && exp >= expToNext(level)) { exp -= expToNext(level); level++; gained++ }
  return { level, exp: level >= LEVEL_MAX ? 0 : exp, gained }
}
