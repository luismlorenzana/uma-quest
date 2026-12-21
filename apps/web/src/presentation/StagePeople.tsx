import type { StageEngine } from '@luismlorenzana/uma-stage'
import { useEffect, useRef, type RefObject } from 'react'

export type StagePerson = { id: number; label: string; select: () => void }

/** Draw the tap target using the stage's own camera projection. The same action is in People. */
export function StagePeople({ engine, people, enabled = true, onVisible }: {
  engine: RefObject<StageEngine | null>; people: readonly StagePerson[]; enabled?: boolean; onVisible?: (id: number) => void
}) {
  const visibleActor = useRef(onVisible)
  visibleActor.current = onVisible
  const targets = useRef(new Map<number, HTMLButtonElement>())
  useEffect(() => {
    if (!enabled) return
    let frame = 0
    const update = () => {
      for (const [id, button] of targets.current) {
        const point = engine.current?.headOf(id)
        const region = button.parentElement
        const visible = !!point && !!region && point.x >= 0 && point.y >= 0 && point.x < region.clientWidth && point.y < region.clientHeight
        button.hidden = !visible
        if (point && visible) {
          visibleActor.current?.(id)
          button.style.transform = 'translate(' + (point.x - 22) + 'px,' + Math.max(0, point.y - 6) + 'px)'
          button.style.zIndex = String(Math.floor(point.y))
        }
      }
      if (!document.hidden) frame = requestAnimationFrame(update)
    }
    const visibility = () => { cancelAnimationFrame(frame); if (!document.hidden) frame = requestAnimationFrame(update) }
    visibility()
    document.addEventListener('visibilitychange', visibility)
    return () => { cancelAnimationFrame(frame); document.removeEventListener('visibilitychange', visibility) }
  }, [enabled, engine])
  if (!enabled || !people.length) return null
  return <>
    <div style={{ position: 'absolute', inset: 0, zIndex: 1, pointerEvents: 'none' }}>
      {people.map(person => <button key={person.id} type="button" tabIndex={-1} aria-label={person.label}
        ref={el => { if (el) targets.current.set(person.id, el); else targets.current.delete(person.id) }}
        onClick={person.select} style={{ position: 'absolute', width: 44, height: 44, pointerEvents: 'auto', background: 'transparent' }} hidden />)}
    </div>
    <details style={{ position: 'absolute', zIndex: 2, right: 8, top: 48, background: '#142133', color: '#f7fafc', borderRadius: 6 }}>
      <summary style={{ minHeight: 44, padding: 10 }}>People</summary>
      {people.map(person => <button key={person.id} type="button" onClick={person.select} style={{ display: 'block', minHeight: 44, padding: '0 10px' }}>{person.label}</button>)}
    </details>
  </>
}
