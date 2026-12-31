// Lessons and Habits (docs/rpg/definition.md, "Growing, spending and resting"), at any inn or campfire: the Crown's level, and for
// each of the five her skill points, her Way's eight skills at their prices, the Habits she's earned (three worn at most), and the
// five's charms (two each).
import { useState } from 'react'
import {
  CHARM_IDS, CHARMS_WORN, FIRST_SKILLS, HABITS, lessonPrice, PER_LEVEL, sheetOf, SKILLS, skillsOf, teacherPrice, wearable, WORN,
  type Charm, type HabitId, type HeroineId, type RpgState, type Sheet, type SkillId, type Way,
} from '@quest/rules/battle'
import { Paper } from './Panels'
import { GROWING } from './words-growing'
import { CHARM_WORDS } from './words-town'
import { HOME_WORDS } from './words-siege'

export function Growing({ party, sheets, sashes, rpg, name, teacher, onLearn, onWear, onCharms, onClose }: {
  party: readonly HeroineId[]; sheets?: readonly Sheet[]; /** The sash each wears from the town, whose Habits are hers too. */ sashes?: Readonly<Partial<Record<HeroineId, Way>>>; rpg: RpgState; name: (id: HeroineId) => string; /** At a crowned castle's home: its teacher teaches for less. */ teacher?: boolean
  onLearn: (her: HeroineId, way: Way, skill: SkillId) => void; onWear: (her: HeroineId, way: Way, habits: readonly HabitId[]) => void
  onCharms: (her: HeroineId, charms: readonly Charm[]) => void; onClose: () => void
}) {
  const [her, setHer] = useState<HeroineId>(party[0]!)
  const way = sheetOf(her, sheets).way, learned = rpg.learned?.[her] ?? [], points = rpg.points?.[her] ?? 0, wearing = rpg.habits?.[her] ?? [], charms = rpg.charms?.[her] ?? []
  return (
    <Paper title={teacher ? HOME_WORDS.teacher : GROWING.title} text={teacher ? HOME_WORDS.teacherNote : GROWING.text} onClose={onClose}>
      <p className="qr-crown">{GROWING.crown(rpg.level, rpg.toward ?? 0, PER_LEVEL)}</p>
      <div className="qr-five" role="tablist" aria-label="The five">
        {party.map((id) => <button key={id} type="button" role="tab" className="ue-button" aria-selected={id === her} aria-pressed={id === her} onClick={() => setHer(id)}>{name(id)}</button>)}
      </div>
      <p className="qr-note"><b>{name(her)}</b> · <span className="qr-way">{way}</span> · {GROWING.points(points)}</p>
      <ul className="qr-lessons" aria-label={`${name(her)}’s skills`}>
        {skillsOf(way).map((k) => {
          const known = FIRST_SKILLS[way].includes(k) || learned.includes(k), full = lessonPrice(k, way, learned), price = full !== null && teacher ? teacherPrice(full) : full
          return (
            <li key={k} data-known={known || undefined}>
              <span><b>{SKILLS[k].name}</b> {SKILLS[k].text}</span>
              {known ? <i>{GROWING.known}</i> : price === null ? <i>{GROWING.last}</i>
                : <button type="button" className="ue-button" disabled={points < price} onClick={() => onLearn(her, way, k)}>{GROWING.learn(price)}</button>}
            </li>
          )
        })}
      </ul>
      <p className="qr-note">{GROWING.habits(wearing.length, WORN)}</p>
      <div className="qr-habits">
        {wearable(way, learned, sashes?.[her] ?? null).map((h) => {
          const on = wearing.includes(h)
          return <button key={h} type="button" className="ue-button" aria-pressed={on} disabled={!on && wearing.length >= WORN}
            onClick={() => onWear(her, way, on ? wearing.filter((x) => x !== h) : [...wearing, h])}>{HABITS[h].name}<small>{HABITS[h].text}</small></button>
        })}
      </div>
      <p className="qr-note">{GROWING.charms(charms.length, CHARMS_WORN)}</p>
      <div className="qr-habits">
        {!CHARM_IDS.some((c) => rpg.owned?.[c]) && <p>{GROWING.noCharms}</p>}
        {CHARM_IDS.filter((c) => rpg.owned?.[c]).map((c) => {
          // Another of it is free when the five have more than the others are wearing.
          const on = charms.includes(c), others = Object.entries(rpg.charms ?? {}).filter(([who, list]) => who !== her && list.includes(c)).length, spare = (rpg.owned?.[c] ?? 0) - others
          return <button key={c} type="button" className="ue-button" aria-pressed={on} disabled={!on && (charms.length >= CHARMS_WORN || spare <= 0)}
            onClick={() => onCharms(her, on ? charms.filter((x) => x !== c) : [...charms, c])}>{CHARM_WORDS[c].name}<small>{CHARM_WORDS[c].does}</small></button>
        })}
      </div>
    </Paper>
  )
}
