import { crownDate, dateAvailable, socialContext, wardrobeLook, type Campaign, type CampaignInput, type Command, type DatePage } from '@quest/domain/elarion'

import { ArtView } from './ArtView'

export function CrownwheelView({ input, campaign, send, venue }: { input: CampaignInput; campaign: Campaign; send: (command: Command) => void; venue?: string }) {
  const context = socialContext(input, campaign)
  if (!context || input.schema !== 2) return null
  const { wheel } = context
  const { crownwheel } = input
  const day = crownDate(wheel.day)
  const booking = wheel.booking
  const event = booking && crownwheel.dates[booking.date]!
  const cue = booking && booking.phase !== 'booked' ? input.presentation?.dates?.[booking.date]?.[booking.phase] : undefined
  const place = booking && crownwheel.venues[booking.venue]!
  const heroine = (seat: string) => input.actors[input.seats[seat]!.actor]!.name

  function words(page: DatePage) {
    const speaker = page.speaker
    const sleepwear = speaker && booking?.phase === 'night' && input.presentation?.wardrobe?.[speaker]?.looks.sleepwear
      ? { outfit: 'sleepwear' as const } : undefined
    const portrait = speaker ? wardrobeLook(input.presentation, speaker, cue?.actors?.[speaker] ?? sleepwear) : undefined
    return <div className="e-words" aria-live="polite">
      {page.speaker && <ArtView binding={portrait?.portrait} backup={portrait?.portraitBackup} className="e-portrait" fallback />}
      {page.speaker && <span>{input.actors[page.speaker]?.name ?? input.speakers[page.speaker]}</span>}
      <p>{page.text}</p>
    </div>
  }
  return <section>
    <h2>{venue ? crownwheel.venues[venue]?.name ?? 'Crownwheel' : 'Crownwheel'}</h2>
    <ArtView binding={cue?.splash ?? input.presentation?.venues?.[booking?.venue ?? venue ?? '']} className="e-venue-picture" />
    <p>{day.season} {day.day} · {wheel.bell}{day.rest && ' · Rest day'}</p>
    {booking && event && place ? <section className="e-panel">
      <h3>{heroine(event.seat)} · {place.name}</h3>
      {booking.phase === 'booked' ? <>
        <p>Booked</p>
        <div className="e-actions">
          <button className="e-button" type="button" onClick={() => send({ kind: 'attend-date' })}
            disabled={place.kind === 'inn' && place.district !== context.district}>
            Meet
          </button>
          <button className="e-button" type="button" onClick={() => send({ kind: 'decline-date' })}>Decline</button>
        </div>
      </> : booking.phase === 'invitation' ? <>
        {words(event.invitation)}
        <div className="e-actions">
          <button className="e-button e-primary" type="button" onClick={() => send({ kind: 'stay-the-night' })}>Stay</button>
          <button className="e-button" type="button" onClick={() => send({ kind: 'decline-date' })}>Later</button>
        </div>
      </> : <>
        {words((booking.phase === 'visit' ? event.visit : event.night)[booking.cursor]!)}
        <button className="e-button e-primary" type="button" onClick={() => send({ kind: 'date-next' })}>
          {booking.phase === 'night' && booking.cursor === event.night.length - 1 ? 'Finish date' : 'Next'}
        </button>
      </>}
    </section> : <>
      <div className="e-actions">
        {Object.entries(crownwheel.dates).flatMap(([id, route]) => route.venues
          .filter(placeId => (!venue || placeId === venue) && dateAvailable(crownwheel, context, id, placeId)).map(venue =>
            <button key={id + ':' + venue} className="e-button" type="button" onClick={() => send({ kind: 'book-date', date: id, venue })}>
              {heroine(route.seat)} · {crownwheel.venues[venue]!.name}
            </button>))}
        <button className="e-button" type="button" onClick={() => send({ kind: 'next-rest' })}>Next rest day</button>
      </div>
      {wheel.history.at(-1) && <p className="e-muted">
        {heroine(crownwheel.dates[wheel.history.at(-1)!.date]!.seat)} · {wheel.history.at(-1)!.result === 'completed' ? 'Date completed' : 'Invitation declined'}
      </p>}
    </>}
  </section>
}
