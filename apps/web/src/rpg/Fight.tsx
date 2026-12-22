// The battle screen: the stage, and over it the turn ribbon, the narrator, the foes' marks, the cards and her commands. Made for
// 844 × 390 and 667 × 375, both thumbs, held either way.
import { Fragment, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties, type PointerEvent, type ReactNode } from 'react'
import { handsOf, counts, advise, encounterOf, FOCUS, kindsOf, prepare, result, SKILLS, type BattleReport, type Fight as FightState, type Foe, type Kind, type Move, type SkillId, type QuestOrder } from '@quest/domain/battle'
import { useHost } from './contracts'
import { Director, herTurn } from './director'
import { Mark } from './marks'
import type { Sounds, SoundSlot } from './sound'
import { faceOf, foeAtlas, foeHeight, HEROINE_HEIGHT, heroineAtlas } from './stage/figures'
import { FightStage, type Place } from './stage/FightStage'
import { ENDINGS, HINTS, type ScriptId } from './words'

export const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches
/** `*word*` is said louder. */
export const loud = (line: string): ReactNode[] => line.split('*').map((part, i) => (i % 2 ? <em key={i}>{part}</em> : part))

export interface FightProps {
  order: QuestOrder
  script: ScriptId
  place: Place
  /** How many times they've lost this fight. */
  losses: number
  sounds: Sounds
  quick: boolean
  /** What the button says after a win; each fight on the road has its own. */
  goOn?: string
  onEnd(report: BattleReport, fight: FightState): void
  onAgain(): void
  onDone(): void
}

export default function Fight({ order, script, place, losses, sounds, quick, goOn, onEnd, onAgain, onDone }: FightProps) {
  const host = useHost()
  const street = useRef<HTMLDivElement>(null), stage = useRef<FightStage | null>(null), marks = useRef(new Map<string, HTMLElement>())
  const [director, setDirector] = useState<Director | null>(null)
  const [broken, setBroken] = useState(false)

  useEffect(() => {
    const box = street.current!, canvas = document.createElement('canvas'), start = prepare(order)
    box.append(canvas)
    let s: FightStage
    try { s = new FightStage({ canvas, place, heroines: start.heroines, foes: start.foes, still: still() }) } catch (e) { console.error(e); setBroken(true); return () => canvas.remove() }
    stage.current = s
    s.onFrame = () => {
      for (const [key, el] of marks.current) {
        const [id, at] = key.split(':') as [string, string], p = s.place(id)
        if (!p) continue
        if (at === 'body') el.style.height = `${(p.foot - p.head).toFixed(0)}px`
        el.style.transform = `translate(${p.x.toFixed(1)}px, ${(at === 'foot' ? p.foot : p.head).toFixed(1)}px)`
      }
    }
    const watch = new ResizeObserver(() => s.resize())
    watch.observe(box)
    s.start()
    const d = new Director(order, s, sounds, { script, again: losses > 0, name: host.name })
    setDirector(d)
    if (import.meta.env.DEV) Object.assign(window, { questFight: d })
    sounds.music('music/fight')
    if (start.crown) sounds.layers(2)
    void d.opens()
    return () => { watch.disconnect(); s.dispose(); canvas.remove(); stage.current = null; setDirector(null) }
    // A fight is one order: another try is another key.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  useEffect(() => { if (stage.current) stage.current.speed = quick ? 2 : 1 }, [quick, director])

  const mark = useCallback((key: string) => (el: HTMLElement | null) => { if (el) marks.current.set(key, el); else marks.current.delete(key) }, [])
  return (
    <div className="rf">
      <div ref={street} className="rf-street" />
      {broken && <p className="rf-sorry">This device can’t draw the fight. It needs WebGL.</p>}
      {director && <Overlay director={director} script={script} mark={mark} sounds={sounds} losses={losses} {...(goOn && { goOn })} onEnd={onEnd} onAgain={onAgain} onDone={onDone} />}
    </div>
  )
}

interface OverlayProps extends Pick<FightProps, 'script' | 'sounds' | 'losses' | 'goOn' | 'onEnd' | 'onAgain' | 'onDone'> { director: Director; mark: (key: string) => (el: HTMLElement | null) => void }

function Overlay({ director, script, mark, sounds, losses, goOn, onEnd, onAgain, onDone }: OverlayProps) {
  const { name } = useHost()
  const shown = useSyncExternalStore(director.subscribe, director.snapshot), { fight, busy } = shown
  const [focus, setFocus] = useState(0), [aimed, setAimed] = useState<string | null>(null), [menu, setMenu] = useState<'skills' | SkillId | null>(null)
  const her = herTurn(shown), crowd = fight.heroines.length > 1, everyone = [...fight.heroines, ...fight.foes]
  const faces = useMemo(() => Object.fromEntries([...fight.heroines.map((h) => [h.id, faceOf(heroineAtlas(h.way), HEROINE_HEIGHT(h.way))]), ...fight.foes.map((f) => [f.id, faceOf(foeAtlas(f.id), foeHeight(f.id))])]) as Record<string, string>, [fight.order]) // eslint-disable-line react-hooks/exhaustive-deps
  const report = busy ? null : result(fight)
  useEffect(() => { if (report) onEnd(report, fight) }, [report?.won]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { setMenu(null) }, [her?.id, busy])

  const standing = fight.foes.filter((f) => f.hp > 0), aim = standing.find((f) => f.id === aimed) ?? standing.find((f) => f.broken) ?? standing[0]
  const { allows } = encounterOf(fight.order), can = (what: Move['do']) => allows.includes(what)
  // After two losses, the right move glows.
  const tip = losses >= 2 && her ? advise(fight) : null
  const spend = Math.min(focus, her?.focus ?? 0)
  const choose = (n: number) => { if (n !== focus) { setFocus(n); if (n) sounds.play(`effect/focus.${n}` as SoundSlot) } }
  const act = (move: Move) => { setFocus(0); setMenu(null); void director.act(move) }
  const attack = (kind: Kind, n: number) => { if (aim) act({ do: 'attack', kind, target: aim.id, focus: n }) }
  const use = (id: SkillId, n: number, friend?: string) => {
    const { to } = SKILLS[id]
    if (to === 'friend' && !friend) { setMenu(id); return }
    act({ do: 'skill', skill: id, focus: n, ...(to === 'foe' && aim && { target: aim.id }), ...(friend && { target: friend }) })
  }
  const picking = menu && menu !== 'skills' ? menu : null

  const living = (ids: readonly string[]) => ids.filter((u) => everyone.find((x) => x.id === u)!.hp > 0)
  const foeOf = (u: string) => fight.foes.find((f) => f.id === u)
  const face = (u: string, key: string, more: string, out: boolean) => <img key={key} src={faces[u]} alt="" className={`rf-face ${foeOf(u) ? 'foe' : 'her'} ${more} ${out ? 'out' : ''}`} />

  return (
    <>
      <div className={`rf-ribbon ${crowd ? 'crowd' : ''}`} aria-label="Turn order">
        {living(fight.turns.slice(fight.turn)).map((u, i) => face(u, `now-${u}`, i ? '' : 'first', !!foeOf(u)?.broken))}
        <span>next</span>
        {living(fight.upcoming).map((u) => face(u, `next-${u}`, 'later', (foeOf(u)?.broken ?? 0) > 1))}
      </div>
      <p className="rf-say" role="status">{loud(shown.line)}</p>

      {fight.foes.map((foe) => foe.hp > 0 && (
        <Fragment key={foe.id}>
          {standing.length > 1 && <button ref={mark(`${foe.id}:body`)} className={`rf-body ${her && aim === foe ? 'aimed' : ''}`} aria-label={`Aim at ${foe.id}`} aria-pressed={aim === foe} onClick={() => { setAimed(foe.id); sounds.play('ui/turn.pick') }} />}
          <div ref={mark(`${foe.id}:head`)} className={`rf-at ${crowd ? 'crowd' : ''}`}>{!report && <Intends foe={foe} faces={faces} name={name} crowd={crowd} />}</div>
          <div ref={mark(`${foe.id}:foot`)} className="rf-at">
            <div className={`rf-plate ${crowd ? 'crowd' : ''} ${her && aim === foe && standing.length > 1 ? 'aimed' : ''}`} aria-label={foe.broken ? 'Broken' : `Shield ${foe.shield}`}>
              <Bar value={foe.hp} of={foe.maxHp} className="foe" />
              <div><b className={foe.broken ? 'broken' : ''}>{foe.broken ? (crowd ? 'BROKE' : 'BROKEN') : foe.shield}</b>{!(crowd && foe.broken) && foe.weak.map((k, i) => <i key={i} title={foe.known.includes(k) ? k : 'Not found yet'}>{foe.known.includes(k) ? <Mark kind={k} size={crowd ? 12 : 14} /> : '?'}</i>)}{foe.soaked && <Drop />}</div>
            </div>
          </div>
        </Fragment>
      ))}
      {everyone.map(({ id }) => <div key={id} ref={mark(`${id}:pop`)} className="rf-at">{shown.pops.filter((p) => p.on === id).map((p) => <span key={p.key} className={`rf-pop ${p.tone} ${crowd ? 'crowd' : ''}`} style={{ left: `${((p.key * 37) % 60) - 30}px`, top: `${-((p.key % 3) * 22)}px` }}>{p.text}</span>)}</div>)}

      <div className={`rf-cards ${crowd ? 'crowd' : ''} ${fight.heroines.some((h) => h.sash) ? 'tight' : ''}`} style={{ '--n': fight.heroines.length } as CSSProperties}>
        {fight.heroines.map((h) => {
          const mine = her?.id === h.id, named = fight.foes.some((f) => f.hp > 0 && f.aim === h.id)
          return (
            <button key={h.id} className={`rf-card ${mine ? 'now' : ''} ${h.hp ? '' : 'down'} ${picking && h.hp ? 'pick' : ''}`} tabIndex={picking ? 0 : -1} aria-label={`${name(h.id)}: ${h.hp} of ${h.maxHp} HP, ${h.sp} SP, ${h.focus} Focus`} onClick={() => { if (picking && h.hp) use(picking, spend, h.id) }}>
              <img src={faces[h.id]} alt="" />
              <span>{!crowd && <small>{name(h.id)}</small>}<b>{h.hp}</b>{can('skill') && <small className="sp">{h.sp}</small>}</span>
              <Bar value={h.hp} of={h.maxHp} />
              {can('skill') && <Bar value={h.sp} of={h.maxSp} className="sp" />}
              {fight.crown && <span className="rf-pips">{Array.from({ length: FOCUS.max }, (_, n) => <i key={n} className={`${n < h.focus ? 'on' : ''} ${mine && n < h.focus && n >= h.focus - spend ? 'use' : ''}`} />)}</span>}
              {(named || h.guard || h.dares > 0 || h.might > 0) && h.hp > 0 && <u className={named ? 'named' : ''}>{named ? 'barrel' : h.dares ? 'daring' : h.guard ? 'guard' : 'Might'}</u>}
              {h.soaked && h.hp > 0 && <Drop />}
            </button>
          )
        })}
      </div>

      {her && !report && (
        <div className={`rf-commands ${crowd ? 'crowd' : ''}`}>
          {menu === 'skills' && (
            <div className={`rf-skills ${her.skills.length > 3 ? 'many' : ''}`}>
              {her.skills.map((id) => {
                const k = SKILLS[id], glows = tip?.do === 'skill' && tip.skill === id
                return <Command key={id} disabled={her.sp < k.sp} most={Math.min(FOCUS.spend, her.focus)} spend={spend} onSlide={choose} onGo={(n) => { setFocus(n); use(id, n) }} className={`skill ${glows ? 'tip' : ''}`}><b>{k.name}{kindsOf(id, her).map((x) => <Mark key={x} kind={x} size={13} />)}</b><small>{k.text}</small><em>{k.sp}</em></Command>
              })}
            </div>
          )}
          {picking && <p className="rf-hint">{SKILLS[picking].name}: tap a friend</p>}
          {fight.crown && !picking && <button className={`rf-focus ${tip && 'focus' in tip && tip.focus > spend ? 'tip' : ''}`} aria-label={`Focus to spend: ${spend}`} onClick={() => choose(spend >= Math.min(FOCUS.spend, her.focus) ? 0 : spend + 1)}>Focus {spend ? `+${spend}` : 0}</button>}
          {handsOf(her).map((kind) => (
            <Command key={kind} most={Math.min(FOCUS.spend, her.focus)} spend={spend} onSlide={choose} onGo={(n) => attack(kind, n)}
              className={`${aim && counts(aim, kind) ? 'good' : ''} ${tip?.do === 'attack' && tip.kind === kind ? 'tip' : ''}`}><Mark kind={kind} size={22} /><small>{kind}</small></Command>
          ))}
          {can('skill') && <Command most={0} spend={0} onSlide={() => {}} onGo={() => setMenu(menu ? null : 'skills')} className={`word ${tip?.do === 'skill' ? 'tip' : ''} ${menu ? 'open' : ''}`}>{picking ? 'Back' : 'Skills'}</Command>}
          {can('guard') && <Command most={0} spend={0} onSlide={() => {}} onGo={() => act({ do: 'guard' })} className={`word ${tip?.do === 'guard' ? 'tip' : ''}`}>Guard</Command>}
        </div>
      )}
      {report && <End fight={fight} script={script} won={report.won} goOn={goOn} onAgain={onAgain} onDone={onDone} />}
    </>
  )
}

/** What a foe's about to do, over her head. In a crowd, it's who she's looking at. */
function Intends({ foe, faces, name, crowd }: { foe: Foe; faces: Record<string, string>; name(id: string): string; crowd: boolean }) {
  if (foe.eating && !foe.broken) return <span className="rf-intent">Busy with pie</span>
  const { intent } = foe
  if (!intent || foe.broken) return null
  const words = { shove: 'A shove', lift: 'Going for the water trough', hold: 'Lands next round', trough: 'The water trough!', swing: crowd ? '' : 'A swing', heave: 'Barrel, next round', barrel: 'Barrel!', fish: 'The eel, next round', eel: 'The eel: everybody' }[intent.move]
  return <span className={`rf-intent ${intent.move === 'shove' || intent.move === 'swing' ? '' : 'hot'}`}>{words}{'target' in intent && <img src={faces[intent.target]} alt={`at ${name(intent.target)}`} />}</span>
}

/** Soaked: the next ice or lightning counts. */
const Drop = () => <svg className="rf-drop" viewBox="0 0 12 16" width="13" height="17" role="img" aria-label="Soaked"><path d="M6 .8C8 4.6 11 7.4 11 10.6a5 5 0 01-10 0C1 7.4 4 4.6 6 .8z" fill="#ffc04a" stroke="#2a1607" strokeWidth="1.2" /><path d="M3.4 10.4c0 1.6.9 2.7 2.2 3" fill="none" stroke="#fff3cf" strokeWidth="1.3" /></svg>

const Bar = ({ value, of, className = '' }: { value: number; of: number; className?: string }) => <span className={`rf-bar ${className}`}><i style={{ width: `${(100 * value) / of}%` }} /></span>

/** A tap does it. A slide up adds Focus for every 26 px, and letting go does it: a phone sends no click after a slide, so this
 * acts by itself and swallows the click a mouse still sends. */
function Command({ most, spend, onSlide, onGo, className = '', disabled = false, children }: { disabled?: boolean; most: number; spend: number; onSlide(n: number): void; onGo(n: number): void; className?: string; children: ReactNode }) {
  const from = useRef<number | null>(null), slid = useRef<number | null>(null), done = useRef(0)
  // The frame turns on an upright phone, and up turns with it.
  const up = (e: PointerEvent<HTMLElement>) => (e.currentTarget.closest('[data-turned]') ? e.clientX : -e.clientY)
  return (
    <button className={`rf-command ${className}`} disabled={disabled}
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

function End({ fight, script, won, goOn, onAgain, onDone }: { fight: FightState; script: ScriptId; won: boolean; goOn?: string | undefined; onAgain(): void; onDone(): void }) {
  const words = ENDINGS[script], hint = script === 'street' ? (fight.foes[0]!.known.length ? HINTS.focus : HINTS.weakness) : script === 'hands' ? HINTS.together : script === 'bout' ? HINTS.barrel : script === 'shift' ? HINTS.water : script === 'nap' ? HINTS.nap : script === 'eel' ? HINTS.eel : HINTS.skills
  return (
    <div className="rf-end">
      <div role="dialog" aria-label={won ? words.won : words.lost}>
        <h2>{won ? (script === 'street' && !fight.moments.some((m) => m.kind === 'stopped-it-in-time') ? 'Won' : words.won) : words.lost}</h2>
        <p>{loud(won ? `Round ${fight.round}. ${words.wonText}` : words.lostText)}</p>
        {!won && <p className="hint">{loud(hint)}</p>}
        <div>{won ? <button className="main" onClick={onDone}>{goOn ?? words.on}</button> : <button className="main" onClick={onAgain}>Again, right now</button>}</div>
      </div>
    </div>
  )
}
