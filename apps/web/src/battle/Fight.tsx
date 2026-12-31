// One fight on the screen: the stage, and everything drawn over it. Made for 844 × 390 and 667 × 375, both thumbs, held either way.
import './battle.css'
import { useCallback, useEffect, useRef, useState } from 'react'
import { fightOf, type Move, type Running } from '@quest/rules/battle'
import { Director } from './director'
import { linesOf, type Lines, type Written } from './lines'
import { Overlay } from './Overlay'
import { createSounds } from './sound'
import { faceOf } from './stage/fighters'
import { castOf, FightStage, type Cast } from './stage/FightStage'
import { FlatStage } from './stage/FlatStage'
import { exactArt } from '@luismlorenzana/uma-life'
import { decoded, type StreetArt } from '../world/portrait'
import type { FightSet } from './stage/street'

export interface FightProps {
  pictures?: StreetArt
  running: Running
  written: Written
  person(id: string): { name: string; colour?: string } | undefined
  taught: readonly string[]
  quick: boolean
  /** Less movement: no shakes, freezes or camera moves, and nothing that moves by itself. */
  still: boolean
  onMove(move: Move): void
  onTaught(what: string): void
  onFelt(what: 'break' | 'hurt'): void
  onQuick(on: boolean): void
  onAgain(): void
  onDone(): void
  /** Leaves it where it is, for another day. */
  onLater?: (() => void) | undefined
  onCamp?: (() => void) | undefined
  /** Where it's fought, when that isn't her street (QR28). */
  place?: (() => FightSet) | undefined
}
interface Ready { director: Director; lines: Lines; faces: Readonly<Record<string, string>> }
/** Whether this phone can draw the big stage at all. Asked first, because three.js shouts when it can't. */
const drawsIn3D = (): boolean => { try { return !!document.createElement('canvas').getContext('webgl2') } catch { return false } }

export default function Fight(p: FightProps) {
  const box = useRef<HTMLDivElement>(null), marks = useRef(new Map<string, HTMLElement>()), stage = useRef<FightStage | FlatStage | null>(null), [ready, setReady] = useState<Ready | null>(null)
  const props = useRef(p)
  props.current = p

  useEffect(() => {
    let live = true, shut = () => {}
    const { running, written, person, taught, still, pictures } = props.current, fight = fightOf(running), colour = (id: string) => person(id)?.colour
    const open = async () => {
      const cast: Cast = await castOf(fight, colour).catch(() => ({ of: new Map(), crowd: [] }))
      const faces = Object.fromEntries([...cast.of].map(([id, drawn]) => [id, faceOf(drawn)]))
      if (!live || !box.current) return
      const canvas = () => { const c = document.createElement('canvas'); box.current!.replaceChildren(c); return c }
      const flat = () => new FlatStage({ canvas: canvas(), fight, cast, still })
      let s: FightStage | FlatStage
      const { place } = props.current
      try { s = drawsIn3D() ? new FightStage({ canvas: canvas(), fight, cast, colour, still, ...(place && { place }) }) : flat() } catch { s = flat() }
      stage.current = s
      s.speed = props.current.quick ? 2 : 1
      // Whatever's written about somebody follows her about.
      s.onFrame = () => {
        for (const [key, el] of marks.current) {
          const [id, at] = key.split('|') as [string, string], spot = s.place(id)
          if (spot) el.style.transform = `translate(${spot.x.toFixed(1)}px, ${(at === 'foot' ? spot.foot : spot.head).toFixed(1)}px)`
        }
      }
      const watch = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => { s.resize() })
      watch?.observe(box.current)
      s.start()
      const lines = linesOf(fight, (id) => person(id)?.name, written)
      const director = new Director(fight, s, { lines, sounds: createSounds(), again: running.losses > 0, taught, onTaught: (what) => { props.current.onTaught(what) }, onFelt: (what) => { props.current.onFelt(what) } })
      if (import.meta.env.DEV) Object.assign(window, { questFight: director })
      setReady({ director, lines, faces })
      // Cache misses must not delay the opening move or paint over a retry.
      if (pictures) for (const { id } of fight.heroines) {
        const card = exactArt(pictures.art, { kind: 'portrait', subject: id, look: 'combat' })
        if (card) void decoded(pictures.files, card, true).then(photo => {
          if (live && photo) setReady(now => now?.director === director
            ? { ...now, faces: { ...now.faces, [id]: photo.src } } : now)
        })
      }
      shut = () => { watch?.disconnect(); s.dispose(); stage.current = null }
      void director.opens()
    }
    void open()
    return () => { live = false; shut(); setReady(null) }
    // A fight is one order: another try is another key.
  }, [])
  useEffect(() => { if (stage.current) stage.current.speed = p.quick ? 2 : 1 }, [p.quick, ready])

  const mark = useCallback((key: string) => (el: HTMLElement | null) => { if (el) marks.current.set(key, el); else marks.current.delete(key) }, [])
  return (
    <div className="qf" data-still={p.still || undefined}>
      <div ref={box} className="qf-stage" aria-hidden />
      {ready ? <Overlay {...ready} mark={mark} losses={p.running.losses} quick={p.quick} onMove={p.onMove} onQuick={p.onQuick} onAgain={p.onAgain} onDone={p.onDone} onLater={p.onLater} onCamp={p.onCamp} /> : <p className="qf-wait" role="status">Everybody’s finding a place to stand…</p>}
    </div>
  )
}
