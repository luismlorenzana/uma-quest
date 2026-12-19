import { courtshipAccepted, type ContactState } from './contacts'
import type { Dialogue } from './dialogue'

export const VOW_MAX = 100
const VOW_DEPARTURE = 25
const DAYS_PER_WEEK = 6
const SEASONS = ['Greenwake', 'Highsun', 'Goldfall', 'Deepfrost'] as const

export type DatePage = Extract<Dialogue, { text: string }>
export type Venue = { name: string } & ({ kind: 'hub' } | { kind: 'inn'; district: string; after?: string })
export type DateRoute = {
  seat: string
  venues: readonly string[]
  requires: readonly string[]
  consent: { choice: string; option: string } | { contact: string }
  visit: readonly DatePage[]
  invitation: DatePage
  night: readonly DatePage[]
  perks: readonly [string, string, string, string]
}
export type CrownwheelInput = { venues: Readonly<Record<string, Venue>>; dates: Readonly<Record<string, DateRoute>> }
export type Booking = { date: string; venue: string; day: number; phase: 'booked' | 'visit' | 'invitation' | 'night'; cursor: number }
export type DateOutcome = { date: string; venue: string; day: number; result: 'declined' | 'completed' }
export type Crownwheel = { day: number; bell: 'Dawnbell' | 'Highbell' | 'Starbell'; booking: Booking | null; history: DateOutcome[] }
export type Bond = { rank: number; vow: number }
export type Bonds = Record<string, Bond>

export type SocialCommand =
  | { kind: 'next-rest' }
  | { kind: 'book-date'; date: string; venue: string }
  | { kind: 'attend-date' | 'date-next' | 'stay-the-night' | 'decline-date' }

type SocialContext = {
  wheel: Crownwheel
  bonds: Bonds
  district: string
  seatActors: Readonly<Record<string, { actor: string }>>
  choices: Readonly<Record<string, string>>
  done: readonly string[]
  contacts?: ContactState
}

export function crownDate(day: number) {
  const ordinal = (day - 1) % 120
  return { season: SEASONS[Math.floor(ordinal / 30)]!, day: ordinal % 30 + 1,
    week: Math.floor((day - 1) / DAYS_PER_WEEK) + 1, rest: day % DAYS_PER_WEEK === 0 }
}

export function dateAvailable(input: CrownwheelInput, ctx: SocialContext, date: string, venue: string) {
  const route = Object.hasOwn(input.dates, date) && input.dates[date]
  const place = Object.hasOwn(input.venues, venue) && input.venues[venue]
  const { wheel } = ctx
  return !!(route && place && route.venues.includes(venue) && !wheel.booking && crownDate(wheel.day).rest
    && !wheel.history.some(event => event.day === wheel.day)
    && route.requires.every(id => ctx.done.includes(id))
    && ('contact' in route.consent ? courtshipAccepted(ctx.contacts, route.consent.contact)
      : ctx.choices[route.consent.choice] === route.consent.option)
    && (place.kind === 'hub' || (place.district === ctx.district && (!place.after || ctx.done.includes(place.after)))))
}

export function advancingDate(wheel: Crownwheel): boolean {
  return !!wheel.booking && wheel.booking.phase !== 'booked'
}

export function applySocial(input: CrownwheelInput, ctx: SocialContext, command: SocialCommand) {
  const { wheel, bonds } = ctx
  const booking = wheel.booking
  const settle = (result: DateOutcome['result'], route: DateRoute) => {
    const event: DateOutcome = { date: booking!.date, venue: booking!.venue, day: booking!.day, result }
    const actor = ctx.seatActors[route.seat]!.actor
    return {
      wheel: { ...wheel, booking: null, history: [...wheel.history, event] },
      bonds: result === 'completed'
        ? { ...bonds, [actor]: { rank: Math.min(4, (bonds[actor]?.rank ?? 0) + 1), vow: VOW_MAX } } : bonds,
    }
  }
  if (command.kind === 'next-rest' && !booking) {
    return { wheel: { ...wheel, day: wheel.day + DAYS_PER_WEEK - wheel.day % DAYS_PER_WEEK, bell: 'Dawnbell' as const }, bonds }
  }
  if (command.kind === 'book-date' && dateAvailable(input, ctx, command.date, command.venue)) {
    return { wheel: { ...wheel, booking: { date: command.date, venue: command.venue, day: wheel.day, phase: 'booked' as const, cursor: 0 } }, bonds }
  }
  if (!booking) return null
  const route = input.dates[booking.date]!
  const phase = (next: Booking['phase'], bell: Crownwheel['bell'] = wheel.bell) =>
    ({ wheel: { ...wheel, bell, booking: { ...booking, phase: next, cursor: 0 } }, bonds })

  if (command.kind === 'attend-date' && booking.phase === 'booked') {
    const venue = input.venues[booking.venue]!
    if (venue.kind === 'inn' && venue.district !== ctx.district) return null
    return phase('visit', 'Highbell')
  }
  if (command.kind === 'decline-date' && (booking.phase === 'booked' || booking.phase === 'invitation')) return settle('declined', route)
  if (command.kind === 'stay-the-night' && booking.phase === 'invitation') return phase('night', 'Starbell')
  if (command.kind !== 'date-next' || (booking.phase !== 'visit' && booking.phase !== 'night')) return null
  const pages = booking.phase === 'visit' ? route.visit : route.night
  const cursor = booking.cursor + 1
  if (cursor < pages.length) return { wheel: { ...wheel, booking: { ...booking, cursor } }, bonds }
  return booking.phase === 'visit' ? phase('invitation', 'Starbell') : settle('completed', route)
}

export function vowPerks(bond?: Bond) {
  return bond ? Math.min(bond.rank, Math.floor(bond.vow / VOW_DEPARTURE)) : 0
}

export function spendVow(bonds: Bonds, deployed: readonly { id: string }[]): Bonds {
  const next = { ...bonds }
  for (const { id } of deployed) {
    const bond = bonds[id]
    if (bond?.vow) next[id] = { ...bond, vow: Math.max(0, bond.vow - VOW_DEPARTURE) }
  }
  return next
}
