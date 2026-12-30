// docs/siege.md. The castle siege on the screen: the five posts, who holds each and how much it can take, where the next wave will
// push, and the Crown's Focus to give where the line is thinnest. Then Hold. The rules decide everything (`siege.ts`).
import { useEffect, useState } from 'react'
import { useGame } from '@luismlorenzana/uma-engine/react'
import { beaten, fallen, focusLeft, lieutenantOf, partsOf, POSTS, roundOf, roundsOf, SIEGE, siegeRefusal, type HeroineId, type PostId, type Round, type Siege, type SiegeCommand, type Trip } from '@quest/rules/battle'
import { loud } from '../battle/Overlay'
import { Paper } from './Panels'
import { GATE } from './words-cellar'
import { CASTLE, SIEGE_WORDS } from './words-siege'

export interface SiegeProps {
  siege: Siege
  name: (id: HeroineId) => string
  onSiege: (command: SiegeCommand) => void
  onStone: () => void
  onLetGo: () => void
  onHome: () => void
}

export function SiegeScreen({ siege, name, onSiege, onStone, onLetGo, onHome }: SiegeProps) {
  const [picked, pick] = useState<PostId | null>(null)
  const round = roundOf(siege), left = focusLeft(siege), first = siege.round === 1 && !siege.last, rounds = roundsOf(siege)
  const posts = round?.posts ?? siege.posts
  const swap = (post: PostId) => {
    if (!first) return
    if (!picked) return pick(post)
    if (picked !== post) onSiege({ do: 'swap', a: picked, b: post })
    pick(null)
  }
  const said = siege.last ? SIEGE_WORDS.after(siege.last) : first ? SIEGE_WORDS.first : ''
  const hook = round && hookLine(round, (p) => name(posts[p]))
  return (
    <section className="qs" aria-label={SIEGE_WORDS.title}>
      <header className="qs-head">
        <p><b>{SIEGE_WORDS.title}</b> · {SIEGE_WORDS.round(Math.min(siege.round, rounds), rounds)} · {SIEGE_WORDS.focus(left)}</p>
        <button type="button" className="ue-button" onClick={onHome}>Home</button>
      </header>
      {hook && <p className="qs-hook" role="note">{hook}</p>}
      <ol className="qs-posts">
        {POSTS.map((post) => {
          const down = siege.hold[post] <= 0, shows = round?.shows[post], coming = shows ?? round?.comes[post] ?? 0, holds = (round?.holds[post] ?? 0) + (siege.focus[post] ?? 0) * SIEGE.perFocus, last = siege.last?.[post]
          const marks = round ? marksAt(round, post) : []
          return (
            <li key={post} className={`qs-post${down ? ' down' : ''}${coming > holds && !down ? ' thin' : ''}${picked === post ? ' picked' : ''}`}>
              <button type="button" className="qs-who" disabled={!first} aria-pressed={picked === post} onClick={() => swap(post)} aria-label={`${SIEGE_WORDS.posts[post]}: ${name(posts[post])}`}>
                <b>{SIEGE_WORDS.posts[post]}</b><span>{name(posts[post])}</span>
              </button>
              {marks.length > 0 && <p className="qs-mark">{marks.join(' · ')}</p>}
              <meter min={0} max={SIEGE.hold[post]} value={Math.max(0, siege.hold[post])} aria-label={`${SIEGE_WORDS.posts[post]} holds ${Math.max(0, siege.hold[post])} of ${SIEGE.hold[post]}`} />
              <p className="qs-num">{down ? SIEGE_WORDS.fallen : `${Math.max(0, siege.hold[post])} / ${SIEGE.hold[post]}`}{last?.through ? ` · −${last.through}` : ''}</p>
              {round && !down && <p className="qs-wave">{shows === null ? SIEGE_WORDS.hidden(round.total) : SIEGE_WORDS.coming(coming, holds)}</p>}
              {round && !down && (
                <div className="qs-focus">
                  <button type="button" className="ue-button" aria-label={`Less Focus at ${SIEGE_WORDS.posts[post]}`} disabled={!siege.focus[post]} onClick={() => onSiege({ do: 'focus', post, n: (siege.focus[post] ?? 0) - 1 })}>−</button>
                  <span aria-label={`${siege.focus[post] ?? 0} Focus`}>{'●'.repeat(siege.focus[post] ?? 0) || '○'}</span>
                  <button type="button" className="ue-button" aria-label={`More Focus at ${SIEGE_WORDS.posts[post]}`} disabled={!left || post === round.dared} onClick={() => onSiege({ do: 'focus', post, n: (siege.focus[post] ?? 0) + 1 })}>+</button>
                </div>
              )}
            </li>
          )
        })}
      </ol>
      <footer className="qs-foot">
        {said && <p role="status">{loud(said)}</p>}
        {!siege.over && !siegeRefusal(siege, { do: 'sign' }) && <button type="button" className="ue-button" onClick={() => onSiege({ do: 'sign' })}>{SIEGE_WORDS.sign}</button>}
        {!siege.over && !siegeRefusal(siege, { do: 'lunch' }) && <button type="button" className="ue-button" onClick={() => onSiege({ do: 'lunch' })}>{SIEGE_WORDS.lunch}</button>}
        {!siege.over && <button type="button" className="ue-button" data-main onClick={() => { pick(null); onSiege({ do: 'hold' }) }}>{SIEGE_WORDS.hold}</button>}
      </footer>
      {siege.over === 'held' && (
        <Paper title={SIEGE_WORDS.held.title} text={SIEGE_WORDS.held.text}>
          <button type="button" className="ue-button" data-main onClick={onStone}>{SIEGE_WORDS.held.go}</button>
        </Paper>
      )}
      {siege.over === 'lost' && (
        <Paper title={SIEGE_WORDS.lost.title} text={SIEGE_WORDS.lost.text(fallen(siege).includes('gate'))}>
          <button type="button" className="ue-button" data-main onClick={() => onSiege({ do: 'again' })}>{SIEGE_WORDS.lost.again}</button>
          <button type="button" className="ue-button" onClick={onLetGo}>{SIEGE_WORDS.lost.letGo}</button>
        </Paper>
      )}
    </section>
  )
}

/** Her hook's one line this round (docs/siege.md, "The power at the walls"). */
function hookLine(r: Round, who: (post: PostId) => string): string | null {
  if (!r.leader) return null
  const { hook: h } = SIEGE_WORDS
  const line = r.ring ? h.ring(who(r.ring)) : r.taken ? h.taken(who(r.taken)) : r.proposal ? h.proposed(who(r.proposal.post))
    : r.hook === 'dare' ? h.dare : r.hook === 'offer' ? h.offer : r.hook === 'song' ? (r.tune === 'tide' ? h.tide : h.still) : r.hook === 'faces' ? h.faces
      : r.hook === 'treasure' && r.named ? h.named(who(r.named)) : r.hook === 'dance' ? h.dance : r.hook === 'hide' ? h.hide
        : r.hook === 'proposal' && r.named ? h.proposed(who(r.named)) : r.hook === 'chase' ? h.chase : r.hook === 'swap' ? h.swap : null
  return line ? (r.hook && r.hook !== 'dare' && r.hook !== 'song' && r.hook !== 'hide' ? line + h.end : line) : h.down
}
/** What her hook's doing at one post. */
function marksAt(r: Round, post: PostId): string[] {
  const m = SIEGE_WORDS.marks
  return [
    r.leader === post && m.leader, r.dared === post && m.dared, r.faces?.real === post && m.face, r.faces?.copy === post && m.copy,
    r.hook === 'treasure' && r.named === post && m.wanted, r.taken === post && m.taken, (r.proposal?.post === post || (r.hook === 'proposal' && r.named === post)) && m.proposed,
    r.ring === post && m.ring, r.dance?.includes(post) && m.dancing, r.chased?.post === post && m.chased(r.chased.more), r.swap?.includes(post) && m.traded,
  ].filter((x): x is string => !!x)
}

/** The throne room, after the siege (docs/siege.md, "The castle taken"): the five's own Lieutenant, by her name in the pack, and once
 * she's beaten, the way up to the seal-stone. */
export function ThroneRoom({ trip, line, text, onFace, onStone, onHome }: { trip: Trip; line: string; /** The pack's words for it, or the game's own. */ text: string; onFace: () => void; onStone: () => void; onHome: () => void }) {
  const { library } = useGame()
  const slot = lieutenantOf(trip), [her, setHer] = useState<string | null>(null), won = beaten(trip, 'lieutenant')
  useEffect(() => { let live = true; void library.find(`foe/${slot}`, 'foe').then((piece) => { if (live) setHer(piece?.data.name ?? null) }); return () => { live = false } }, [library, slot])
  return (
    <section className="qt" data-won={won || undefined}>
      <Paper title={CASTLE.throne.title} text={won ? CASTLE.throne.won : text}>
        <p className="qt-her"><b>{her ?? CASTLE.throne.nobody}</b></p>
        {!won && partsOf(trip).includes('throne') && <p className="qr-note">{CASTLE.throne.cracks.throne}</p>}
        {won
          ? <button type="button" className="ue-button" data-main onClick={onStone}>{CASTLE.throne.stone}</button>
          : <button type="button" className="ue-button" data-main onClick={onFace}>{CASTLE.throne.face}</button>}
        <button type="button" className="ue-button" onClick={onHome}>{GATE.home}</button>
        {line && <p className="qr-note" role="status">{line}</p>}
      </Paper>
    </section>
  )
}
