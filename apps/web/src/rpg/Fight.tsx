// The battle screen: the stage, and over it the turn ribbon, the narrator, the foe's marks, her card and her commands. Made for
// 844 × 390 and 667 × 375, both thumbs, held either way.
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type PointerEvent, type ReactNode } from 'react'
import { advise, encounterOf, FOCUS, leadKind, otherKind, result, sheetOf, type BattleOrder, type BattleReport, type Kind, type Move } from '@quest/domain/battle'
import { useHost } from './contracts'
import { Director, herTurn, type Shown } from './director'
import { Mark } from './marks'
import type { Sounds, SoundSlot } from './sound'
import { bruiserAtlas, BRUISER_HEIGHT, faceOf, HEROINE_HEIGHT, heroineAtlas } from './stage/figures'
import { FightStage } from './stage/FightStage'
import { HINTS } from './words'

const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches
/** `*word*` is said louder. */
const loud = (line: string): ReactNode[] => line.split('*').map((part, i) => (i % 2 ? <em key={i}>{part}</em> : part))

export interface FightProps { order: BattleOrder; /** How many times she's lost this fight. */ losses: number; sounds: Sounds; quick: boolean; onEnd(report: BattleReport): void; onAgain(): void; onDone(): void }

export default function Fight({ order, losses, sounds, quick, onEnd, onAgain, onDone }: FightProps) {
  const host = useHost(), id = order.party[0]!, sheet = useMemo(() => sheetOf(id), [id])
  const street = useRef<HTMLDivElement>(null), stage = useRef<FightStage | null>(null), marks = useRef(new Map<string, HTMLElement>())
  const [director, setDirector] = useState<Director | null>(null)
  const [broken, setBroken] = useState(false)

  useEffect(() => {
    const box = street.current!, canvas = document.createElement('canvas')
    box.append(canvas)
    let s: FightStage
    try { s = new FightStage({ canvas, heroine: { id, way: sheet.way }, foe: 'bruiser', still: still() }) } catch { setBroken(true); return () => canvas.remove() }
    stage.current = s
    s.onFrame = () => {
      for (const [key, el] of marks.current) {
        const p = s.place(key.split(':')[0]!)
        if (p) el.style.transform = `translate(${p.x.toFixed(1)}px, ${(key.endsWith(':head') ? p.head : p.foot).toFixed(1)}px)`
      }
    }
    const watch = new ResizeObserver(() => s.resize())
    watch.observe(box)
    s.start()
    setDirector(new Director(order, s, sounds, { again: losses > 0 }))
    sounds.music('music/fight')
    return () => { watch.disconnect(); s.dispose(); canvas.remove(); stage.current = null; setDirector(null) }
    // A fight is one order: another try is another key.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  useEffect(() => { if (stage.current) stage.current.speed = quick ? 2 : 1 }, [quick, director])

  const mark = useCallback((key: string) => (el: HTMLElement | null) => { if (el) marks.current.set(key, el); else marks.current.delete(key) }, [])
  return (
    <div className="rf">
      <div ref={street} className="rf-street" />
      {broken && <p className="rf-sorry">This device can’t draw the street. The fight needs WebGL.</p>}
      {director && <Overlay director={director} mark={mark} sounds={sounds} losses={losses} name={host.name(id)} onEnd={onEnd} onAgain={onAgain} onDone={onDone} />}
    </div>
  )
}

interface OverlayProps { director: Director; mark: (key: string) => (el: HTMLElement | null) => void; sounds: Sounds; losses: number; name: string; onEnd(r: BattleReport): void; onAgain(): void; onDone(): void }

function Overlay({ director, mark, sounds, losses, name, onEnd, onAgain, onDone }: OverlayProps) {
  const shown = useSyncExternalStore(director.subscribe, director.snapshot), { fight, busy } = shown
  const [focus, setFocus] = useState(0)
  const her = herTurn(shown), card = fight.heroines[0]!, foe = fight.foes[0]!
  const faces = useMemo(() => ({ [card.id]: faceOf(heroineAtlas(card.way), HEROINE_HEIGHT(card.way)), [foe.id]: faceOf(bruiserAtlas(), BRUISER_HEIGHT) }), [card.id, card.way, foe.id])
  const report = busy ? null : result(fight)
  useEffect(() => { if (report) onEnd(report) }, [report?.won]) // eslint-disable-line react-hooks/exhaustive-deps
  // After two losses, the right move glows.
  const tip = losses >= 2 && her ? advise(fight) : null

  const spend = Math.min(focus, her?.focus ?? 0)
  const choose = (n: number) => { if (n !== focus) { setFocus(n); if (n) sounds.play(`effect/focus.${n}` as SoundSlot) } }
  const act = (move: Move) => { setFocus(0); void director.act(move) }
  const attack = (kind: Kind, n: number) => act({ do: 'attack', kind, target: foe.id, focus: n })
  const living = (ids: readonly string[]) => ids.filter((u) => [...fight.heroines, ...fight.foes].find((x) => x.id === u)!.hp > 0)
  const face = (u: string, key: string, more = '') => <img key={key} src={faces[u]} alt="" className={`rf-face ${u === foe.id ? 'foe' : 'her'} ${more}`} />

  return (
    <>
      <div className="rf-ribbon" aria-label="Turn order">
        {living(fight.turns.slice(fight.turn)).map((u, i) => face(u, `now-${u}`, `${i ? '' : 'first'} ${u === foe.id && foe.broken ? 'out' : ''}`))}
        <span>next</span>
        {living(fight.upcoming).map((u) => face(u, `next-${u}`, `later ${u === foe.id && foe.broken > 1 ? 'out' : ''}`))}
      </div>
      <p className="rf-say" role="status">{loud(shown.line)}</p>

      <div ref={mark(`${foe.id}:head`)} className="rf-at">
        {foe.intent && !foe.broken && foe.hp > 0 && !report && (
          <span className={`rf-intent ${foe.intent.move === 'shove' ? '' : 'hot'}`}>
            {{ shove: 'A shove', lift: 'Going for the water trough', hold: 'Lands next round', trough: 'The water trough!' }[foe.intent.move]}
            {'target' in foe.intent && <img src={faces[foe.intent.target]} alt={`at ${name}`} />}
          </span>
        )}
      </div>
      <div ref={mark(`${foe.id}:foot`)} className="rf-at">
        {foe.hp > 0 && (
          <div className="rf-plate" aria-label={`The orc: ${foe.broken ? 'Broken' : `shield ${foe.shield}`}`}>
            <Bar value={foe.hp} of={foe.maxHp} className="foe" />
            <div><b className={foe.broken ? 'broken' : ''}>{foe.broken ? 'BROKEN' : foe.shield}</b>{foe.weak.map((k, i) => <i key={i} title={foe.known.includes(k) ? k : 'Not found yet'}>{foe.known.includes(k) ? <Mark kind={k} /> : '?'}</i>)}</div>
          </div>
        )}
      </div>
      {[card.id, foe.id].map((u) => <div key={u} ref={mark(`${u}:pop:head`)} className="rf-at">{shown.pops.filter((p) => p.on === u).map((p) => <span key={p.key} className={`rf-pop ${p.tone}`} style={{ left: `${((p.key * 37) % 60) - 30}px` }}>{p.text}</span>)}</div>)}

      <div className={`rf-card ${her ? 'now' : ''}`} aria-label={`${name}: ${card.hp} of ${card.maxHp} HP${fight.crown ? `, ${card.focus} Focus` : ''}`}>
        <img src={faces[card.id]} alt="" />
        <span><small>{name}</small><b>{card.hp}</b></span>
        <Bar value={card.hp} of={card.maxHp} />
        {fight.crown && <span className="rf-pips">{Array.from({ length: FOCUS.max }, (_, n) => <i key={n} className={`${n < card.focus ? 'on' : ''} ${her && n < card.focus && n >= card.focus - spend ? 'use' : ''}`} />)}</span>}
      </div>

      {her && !report && (
        <div className="rf-commands">
          {fight.crown && <button className={`rf-focus ${tip?.do === 'attack' && tip.focus > spend ? 'tip' : ''}`} aria-label={`Focus to spend: ${spend}`} onClick={() => choose(spend >= Math.min(FOCUS.spend, her.focus) ? 0 : spend + 1)}>Focus {spend ? `+${spend}` : 0}</button>}
          {[leadKind(her), otherKind(her)].map((kind) => (
            <Command key={kind} most={Math.min(FOCUS.spend, her.focus)} spend={spend} onSlide={choose} onGo={(n) => attack(kind, n)}
              className={`${foe.known.includes(kind) ? 'good' : ''} ${tip?.do === 'attack' && tip.kind === kind ? 'tip' : ''}`}><Mark kind={kind} size={22} /><small>{kind}</small></Command>
          ))}
          {encounterOf(fight.order).allows.includes('guard') && <Command most={0} spend={0} onSlide={() => {}} onGo={() => act({ do: 'guard' })}>Guard</Command>}
        </div>
      )}
      {report && <End shown={shown} won={report.won} onAgain={onAgain} onDone={onDone} />}
    </>
  )
}

const Bar = ({ value, of, className = '' }: { value: number; of: number; className?: string }) => <span className={`rf-bar ${className}`}><i style={{ width: `${(100 * value) / of}%` }} /></span>

/** A tap does it. A slide up adds Focus for every 26 px, and letting go does it: a phone sends no click after a slide, so this
 * acts by itself and swallows the click a mouse still sends. */
function Command({ most, spend, onSlide, onGo, className = '', children }: { most: number; spend: number; onSlide(n: number): void; onGo(n: number): void; className?: string; children: ReactNode }) {
  const from = useRef<number | null>(null), slid = useRef<number | null>(null), done = useRef(0)
  // The frame turns on an upright phone, and up turns with it.
  const up = (e: PointerEvent<HTMLElement>) => (e.currentTarget.closest('[data-turned]') ? e.clientX : -e.clientY)
  return (
    <button className={`rf-command ${className}`}
      onPointerDown={(e) => { from.current = up(e); slid.current = null; e.currentTarget.setPointerCapture(e.pointerId) }}
      onPointerMove={(e) => {
        if (from.current === null || !most) return
        const n = Math.max(0, Math.min(most, Math.floor((up(e) - from.current) / 26)))
        if (n || slid.current !== null) { slid.current = n; onSlide(n) }
      }}
      onPointerUp={() => { const n = slid.current; from.current = slid.current = null; if (n !== null) { done.current = performance.now(); onGo(n) } }}
      onPointerCancel={() => { from.current = slid.current = null }}
      onClick={() => { if (performance.now() - done.current > 400) onGo(spend) }}>{children}</button>
  )
}

function End({ shown, won, onAgain, onDone }: { shown: Shown; won: boolean; onAgain(): void; onDone(): void }) {
  const { fight } = shown
  return (
    <div className="rf-end">
      <div role="dialog" aria-label={won ? 'You won' : 'She wins this one'}>
        <h2>{won ? (fight.moments.some((m) => m.kind === 'stopped-it-in-time') ? 'Won, and wet' : 'Won') : 'She wins this one'}</h2>
        <p>{won ? `Round ${fight.round}. Her street’s her own again, and you two should probably be introduced.` : 'The orc carries her home, puts the kettle on, and leaves a note: “Good arm! Again tomorrow?”'}</p>
        {!won && <p className="hint">{fight.foes[0]!.known.length ? HINTS.focus : HINTS.weakness}</p>}
        <div>{won ? <><button className="main" onClick={onDone}>Go on</button><button onClick={onAgain}>Fight her again</button></> : <button className="main" onClick={onAgain}>Again, right now</button>}</div>
      </div>
    </div>
  )
}
