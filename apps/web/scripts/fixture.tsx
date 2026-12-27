// Imported by the offline phone build only. Set up an established couple via the game's commands.
// No save editor: the engine, library, visits, tier rewards and clock all run as they do on a real device.
import { useGame } from '@luismlorenzana/uma-engine/react'
import type { StoryState } from '@luismlorenzana/uma-engine'
import { MAPS, nextWith, type LifeState, type LifeCommand } from '@luismlorenzana/uma-life'
import { useEffect, useRef, useState } from 'react'

export default function Fixture() {
  const { session, sample, view, library, go, person } = useGame()
  const [error, fail] = useState('')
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
    const started = session.begin({ name: 'Check', pronouns: 'they' })
    if (!started.ok) throw new Error(started.reason)
    const members = (await library.find('party/' + person(id)!.party, 'party'))!.data.members
    for (const her of members) {
      act({ type: 'life/know', heroine: her, entry: { party: person(id)!.party, dates: [{ n: 1, kind: 'quiet' }] } })
      await story('met', her)
    }
    // Follow her road before this week's first morning. The checks themselves start at breakfast.
    for (let n = 0; n < 32 && life().bonds[id]?.tier !== 'dating'; n++) {
      const next = nextWith(life(), 'quest', id)
      if (next?.ready) {
        act({ type: 'life/visit', as: 'road', with: [id], to: MAPS.quest.areas[0]!.id })
        await story(next.step, id)
      } else act({ type: 'life/visit', as: 'talk', with: [id], to: MAPS.quest.areas[0]!.id })
      act({ type: 'life/turn' })
      act({ type: 'life/turn' })
      act({ type: 'life/evening', as: 'supper', with: [id] })
      act({ type: 'life/turn' })
    }
    if (life().bonds[id]?.tier !== 'dating') throw new Error('Courtship never opened')
    // Use the next full calendar week with a festival. Nobody owes a meal at the start.
    const { calendarOf, dateOf, festivalOn, life: rules } = await import('@luismlorenzana/uma-life')
    const year = calendarOf('quest')
    const week = year.weekdays.length
    // Preview a legal talk with the same seed. Test the actual wager through the UI.
    let walker: string | undefined
    for (let i = 0; i < 240; i++) {
      const d = life().day
      if (dateOf('quest', d).weekday !== 0 || festivalOn('quest', d) || festivalOn('quest', d + week - 1)) {
        act({ type: 'life/quiet-day' })
        continue
      }
      if (Array.from({ length: week - 1 }, (_, k) => festivalOn('quest', d + k)).some(Boolean)) {
        walker = members.find(her => rules.apply(life(), {
          type: 'life/visit', as: 'talk', with: [her], to: MAPS.quest.areas[1]!.id,
        }, { game: 'quest' } as import('@luismlorenzana/uma-engine').World).state.owes?.[her])
        if (walker) break
      }
      act({ type: 'life/quiet-day' })
    }
    if (!walker) throw new Error('No festival week with a supper bet')
    const view = () => {
      const s = life()
      return { day: s.day, part: s.part, town: s.at, debt: s.owes, night: s.evening?.stage, dates: s.bonds[id]?.dates,
        morning: !!s.morning, fair: s.fair?.stops.length, date: s.bonds[id]?.night, beside: s.beside, id, walker, party: members,
        played: (session.view().save!.state.story as StoryState).played.map(r => r.scene) }
    }
    Object.assign(window, { questCheck: view })
    go('home')
  }
  const here = view.ready
  useEffect(() => {
    if (!sample || !here || started.current) return
    started.current = true
    void prepare().catch(e => fail(String(e)))
  }, [sample, here])
  return <p data-test-error={error || undefined} role="status">{error || 'Opening the week'}</p>
}
