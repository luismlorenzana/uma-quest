// The cellar: the road's stick and buttons, two floors of beer, and five bars that don't fill up again by themselves.
import { useEffect, useMemo, useRef, useState } from 'react'
import { CELLAR_MAPS, cellarStep, healthOf, patchUp, sheetOf, STAND_INS, type Below, type CellarCommand, type CellarFight, type CellarSpot, type Opening, type Point, type Way } from '@quest/domain/battle'
import { CellarWalk } from './cellar-walk'
import { useHost } from './contracts'
import { loud, still } from './Fight'
import { Buttons, Paper, Sashes, Stick, useKeys } from './hands'
import { CellarStage } from './stage/CellarStage'
import { faceOf, heroineAtlas, HEROINE_HEIGHT } from './stage/figures'
import { CELLAR_CHEST, CELLAR_DOES, CELLAR_REMARKS, FINE, KETTLE, patched, PLUG, SPENT, SPOTTED, TAPPED } from './words-cellar'

const TALKS: readonly Way[] = ['mage', 'healer']

export interface CellarScreenProps {
  below: Below
  at: Point
  said: Set<string>
  /** Something to say on the way in. */
  first?: string
  onBelow(below: Below): void
  onFight(fight: CellarFight, opening: Opening): void
  onFloor(floor: 1 | 2, back: boolean): void
  onTown(): void
  onDoor(): void
}

export default function CellarScreen({ below, at, said, first = '', onBelow, onFight, onFloor, onTown, onDoor }: CellarScreenProps) {
  const { name } = useHost(), { town, cellar } = below
  const ground = useRef<HTMLDivElement>(null), stage = useRef<CellarStage | null>(null), bubble = useRef<HTMLDivElement>(null), talker = useRef<string | null>(null)
  const walk = useMemo(() => new CellarWalk(below, at), []) // eslint-disable-line react-hooks/exhaustive-deps
  const stick = useRef<Point>({ x: 0, z: 0 }), dash = useRef(false), paused = useRef(false), now = useRef({ onFight })
  now.current = { onFight }
  const [near, setNear] = useState<CellarSpot | null>(null), [talk, setTalk] = useState<{ who: string; text: string } | null>(null), [line, setLine] = useState(first), [paper, setPaper] = useState<'plug' | 'kettle' | null>(null), [busy, setBusy] = useState(false)
  const faces = useMemo(() => Object.fromEntries(STAND_INS.map((s) => [s.id, faceOf(heroineAtlas(s.way), HEROINE_HEIGHT(s.way))])) as Record<string, string>, [])

  useEffect(() => { walk.below = below }, [walk, below])
  useEffect(() => { paused.current = !!paper || busy }, [paper, busy])
  useEffect(() => {
    const box = ground.current!, canvas = document.createElement('canvas')
    box.append(canvas)
    let s: CellarStage
    try { s = new CellarStage({ canvas, below, walk, still: still() }) } catch (e) { console.error(e); setLine('This device can’t draw the cellar. It needs WebGL.'); return () => canvas.remove() }
    stage.current = s
    if (import.meta.env.DEV) Object.assign(window, { questCellar: walk })
    let over = false, quiet = 0
    s.onTick = (dt) => {
      if (over) return
      if (paused.current) walk.moving = false
      const happens = paused.current ? [] : walk.tick(dt, stick.current, dash.current)
      for (const r of paused.current ? [] : CELLAR_REMARKS[cellar.floor]) {
        const id = `cellar:${cellar.floor}:${r.at}`
        if (walk.her.x < r.at || walk.her.x > r.at + 4 || said.has(id)) continue
        said.add(id)
        const who = r.who === 'leader' ? town.party[0]! : town.party[1]!, text = r.says[sheetOf(who).way]
        talker.current = who; setTalk({ who, text }); clearTimeout(quiet); quiet = window.setTimeout(() => { talker.current = null; setTalk(null) }, 2200 + text.length * 48)
      }
      for (const h of happens) {
        if (h.kind === 'noticed') { setLine(SPOTTED[h.fight]); void s.spotted(h.fight); continue }
        over = true
        setNear(null)
        void s.meets(h.fight).then(() => now.current.onFight(h.fight, h.opening))
      }
      setNear(walk.near())
    }
    s.onFrame = () => {
      const p = talker.current && s.place(talker.current)
      if (p && bubble.current) bubble.current.style.transform = `translate(${p.x.toFixed(1)}px, ${p.head.toFixed(1)}px)`
    }
    const watch = new ResizeObserver(() => s.resize())
    watch.observe(box)
    s.start()
    return () => { over = true; clearTimeout(quiet); watch.disconnect(); s.dispose(); canvas.remove(); stage.current = null }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const act = (c: CellarCommand): Below => { const after = cellarStep(walk.below, c); walk.below = after; onBelow(after); return after }
  const shows = async (what: Promise<void> | undefined) => { setBusy(true); stick.current = { x: 0, z: 0 }; await what; if (stage.current) setBusy(false) }
  const doIt = () => {
    if (!near || paper || busy) return
    stick.current = { x: 0, z: 0 }
    switch (near) {
      case 'ladder': return onTown()
      case 'steps': return cellar.floor === 1 ? onFloor(2, false) : onFloor(1, true)
      case 'door': return onDoor()
      case 'tap': act({ do: 'turn-tap' }); setLine(TAPPED); return void shows(stage.current?.floods())
      case 'chest': act({ do: 'open-chest' }); setLine(CELLAR_CHEST); return void stage.current?.opensChest()
      case 'plug': return setPaper('plug')
      case 'kettle': act({ do: 'sit-down' }); void stage.current?.sits(); return setPaper('kettle')
    }
  }
  useKeys(stick, dash, doIt)
  const plug = (pull: boolean) => { act({ do: pull ? 'pull-plug' : 'leave-plug' }); setPaper(null); setLine(pull ? PLUG.pulled : PLUG.left); if (pull) void shows(stage.current?.drains()) }

  const ready = patchUp(below), hurt = town.party.some((id) => healthOf(below, id) < 0.9), healer = town.party.find((id) => sheetOf(id).way === 'healer') ?? town.party.find((id) => town.sashes[id] === 'healer') ?? town.party[0]!
  const patch = () => { if (!ready) { setLine(hurt ? SPENT : FINE); return } act({ do: 'patch-up' }); stage.current?.mended(); setLine(patched(name(healer), ready.mends, ready.ate)) }
  const free = !paper && !busy
  // Two of them have something to say about what's upstairs: whoever reads contracts, and whoever checks socks.
  const talkers = [...town.party].sort((a, b) => Number(TALKS.includes(sheetOf(b).way)) - Number(TALKS.includes(sheetOf(a).way))).slice(0, 2)
  return (
    <div className="rf rd cl">
      <div ref={ground} className="rf-street" />
      <Stick onMove={(p) => { stick.current = p }} off={!free} />
      {line && <p className="rf-say" role="status">{loud(line)}</p>}
      <div ref={bubble} className="rf-at">{talk && free && <p className="rd-bubble"><b>{name(talk.who)}</b>{loud(talk.text)}</p>}</div>
      <div className="cl-party" aria-label="How everybody is">
        {town.party.map((id) => { const h = healthOf(below, id); return <span key={id} aria-label={`${name(id)}: ${Math.round(h * 100)}%`}><img src={faces[id]} alt="" /><i><u className={h < 0.35 ? 'low' : ''} style={{ height: `${Math.max(4, h * 100)}%` }} /></i></span> })}
        <button className={hurt && ready ? 'on' : ''} disabled={!hurt} onClick={patch}>Patch up</button>
      </div>
      {free && <Buttons dash={dash} does={near && CELLAR_DOES[near]} onDo={doIt} />}
      {paper === 'plug' && (
        <Paper title={PLUG.title} says={town.party.map((id) => ({ id, text: PLUG.votes[sheetOf(id).way] }))} faces={faces} name={name} text={PLUG.text}>
          <button className="main" onClick={() => plug(true)}>{PLUG.pull}</button><button onClick={() => plug(false)}>{PLUG.leave}</button>
        </Paper>
      )}
      {paper === 'kettle' && (
        <div className="rf-end">
          <div role="dialog" aria-label={KETTLE.title} className="rd-paper cl-kettle">
            <h2>{KETTLE.title}</h2>
            <p>{loud(town.cracks.includes('mum') ? KETTLE.mum : KETTLE.opens)}</p>
            <ul>{talkers.map((id) => <li key={id}><img src={faces[id]} alt="" /><span><b>{name(id)}</b> {loud(KETTLE.says[sheetOf(id).way])}</span></li>)}</ul>
            <Sashes town={town} faces={faces} name={name} onSash={(way, her) => act({ do: 'sash', way, her })} />
            <div><button className="main" onClick={() => { setPaper(null); stage.current?.stands(); setLine(KETTLE.closes) }}>{KETTLE.go}</button></div>
          </div>
        </div>
      )}
    </div>
  )
}
/** Where you turn up on a floor. */
export const wayIn = (floor: 1 | 2, back: boolean): Point => CELLAR_MAPS[floor][back ? 'back' : 'start']
