// docs/world.md. Door crossings stay local to the mounted day. A trip and a visit belong to Life.
import { useMemo, useState } from 'react'
import { useGame } from '@luismlorenzana/uma-engine/react'
import { plainName, type LifeState } from '@luismlorenzana/uma-life'
import type { DayPlaceProps } from '@luismlorenzana/uma-life/react'
import { cardFigure, drawnKit, PlaceView } from '@luismlorenzana/uma-stage/place'
import { stops } from './places'
import './world.css'

const kits = () => drawnKit('kingdom')

export default function Walk(props: DayPlaceProps) {
  return <Street key={props.area} {...props} />
}

function Street({ area, people, busy, onVisit }: DayPlaceProps) {
  const { state, place, person, settings, art, go } = useGame()
  const day = state<LifeState>('life')!
  const designs = stops.find(group => group[0]?.id === area)!
  const [entry, enter] = useState<{ place: string; door?: string }>({ place: area })
  const here = designs.find(d => d.id === entry.place)!
  const name = (id: string) => place(id)?.name ?? (id === 'seat' ? 'Hall' : plainName(id))
  const company = useMemo(() => people.filter(p => p.area === area).map(p => ({
    id: p.heroine, spot: p.spot, quiet: !p.may, name: p.known ? person(p.heroine)?.name ?? 'Someone' : 'Someone',
  })), [people, area, person])
  const figures = async (id: string) => {
    if (id === 'player') return cardFigure(null)
    const face = new Image()
    face.src = art.resolve({ kind: 'portrait', subject: id }).url
    await face.decode()
    return cardFigure(face)
  }
  return <>
    <PlaceView place={here} title={name(here.id)} walker="player" people={company} kits={kits} figures={figures}
      part={day.part === 'first' ? 'morning' : 'day'} still={settings.still} busy={busy}
      {...(entry.door && { through: entry.door })}
      doorName={d => name(d.to.place)} onDoor={d => enter(d.to)}
      onTalk={id => {
        const visitor = people.find(p => p.heroine === id && p.may && p.area === area)
        if (visitor) onVisit(visitor.heroine)
      }} />
    {!busy && <button className="qw-map" type="button" onClick={() => go('world')}>{name(here.id)} · Map</button>}
  </>
}
