// docs/story.md. The list and the page open the same pack slots, including a chapter that's halfway through.
import { useEffect, useRef, useState } from 'react'
import { useGame } from '@luismlorenzana/uma-engine/react'
import type { Party, StoryState } from '@luismlorenzana/uma-engine'
import { actName, chaptersOf, complete, finale, nextInChapter, nextPart, opening, openChapters, partiesOf, type StoryChapter } from './routes'
import './chapters.css'

function useChapter() {
  const { session, go, state } = useGame()
  const story = state<StoryState>('story')!
  const [error, fail] = useState(''), [waiting, wait] = useState(false)
  const starting = useRef(false)
  async function read(scene: string, who: string | undefined) {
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

/** The story's chapters that are open now, each five's first (docs/story.md, "The four acts"). */
function useStory(): StoryChapter[] | undefined {
  const { library } = useGame(), [chapters, setChapters] = useState<StoryChapter[]>()
  useEffect(() => { let live = true; void chaptersOf(library).then((c) => { if (live) setChapters(c) }, () => { if (live) setChapters([]) }); return () => { live = false } }, [library])
  return chapters
}

export default function Chapters() {
  const { library, person, go, back, path } = useGame()
  const { story, read, error, waiting } = useChapter()
  const chapters = useStory(), open = chapters ? openChapters(chapters, story) : []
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
    {!party && open.length > 0 && <>
      <h3>The story</h3>
      <div className="qc-list" data-story>
        {open.map((c) => <button type="button" key={c.id} data-open={c.id} disabled={waiting} onClick={() => void read(c.scene, c.heroine)}>
          <b>{c.title}</b><small>{actName(c.act)}{c.begun ? ' · Go on' : ''}</small>
        </button>)}
      </div>
      <h3>Every five</h3>
    </>}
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
  // A chapter of the story goes on to its next scene by itself (docs/story.md, "The four acts").
  const inChapter = !!last && /^(party|pair|home|story)\//.test(last.scene) && !/\/(gathering|chat)(\/scene)?$/.test(last.scene)
  const check = !story?.run && !!last && (replay || inChapter || (!!number && /\/(opening-2|gathering|gathering\/scene)$/.test(last.scene)))
  const [passed, pass] = useState<typeof last>()
  const [blocked, stop] = useState(false)
  useEffect(() => {
    if (!check || !story || !last || !view.ready || passed === last || blocked) return
    let current = true
    void (async () => {
      const party = !replay && !inChapter && await library.find(`party/${number}`, 'party')
      const next = replay ? { scene: opening(last.heroine!, 2), heroine: last.heroine! }
        : inChapter ? nextInChapter(await chaptersOf(library), story, last.scene)
          : party && await finale(library, story, party.data)
      if (!current) return
      if (!next) return pass(last)
      const reply = await session.play(next.scene, next.heroine)
      if (reply.ok) go('scene')
      else if (current) stop(true)
    })().catch(() => { if (current) stop(true) })
    return () => { current = false }
  }, [check, replay, inChapter, story, last, view.ready, number, library, go, passed, blocked, session])
  if (blocked) return <div className="ue-center"><button type="button" className="ue-button" onClick={() => stop(false)}>Try again</button></div>
  if (check && passed !== last) return <div className="ue-wait" role="status" aria-label="Opening"><i /></div>
  return children
}
