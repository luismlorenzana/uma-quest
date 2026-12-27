// docs/story.md. The list and the page open the same pack slots, including a chapter that's halfway through.
import { useEffect, useRef, useState } from 'react'
import { useGame } from '@luismlorenzana/uma-engine/react'
import type { Party, StoryState } from '@luismlorenzana/uma-engine'
import { complete, finale, nextPart, opening, partiesOf } from './routes'
import './chapters.css'

function useChapter() {
  const { session, go, state } = useGame()
  const story = state<StoryState>('story')!
  const [error, fail] = useState(''), [waiting, wait] = useState(false)
  const starting = useRef(false)
  async function read(scene: string, who: string) {
    if (starting.current) return
    starting.current = true
    wait(true)
    try {
      const result = await session.play(scene, who)
      if (result.ok) return go('scene')
      fail(result.reason)
    } catch {
      fail('This chapter is offline. Try again.')
    } finally {
      starting.current = false
      wait(false)
    }
  }
  return { story, read, error, waiting }
}

export function HerChapter({ heroine }: { heroine: string }) {
  const { read, story, error, waiting } = useChapter()
  return <div className="qc-page">
    <button type="button" className="ue-button" disabled={waiting} onClick={() => void read(nextPart(story, heroine), heroine)}>
      {complete(story, heroine) ? 'Read again' : 'Play chapter'}
    </button>
    {error && <p role="alert">{error}</p>}
  </div>
}

export default function Chapters() {
  const { library, person, go, back, path } = useGame()
  const { story, read, error, waiting } = useChapter()
  const [parties, setParties] = useState<Party[]>()
  const [failed, setFailed] = useState(false)
  const [tryAgain, retry] = useState(0)
  const which = Number(path.split('/')[1])
  const party = parties?.find(p => p.number === which)
  useEffect(() => {
    let live = true
    void partiesOf(library).then(value => { if (live) setParties(value) }, () => { if (live) setFailed(true) })
    return () => { live = false }
  }, [library, tryAgain])
  const label = (p: Party) => p.name ?? `Five ${p.number}`
  return <section className="qc-book">
    <header><button type="button" className="ue-button" onClick={() => party ? go('chapters') : back()}>Back</button>
      <h2>{party ? label(party) : 'Chapters'}</h2></header>
    {error && <p role="alert">{error}</p>}
    {failed && <button type="button" className="ue-button" onClick={() => { setFailed(false); retry(n => n + 1) }}>Retry</button>}
    {!parties && !failed && <p role="status">Opening…</p>}
    {parties?.length === 0 && <p>No chapters yet.</p>}
    <div className="qc-list">
      {party ? party.members.map(id => <button type="button" key={id} data-chapter={id} disabled={waiting}
        onClick={() => void read(nextPart(story, id), id)}>
        <b>{person(id)?.name}</b><small>{complete(story, id) ? 'Read again' : 'Play'}</small>
      </button>) : parties?.map(p => <button type="button" key={p.number} data-five={p.number} onClick={() => go(`chapters/${p.number}`)}>
        <b>{label(p)}</b><small>{p.members.filter(id => complete(story, id)).length} / {p.members.length}</small>
      </button>)}
    </div>
  </section>
}

/** The save, not the last route, decides what to do after the fifth fight or a reload. */
export function Together({ children }: { children: React.ReactNode }) {
  const { state, person, library, go, view, session } = useGame()
  const story = state<StoryState>('story')
  const last = story?.played.at(-1)
  const number = last?.heroine && person(last.heroine)?.party
  // The shared player only chains to an unread second part. Replays still include the fight.
  const replay = last?.heroine && last.scene === opening(last.heroine, 1) && complete(story!, last.heroine)
  const check = !story?.run && !!last && (replay || (!!number && /\/(opening-2|gathering|gathering\/scene)$/.test(last.scene)))
  const [passed, pass] = useState<typeof last>()
  const [blocked, stop] = useState(false)
  useEffect(() => {
    if (!check || !story || !last || !view.ready || passed === last || blocked) return
    let current = true
    void (async () => {
      const party = !replay && await library.find(`party/${number}`, 'party')
      const next = replay ? { scene: opening(last.heroine!, 2), heroine: last.heroine! } : party && await finale(library, story, party.data)
      if (!current) return
      if (!next) return pass(last)
      const reply = await session.play(next.scene, next.heroine)
      if (reply.ok) go('scene')
      else if (current) stop(true)
    })().catch(() => { if (current) stop(true) })
    return () => { current = false }
  }, [check, replay, story, last, view.ready, number, library, go, passed, blocked, session])
  if (blocked) return <div className="ue-center"><button type="button" className="ue-button" onClick={() => stop(false)}>Try again</button></div>
  if (check && passed !== last) return <div className="ue-wait" role="status" aria-label="Opening"><i /></div>
  return children
}
