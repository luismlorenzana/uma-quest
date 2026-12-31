// The kingdom's stores (docs/upkeep.md; uma-platform's docs/ecosystem/place.md): what the place you run asks for, and what feeds it.
// Two stores, rations and materials, kept by Life's shared stores engine (`stores` in uma-life), with Quest's own numbers. The road
// keeps its own time, so its upkeep isn't the calendar's: the rpg module tells the kingdom what a rest ate, what a fight brought in
// and what the walls took, as events the kingdom hears in the same step. Nothing here ever ends the game.
import { refuse, type GameEvent, type HeroineId, type Module, type World } from '@luismlorenzana/uma-engine'
import { dateOf, ledger, ready, stores, type Amounts, type StoresCommand, type StoresConfig, type StoresState } from '@luismlorenzana/uma-life'
import { REALM_ORDER, SEATS } from './realm'
import type { Kingdom } from './roads'
import { kingdomOfTrip, type Trip } from './trip'
import { FACILITIES, GATHER, ROTA, UPKEEP, type Facility } from './upkeep'

export { FACILITIES, GATHER, ROTA, UPKEEP, type Facility } from './upkeep'

export const KINGDOM_STORES = ['rations', 'materials'] as const
export type KingdomStore = typeof KINGDOM_STORES[number]

const mineOf = (k: Kingdom): string => `mine-${k}`
const caravanOf = (k: Kingdom): string => `caravan-${k}`

/** The shared engine's config: Quest's two stores, no standing order that costs a day (the road keeps its own time), the seat's fields
 * and a mine and a caravan for each kingdom. */
export const QUEST_STORES: StoresConfig = {
  stores: { rations: { start: UPKEEP.start.rations, cap: UPKEEP.cap.rations }, materials: { start: UPKEEP.start.materials, cap: UPKEEP.cap.materials } },
  orders: { steady: {} },
  sources: {
    fields: { daily: { rations: GATHER.fields.daily }, cap: { rations: GATHER.fields.cap } },
    ...Object.fromEntries(REALM_ORDER.map((k) => [mineOf(k), { daily: { materials: GATHER.mine.daily }, cap: { materials: GATHER.mine.holds * SEATS } }])),
  },
  runs: Object.fromEntries(REALM_ORDER.map((k) => [caravanOf(k), { days: GATHER.caravan.days, brings: { rations: GATHER.caravan.rations, materials: GATHER.caravan.materials } }])),
}

/** What the rpg module tells the kingdom: something used (never below nothing), or something brought in (never above a cap). */
export type KingdomEvent = { type: 'kingdom/use'; amounts: Amounts } | { type: 'kingdom/bring'; amounts: Amounts }
export const use = (amounts: Amounts): KingdomEvent => ({ type: 'kingdom/use', amounts })
export const bring = (amounts: Amounts): KingdomEvent => ({ type: 'kingdom/bring', amounts })

/** The kingdom's state: the shared engine's, with Quest's own: the seed's steps and each castle's steward, by its road. */
export interface KingdomState extends StoresState {
  seed?: number; stewards?: Readonly<Record<string, HeroineId>>
  /** Caravans each steward has gone with since her last rest, and the days left of each one's rest. */
  served?: Readonly<Record<HeroineId, number>>; resting?: Readonly<Record<HeroineId, number>>
  /** Each crowned castle's facilities and who's posted at each, by its road (docs/upkeep.md, "Posts"). */
  posts?: Readonly<Record<string, Partial<Record<Facility, HeroineId>>>>
  /** Days each posted woman has worked since her last rest; a day off her post is a rest. */
  worked?: Readonly<Record<HeroineId, number>>
  /** The facilities that came up short at the last day's end, by castle: dark until their store's back. */
  dark?: Readonly<Record<string, readonly Facility[]>>
  /** Days in a row the garrisons have gone hungry (docs/upkeep.md, "The garrisons"). */
  hungry?: number
}
export type KingdomCommand = StoresCommand
  /** Post one of a crowned five as her castle's steward, or bring her home. */
  | { type: 'stores/steward'; castle: string; her: HeroineId | null }
  /** Send a caravan to a kingdom with a crowned castle, with one of its stewards. */
  | { type: 'stores/caravan'; kingdom: Kingdom; with: HeroineId }
  /** Post one of a crowned castle's own five at one of its facilities, or bring her home. */
  | { type: 'stores/post'; castle: string; facility: Facility; her: HeroineId | null }

const base = stores(QUEST_STORES)
const capOf = (id: string): number => QUEST_STORES.stores[id]?.cap ?? Number.POSITIVE_INFINITY
const add = (have: Readonly<Record<string, number>>, amounts: Amounts, sign = 1): Record<string, number> => {
  const next = { ...have }
  for (const [id, n] of Object.entries(amounts)) if (QUEST_STORES.stores[id] && n > 0) next[id] = sign < 0 ? Math.max(0, (next[id] ?? 0) - n) : Math.min(capOf(id), (next[id] ?? 0) + n)
  return next
}
/** The crowned castles, by kingdom, from the rpg module's trips. */
function crownedBy(world: World | undefined): Partial<Record<Kingdom, Trip[]>> {
  const trips = typeof world?.read === 'function' ? world.read<{ trips?: Readonly<Record<string, Trip>> }>('rpg')?.trips : undefined
  const by: Partial<Record<Kingdom, Trip[]>> = {}
  for (const t of Object.values(trips ?? {})) if (t.beat === 'crowned') (by[kingdomOfTrip(t)] ??= []).push(t)
  return by
}
/** How deep a kingdom's mine goes: a level a crowned castle, held at each stop until there's a steward for it. */
export function mineDepth(crowned: number, stewards: number): number {
  const stop = GATHER.mine.stops.find((at, i) => stewards <= i && crowned > at)
  return stop === undefined ? crowned : stop
}
const stewardsIn = (state: KingdomState, castles: readonly Trip[]): number => castles.filter((t) => state.stewards?.[t.id]).length
/** The crowned castles, in the order they set out. */
function crownedList(world: World | undefined): Trip[] { return Object.values(crownedBy(world)).flat().sort((a, b) => orderOf(world, a.id) - orderOf(world, b.id)) }
function orderOf(world: World | undefined, id: string): number {
  const trips = typeof world?.read === 'function' ? world.read<{ trips?: Readonly<Record<string, Trip>> }>('rpg')?.trips : undefined
  return Object.keys(trips ?? {}).indexOf(id)
}
/** The garrisons' meal at the day's end: a ration for every so many crowned castles, rounded up. */
export const garrisonMeal = (crowned: number): number => Math.ceil(crowned / ROTA.garrison)
/** The realm's farms: a ration a day more in the seat's fields for every so many crowned castles, rounded up. */
export const realmFarms = (crowned: number): number => Math.ceil(crowned / GATHER.realm)
/** How much the seat's fields hold: their own week, and a week of the realm's farms more. */
export const fieldsCap = (crowned: number): number => GATHER.fields.cap + GATHER.week * realmFarms(crowned)
/** The day's end for Quest's own: the seat's fields rest in the fourth season and grow with the seed, the realm's farms grow in every
 * season, and each mine goes as deep as it may. */
function grown(before: KingdomState, after: KingdomState, day: number, world: World | undefined): KingdomState {
  const open = { ...after.open }, by = crownedBy(world), crowned = Object.values(by).flat().length
  if (open.fields) {
    const winter = dateOf('quest', day).season === GATHER.fields.rest
    const grow = (winter ? 0 : GATHER.fields.daily + (after.seed ?? 0)) + realmFarms(crowned)
    open.fields = grow ? { rations: Math.min(fieldsCap(crowned), (before.open.fields?.rations ?? 0) + grow) } : before.open.fields ?? {}
  }
  for (const k of REALM_ORDER) {
    const castles = by[k] ?? [], id = mineOf(k)
    if (!castles.length) continue
    // A mine opens with its kingdom's first crowning: a material a day, holding two for each level it has.
    const depth = mineDepth(castles.length, stewardsIn(after, castles)), was = open[id] ? (before.open[id]?.materials ?? 0) : 0
    open[id] = { materials: Math.min(GATHER.mine.holds * depth, was + GATHER.mine.daily) }
  }
  return { ...after, open }
}
/** Who's posted where: the castle and facility of each posted woman. */
function postsOf(state: KingdomState): Map<HeroineId, { castle: string; facility: Facility }> {
  const at = new Map<HeroineId, { castle: string; facility: Facility }>()
  for (const [castle, here] of Object.entries(state.posts ?? {})) for (const f of FACILITIES) { const her = here[f]; if (her) at.set(her, { castle, facility: f }) }
  return at
}
/** The day's end at the seat (docs/upkeep.md, "The garrisons" and "Posts"): the garrisons eat, then each posted facility, castle by castle
 * in the order they set out, draws its store for the day she worked it, or goes dark; a woman who's worked her three days rests the
 * next, and a day off her post is a rest. Takes what there is, never below nothing. */
function kept(state: KingdomState, world: World | undefined): KingdomState {
  const castles = crownedList(world), have: Record<string, number> = { ...state.have }
  const meal = garrisonMeal(castles.length), fed = (have.rations ?? 0) >= meal
  if (meal) have.rations = Math.max(0, (have.rations ?? 0) - meal)
  const worked: Record<HeroineId, number> = {}, dark: Record<string, Facility[]> = {}
  for (const t of castles) for (const f of FACILITIES) {
    const her = state.posts?.[t.id]?.[f]
    if (!her) continue
    const days = state.worked?.[her] ?? 0, store = ROTA.draws[f]
    if (days >= ROTA.on) worked[her] = 0
    else if ((have[store] ?? 0) >= ROTA.draw) { have[store] = (have[store] ?? 0) - ROTA.draw; worked[her] = days + 1 }
    else { worked[her] = days; (dark[t.id] ??= []).push(f) }
  }
  const changed = { ...state.last?.changed }
  for (const id of KINGDOM_STORES) { const d = (have[id] ?? 0) - (state.have[id] ?? 0); if (d) changed[id] = (changed[id] ?? 0) + d }
  const { hungry: _h, worked: _w, dark: _d, ...rest } = state
  return {
    ...rest, have,
    ...(meal && !fed && { hungry: (state.hungry ?? 0) + 1 }),
    ...(Object.keys(worked).length && { worked }), ...(Object.keys(dark).length && { dark }),
    ...(state.last && { last: { ...state.last, changed } }),
  }
}
/** A post as the table shows it: on duty, resting her day, or dark for want of its store. */
export type PostStatus = 'on' | 'resting' | 'dark'
export function postStatus(state: KingdomState | undefined, castle: string, facility: Facility): { her: HeroineId; status: PostStatus; day: number } | undefined {
  const her = state?.posts?.[castle]?.[facility]
  if (!her) return undefined
  const day = state?.worked?.[her] ?? 0
  if (day >= ROTA.on) return { her, status: 'resting', day }
  const short = (state?.have[ROTA.draws[facility]] ?? 0) < ROTA.draw
  return { her, status: state?.dark?.[castle]?.includes(facility) && short ? 'dark' : 'on', day }
}
/** The facilities a castle's posts keep: posted, and not dark. A woman's day of rest keeps her post (rotation, never punishment). */
export const keptFacilities = (state: KingdomState | undefined, castle: string): Facility[] =>
  FACILITIES.filter((f) => { const p = postStatus(state, castle, f); return !!p && p.status !== 'dark' })
/** What the next day's end will take: the garrisons' meal, and each store the posts working tomorrow draw. */
export function dailyUpkeep(state: KingdomState | undefined, crowned: number): { garrisons: number; rations: number; materials: number } {
  const draws = { rations: 0, materials: 0 }
  for (const here of Object.values(state?.posts ?? {})) for (const f of FACILITIES) {
    const her = here[f]
    if (her && (state?.worked?.[her] ?? 0) < ROTA.on) draws[ROTA.draws[f]] += ROTA.draw
  }
  return { garrisons: garrisonMeal(crowned), ...draws }
}
/** The kingdom: Life's stores module with Quest's numbers, hearing what the road used and brought in, with the seat's fields, the
 * castles' mines, stewards and caravans, the castles' posts and the garrisons. */
export const kingdom: Module<KingdomState, KingdomCommand> = {
  ...base,
  start: (world) => ({ ...base.start(world), open: { fields: {} } }),
  apply(state, command, world) {
    switch (command.type) {
      case 'stores/steward': {
        const castle = Object.values(crownedBy(world)).flat().find((t) => t.id === command.castle) ?? refuse('That castle isn’t crowned.')
        const { [command.castle]: _, ...others } = state.stewards ?? {}
        if (command.her === null) return { state: { ...state, stewards: others } }
        if (!castle!.road.party.includes(command.her)) return refuse('Her steward is one of its own five.')
        if (Object.values(others).includes(command.her)) return refuse('She’s a steward already.')
        if ((state.resting?.[command.her] ?? 0) > 0) return refuse('She’s resting.')
        if (postsOf(state).has(command.her)) return refuse('She holds another post.')
        return { state: { ...state, stewards: { ...others, [command.castle]: command.her } } }
      }
      case 'stores/post': {
        const castle = crownedList(world).find((t) => t.id === command.castle) ?? refuse('That castle isn’t crowned.')
        if (!FACILITIES.includes(command.facility)) return refuse('That isn’t one of its posts.')
        const { [command.facility]: _, ...others } = state.posts?.[command.castle] ?? {}
        const posts = (here: Partial<Record<Facility, HeroineId>>) => {
          const { [command.castle]: _c, ...rest } = state.posts ?? {}
          return Object.keys(here).length ? { ...rest, [command.castle]: here } : rest
        }
        if (command.her === null) return { state: { ...state, posts: posts(others) } }
        const at = postsOf(state).get(command.her)
        if (at?.castle === command.castle && at.facility === command.facility) return { state }
        if (!castle!.road.party.includes(command.her)) return refuse('Her post is at her own five’s castle.')
        if (at || Object.values(state.stewards ?? {}).includes(command.her)) return refuse('She holds another post.')
        if ((state.resting?.[command.her] ?? 0) > 0) return refuse('She’s resting.')
        return { state: { ...state, posts: posts({ ...others, [command.facility]: command.her }) } }
      }
      case 'stores/caravan': {
        const castles = crownedBy(world)[command.kingdom] ?? []
        if (!castles.some((t) => state.stewards?.[t.id] === command.with)) return refuse('A caravan goes with one of that kingdom’s stewards.')
        const sent = base.apply(state, { type: 'stores/send', run: caravanOf(command.kingdom), who: [command.with] }, world) as { state: KingdomState }
        return { state: { ...sent.state, served: { ...state.served, [command.with]: (state.served?.[command.with] ?? 0) + 1 } } }
      }
      case 'stores/gather': {
        const harvest = (state.open.fields?.rations ?? 0) > 0, { back } = ready(state, QUEST_STORES)
        const { state: gathered } = base.apply(state, command, world) as { state: KingdomState }
        // A steward home from her third caravan wants a rest: she comes home, and another of her five can take her place.
        const tired = back.flatMap((a) => a.who).filter((her) => (state.served?.[her] ?? 0) >= GATHER.steward.caravans)
        const stewards = Object.fromEntries(Object.entries(gathered.stewards ?? {}).filter(([, her]) => !tired.includes(her)))
        return {
          state: {
            ...gathered, ...(harvest && { seed: Math.min(GATHER.fields.seed, (state.seed ?? 0) + 1) }),
            ...(tired.length && { stewards, served: { ...state.served, ...Object.fromEntries(tired.map((her) => [her, 0])) }, resting: { ...state.resting, ...Object.fromEntries(tired.map((her) => [her, GATHER.steward.rest])) } }),
          },
        }
      }
      default: return base.apply(state, command, world) as { state: KingdomState }
    }
  },
  hear(state, event: GameEvent, world) {
    const e = event as unknown as KingdomEvent | { type: 'life/day'; day: number }
    if (e.type === 'kingdom/use' || e.type === 'kingdom/bring') return { ...state, have: add(state.have, e.amounts, e.type === 'kingdom/use' ? -1 : 1) }
    // A save from before the fields had them opens them.
    const opened: KingdomState = state.open.fields ? state : { ...state, open: { ...state.open, fields: {} } }
    const after = (base.hear ? base.hear(opened, event, world) : opened) as KingdomState
    if (e.type !== 'life/day') return after
    // A day's rest for each steward resting.
    const resting = Object.fromEntries(Object.entries(after.resting ?? {}).map(([her, n]) => [her, n - 1] as const).filter(([, n]) => n > 0))
    return grown(opened, kept({ ...after, ...(after.resting && { resting }) }, world), e.day, world)
  },
}

/** What the kingdom has of a store, from its state (or a new game's, where there's none yet). */
export const haveOf = (state: StoresState | undefined, store: KingdomStore): number => state?.have[store] ?? UPKEEP.start[store]
/** Days on the road the rations last: a day's rations a rest. */
export const daysLeft = (state: StoresState | undefined): number => Math.floor(haveOf(state, 'rations') / UPKEEP.rest)
/** The siege's ledger: what the walls need, what's there, and how many stores are short. */
export function wallsLedger(state: StoresState | undefined) {
  const book = ledger(state ?? { have: { ...UPKEEP.start }, order: 'steady', short: {}, open: {}, away: [] }, UPKEEP.walls)
  return { ...book, short: book.rows.filter((r) => !r.ok).length }
}
export const isWorn = (wear: number | undefined): boolean => (wear ?? 0) >= UPKEEP.wornAt
