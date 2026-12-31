// The kingdom's stores (docs/upkeep.md; uma-platform's docs/ecosystem/place.md): what the place you run asks for, and what feeds it.
// Two stores, rations and materials, kept by Life's shared stores engine (`stores` in uma-life), with Quest's own numbers. The road
// keeps its own time, so its upkeep isn't the calendar's: the rpg module tells the kingdom what a rest ate, what a fight brought in
// and what the walls took, as events the kingdom hears in the same step. Nothing here ever ends the game.
import { refuse, type GameEvent, type HeroineId, type Module, type World } from '@luismlorenzana/uma-engine'
import { dateOf, ledger, ready, stores, type Amounts, type StoresCommand, type StoresConfig, type StoresState } from '@luismlorenzana/uma-life'
import { REALM_ORDER, SEATS } from './realm'
import type { Kingdom } from './roads'
import { kingdomOfTrip, type Trip } from './trip'
import { GATHER, UPKEEP } from './upkeep'

export { GATHER, UPKEEP } from './upkeep'

export const KINGDOM_STORES = ['rations', 'materials'] as const
export type KingdomStore = typeof KINGDOM_STORES[number]

const mineOf = (k: Kingdom): string => `mine-${k}`
const caravanOf = (k: Kingdom): string => `caravan-${k}`

/** The shared engine's config: Quest's two stores, settled at the road's own beat (a rest eats a day's rations, `stores/settle` with
 * the `rest` order) and never by the day, the seat's fields and a mine and a caravan for each kingdom. */
export const QUEST_STORES: StoresConfig = {
  stores: { rations: { start: UPKEEP.start.rations, cap: UPKEEP.cap.rations }, materials: { start: UPKEEP.start.materials, cap: UPKEEP.cap.materials } },
  orders: { steady: {}, rest: { rations: -UPKEEP.rest } },
  beat: true,
  sources: {
    fields: { daily: { rations: GATHER.fields.daily }, cap: { rations: GATHER.fields.cap } },
    ...Object.fromEntries(REALM_ORDER.map((k) => [mineOf(k), { daily: { materials: GATHER.mine.daily }, cap: { materials: SEATS } }])),
  },
  runs: Object.fromEntries(REALM_ORDER.map((k) => [caravanOf(k), { days: GATHER.caravan.days, brings: { rations: GATHER.caravan.rations, materials: GATHER.caravan.materials } }])),
}

/** A rest on the road, the campfire, the kettle or a night at the inn: the `rest` order settled once (uma-life's `stores/settle`). */
export const rest = { type: 'stores/settle', order: 'rest' } as const
/** What the rpg module tells the kingdom: something used (never below nothing), or something brought in (never above a cap). */
export type KingdomEvent = { type: 'kingdom/use'; amounts: Amounts } | { type: 'kingdom/bring'; amounts: Amounts }
export const use = (amounts: Amounts): KingdomEvent => ({ type: 'kingdom/use', amounts })
export const bring = (amounts: Amounts): KingdomEvent => ({ type: 'kingdom/bring', amounts })

/** The kingdom's state: the shared engine's, with Quest's own: the seed's steps and each castle's steward, by its road. */
export interface KingdomState extends StoresState {
  seed?: number; stewards?: Readonly<Record<string, HeroineId>>
  /** Caravans each steward has gone with since her last rest, and the days left of each one's rest. */
  served?: Readonly<Record<HeroineId, number>>; resting?: Readonly<Record<HeroineId, number>>
}
export type KingdomCommand = StoresCommand
  /** Post one of a crowned five as her castle's steward, or bring her home. */
  | { type: 'stores/steward'; castle: string; her: HeroineId | null }
  /** Send a caravan to a kingdom with a crowned castle, with one of its stewards. */
  | { type: 'stores/caravan'; kingdom: Kingdom; with: HeroineId }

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
/** The day's end for Quest's own: the fields rest in the fourth season and grow with the seed, and each mine goes as deep as it may. */
function grown(before: KingdomState, after: KingdomState, day: number, world: World | undefined): KingdomState {
  const open = { ...after.open }
  if (open.fields) {
    const winter = dateOf('quest', day).season === GATHER.fields.rest
    open.fields = winter ? before.open.fields ?? {} : { rations: Math.min(GATHER.fields.cap, (open.fields.rations ?? 0) + (after.seed ?? 0)) }
  }
  const by = crownedBy(world)
  for (const k of REALM_ORDER) {
    const castles = by[k] ?? [], id = mineOf(k)
    if (!castles.length) continue
    // A mine opens with its kingdom's first crowning: a material a day, holding as many as it has levels. It keeps what it's dug:
    // when a steward rests or comes home and it can't go as deep, it only stops growing.
    const depth = mineDepth(castles.length, stewardsIn(after, castles)), was = open[id] ? (before.open[id]?.materials ?? 0) : 0
    open[id] = { materials: Math.max(was, Math.min(depth, was + GATHER.mine.daily)) }
  }
  return { ...after, open }
}
/** The kingdom: Life's stores module with Quest's numbers, hearing what the road used and brought in, with the seat's fields, the
 * castles' mines, stewards and caravans. */
export const kingdom: Module<KingdomState, KingdomCommand> = {
  ...base,
  start: (world) => ({ ...base.start(world), open: { fields: {} } }),
  apply(state, command, world) {
    switch (command.type) {
      case 'stores/steward': {
        const castle = Object.values(crownedBy(world)).flat().find((t) => t.id === command.castle) ?? refuse('That castle isn’t crowned.')
        const { [command.castle]: _, ...others } = state.stewards ?? {}, now = state.stewards?.[command.castle]
        // You can bring her home whenever she isn't away.
        if (now && state.away.some((a) => a.who.includes(now))) return refuse('She’s away with a caravan.')
        if (command.her === null) return { state: { ...state, stewards: others } }
        if (!castle!.road.party.includes(command.her)) return refuse('Her steward is one of its own five.')
        if (Object.values(others).includes(command.her)) return refuse('She’s a steward already.')
        if ((state.resting?.[command.her] ?? 0) > 0) return refuse('She’s resting.')
        return { state: { ...state, stewards: { ...others, [command.castle]: command.her } } }
      }
      case 'stores/caravan': {
        const castles = crownedBy(world)[command.kingdom] ?? []
        if (!castles.some((t) => state.stewards?.[t.id] === command.with)) return refuse('A caravan goes with one of that kingdom’s stewards.')
        // One caravan a kingdom at a time.
        if (state.away.some((a) => a.run === caravanOf(command.kingdom))) return refuse('That kingdom’s caravan is still out.')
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
      // Only Gather and the kingdom's own deeds move things: Life's open, add, send and spend aren't for anybody to send here.
      case 'stores/open': case 'stores/add': case 'stores/send': case 'stores/spend': return refuse('That isn’t done at the Crown’s table.')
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
    return grown(opened, { ...after, ...(after.resting && { resting }) }, e.day, world)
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
