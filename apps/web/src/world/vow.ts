// docs/life.md, "Vow, on Quest's own pace". Her Vow is the oath she renews with you (canon `games/quest/power.md`): the road draws it
// down, a talk, a feast or a tourney restores a little, and her Ember night fills it. Life keeps the bar; Quest passes its own numbers
// once, as the game starts, and anything left out keeps Life's shared table.
import { tuneLife, type Tuning } from '@luismlorenzana/uma-life'

/** What each thing you do together gives her bar, in Quest. A night together fills it, as in every game. */
export const QUEST_BAR = {
  talk: 5, hand: 5, eat: 10, outing: 10, introduce: 5, road: 5, lands: 5, supper: 10, out: 10, festival: 15, birthday: 15, notTonight: 5,
} as const satisfies Partial<Tuning['bar']>
export const questTuning = (): Tuning => tuneLife('quest', { bar: QUEST_BAR })
questTuning()
