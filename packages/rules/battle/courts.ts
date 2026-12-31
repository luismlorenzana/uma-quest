// The courts (docs/realm.md, "The courts"; canon `games/quest/player.md`): each capital court can offer help, press a claim or ask for a
// promise, and none can command you or crown a five. Once a five has set out, an envoy waits at the Crown's table each week, the courts
// taking turns. Who comes and what she asks are dealt from the week; the save keeps only what was answered, owed and promised.
import { calendarOf, dateOf } from '@luismlorenzana/uma-life'
import { CHARM_IDS, ARMOURY, type Forge } from './smith'
import { REALM_ORDER } from './realm'
import type { Kingdom } from './roads'
import { roll } from './run'
import type { Charm } from './types'
import type { Trip } from './trip'

/** Every number, in one place. */
export const COURT = { gold: 30, claim: 30, doubled: 2, rations: 6, materials: 4, claimMaterials: 4 } as const
export const PROMISES = ['every-crack', 'no-post-falls', 'talker-unfought', 'cards-alone', 'guest-on-walls'] as const
export type PromiseKind = typeof PROMISES[number]
export type Ask =
  /** The court offers the next road in its kingdom gold, a grade of the armoury in a kind it deals, or a charm. */
  | { kind: 'help'; gift: 'gold'; gold: number } | { kind: 'help'; gift: 'grade'; grade: Forge; grades: number } | { kind: 'help'; gift: 'charm'; charm: Charm; charms: number }
  /** For the kingdom's stores (docs/realm.md, "The courts"). */
  | { kind: 'help'; gift: 'rations'; rations: number } | { kind: 'help'; gift: 'materials'; materials: number }
  /** A court that's owed a favour asks for it back. */
  | { kind: 'claim'; gold: number } | { kind: 'claim'; materials: number }
  /** One thing asked of the next road in its kingdom. */
  | { kind: 'promise'; promise: PromiseKind }
export interface Envoy { week: number; court: Kingdom; ask: Ask }
export interface Courts {
  /** The weeks whose envoy has been answered. */
  answered: number[]
  /** The courts owed a favour, one each at most, and those whose next help comes doubled. */
  owed: Kingdom[]
  doubled: Kingdom[]
  /** Each court's one promise, and the week it was made. */
  promises: Partial<Record<Kingdom, { promise: PromiseKind; week: number }>>
  /** Gold for the next road in a kingdom: a court's help, less what a granted claim takes. */
  purse: Partial<Record<Kingdom, number>>
  /** The last promise a crowning settled, kept or not, for the table to say. */
  settled?: { court: Kingdom; promise: PromiseKind; kept: boolean; charm?: Charm }
}
/** The charm a kept promise brings, dealt from the week it was made. */
export const CHARM_FOR = (week: number): Charm => CHARM_IDS[((Math.floor(week) * 7 + 3) % CHARM_IDS.length + CHARM_IDS.length) % CHARM_IDS.length]!
export const noCourts = (): Courts => ({ answered: [], owed: [], doubled: [], promises: {}, purse: {} })

/** The week of a day: Life's six-day week, from its first day (docs/realm.md, "The courts"). */
export const weekOf = (day: number): number => Math.floor((day - dateOf('quest', day).weekday) / calendarOf('quest').weekdays.length)
/** The court whose turn it is this week, in the canon's order round the Mirror Sea. */
export const courtOf = (week: number): Kingdom => REALM_ORDER[((Math.floor(week) % REALM_ORDER.length) + REALM_ORDER.length) % REALM_ORDER.length]!
/** This week's envoy, or none: before any five has set out, or once she's been answered. */
export function envoyOf(courts: Courts | undefined, trips: Readonly<Record<string, Trip>> | undefined, week: number): Envoy | null {
  const c = courts ?? noCourts()
  if (!Object.keys(trips ?? {}).length || c.answered.includes(week)) return null
  const court = courtOf(week)
  // A claim asks for gold or for the kingdom's materials, every other week.
  if (c.owed.includes(court)) return { week, court, ask: week % 2 ? { kind: 'claim', materials: COURT.claimMaterials } : { kind: 'claim', gold: COURT.claim } }
  const dice = { dice: Math.imul(week + 1, 0x9e3779b1) ^ 0x2545f491 }, more = c.doubled.includes(court) ? COURT.doubled : 1
  if (c.promises[court] || roll(dice) < 0.5) {
    // Five gifts, each as likely: gold for the next road, a grade, a charm, or rations or materials for the kingdom's stores.
    const n = Math.floor(roll(dice) * 5)
    return { week, court, ask: n === 0 ? { kind: 'help', gift: 'gold', gold: COURT.gold * more }
      : n === 1 ? { kind: 'help', gift: 'grade', grade: ARMOURY[Math.floor(roll(dice) * ARMOURY.length)]!, grades: more }
        : n === 2 ? { kind: 'help', gift: 'charm', charm: CHARM_IDS[Math.floor(roll(dice) * CHARM_IDS.length)]!, charms: more }
          : n === 3 ? { kind: 'help', gift: 'rations', rations: COURT.rations * more } : { kind: 'help', gift: 'materials', materials: COURT.materials * more } }
  }
  return { week, court, ask: { kind: 'promise', promise: PROMISES[Math.floor(roll(dice) * PROMISES.length)]! } }
}

/** What the answer does to the courts. The gifts that are the save's (a grade, a charm) are the rpg module's to give. */
export function answered(courts: Courts | undefined, envoy: Envoy, yes: boolean): Courts {
  const c = courts ?? noCourts(), { court, ask } = envoy
  const done: Courts = { ...c, answered: [...c.answered, envoy.week] }
  if (!yes) return done
  switch (ask.kind) {
    case 'help': return {
      ...done, owed: [...new Set([...c.owed, court])], doubled: c.doubled.filter((k) => k !== court),
      ...(ask.gift === 'gold' && { purse: { ...c.purse, [court]: (c.purse[court] ?? 0) + ask.gold } }),
    }
    case 'claim': return { ...done, owed: c.owed.filter((k) => k !== court), doubled: [...new Set([...c.doubled, court])], ...('gold' in ask && { purse: { ...c.purse, [court]: (c.purse[court] ?? 0) - ask.gold } }) }
    case 'promise': return { ...done, promises: { ...c.promises, [court]: { promise: ask.promise, week: envoy.week } } }
  }
}

/** Whether a crowned road kept a promise. */
export function kept(promise: PromiseKind, trip: Trip): boolean {
  const town = trip.below?.town
  switch (promise) {
    case 'every-crack': return (town?.cracks.length ?? 0) >= 3 && !!trip.below?.cellar.won.includes('eel')
    case 'no-post-falls': return trip.siege?.over === 'held' && Object.values(trip.siege.hold).every((h) => h > 0)
    case 'talker-unfought': return trip.road.talker === 'paid' || trip.road.talker === 'charmed' || trip.road.talker === 'waved'
    case 'cards-alone': return !trip.road.won.includes('cards') || !!trip.through?.includes('cards')
    case 'guest-on-walls': return !!town?.guest
  }
}
