// The kingdom's stores (docs/upkeep.md; uma-platform's docs/ecosystem/place.md): what the place you run asks for, and what feeds it.
// Two stores, rations and materials, kept by Life's shared stores engine (`stores` in uma-life), with Quest's own numbers. The road
// keeps its own time, so its upkeep isn't the calendar's: the rpg module tells the kingdom what a rest ate, what a fight brought in
// and what the walls took, as events the kingdom hears in the same step. Nothing here ever ends the game.
import type { GameEvent, Module } from '@luismlorenzana/uma-engine'
import { ledger, stores, type Amounts, type StoresCommand, type StoresConfig, type StoresState } from '@luismlorenzana/uma-life'

export const KINGDOM_STORES = ['rations', 'materials'] as const
export type KingdomStore = typeof KINGDOM_STORES[number]
/** Every number, in one place. */
export const UPKEEP = {
  /** What a new game starts with, and the most each store holds. */
  start: { rations: 6, materials: 4 }, cap: { rations: 40, materials: 40 },
  /** A rest on the road (the campfire, the kettle, a night at the inn): the five eat a day's rations. */
  rest: 1,
  /** Hungry: each rest in a row with nothing to eat takes a tenth of everybody's health at the start of each fight, two at most. */
  hungry: 0.1, hungriest: 2,
  /** Supper for two at a rest: a day's rations more, and each starts the next fight with this much more Focus. */
  supper: { rations: 1, focus: 1 },
  /** Wear: a fight a step, worn from this many; worn gear hits a twentieth softer and lets a twentieth more through. */
  wornAt: 6, worn: 0.05,
  /** Mending at a smith: what it takes. */
  mend: 3,
  /** What a won fight brings in, the first time, by its weight; and what the road's chest has. */
  salvage: { fight: 0, hard: 1, boss: 2 }, chest: { materials: 1, rations: 2 },
  /** What a town's shop asks, gold each. */
  price: { rations: 4, materials: 6 },
  /** What the walls need when a siege begins, and how much less each post holds for each store that's short. */
  walls: { rations: 4, materials: 4 }, short: 2,
} as const

/** The shared engine's config: Quest's two stores, and no standing order that costs a day (the road keeps its own time). */
export const QUEST_STORES: StoresConfig = {
  stores: { rations: { start: UPKEEP.start.rations, cap: UPKEEP.cap.rations }, materials: { start: UPKEEP.start.materials, cap: UPKEEP.cap.materials } },
  orders: { steady: {} },
}

/** What the rpg module tells the kingdom: something used (never below nothing), or something brought in (never above a cap). */
export type KingdomEvent = { type: 'kingdom/use'; amounts: Amounts } | { type: 'kingdom/bring'; amounts: Amounts }
export const use = (amounts: Amounts): KingdomEvent => ({ type: 'kingdom/use', amounts })
export const bring = (amounts: Amounts): KingdomEvent => ({ type: 'kingdom/bring', amounts })

const base = stores(QUEST_STORES)
const capOf = (id: string): number => QUEST_STORES.stores[id]?.cap ?? Number.POSITIVE_INFINITY
/** The kingdom: Life's stores module with Quest's numbers, hearing what the road used and brought in. */
export const kingdom: Module<StoresState, StoresCommand> = {
  ...base,
  hear(state, event: GameEvent, world) {
    const e = event as unknown as KingdomEvent
    if (e.type === 'kingdom/use' || e.type === 'kingdom/bring') {
      const have = { ...state.have }
      for (const [id, n] of Object.entries(e.amounts)) {
        if (!QUEST_STORES.stores[id] || !(n > 0)) continue
        have[id] = e.type === 'kingdom/use' ? Math.max(0, (have[id] ?? 0) - n) : Math.min(capOf(id), (have[id] ?? 0) + n)
      }
      return { ...state, have }
    }
    return base.hear ? base.hear(state, event, world) : state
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
