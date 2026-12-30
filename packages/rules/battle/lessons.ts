// One new idea a fight (docs/rpg/definition.md, "One new idea a fight"; QR33): the order the game teaches in, and what each lesson
// puts on the screen. A fight is told how far you've been taught, and refuses whatever comes later, so nothing is there before it's
// taught, wherever a road puts the fight.
import type { Move } from './types'

/** Her street; the road, two against two; all five; the dungeon's Crown; a power's hook; a boss's Gift and the rest of it. */
export const TEACHING = ['street', 'road', 'five', 'crown', 'hook', 'gift', 'all'] as const
export type Lesson = typeof TEACHING[number]
/** What each lesson adds. The hook is a foe's too: before it's taught, no foe uses one. */
const ADDS: Readonly<Record<Lesson, readonly Move['do'][]>> = {
  street: ['attack'], road: [], five: ['skill', 'guard'], crown: ['crown'], hook: ['sign', 'lunch'], gift: ['flourish'], all: ['strike', 'party-crown'],
}
const at = (l: Lesson): number => TEACHING.indexOf(l)
/** Everything taught by the end of this lesson. */
export const taughtBy = (l: Lesson): Move['do'][] => TEACHING.slice(0, at(l) + 1).flatMap((x) => ADDS[x])
/** The further of two. */
export const furthest = (a: Lesson | undefined, b: Lesson | undefined): Lesson | undefined => (!a ? b : !b ? a : at(a) >= at(b) ? a : b)
/** Whether a power's hook has been taught: with no lesson given, everything has. */
export const hooksTaught = (l: Lesson | undefined): boolean => !l || at(l) >= at('hook')
