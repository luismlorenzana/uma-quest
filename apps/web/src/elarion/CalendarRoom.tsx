import { contactAtHost, contactsOf, partyOf, type Campaign, type CampaignInput } from '@quest/domain/elarion'
import { initialSaver, StageEngine, standInSet, type TownDesign, type ActorSource } from '@luismlorenzana/uma-stage'
import { useEffect, useMemo, useRef, useState } from 'react'
import { CONTENT } from '../content/client'
import { StagePeople } from '../presentation/StagePeople'
import { walkingReader } from '../presentation/walking'

const load = walkingReader(file => CONTENT.pack(file.path, file))
const spawn = { x: 8, z: 8 }
const cells = Array.from({ length: 12 }, (_, z) => z === 0 || z === 11 ? '#################' : '#...............#')
const square: TownDesign = { id: 'calendar-room', region: 'warrior', cells, heights: cells.map(() => '00000000000000000'),
  buildings: [{ id: 'hall', kind: 'inn', x: 11, z: 2, w: 4, d: 3, storeys: 1, door: 1 }],
  paths: [], props: [{ name: 'lantern', x: 10, z: 6 }, { name: 'well', x: 4, z: 4 }],
  markers: [{ kind: 'spawn', ...spawn }, { kind: 'inn', x: 12, z: 5 }, { kind: 'world-map', x: 8, z: 10 }] }

const inn: TownDesign = { ...square, id: 'calendar-inn',
  buildings: [{ id: 'inn', kind: 'inn', x: 4, z: 1, w: 8, d: 3, storeys: 2, door: 3 }],
  props: [{ name: 'lantern', x: 6, z: 5 }, { name: 'lantern', x: 9, z: 5 }, { name: 'flower-box', x: 4, z: 4 }],
}

export function roomPeople(input: CampaignInput, campaign: Campaign, district: string, place: string) {
  const seated = partyOf(input, input.districts[district]!).map(actor => ({ actor, contact: undefined as string | undefined }))
  const extra = Object.entries(contactsOf(input)).filter(([, c]) => c.district === district && c.place === place && contactAtHost(input, campaign, c))
    .map(([contact]) => ({ actor: input.actors[input.seats[contactsOf(input)[contact]!.seat]!.actor]!, contact }))
  return [...seated, ...extra.filter(item => !seated.some(row => row.actor.id === item.actor.id))]
    .map(({ actor, contact }, i) => {
      const x = 5 + (i % 7), z = 6 + Math.floor(i / 7)
      const sceneId = district + '/' + place
      return { actor, actorId: actor.id, contact, renderId: i + 1, sceneId, anchorId: 'seat-' + (i + 1),
        x, y: z, depth: z, facing: 'front' as const, motion: i < 5 ? 'follow' as const : 'idle' as const,
        lookId: input.presentation?.walking?.[actor.id]?.scenes[sceneId], tile: { x, z } }
    })
}

export function CalendarRoom({ input, campaign, district, place, name, indoors, venues, onBack, onContact, onActor, onVenue }: {
  input: CampaignInput; campaign: Campaign; district: string; place: string; name: string; indoors?: boolean
  venues: readonly { id: string; name: string; open: boolean }[]; onBack: () => void
  onContact: (id: string) => void; onActor: (id: string) => void; onVenue: (id: string) => void
}) {
  const canvas = useRef<HTMLCanvasElement>(null), field = useRef<HTMLDivElement>(null)
  const engine = useRef<StageEngine | null>(null)
  const loadVisible = useRef<(id: number) => void>(() => undefined)
  const [offline, setOffline] = useState(false)
  const people = useMemo(() => roomPeople(input, campaign, district, place), [input, campaign, district, place])
  const sceneId = district + '/' + place
  useEffect(() => {
    if (!canvas.current || !field.current) return
    let own: StageEngine
    try { own = new StageEngine(canvas.current, { saver: initialSaver() }) } catch { setOffline(true); return }
    engine.current = own
    const party = people.slice(0, 5)
    own.setPartyOrder(party.map(row => row.renderId))
    own.loadTown(indoors ? inn : square, spawn, people.slice(5).map((row, i) => ({
      outfitId: row.renderId, source: standInSet(i + 3), stand: row.tile,
    })))
    let live = true
    const sources: ActorSource[] = party.map((_, i) => standInSet(i))
    const requested = new Set<number>()
    loadVisible.current = id => {
      if (requested.has(id)) return
      requested.add(id)
      const row = people[id - 1]
      if (!row) return
      const data = input.presentation?.walking?.[row.actor.id]
      const look = data?.scenes[sceneId], binding = look ? data?.looks[look] : undefined
      const pins = input.presentation?.files
      const set = binding && pins?.[binding.set], pages = binding?.pages.map(id => pins?.[id])
      if (!binding || !set || !pages?.every(page => page !== undefined)) return
      void load({ outfit: binding.outfit, set, pages }).then(source => {
        if (!live || !source) return
        if (row.renderId <= party.length) { sources[row.renderId - 1] = source; own.setParty(sources) }
        else own.setFolkSource(row.renderId, source)
      })
    }
    const resize = () => { if (field.current) own.resize(field.current.clientWidth, field.current.clientHeight, window.devicePixelRatio || 1) }
    const observer = new ResizeObserver(resize)
    observer.observe(field.current)
    const visible = () => { if (document.hidden) own.stop(); else own.start() }
    resize()
    visible()
    document.addEventListener('visibilitychange', visible)
    return () => { live = false; loadVisible.current = () => undefined; observer.disconnect(); document.removeEventListener('visibilitychange', visible); own.dispose(); engine.current = null }
  }, [people, input, sceneId, indoors])

  const actions = people.map(row => ({ id: row.renderId, label: row.actor.name,
    select: () => row.contact ? onContact(row.contact) : onActor(row.actor.id) }))
  const move = (x: number, y: number) => engine.current?.setMove({ x, y })
  return <section aria-label={name}>
    <div className="e-actions"><button className="e-button" onClick={onBack}>Back to map</button><h2>{name}</h2>
      {venues.map(venue => <button key={venue.id} className="e-button" disabled={!venue.open}
        onClick={() => onVenue(venue.id)}>{venue.name + ' · Dates'}</button>)}</div>
    <div className="e-calendar-room" ref={field}>
      <canvas ref={canvas} className="e-calendar-field" aria-label="Walking area" />
      {offline ? <div className="e-actions">{actions.map(actor => <button className="e-button" key={actor.id} onClick={actor.select}>{actor.label}</button>)}</div>
        : <StagePeople engine={engine} people={actions} onVisible={id => loadVisible.current(id)} />}
      {!offline && <div className="e-walk-controls" aria-label="Move">
        {([[0, -1, 'Up', '↑'], [-1, 0, 'Left', '←'], [0, 1, 'Down', '↓'], [1, 0, 'Right', '→']] as const)
          .map(([x, y, label, arrow]) => <button className="e-button" key={label} aria-label={label}
            onPointerDown={event => { event.currentTarget.setPointerCapture(event.pointerId); move(x, y) }}
            onPointerUp={() => move(0, 0)} onPointerCancel={() => move(0, 0)}
            onKeyDown={event => { if (event.key === ' ' || event.key === 'Enter') move(x, y) }}
            onKeyUp={() => move(0, 0)}>{arrow}</button>)}
      </div>}
    </div>
  </section>
}
