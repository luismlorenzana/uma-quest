// What the road and the town share: a stick under the left thumb, two buttons under the right, the same on a keyboard, and the
// paper everybody's lines are printed on.
import { useEffect, useRef, useState, type PointerEvent, type ReactNode, type RefObject } from 'react'
import { SASHES, sheetOf, type HeroineId, type Point, type Town, type Way } from '@quest/domain/battle'
import { loud } from './Fight'

/** The stick is all the way over at this many px. */
const REACH = 42

/** A stick that appears wherever the left thumb lands. */
export function Stick({ onMove, off }: { onMove(p: Point): void; off: boolean }) {
  const from = useRef<{ x: number; y: number } | null>(null), [at, setAt] = useState<{ x: number; y: number; dx: number; dy: number } | null>(null)
  // The frame turns on an upright phone, and the stick turns with it.
  const point = (e: PointerEvent<HTMLElement>) => (e.currentTarget.closest('[data-turned]') ? { x: e.clientY, y: innerWidth - e.clientX } : { x: e.clientX, y: e.clientY })
  const end = () => { from.current = null; setAt(null); onMove({ x: 0, z: 0 }) }
  useEffect(() => { if (off) end() }, [off]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="rd-stick" onPointerDown={(e) => { if (off) return; e.currentTarget.setPointerCapture(e.pointerId); const p = point(e); from.current = p; setAt({ ...p, dx: 0, dy: 0 }) }}
      onPointerMove={(e) => {
        const f = from.current
        if (!f) return
        const p = point(e), x = p.x - f.x, y = p.y - f.y, k = Math.min(1, REACH / Math.max(1, Math.hypot(x, y)))
        setAt({ ...f, dx: x * k, dy: y * k }); onMove({ x: (x * k) / REACH, z: (y * k) / REACH })
      }} onPointerUp={end} onPointerCancel={end}>
      {at ? <span style={{ left: at.x, top: at.y }}><i style={{ transform: `translate(${at.dx}px, ${at.dy}px)` }} /></span> : !off && <span className="rest"><i /></span>}
    </div>
  )
}

/** Run, and whatever there is to do here. */
export function Buttons({ dash, does, onDo }: { dash: RefObject<boolean>; does: string | null; onDo(): void }) {
  return (
    <div className="rd-buttons">
      <button className="rd-dash" onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); dash.current = true }} onPointerUp={() => { dash.current = false }} onPointerCancel={() => { dash.current = false }}>Run</button>
      <button className={`rd-do ${does ? 'on' : ''}`} disabled={!does} onClick={onDo}>{does ?? '·'}</button>
    </div>
  )
}

export function useKeys(stick: RefObject<Point>, dash: RefObject<boolean>, onDo: () => void): void {
  const doing = useRef(onDo)
  doing.current = onDo
  useEffect(() => {
    const held = new Set<string>()
    const steer = () => { const on = (...keys: string[]) => keys.some((k) => held.has(k)); stick.current = { x: Number(on('d', 'arrowright')) - Number(on('a', 'arrowleft')), z: Number(on('s', 'arrowdown')) - Number(on('w', 'arrowup')) }; dash.current = held.has('shift') }
    const down = (e: KeyboardEvent) => { if (e.repeat) return; if (e.key === ' ' || e.key === 'Enter') { if (!(e.target instanceof HTMLButtonElement)) { e.preventDefault(); doing.current() } return } held.add(e.key.toLowerCase()); steer() }
    const lift = (e: KeyboardEvent) => { held.delete(e.key.toLowerCase()); steer() }, drop = () => { held.clear(); steer() }
    addEventListener('keydown', down); addEventListener('keyup', lift); addEventListener('blur', drop)
    return () => { removeEventListener('keydown', down); removeEventListener('keyup', lift); removeEventListener('blur', drop) }
  }, [stick, dash])
}

export function Paper({ title, text, says, after, faces, name, children }: { title: string; text: string; says: readonly { id: string; text: string }[]; after?: string; faces: Record<string, string>; name(id: string): string; children: ReactNode }) {
  return (
    <div className="rf-end">
      <div role="dialog" aria-label={title} className="rd-paper">
        <h2>{title}</h2>
        <p>{loud(text)}</p>
        <ul>{says.map((s) => <li key={s.id}><img src={faces[s.id]} alt="" /><span><b>{name(s.id)}</b> {loud(s.text)}</span></li>)}</ul>
        {after && <p className="after">{loud(after)}</p>}
        <div>{children}</div>
      </div>
    </div>
  )
}

/** Who wears which sash: one woman each, and never her own Way. */
export function Sashes({ town, faces, name, onSash }: { town: Pick<Town, 'party' | 'sashes'>; faces: Record<string, string>; name(id: string): string; onSash(way: Way, her: HeroineId | null): void }) {
  return SASHES.map((way) => (
    <div key={way} className="tn-sash"><b>{way}</b>{town.party.map((her) => {
      const on = town.sashes[her] === way
      return <button key={her} disabled={sheetOf(her).way === way} aria-pressed={on} aria-label={`${name(her)} wears the ${way}’s sash`} onClick={() => onSash(way, on ? null : her)}><img src={faces[her]} alt="" /></button>
    })}</div>
  ))
}
