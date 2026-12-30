// Vow, on Quest's own pace (docs/life.md): what each thing you do together gives her bar, in Quest, passed to Life's `tuneLife` as the
// game starts (apps/web/src/world/vow.ts). A night together fills it, as in every game. Here so the design export reads it too.
import type { Tuning } from '@luismlorenzana/uma-life'

export const QUEST_BAR = {
  talk: 5, hand: 5, eat: 10, outing: 10, introduce: 5, road: 5, lands: 5, supper: 10, out: 10, festival: 15, birthday: 15, notTonight: 5,
} as const satisfies Partial<Tuning['bar']>
