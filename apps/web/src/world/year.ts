// docs/life.md. The pack names the years. The save tracks when the second count can start.
import { calendarOf, calendarYearLabel, type LifeState } from '@luismlorenzana/uma-life'
import type { Module } from '@luismlorenzana/uma-engine'

export interface Era { seats: number[]; sealed?: boolean; changedOn?: number }

/** See the campaign contract in uma-platform/packages/stand-in-story/src/campaign.ts.
 * Keep the actual day. A later replay or a change of pack mustn't move New Year. */
export const clock: Module<Era> = {
  id: 'wheel',
  version: 2,
  upgrade: old => ({ seats: (old as Pick<Era, 'seats'>).seats }),
  start: () => ({ seats: [] }),
  apply: state => ({ state }),
  hear(state, event, world) {
    if (event.type !== 'story/done' || event.again || state.changedOn) return state
    let next: Era
    if (event.scene === 'story/finale/end') {
      if (state.sealed) return state
      next = { ...state, sealed: true }
    } else {
      const seat = Number(/^party\/(\d+)\/crowning\/end$/.exec(event.scene)?.[1])
      if (!Number.isInteger(seat) || seat < 1 || seat > 40 || state.seats.includes(seat)) return state
      next = { ...state, seats: [...state.seats, seat] }
    }
    if (!next.sealed || next.seats.length !== 40) return next
    const day = world.read<LifeState>('life')?.day
    return day ? { ...next, changedOn: day } : next
  },
}

export function yearLabel(day: number, era?: Era) {
  const counts = calendarOf('quest').years
  return calendarYearLabel('quest', day, counts?.afterWhen ? era?.changedOn : undefined)
}

// The training board uses the day's number so a return to the map can't change the draw.
export function marksOn(day: number) {
  const left = [1, 2, 3, 4, 5]
  let seed = day
  return Array.from({ length: 5 }, () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return left.splice(seed % left.length, 1)[0]!
  })
}
