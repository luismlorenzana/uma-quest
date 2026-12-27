// docs/life.md. The calendar belongs to Life. Only the label beside the year changes at the last oath.
import { DAYS_A_YEAR, dateOf, type Calendar, type LifeState } from '@luismlorenzana/uma-life'
import type { Module } from '@luismlorenzana/uma-engine'

interface Era { seats: number[]; sworn?: number }

/** See the campaign contract in uma-platform/packages/stand-in-story/src/campaign.ts.
 * Keep the actual day. A later replay or a change of pack mustn't move New Year. */
export const clock: Module<Era> = {
  id: 'wheel',
  version: 1,
  start: () => ({ seats: [] }),
  apply: state => ({ state }),
  hear(state, event, world) {
    if (event.type !== 'story/done' || event.again || state.sworn) return state
    const number = Number(/^party\/(\d+)\/crowning\/end$/.exec(event.scene)?.[1])
    if (!Number.isInteger(number) || number < 1 || number > 40 || state.seats.includes(number)) return state
    const seats = [...state.seats, number]
    const day = world.read<LifeState>('life')?.day
    return { seats, ...(seats.length === 40 && day && { sworn: day }) }
  },
}

export type Wheel = Calendar & {
  years?: { before: string; after: string; offset?: number }
}

export function yearLabel(day: number, calendar: Wheel, sworn?: number) {
  const crowned = sworn !== undefined && sworn > 0 && day >= sworn
  const year = crowned ? 1 + Math.floor((day - sworn) / DAYS_A_YEAR) : dateOf('quest', day).year + (calendar.years?.offset ?? 0)
  const era = crowned ? calendar.years?.after : calendar.years?.before
  return era ? `${era} · ${year}` : `Year ${year}`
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
