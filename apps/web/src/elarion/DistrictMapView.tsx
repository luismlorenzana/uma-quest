import { advancingDate, contactAtHost, contactsOf, kingdomOf, mapRoutes, partyOf, relationshipOf, rosterSeason, wardrobeLook, type Campaign, type CampaignInput, type Command, type WorldEvidence, type campaignPosition } from '@quest/domain/elarion'
import { lazy, Suspense, useState } from 'react'
const CalendarRoom = lazy(() => import('./CalendarRoom').then(module => ({ default: module.CalendarRoom })))
import { ArtView } from './ArtView'
import { ContactCard } from './ContactsView'

type Props = {
  input: CampaignInput
  campaign: Campaign
  position: ReturnType<typeof campaignPosition>
  evidence?: WorldEvidence
  send: (command: Command) => void
  openVenue: (venue: string) => void
  openDates?: (actor: string) => void
  resumeBattle?: () => void
  initialSelection?: string
  onSelect?: (place: string) => void
}

const episodeNames = { ending: 'Personal ending', friendship: 'Friendship', followup: 'Relationship' } as const

export function DistrictMapView({ input, campaign, position, evidence, send, openVenue, openDates, resumeBattle, initialSelection, onSelect }: Props) {
  const { district, place, map } = position
  const backdrop = map.backdrop && input.presentation?.files?.[map.backdrop]
  const ratio = backdrop && backdrop.width && backdrop.height ? backdrop.width / backdrop.height : 2
  const [selection, select] = useState(initialSelection && Object.hasOwn(map.places, initialSelection) ? initialSelection : place)
  const routes = mapRoutes(input, campaign, map, evidence)
  const locations = Object.entries(map.places)
  const current = map.places[selection]!
  const [walking, setWalking] = useState(false)
  const [focusedContact, setFocusedContact] = useState<string>()
  const localRoutes = routes.filter(route => route.place === selection)
  const adventureBlocked = !!campaign.battle || (campaign.sister && advancingDate(campaign.sister.wheel))
  const venues = input.schema === 2 ? input.crownwheel.venues : {}
  const localVenues = Object.entries(map.venues ?? {}).filter(([, location]) => location === selection)
  const venueOpen = (id: string) => {
    const venue = venues[id]
    return venue && (venue.kind === 'hub' || !venue.after
      || campaign.completed.includes(venue.after) || campaign.read.includes(venue.after))
  }
  const title = input.districts[district]!.name
  if (walking && !adventureBlocked) return <Suspense fallback={<p>Opening location…</p>}><CalendarRoom
    {...{ input, campaign, district }} key={district + '/' + selection} place={selection} name={current.name} indoors={selection !== map.start}
    venues={localVenues.map(([id]) => ({ id, name: venues[id]!.name, open: !!venueOpen(id) }))}
    onBack={() => setWalking(false)} onVenue={openVenue}
    onActor={id => {
      const scene = localRoutes.find(route => {
        const chapter = input.chapters[route.id]
        return route.status === 'ready' && chapter?.kind === 'scene' && !!chapter.opening && input.seats[chapter.opening]?.actor === id
      })
      if (scene) send({ kind: 'chapter', id: scene.id })
      else openDates?.(id)
    }} onContact={id => { setFocusedContact(id); setWalking(false) }} /></Suspense>
  return <section className="e-map-layout" aria-label={title + ' district map'}>
    <div>
      <div className="e-bar e-map-heading"><h2>{title}</h2>
        {campaign.battle && <span className="e-place-tag">Fight · {position.location}</span>}
      </div>
      <div className="e-map-board" data-illustrated={!!backdrop} style={{ aspectRatio: ratio }}>
        <ArtView binding={map.backdrop} className="e-map-backdrop" />
        {map.roads.map(([from, to]) => {
          const a = map.places[from]!
          const b = map.places[to]!
          const x = b.x - a.x
          const y = (b.y - a.y) / ratio
          const near = routes.filter(route => route.place === from || route.place === to)
          const closed = near.length > 0 && near.every(route => route.status === 'locked')
          return <span aria-hidden="true" key={from + ':' + to} className="e-road" data-locked={closed}
            style={{ left: a.x + '%', top: a.y + '%', width: Math.hypot(x, y) + '%', transform: 'rotate(' + Math.atan2(y, x) + 'rad)' }} />
        })}
        {locations.map(([id, spot]) => <button key={id} type="button" className="e-pin" aria-pressed={selection === id}
          aria-current={place === id ? 'location' : undefined} aria-label={spot.name}
          style={{ left: spot.x + '%', top: spot.y + '%' }} onClick={() => { select(id); setFocusedContact(undefined); onSelect?.(id) }}>
          <span aria-hidden="true">{place === id ? '●' : '◆'}</span><small>{spot.name}</small>
        </button>)}
      </div>
    </div>
    <section className="e-panel e-map-details" aria-label={current.name}>
      <h3>{current.name}</h3>
      {!adventureBlocked && (selection === map.start || localVenues.some(([id]) => venueOpen(id)))
        && <button className="e-button" onClick={() => { setFocusedContact(undefined); setWalking(true) }}>Walk {current.name}</button>}
      <ArtView binding={current.image} className="e-venue-picture" />
      {selection === place && <p aria-live="polite">{campaign.battle ? 'Fight in progress' : 'Current checkpoint'}</p>}
      {resumeBattle && selection === place && <button className="e-button e-primary" type="button" onClick={resumeBattle}>Resume battle</button>}
      <div className="e-map-party" aria-label="District party">
        {partyOf(input, input.districts[district]!).map(actor => {
          const look = wardrobeLook(input.presentation, actor.id, undefined, rosterSeason(campaign))
          return <ArtView key={actor.id} binding={look.field ?? look.portrait} backup={look.portraitAlternates}
            className="e-map-figure" fallback />
        })}
      </div>
      {!campaign.battle && Object.entries(contactsOf(input)).filter(([id, contact]) => (!focusedContact || id === focusedContact) && contact.district === district && contact.place === selection && contactAtHost(input, campaign, contact))
        .map(([id, contact]) => <ContactCard key={id} {...{ input, campaign, send, id, contact, openDates }} />)}
      {localRoutes.map(route => {
        const episode = relationshipOf(input, route.id)
        return <button key={route.id} type="button" className="e-button e-card e-map-action"
          disabled={route.status !== 'ready' || adventureBlocked} onClick={() => send({ kind: 'chapter', id: route.id })}>
          <strong>{route.name}</strong>
          {episode ? <span>{episode.kind === 'rank' ? 'Rank ' + episode.rank : episodeNames[episode.kind]}</span>
            : kingdomOf(input)?.routes[route.id]?.location && <span>{kingdomOf(input)?.routes[route.id]?.location}</span>}
          <span>{route.status === 'locked' ? 'Locked' : route.status === 'complete' ? 'Completed'
            : route.status === 'active' ? 'In progress' : route.shared ? 'Shared departure' : 'Available'}</span>
        </button>
      })}
      {localVenues.map(([id]) => <button key={id} type="button" className="e-button e-card e-map-action"
        disabled={!venueOpen(id) || !!campaign.battle} onClick={() => openVenue(id)}>
        <strong>{venues[id]!.name}</strong><span>{venueOpen(id) ? 'Crownwheel' : 'Locked'}</span>
      </button>)}
    </section>
  </section>
}
