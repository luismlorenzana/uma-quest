// docs/world.md. A court is separate from all ten districts.
import { useState } from 'react'
import { useGame } from '@luismlorenzana/uma-engine/react'
import { MAPS, plainName, type LifeCommand, type LifeState } from '@luismlorenzana/uma-life'
import './world.css'

export const courts = Array.from({ length: 5 }, (_, i) => ({
  id: `court-${i + 1}`,
  school: `academy-${i + 1}`,
  districts: Array.from({ length: 10 }, (_, j) => ({
    id: `district-${10 * i + j + 1}`,
    role: j < 8 ? 'Seat' : j === 8 ? 'Border keep' : 'Court keep',
  })),
}))

export default function MapScreen() {
  const { state, place, send, go, back } = useGame()
  const day = state<LifeState>('life')
  const [selected, select] = useState(0)
  const [error, complain] = useState('')
  const court = courts[selected]!
  const title = (id: string) => place(id)?.name ?? plainName(id)
  const travel = (to: string) => {
    if (!day?.at) {
      const trip: LifeCommand = { type: 'life/go', to }
      const reply = send(trip)
      if (!reply.ok) return complain(reply.reason)
    }
    go('home')
  }
  return <section className="qw-atlas">
    <header><button type="button" onClick={back}>Back</button><h2>Map</h2>
      <button type="button" onClick={() => go('week')}>Week</button></header>
    <div className="qw-roads">
      {MAPS.quest.areas.map(({ id }) => <button type="button" key={id} data-stop={id}
        disabled={!day || !!day.fair || day.part === 'evening' || !!day.at && day.at !== id}
        aria-current={day?.at === id ? 'location' : undefined} onClick={() => travel(id)}>
        {title(id)}{day?.at === id && ' · Here'}
      </button>)}
    </div>
    {error && <p role="alert">{error}</p>}
    <div className="qw-coast">
      <nav aria-label="Courts">{courts.map(({ id }, i) => <button key={id} type="button" aria-pressed={i === selected}
        onClick={() => select(i)}>{title(id)}</button>)}</nav>
      <div>
        <h3>{title(court.school)}</h3>
        <ol>{court.districts.map(({ id, role }, i) => <li key={id}><b>{place(id)?.name ?? i + 1}</b> {role}</li>)}</ol>
      </div>
    </div>
  </section>
}
