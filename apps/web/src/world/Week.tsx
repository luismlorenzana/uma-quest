// docs/life.md. Open from the map. Trips, visits and supper promises all go through the shared rules.
import type { StoryState } from '@luismlorenzana/uma-engine'
import { useGame } from '@luismlorenzana/uma-engine/react'
import { CALENDAR_PIECE, calendarOf, dateOf, festivalOn, MAPS, mayCallOn, nextWith, plainName, whoIsAt, type LifeCommand, type LifeState } from '@luismlorenzana/uma-life'
import { useEffect, useState } from 'react'
import { marksOn, yearLabel, type Wheel } from './year'
import './world.css'
import './week.css'

export default function Week() {
  const { state, person, place, go, send, back, library } = useGame()
  const day = state<LifeState>('life')!
  const [error, complain] = useState('')
  const [town, setTown] = useState(day.at ?? MAPS.quest.areas[0]!.id)
  const [calendar, setCalendar] = useState<Wheel>(() => calendarOf('quest'))
  useEffect(() => {
    let current = true
    void library.find(CALENDAR_PIECE, 'calendar').then(card => {
      if (current && card?.data) setCalendar(card.data)
    }).catch(() => complain('Using the local calendar.'))
    return () => { current = false }
  }, [library])
  const date = dateOf('quest', day.day)
  const fair = festivalOn('quest', day.day, day.days)
  const roster = Object.keys(day.bonds).filter(id => day.bonds[id]?.tier)
  const first = day.first ?? roster[0], five = first && day.cast[first]?.party
  const party = roster.filter(id => five !== undefined && day.cast[id]?.party === five)
  const names = (id: string) => person(id)?.name ?? 'Someone'
  const townName = (id: string) => place(id)?.name ?? plainName(id)
  const plan = (id: string) => {
    const command: LifeCommand = { type: 'life/plan', plan: { as: 'supper', day: day.day, heroine: id } }
    const result = send(command)
    if (!result.ok) complain(result.reason)
    else go('home')
  }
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
      <span>{calendar.parts[day.part]} · {yearLabel(day.day, calendar, state<{ sworn?: number }>('wheel')?.sworn)}</span>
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
    {error && <p role="alert">{error}</p>}
    {fair && !day.at && day.part === 'first' && !day.fair && <button type="button" onClick={() => go('home')}>{fair.name}</button>}
    {calendar.rest === date.weekday && !day.fair && !day.evening && <Tourney key={day.day} day={day.day} />}
    {setting && <div className="qw-roads">{MAPS.quest.areas.map(({ id }) =>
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
          const entry = journal.findIndex(p => p.heroine === id && p.earned.includes('ending'))
          return <div key={id} data-home={id}>
            <button type="button" onClick={() => go('life/her/' + id)}>{names(id)} · Married</button>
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
      {!!Object.keys(day.owes ?? {}).length && <section><h3>Supper</h3>
        {Object.entries(day.owes ?? {}).map(([id, owes]) => <button key={id} type="button" data-owed={id}
          disabled={!!day.evening || !!day.fair || day.plans.some(p => p.day === day.day)} onClick={() => plan(id)}>
          {names(id)} · {owes === 'you' ? 'Your treat' : 'Her treat'}
        </button>)}
      </section>}
    </div>
  </section>
}

function Tourney({ day }: { day: number }) {
  const marks = marksOn(day)
  const [taken, take] = useState(0)
  const [miss, missed] = useState(false)
  return <section className="qd-ring" aria-label="Tourney">
    <b role="status">{taken === 5 ? 'Won' : miss ? 'Try again' : 'Low to high'}</b>
    {marks.map(n => <button key={n} type="button" data-mark={n} aria-pressed={n <= taken} disabled={n <= taken}
      onClick={() => { const hit = n === taken + 1; take(hit ? n : 0); missed(!hit) }}>{n}</button>)}
  </section>
}
