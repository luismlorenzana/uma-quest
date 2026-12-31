// The rest day's tourney (docs/life.md, "Vow, on Quest's own pace"): you ride it with one of the women Life offers where you are. Riding
// is an outing with her, the whole morning or afternoon as any outing is in Life, and it's once a rest day. Everything here reads the
// save: Life's own state, never a screen's.
import { calendarOf, dateOf, mayCallOn, MAPS, TUNINGS, whoIsAt, type LifeCommand, type LifeState } from '@luismlorenzana/uma-life'

/** The outing names the tourney as its piece, so Life's save notes the day it was ridden, as it does for any piece. */
export const TOURNEY = 'quest/tourney'

export const isRestDay = (day: LifeState): boolean => calendarOf('quest').rest === dateOf('quest', day.day).weekday
/** Ridden today already: once a rest day, read from the save. */
export const riddenToday = (day: LifeState): boolean => day.heard[TOURNEY] === day.day
/** Where you are: home before you set out, your town after. */
export const hereOf = (day: LifeState): string => day.at ?? MAPS.quest.areas[0]!.id
/** An outing is the whole morning or afternoon, so a part with a visit spent can't take one. */
export const wholePart = (day: LifeState): boolean => day.visitsLeft >= TUNINGS.quest.visits

/** Whether the tourney is on the Week today at all: a rest day's morning or afternoon, with no festival or evening out. */
export const tourneyToday = (day: LifeState): boolean => isRestDay(day) && day.part !== 'evening' && !day.fair && !day.evening

/** Who can ride with you: the women you know whom Life offers here, now. None once it's been ridden today. */
export function ridersOf(day: LifeState): string[] {
  if (!tourneyToday(day) || riddenToday(day)) return []
  return whoIsAt(day, 'quest', hereOf(day)).filter((w) => w.met && mayCallOn(day, 'quest', w.heroine)).map((w) => w.heroine)
}

/** Riding with her: Life's own outing, with no destination, so it's where she is, which is where you are. */
export const ride = (heroine: string): LifeCommand => ({ type: 'life/visit', with: [heroine], as: 'outing', piece: TOURNEY })
