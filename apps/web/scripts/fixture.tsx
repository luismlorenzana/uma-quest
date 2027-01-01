// Imported by the offline phone build only. Set up an established couple via the game's commands.
// No save editor: the engine, library, visits, tier rewards and clock all run as they do on a real device.
import { Picture, useGame } from '@luismlorenzana/uma-engine/react'
import { exactArt } from '@luismlorenzana/uma-life'
import { decoded, walkingFigure } from '../src/world/portrait'
import { openAreas } from '../src/world/capitals'
import type { StoryState } from '@luismlorenzana/uma-engine'
import { MAPS, placeOf, nextWith, type LifeState, type LifeCommand, type DateOffer } from '@luismlorenzana/uma-life'
import { useEffect, useRef, useState } from 'react'

export default function Fixture() {
  const { session, view, library, go, person, path } = useGame()
  const [error, fail] = useState('')
  const [reader, showReader] = useState(false)
  const started = useRef(false)
  const life = () => session.view().save!.state.life as LifeState
  const act = (command: LifeCommand) => {
    const reply = session.send(command)
    if (!reply.ok) throw new Error(command.type + ': ' + reply.reason)
  }
  const story = async (id: string, heroine: string) => {
    const reply = await session.play('heroine/' + heroine + '/' + id, heroine)
    if (!reply.ok) throw new Error(reply.reason)
    const running = (await session.running())!
    for (let i = 0; i < 60 && (session.view().save!.state.story as StoryState).run; i++) {
      const index = (session.view().save!.state.story as StoryState).run!.at
      const beat = running.reading()?.beats[index]
      const move = beat?.kind === 'choice' && !beat.picked ? running.answer(beat.options[0]!.id) : running.skip(true)
      if (!move.ok) throw new Error(move.reason)
    }
    if ((session.view().save!.state.story as StoryState).run) throw new Error('Fixture needs a quiet step')
  }
  const prepare = async () => {
    const id = library.released()[0]!
    const begun = session.begin({ name: 'Check' })
    if (!begun.ok) throw new Error(begun.reason)
    if (path.includes('reader')) {
      showReader(true)
      return
    }
    const members = (await library.find('party/' + person(id)!.party, 'party'))!.data.members
    // The wedding still starts with a pre-binding save. The offline week uses
    // the full synthetic pack. Signed packs must supply their own reviewed cards.
    const offline = library.layers.every(layer => layer.source === 'stand-in')
    const cards = offline && !path.includes('wedding') ? (await import('../src/opening')).evenings : undefined
    for (const her of members) {
      const dates: DateOffer[] = cards ? await Promise.all(cards.map(async ({ n }) => {
        const record = await library.find(`heroine/${her}/date/${n}`, 'date')
        if (!record) throw new Error('Offline card missing')
        const { place, kind, dateLook, anyDay, availability } = record.data as typeof record.data & Pick<DateOffer, 'kind'>
        if (!kind || !dateLook) throw new Error('Missing offline date selector or binding')
        return { n, kind, dateLook, ...(anyDay && { anyDay }), ...(place !== 'here' && { place }),
          ...(availability && { availability }) }
      })) : [{ n: 1, kind: 'quiet' }]
      act({ type: 'life/know', heroine: her, entry: { party: person(id)!.party, dates } })
      await story('met', her)
    }
    const court = async (her: string) => {
      for (let n = 0; n < 32 && life().bonds[her]?.tier !== 'dating'; n++) {
        const next = nextWith(life(), 'quest', her)
        if (next?.ready) {
          act({ type: 'life/visit', as: 'road', with: [her], to: MAPS.quest.areas[0]!.id })
          await story(next.step, her)
        } else act({ type: 'life/visit', as: 'talk', with: [her], to: MAPS.quest.areas[0]!.id })
        act({ type: 'life/turn' })
        act({ type: 'life/turn' })
        act({ type: 'life/evening', as: 'supper', with: [her] })
        act({ type: 'life/turn' })
      }
      if (life().bonds[her]?.tier !== 'dating') throw new Error('Courtship never opened')
    }
    await court(id)
    if (offline && path.includes('date')) {
      // Use an afternoon with every visit still free. Life decides which activities are legal.
      if (life().part === 'first') act({ type: 'life/turn' })
      if (life().part !== 'second') throw new Error('The early visit missed the afternoon')
      if (path.includes('late')) {
        act({ type: 'life/turn' })
        go('home')
      } else if (path.includes('first-visit')) go('life/visit/' + id)
      else go('life/her/' + id)
      return
    }
    if (path.includes('wedding')) {
      const other = members[1]!
      await court(other)
      // Exercise the date receipts, including the next morning. Only the UI can marry them.
      for (const her of [id, other]) {
        for (let n = 0; n < 12 && !nextWith(life(), 'quest', her)?.ready; n++) {
          act({ type: 'life/turn' })
          act({ type: 'life/turn' })
          act({ type: 'life/evening', as: 'date', with: [her], date: 1 })
          await story('date/1/together', her)
          act({ type: 'life/played' })
          await story('date/1/invite', her)
          await story('date/1/night', her)
          act({ type: 'life/turn' })
          if (life().morning) {
            await story('date/1/morning', her)
            act({ type: 'life/morning-done' })
          }
        }
        if (!nextWith(life(), 'quest', her)?.ready) throw new Error('The last step never opened')
      }
      const check = () => ({
        day: life().day, people: [id, other], area: placeOf(life(), 'quest', id).area,
        tiers: [id, other].map(her => life().bonds[her]?.tier),
        played: (session.view().save!.state.story as StoryState).played.map(p => p.scene),
        areas: MAPS.quest.areas.length, open: openAreas(life().opened).length,
      })
      const later = (days: number) => {
        for (let i = 0; i < days; i++) act({ type: 'life/quiet-day' })
        go('week')
      }
      Object.assign(window, { weddingCheck: check, later, map: () => go('world') })
      go('week')
      return
    }
    // Use the next full calendar week with a festival. Nobody owes a meal at the start.
    const { calendarOf, dateOf, festivalOn, life: rules, CALENDAR_PIECE } = await import('@luismlorenzana/uma-life')
    const card = await library.find(CALENDAR_PIECE, 'calendar')
    const year = calendarOf('quest')
    const week = year.weekdays.length
    // Preview a legal talk with the same seed. Test the actual wager through the UI.
    // Use the first supper guest so the shared table can settle it without a booking.
    let walker: string | undefined
    for (let i = 0; i < 240; i++) {
      const d = life().day
      if (dateOf('quest', d).weekday !== 0 || festivalOn('quest', d) || festivalOn('quest', d + week - 1)) {
        act({ type: 'life/quiet-day' })
        continue
      }
      if (Array.from({ length: week - 1 }, (_, k) => festivalOn('quest', d + k)).some(Boolean)) {
        const preview = rules.apply(life(), {
          type: 'life/visit', as: 'talk', with: [id], to: MAPS.quest.areas[1]!.id,
        }, { game: 'quest' } as import('@luismlorenzana/uma-engine').World)
        if (preview.state.owes?.[id]) walker = id
        if (walker) break
      }
      act({ type: 'life/quiet-day' })
    }
    if (!walker) throw new Error('No festival week with a supper bet')
    const view = () => {
      const s = life()
      return { years: card?.data.years, day: s.day, part: s.part, town: s.at, debt: s.owes, night: s.evening?.stage, dates: s.bonds[id]?.dates,
        morning: !!s.morning, fair: s.fair?.stops.length, date: s.bonds[id]?.night, beside: s.beside, id, walker, party: members,
        areas: MAPS.quest.areas.length, open: openAreas(s.opened).length,
        played: (session.view().save!.state.story as StoryState).played.map(r => r.scene) }
    }
    Object.assign(window, { questCheck: view })
    go('home')
  }
  const here = view.ready
  useEffect(() => {
    if (!here || started.current) return
    started.current = true
    void prepare().catch(e => fail(String(e)))
  }, [here])
  if (reader) return <Reader />
  return <p data-test-error={error || undefined} role="status">{error || 'Opening the week'}</p>
}

// This route and its byte markers exist only in the offline --dates build.
function Reader() {
  const { art, files, state } = useGame()
  const [result, setResult] = useState('loading')
  useEffect(() => {
    const day = state<LifeState>('life')!
    const check = async () => {
      const figure = await walkingFigure({ art, files }, day, 'fixture-walker')
      if (!figure) throw new Error('seasonal sheet')
      figure.dispose()
      const request = { kind: 'portrait', subject: 'fixture-fighter', look: 'combat' } as const
      const approved = exactArt(art, request)
      const image = approved && await decoded(files, approved, true)
      if (!image || !image.src.endsWith('#fixture-combat')) throw new Error('combat slot')
      setResult('ready')
    }
    void check().catch(() => setResult('failed'))
  }, [art, files, state])
  return <section data-reader={result}>
    <Picture profile className="quest-expression" slot={{ kind: 'portrait', subject: 'fixture-expression', mood: 'happy' }} />
    <Picture profile className="quest-legacy" slot={{ kind: 'portrait', subject: 'fixture-legacy', mood: 'happy' }} />
  </section>
}
