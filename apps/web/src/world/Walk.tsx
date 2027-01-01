// docs/world.md. Door crossings stay local to the mounted day. A trip and a visit belong to Life. Once a five has had its party
// chat, the hub's square has a way out to its road (docs/road.md), which keeps its own time.
import { useEffect, useMemo, useState } from 'react'
import { useGame } from '@luismlorenzana/uma-engine/react'
import type { StoryState } from '@luismlorenzana/uma-engine'
import { MAPS, plainName, type LifeState } from '@luismlorenzana/uma-life'
import type { DayPlaceProps } from '@luismlorenzana/uma-life/react'
import { cardFigure, drawnKit, PlaceView, type PlaceDesign, type PlaceDoor } from '@luismlorenzana/uma-stage/place'
import { fivesReady } from '../road/fives'
import { streetPortrait, walkingFigure } from './portrait'
import { HOME_DOOR, ROAD_IN } from '../road/places'
import { stops } from './places'
import { stillShut, useOpenedByRoads } from './capitals'
import './world.css'

const kits = () => drawnKit('kingdom')
/** The way out of the hub's square to the road: east, where the road runs off the edge. */
export const ROAD_DOOR: PlaceDoor = { id: HOME_DOOR, x: 27, z: 12, wide: 2, side: 'e', to: { place: ROAD_IN, door: 'home' } }
export const withRoad = (street: PlaceDesign): PlaceDesign => ({ ...street, doors: [...street.doors, ROAD_DOOR] })
/** The Crown's table, in the hall at the hub: through the gap behind the table, the realm (docs/realm.md). */
export const TABLE_IN = 'crown-table'
export const TABLE_DOOR: PlaceDoor = { id: 'table', x: 10, z: 0, wide: 2, side: 'n', to: { place: TABLE_IN, door: 'seat' } }
export const withTable = (hall: PlaceDesign): PlaceDesign => ({
  ...hall, cells: hall.cells.map((row, z) => (z === 0 ? row.slice(0, TABLE_DOOR.x) + 'ff' + row.slice(TABLE_DOOR.x + 2) : row)), doors: [...hall.doors, TABLE_DOOR],
})

/** Whether any five can set out from here: its party chat's been played, or it's on its road already. */
function useRoadOpen(): boolean {
  const { library, state } = useGame(), story = state<StoryState>('story'), trips = state<{ trips?: object }>('rpg')?.trips
  const [ready, setReady] = useState(false)
  useEffect(() => { let live = true; void fivesReady(library, story).then((f) => { if (live) setReady(f.length > 0) }); return () => { live = false } }, [library, story])
  return ready || Object.keys(trips ?? {}).length > 0
}

export default function Walk(props: DayPlaceProps) {
  return <Street key={props.area} {...props} />
}

function Street({ area, people, busy, onVisit }: DayPlaceProps) {
  const { state, place, person, settings, art, files, go } = useGame()
  const day = state<LifeState>('life')!
  const designs = stops.find(group => group[0]?.id === area)!
  const [entry, enter] = useState<{ place: string; door?: string }>({ place: area })
  const roadOpen = useRoadOpen(), hub = area === MAPS.quest.areas[0]!.id
  useOpenedByRoads()
  const found = designs.find(d => d.id === entry.place)!
  // A door to somewhere still shut, such as a castle home before its crowning, isn't there yet.
  const open = useMemo(() => ({ ...found, doors: found.doors.filter(d => !stillShut(d.to.place, day.opened)) }), [found, day.opened])
  const here = useMemo(() => (hub && roadOpen && open.id === area ? withRoad(open) : hub && open.id === 'seat' ? withTable(open) : open), [hub, roadOpen, open, area])
  const name = (id: string) => place(id)?.name ?? (id === 'seat' ? 'Hall' : plainName(id))
  const company = useMemo(() => people.filter(p => p.area === area).map(p => ({
    id: p.heroine, spot: p.spot, quiet: !p.may, name: p.known ? person(p.heroine)?.name ?? 'Someone' : 'Someone',
  })), [people, area, person])
  const figures = async (id: string) => {
    if (id === 'player') return cardFigure(null)
    return await walkingFigure({ art, files }, day, id) ?? cardFigure(await streetPortrait({ art, files }, day, id))
  }
  return <>
    <PlaceView place={here} title={name(here.id)} walker="player" people={company} kits={kits} figures={figures}
      part={day.part === 'first' ? 'morning' : 'day'} still={settings.still} busy={busy} stick
      {...(entry.door && { through: entry.door })}
      doorName={d => (d.to.place === ROAD_IN ? 'The road' : d.to.place === TABLE_IN ? 'The Crown’s table' : name(d.to.place))}
      onDoor={d => (d.to.place === ROAD_IN ? go('rpg/road') : d.to.place === TABLE_IN ? go('realm') : enter(d.to))}
      onTalk={id => {
        const visitor = people.find(p => p.heroine === id && p.may && p.area === area)
        if (visitor) onVisit(visitor.heroine)
      }} />
    {!busy && <button className="qw-map" type="button" onClick={() => go('world')}>{name(here.id)} · Map</button>}
  </>
}
