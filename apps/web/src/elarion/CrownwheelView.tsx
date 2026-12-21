import {
  canonTextOnlySpeaker, crownDate, dateArtAt, dateLockedReason, discoveredHeroines, sceneOf, socialContext,
  type Booking, type Campaign, type CampaignInput, type Command, type DateOutcome, type DatePage,
} from '@quest/domain/elarion'
import { useState } from 'react'
import { ArtView, ElarionPresentation, useArtPreload } from './ArtView'
import { ElarionDialogue } from './ElarionDialogue'
import { useCrownbearerWords } from './Crownbearer'
import type { LoadedRelease } from './pack'

type DateFrame = { phase: Exclude<Booking['phase'], 'booked'>; cursor: number; line: DatePage }

function DateBeat({ input, date, venue, frame }: { input: Extract<CampaignInput, { schema: 2 }>; date: string; venue: string; frame: DateFrame }) {
  const words = useCrownbearerWords()
  const cue = dateArtAt(input.presentation, date, venue, frame.phase)
  useArtPreload(cue?.beats?.[String(frame.cursor + 1)])
  const venueArt = input.presentation?.venues?.[venue]
  const speaker = frame.line.speaker
  const sleepwear = speaker && frame.phase === 'night' && input.presentation?.wardrobe?.[speaker]?.looks.sleepwear
    ? { outfit: 'sleepwear' as const } : undefined
  return <>
    <ArtView binding={cue?.beats?.[String(frame.cursor)] ?? cue?.splash ?? venueArt} backup={venueArt} className="e-venue-picture" />
    <div className="e-words" aria-live="polite">
      {speaker && !canonTextOnlySpeaker(input, speaker) && <ElarionDialogue actor={speaker} label={input.actors[speaker]?.name ?? input.speakers[speaker] ?? speaker}
        appearance={cue?.actors?.[speaker] ?? sleepwear} presentation={input.presentation} expression={frame.line.expression}
        identity={date + ':' + venue + ':' + frame.phase + ':' + frame.cursor} consumer="crownwheel" />}
      {speaker && <span>{input.actors[speaker]?.name ?? input.speakers[speaker]}</span>}
      <p>{words(frame.line.text)}</p>
    </div>
  </>
}

function replayFrames(input: Extract<CampaignInput, { schema: 2 }>, outcome: DateOutcome): DateFrame[] {
  const route = input.crownwheel.dates[outcome.date]
  if (!route || outcome.attended === false) return []
  const frames = (phase: DateFrame['phase'], pages: readonly DatePage[]) => pages.map((line, cursor) => ({ phase, cursor, line }))
  return [...frames('visit', route.visit), ...frames('invitation', [route.invitation]),
    ...(outcome.result === 'completed' ? frames('night', route.night) : frames('farewell', route.farewell ?? []))]
}

export function DateReplay({ release, outcome, close, back = 'Back to Dates' }: {
  release: LoadedRelease; outcome: DateOutcome; close: () => void; back?: string
}) {
  const [cursor, setCursor] = useState(0)
  if (release.input.schema !== 2) return <button className="e-button" onClick={close}>{back}</button>
  const frames = replayFrames(release.input, outcome)
  const frame = frames[cursor]
  const place = release.input.crownwheel.venues[outcome.venue]
  return <ElarionPresentation release={release}><section className="e-panel" aria-label="Date replay">
    <h2>{place?.name ?? 'Date replay'}</h2>
    {frame && <DateBeat input={release.input} date={outcome.date} venue={outcome.venue} frame={frame} />}
    {cursor + 1 < frames.length ? <button className="e-button" onClick={() => setCursor(cursor + 1)}>Next</button>
      : <p>{outcome.result === 'completed' ? 'Date completed' : 'Invitation declined'}</p>}
    <button className="e-button" onClick={close}>{back}</button>
  </section></ElarionPresentation>
}

export function CrownwheelView({ input, campaign, send, venue, actor, from, loadReplay, backToHeroine }: {
  input: CampaignInput; campaign: Campaign; send: (command: Command) => void; venue?: string; actor?: string; from?: string
  backToHeroine?: () => void
  loadReplay?: (outcome: DateOutcome, historyIndex: number) => Promise<LoadedRelease>
}) {
  const [replay, setReplay] = useState<{ release: LoadedRelease; outcome: DateOutcome }>()
  const [replayState, setReplayState] = useState<'loading' | 'missing'>()
  const context = socialContext(input, campaign)
  if (!context || input.schema !== 2) return null
  if (replay) return <DateReplay {...replay} close={() => setReplay(undefined)} />
  const { wheel } = context
  const { crownwheel } = input
  const day = crownDate(wheel.day)
  const booking = wheel.booking
  const heroine = (seat: string) => input.actors[input.seats[seat]!.actor]!.name
  const event = booking && crownwheel.dates[booking.date]!
  const place = booking && crownwheel.venues[booking.venue]!
  const frame = booking && event && booking.phase !== 'booked' ? {
    phase: booking.phase, cursor: booking.cursor, line: booking.phase === 'invitation' ? event.invitation
      : (booking.phase === 'visit' ? event.visit : booking.phase === 'night' ? event.night : event.farewell ?? [])[booking.cursor]!,
  } : undefined
  const known = input.canon ? discoveredHeroines(input, campaign) : undefined
  const choices = Object.entries(crownwheel.dates).filter(([, route]) => {
    const partner = input.seats[route.seat]!.actor
    return (!actor || partner === actor) && (!known || known.has(partner))
  })
    .flatMap(([id, route]) => route.venues.map(placeId => ({ id, route, placeId })))
    .sort((a, b) => Number(b.placeId === venue) - Number(a.placeId === venue))

  return <section>
    <h2>{input.canon ? 'Crownwheel' : venue ? crownwheel.venues[venue]?.name ?? 'Dates' : 'Dates'}</h2>
    {backToHeroine && !booking && <button type="button" className="e-button" onClick={backToHeroine}>Back to heroine</button>}
    <p>{day.season} {day.day} · {wheel.bell}{day.rest && ' · Rest day'}</p>
    {input.canon && !booking && <div className="e-actions">
      {!!context.dailyDates?.size && <button type="button" className="e-button" disabled={!!context.busy}
        onClick={() => send({ kind: 'next-day' })}>Next day</button>}
      <button type="button" className="e-button" disabled={!!context.busy}
        onClick={() => send({ kind: 'next-rest' })}>Next rest day</button>
    </div>}
    {booking && event && place ? <section className="e-panel">
      <h3>{event.name ?? heroine(event.seat)} · {place.name}</h3>
      {context.busy && <p>{context.busy}</p>}
      {frame && <DateBeat input={input} date={booking.date} venue={booking.venue} frame={frame} />}
      <div className="e-actions">
        {booking.phase === 'booked' ? <>
          <button className="e-button" onClick={() => send({ kind: 'attend-date' })}
            disabled={!!context.busy || (place.kind === 'inn' && place.district !== context.district)}>Meet</button>
          <button className="e-button" disabled={!!context.busy} onClick={() => send({ kind: 'decline-date' })}>Decline</button>
        </> : booking.phase === 'invitation' ? <>
          <button className="e-button e-primary" onClick={() => send({ kind: 'stay-the-night' })}>Stay</button>
          <button className="e-button" onClick={() => send({ kind: 'decline-date' })}>Leave</button>
        </> : <button className="e-button e-primary" onClick={() => send({ kind: 'date-next' })}>
          {(booking.phase === 'night' && booking.cursor === event.night.length - 1)
            || (booking.phase === 'farewell' && booking.cursor === (event.farewell?.length ?? 0) - 1) ? 'Finish date' : 'Next'}
        </button>}
      </div>
    </section> : <>
      {choices.length ? <div className="e-grid">{choices.map(({ id, route, placeId }) => {
        const blocked = dateLockedReason(crownwheel, context, id, placeId)
        const need = route.requires.find(chapter => chapter !== context.dailyDates?.get(id)?.earlierAgreementFor && !context.done.includes(chapter))
        const chapter = need ? input.chapters[need] : undefined
        const reason = blocked === 'Complete the required chapters' && chapter && need
          ? 'Complete ' + (chapter.kind === 'scene' ? sceneOf(input, need).name : chapter.name) : blocked
        const title = route.name ?? id.replaceAll('-', ' ')
        const location = crownwheel.venues[placeId]!.name
        return <div key={id + ':' + placeId} className="e-date-option">
          <button className="e-button e-card" type="button" disabled={!!blocked}
            onClick={() => send({ kind: 'start-date', date: id, venue: placeId, from })}>
            <strong>{title}</strong><span>{heroine(route.seat)} · {location}</span>
            {reason && <span>{reason}</span>}
          </button>
          {input.canon && <button className="e-button" type="button" disabled={!!blocked}
            aria-label={'Book ' + title + ' at ' + location}
            onClick={() => send({ kind: 'book-date', date: id, venue: placeId, from })}>Book</button>}
        </div>
      })}</div> : <p>No dates available.</p>}
      {wheel.history.toReversed().map((outcome, i) => outcome.attended !== false && <button key={outcome.instance ?? 'past-' + i} className="e-button"
        disabled={!loadReplay || replayState === 'loading'} onClick={() => {
          if (!loadReplay) return
          setReplayState('loading')
          void loadReplay(outcome, wheel.history.length - i - 1).then(release => { setReplay({ release, outcome }); setReplayState(undefined) },
            () => setReplayState('missing'))
        }}>{crownwheel.dates[outcome.date]?.name ?? outcome.date} · {outcome.result === 'completed' ? 'Replay date' : 'Replay decline'}</button>)}
      {replayState === 'missing' && <p role="status">Saved date unavailable.</p>}
    </>}
  </section>
}
