// docs/life.md, "Vow, on Quest's own pace". Her Vow is the oath she renews with you (canon `games/quest/power.md`): the road draws it
// down, a talk, a feast or a tourney restores a little, and her Ember night fills it. Life keeps the bar; Quest passes its own numbers
// (`QUEST_BAR`, in the rules) once, as the game starts, and anything left out keeps Life's shared table.
import { tuneLife, type Tuning } from '@luismlorenzana/uma-life'
import { QUEST_BAR } from '@quest/rules/battle'

export { QUEST_BAR }
export const questTuning = (): Tuning => tuneLife('quest', { bar: QUEST_BAR })
questTuning()
