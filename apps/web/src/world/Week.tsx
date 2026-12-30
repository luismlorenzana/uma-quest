// docs/life.md. Open from the map. Trips, visits and supper promises all go through the shared rules.
import type { StoryState } from '@luismlorenzana/uma-engine'
import { useGame } from '@luismlorenzana/uma-engine/react'
import { calendarOf, dateOf, festivalOn, MAPS, mayCallOn, nextWith, plainName, whoIsAt, type LifeCommand, type LifeState } from '@luismlorenzana/uma-life'
import { useState } from 'react'
import { marksOn, yearLabel, type Era } from './year'
import { openAreas } from './capitals'
import './world.css'
import './week.css'

export default function Week() {
  const { state, person, place, go, back } = useGame()
  const day = state<LifeState>('life')!
  const [town, setTown] = useState(day.at ?? MAPS.quest.areas[0]!.id)
  const calendar = calendarOf('quest')
  const date = dateOf('quest', day.day)
  const fair = festivalOn('quest', day.day, day.days)
  const roster = Object.keys(day.bonds).filter(id => day.bonds[id]?.tier)
  const first = day.first ?? roster[0], five = first && day.cast[first]?.party
  const party = roster.filter(id => five !== undefined && day.cast[id]?.party === five)
  const names = (id: string) => person(id)?.name ?? 'Someone'
  const townName = (id: string) => place(id)?.name ?? plainName(id)
  const journal = state<StoryState>('story')!.played
  const home = MAPS.quest.areas[0]!.id
  const married = roster.filter(id => day.bonds[id]?.tier === 'true-love')
  const ready = roster.filter(id => {
    const next = nextWith(day, 'quest', id)
    return next?.ready && (next.step === 'true-love' || next.step === 'ending')
  })
  const setting = !day.at && !day.fair && !day.evening && day.part !== 'evening'
  const visit = (id: string) => go('life/visit/' + id + (setting ? '/' + town : ''))
  return <section className="qw-atlas qd-days" data-day={day.day}>
    <header><button type="button" onClick={back}>Back</button>
      <h2>{calendar.seasons[date.season]} {date.day}</h2>
      <span>{calendar.parts[day.part]} · <time>{yearLabel(day.day, state<Era>('wheel'))}</time></span>
      <button type="button" onClick={() => go('life/calendar')}>Plan</button>
    </header>
    <nav className="qd-week" aria-label="This week">
      {calendar.weekdays.map((name, i) => {
        const n = day.day - date.weekday + i
        return <div key={i} aria-current={n === day.day ? 'date' : undefined}>
          <small>{name}</small><b>{dateOf('quest', n).day}</b>
          {festivalOn('quest', n, day.days)?.name ?? (i === calendar.rest ? 'Tourney' : '')}
        </div>
      })}
    </nav>
    {fair && !day.at && day.part === 'first' && !day.fair && <button type="button" onClick={() => go('home')}>{fair.name}</button>}
    {calendar.rest === date.weekday && !day.fair && !day.evening && <Tourney key={day.day} day={day.day} riders={roster.filter(id => mayCallOn(day, 'quest', id, setting ? home : undefined))} name={names} to={setting ? home : undefined} />}
    {setting && <div className="qw-roads">{openAreas(day.opened).map(({ id }) =>
      <button type="button" key={id} aria-pressed={town === id} onClick={() => setTown(id)}>{townName(id)}</button>)}</div>}
    <div className="qd-seats">
      {ready.length > 0 && <section><h3>Together</h3>
        {ready.map(id => <button type="button" key={id} data-together={id}
          disabled={!mayCallOn(day, 'quest', id, setting ? home : undefined)}
          onClick={() => go('life/visit/' + id + (setting ? '/' + home : ''))}>
          {names(id)} · {married.includes(id) ? 'Her ending' : 'Wedding'}
        </button>)}
      </section>}
      {married.length > 0 && <section><h3>At home</h3>
        {married.map(id => {
          const entry = journal.findIndex(p => p.heroine === id && p.scene === `heroine/${id}/ending` && p.earned.includes('ending'))
          return <div key={id} data-home={id}>
            <button type="button" onClick={() => go('life/her/' + id)}>{names(id)} · Married</button>
            {day.cast[id]?.endingAfter && !day.milestones?.includes(day.cast[id]!.endingAfter!) && <span role="status">Her ending waits for one event. Visits are open.</span>}
            {entry >= 0 && <button type="button" data-ending={id} onClick={() => go('journal/' + entry)}>Read again</button>}
          </div>
        })}
      </section>}
      <section><h3>Walking five</h3>
        {party.length === 0 && <p>Meet someone first.</p>}
        {party.map(id => <button type="button" key={id} onClick={() => go('life/her/' + id)}>{names(id)}{day.beside === id ? ' · With you' : ''}</button>)}
      </section>
      {day.part !== 'evening' && !day.fair && [MAPS.quest.areas[0]!.id, town].filter((t, i, a) => a.indexOf(t) === i).map(area =>
        <section key={area}><h3>{townName(area)}</h3>
          {whoIsAt(day, 'quest', area).filter(w => w.known).map(({ heroine: id }) =>
            <button type="button" key={id} onClick={() => go('life/her/' + id)}>{names(id)}</button>)}
        </section>)}
      {!day.fair && !day.evening && day.part !== 'evening' && <section><h3>{setting ? 'Take the road' : 'Alongside'}</h3>
        {roster.filter(id => mayCallOn(day, 'quest', id, setting ? town : undefined)).map(id =>
          <button key={id} type="button" data-walk={id} onClick={() => visit(id)}>{names(id)}</button>)}
      </section>}
    </div>
  </section>
}

/** The sixth day's tourney (docs/life.md, "Vow, on Quest's own pace"): ride it with one of the women Life offers today. It's an outing
 * with her, one of the day's visits, and restores what an outing does in Quest; the five marks, low to high, are the ride. */
function Tourney({ day, riders, name, to }: { day: number; riders: readonly string[]; name: (id: string) => string; to: string | undefined }) {
  const { send } = useGame()
  const marks = marksOn(day)
  const [rider, ride] = useState<string | null>(null)
  const [why, refused] = useState('')
  const [taken, take] = useState(0)
  const [miss, missed] = useState(false)
  if (!rider) return <section className="qd-ring" aria-label="Tourney">
    <b role="status">{riders.length ? 'Who rides with you?' : 'Nobody’s free to ride today'}</b>
    {riders.map(id => <button key={id} type="button" data-rider={id} onClick={() => {
      const outing: LifeCommand = { type: 'life/visit', with: [id], as: 'outing', ...(to && { to }) }, reply = send(outing)
      if (reply.ok) ride(id); else refused(reply.reason)
    }}>{name(id)}</button>)}
    {why && <p role="alert">{why}</p>}
  </section>
  return <section className="qd-ring" aria-label="Tourney">
    <b role="status">{taken === 5 ? `Won, with ${name(rider)}` : miss ? 'Try again' : 'Low to high'}</b>
    {marks.map(n => <button key={n} type="button" data-mark={n} aria-pressed={n <= taken} disabled={n <= taken}
      onClick={() => { const hit = n === taken + 1; take(hit ? n : 0); missed(!hit) }}>{n}</button>)}
  </section>
}
