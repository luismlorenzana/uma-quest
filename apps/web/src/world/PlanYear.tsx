// docs/life.md. Life's circular planner omits the year in 4.1.0. Attach only the label to its selected date.
import { useGame } from '@luismlorenzana/uma-engine/react'
import { calendarOf, dateOf, DAYS_A_SEASON, DAYS_A_YEAR, type LifeState } from '@luismlorenzana/uma-life'
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { yearLabel, type Era } from './year'

export function PlanYear({ children }: { children: ReactNode }) {
  const { path, state } = useGame()
  const frame = useRef<HTMLDivElement>(null)
  const today = state<LifeState>('life')?.day
  const [selection, select] = useState<{ hub: HTMLElement; day: number }>()
  useLayoutEffect(() => {
    if (path !== 'life/calendar' || !today) return
    const root = frame.current!
    const { seasons } = calendarOf('quest')
    const now = dateOf('quest', today)
    const update = () => {
      const hub = root.querySelector<HTMLElement>('.ul-wheel .ul-hub')
      if (!hub) return
      const season = seasons.indexOf(hub.querySelector('small')?.textContent ?? '')
      const number = Number(hub.querySelector('b')?.textContent)
      if (season < 0 || !number) return
      // The planner starts today and looks forward. Its first season can straddle New Year.
      const delta = (season - now.season) * DAYS_A_SEASON + number - now.day
      const day = today + (delta + DAYS_A_YEAR) % DAYS_A_YEAR
      select(last => last?.hub === hub && last.day === day ? last : { hub, day })
    }
    const changes = new MutationObserver(update)
    changes.observe(root, { childList: true, characterData: true, subtree: true })
    update()
    return () => {
      changes.disconnect()
      select(undefined)
    }
  }, [path, today])
  return <div ref={frame} style={{ display: 'contents' }}>
    {children}
    {selection && createPortal(<time>{yearLabel(selection.day, state<Era>('wheel'))}</time>, selection.hub)}
  </div>
}
