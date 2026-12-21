import type { Dialogue } from './dialogue'

export const VOW_MAX = 100
const VOW_DEPARTURE = 25
const DAYS_PER_WEEK = 6
const SEASONS = ['Greenwake', 'Highsun', 'Goldfall', 'Deepfrost'] as const

export type DatePage = Extract<Dialogue, { text: string }>
export type Venue = { name: string } & ({ kind: 'hub' } | { kind: 'inn'; district: string; after?: string })
export type DateRoute = {
  seat: string
  name?: string
  venues: readonly string[]
  requires: readonly string[]
  consent: { choice: string; option: string } | { contact: string }
  visit: readonly DatePage[]
  invitation: DatePage
  night: readonly DatePage[]
  farewell?: readonly DatePage[]
  perks: readonly [string, string, string, string]
}
export type CrownwheelInput = { venues: Readonly<Record<string, Venue>>; dates: Readonly<Record<string, DateRoute>> }
type DateInstance = { instance: number; origin: { district: string; place: string } }
export type Booking = { date: string; venue: string; day: number; phase: 'booked' | 'visit' | 'invitation' | 'night' | 'farewell'; cursor: number } & Partial<DateInstance>
export type DateOutcome = { date: string; venue: string; day: number; result: 'declined' | 'completed'; attended?: boolean } & Partial<DateInstance>
export type Crownwheel = { day: number; bell: 'Dawnbell' | 'Highbell' | 'Starbell'; booking: Booking | null; history: DateOutcome[] }
export type Bond = { rank: number; vow: number }
export type Bonds = Record<string, Bond>

export type SocialCommand =
  | { kind: 'next-rest' | 'next-day' }
  | { kind: 'book-date' | 'start-date'; date: string; venue: string; from?: string }
  | { kind: 'attend-date' | 'date-next' | 'stay-the-night' | 'decline-date' }

type SocialContext = {
  wheel: Crownwheel
  bonds: Bonds
  district: string
  seatActors: Readonly<Record<string, { actor: string }>>
  choices: Readonly<Record<string, string>>
  done: readonly string[]
  contactCourtships?: ReadonlySet<string>
  districts?: readonly string[]
  location?: { place: string; places: readonly string[] }
  busy?: string
  restDaysOnly?: boolean
  dailyDates?: ReadonlyMap<string, { agreed: boolean; earlierAgreementFor?: string }>
  revision?: number
}

export function crownDate(day: number) {
  const ordinal = (day - 1) % 120
  return { season: SEASONS[Math.floor(ordinal / 30)]!, day: ordinal % 30 + 1,
    week: Math.floor((day - 1) / DAYS_PER_WEEK) + 1, rest: day % DAYS_PER_WEEK === 0 }
}

export function dateAvailable(input: CrownwheelInput, ctx: SocialContext, date: string, venue: string) {
  if (ctx.restDaysOnly) return !dateLockedReason(input, ctx, date, venue)
  const route = Object.hasOwn(input.dates, date) && input.dates[date]
  const place = Object.hasOwn(input.venues, venue) && input.venues[venue]
  const { wheel } = ctx
  return !!(route && place && route.venues.includes(venue) && !wheel.booking && crownDate(wheel.day).rest
    && !wheel.history.some(event => event.day === wheel.day)
    && route.requires.every(id => ctx.done.includes(id))
    && ('contact' in route.consent ? ctx.contactCourtships?.has(route.consent.contact)
      : ctx.choices[route.consent.choice] === route.consent.option)
    && (place.kind === 'hub' || (place.district === ctx.district && (!place.after || ctx.done.includes(place.after)))))
}

export function dateLockedReason(input: CrownwheelInput, ctx: SocialContext, date: string, venue: string): string | undefined {
  const route = Object.hasOwn(input.dates, date) ? input.dates[date] : undefined
  const place = Object.hasOwn(input.venues, venue) ? input.venues[venue] : undefined
  if (!route || !place || !route.venues.includes(venue)) return 'Venue unavailable'
  if (ctx.busy) return ctx.busy
  if (ctx.wheel.booking) return 'Resume the open date'
  const daily = ctx.dailyDates?.get(date)
  if (ctx.restDaysOnly) {
    if (!daily && !crownDate(ctx.wheel.day).rest) return 'Available on rest days'
    if (ctx.wheel.history.some(outcome => outcome.day === ctx.wheel.day && outcome.attended !== false)) {
      return daily ? 'This day is booked' : 'This rest day is booked'
    }
    if (daily && !daily.agreed) return 'Courtship agreement required'
  }
  if (place.kind === 'inn') {
    if (!ctx.districts?.includes(place.district) || (place.after && !ctx.done.includes(place.after))) return 'Inn locked'
    if (ctx.restDaysOnly && place.district !== ctx.district) return 'Meet at this inn'
  }
  if (route.requires.some(id => id !== daily?.earlierAgreementFor && !ctx.done.includes(id))) return 'Complete the required chapters'
  if (!daily?.earlierAgreementFor && ('contact' in route.consent ? !ctx.contactCourtships?.has(route.consent.contact)
    : ctx.choices[route.consent.choice] !== route.consent.option)) return 'Courtship agreement required'
  return undefined
}

export function advancingDate(wheel: Crownwheel): boolean {
  return !!wheel.booking && wheel.booking.phase !== 'booked'
}

export function applySocial(input: CrownwheelInput, ctx: SocialContext, command: SocialCommand) {
  const { wheel, bonds } = ctx
  const booking = wheel.booking
  const settle = (result: DateOutcome['result'], route: DateRoute, attended = true) => {
    const { date, venue, day, instance, origin } = booking!
    const event: DateOutcome = { date, venue, day, result,
      ...(instance !== undefined && { instance, origin }), ...(!attended && { attended: false }) }
    const actor = ctx.seatActors[route.seat]!.actor
    return {
      wheel: { ...wheel, booking: null, history: [...wheel.history, event],
        ...(booking!.instance !== undefined && attended && { day: wheel.day + 1, bell: 'Dawnbell' as const }) },
      bonds: result === 'completed'
        ? { ...bonds, [actor]: { rank: Math.min(4, (bonds[actor]?.rank ?? 0) + 1), vow: VOW_MAX } } : bonds,
    }
  }
  if (command.kind === 'start-date' || command.kind === 'book-date') {
    const startsNow = command.kind === 'start-date'
    const available = startsNow ? !dateLockedReason(input, ctx, command.date, command.venue)
      : dateAvailable(input, ctx, command.date, command.venue)
    if (!available) return null
    let pin: DateInstance | undefined
    if (startsNow || ctx.restDaysOnly) {
      if (!ctx.location || ctx.revision === undefined) return null
      const place = command.from ?? ctx.location.place
      if (!ctx.location.places.includes(place)) return null
      pin = { instance: ctx.revision + 1, origin: { district: ctx.district, place } }
    }
    return { wheel: { ...wheel, booking: { date: command.date, venue: command.venue, day: wheel.day,
      phase: startsNow ? 'visit' as const : 'booked' as const, cursor: 0, ...pin } }, bonds }
  }
  if (command.kind === 'next-rest' && !booking && (!ctx.restDaysOnly || !ctx.busy)) {
    return { wheel: { ...wheel, day: wheel.day + DAYS_PER_WEEK - wheel.day % DAYS_PER_WEEK, bell: 'Dawnbell' as const }, bonds }
  }
  if (command.kind === 'next-day' && ctx.dailyDates?.size && !booking && !ctx.busy) {
    return { wheel: { ...wheel, day: wheel.day + 1, bell: 'Dawnbell' as const }, bonds }
  }
  if (!booking) return null
  const route = input.dates[booking.date]!
  const phase = (next: Booking['phase'], bell: Crownwheel['bell'] = wheel.bell) =>
    ({ wheel: { ...wheel, bell: booking.instance === undefined ? bell : wheel.bell, booking: { ...booking, phase: next, cursor: 0 } }, bonds })

  if (command.kind === 'attend-date' && booking.phase === 'booked') {
    const venue = input.venues[booking.venue]!
    if (venue.kind === 'inn' && venue.district !== ctx.district) return null
    return phase('visit', 'Highbell')
  }
  if (command.kind === 'decline-date' && booking.phase === 'booked') return settle('declined', route, false)
  if (command.kind === 'decline-date' && booking.phase === 'invitation') {
    return route.farewell?.length ? phase('farewell') : settle('declined', route)
  }
  if (command.kind === 'stay-the-night' && booking.phase === 'invitation') return phase('night', 'Starbell')
  if (command.kind !== 'date-next' || booking.phase === 'booked' || booking.phase === 'invitation') return null
  const pages = booking.phase === 'visit' ? route.visit : booking.phase === 'night' ? route.night : route.farewell ?? []
  const cursor = booking.cursor + 1
  if (cursor < pages.length) return { wheel: { ...wheel, booking: { ...booking, cursor } }, bonds }
  return booking.phase === 'visit' ? phase('invitation', 'Starbell') : settle(booking.phase === 'farewell' ? 'declined' : 'completed', route)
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
