// Lessons and Habits (docs/rpg/definition.md, "Growing, spending and resting"), at any inn or campfire: the Crown's level, and for
// each of the five her skill points, her Way's eight skills at their prices, and the Habits she's earned, three worn at most.
import { useState } from 'react'
import {
  FIRST_SKILLS, HABITS, lessonPrice, PER_LEVEL, sheetOf, SKILLS, skillsOf, wearable, WORN,
  type HabitId, type HeroineId, type RpgState, type Sheet, type SkillId, type Way,
} from '@quest/rules/battle'
import { Paper } from './Panels'
import { GROWING } from './words-growing'

export function Growing({ party, sheets, rpg, name, onLearn, onWear, onClose }: {
  party: readonly HeroineId[]; sheets?: readonly Sheet[]; rpg: RpgState; name: (id: HeroineId) => string
  onLearn: (her: HeroineId, way: Way, skill: SkillId) => void; onWear: (her: HeroineId, way: Way, habits: readonly HabitId[]) => void; onClose: () => void
}) {
  const [her, setHer] = useState<HeroineId>(party[0]!)
  const way = sheetOf(her, sheets).way, learned = rpg.learned?.[her] ?? [], points = rpg.points?.[her] ?? 0, wearing = rpg.habits?.[her] ?? []
  return (
    <Paper title={GROWING.title} text={GROWING.text} onClose={onClose}>
      <p className="qr-crown">{GROWING.crown(rpg.level, rpg.toward ?? 0, PER_LEVEL)}</p>
      <div className="qr-five" role="tablist" aria-label="The five">
        {party.map((id) => <button key={id} type="button" role="tab" className="ue-button" aria-selected={id === her} aria-pressed={id === her} onClick={() => setHer(id)}>{name(id)}</button>)}
      </div>
      <p className="qr-note"><b>{name(her)}</b> · <span className="qr-way">{way}</span> · {GROWING.points(points)}</p>
      <ul className="qr-lessons" aria-label={`${name(her)}’s skills`}>
        {skillsOf(way).map((k) => {
          const known = FIRST_SKILLS[way].includes(k) || learned.includes(k), price = lessonPrice(k, way, learned)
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
        {wearable(way, learned).map((h) => {
          const on = wearing.includes(h)
          return <button key={h} type="button" className="ue-button" aria-pressed={on} disabled={!on && wearing.length >= WORN}
            onClick={() => onWear(her, way, on ? wearing.filter((x) => x !== h) : [...wearing, h])}>{HABITS[h].name}<small>{HABITS[h].text}</small></button>
        })}
      </div>
    </Paper>
  )
}
