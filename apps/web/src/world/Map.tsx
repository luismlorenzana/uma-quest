// docs/world.md. A court is separate from all ten districts. The coast shows the realm as the Crown's table does (docs/realm.md).
import { useState } from 'react'
import { useGame } from '@luismlorenzana/uma-engine/react'
import { MAPS, plainName, type LifeCommand, type LifeState } from '@luismlorenzana/uma-life'
import { CrownsLeft, RealmList } from './Realm'
import { openAreas, useOpenedByRoads } from './capitals'
import './world.css'

export const courts = Array.from({ length: 5 }, (_, i) => ({
  id: `court-${i + 1}`,
  school: `academy-${i + 1}`,
  districts: Array.from({ length: 10 }, (_, j) => ({
    id: `district-${10 * i + j + 1}`,
    role: j < 8 ? 'Seat' : j === 8 ? 'Border keep' : 'Court keep',
  })),
}))

/** What a shut capital says on the Map. */
const SHUT = 'A road away, once a five sets out for it'

export default function MapScreen() {
  const { state, place, send, go, back } = useGame()
  const day = state<LifeState>('life')
  const [error, complain] = useState('')
  useOpenedByRoads()
  const open = new Set(openAreas(day?.opened).map((a) => a.id))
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
      {MAPS.quest.areas.map(({ id }) => {
        // A capital still shut: a road away, once one of its kingdom's fives sets out (docs/world.md).
        const shut = !open.has(id)
        return <button type="button" key={id} data-stop={id} data-shut={shut || undefined}
          disabled={shut || !day || !!day.fair || day.part === 'evening' || !!day.at && day.at !== id}
          aria-current={day?.at === id ? 'location' : undefined} onClick={() => travel(id)}>
          {title(id)}{day?.at === id && ' · Here'}{shut && <small>{SHUT}</small>}
        </button>
      })}
    </div>
    {error && <p role="alert">{error}</p>}
    <CrownsLeft />
    <RealmList />
  </section>
}
