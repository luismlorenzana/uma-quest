// The dungeon (docs/road.md, "The dungeon"; docs/rpg/definition.md, "Dungeons"): a brewery under the bridge, three floors and one
// trick. The first floor teaches the water, the second's standing in it, and the brewer's eel uses it on the third. How everybody
// is carries over from fight to fight, so there's a Patch up, and the kettle is a free rest before the boss. Pure: a command the
// rules won't take returns the same thing.
import type { HeroineId } from './contracts'
import { TRICK_TAGS, type Opening } from './encounters'
import { ROADS, type Trick } from './roads'
import { sheetOf } from './kinds'
import { statsOf } from './numbers'
import { SKILLS } from './skills'
import { townStep, type Town, type TownCommand } from './town'
import type { QuestOrder, Vitals } from './types'

export const CELLAR_FIGHTS = ['shift', 'nap', 'wade', 'eel'] as const
export type CellarFight = typeof CELLAR_FIGHTS[number]
export type Floor = 1 | 2 | 3
/** Who's on which floor, and who stands in the way on: nobody gets past them until they're settled. The nappers are on a chest
 * off to one side, and can be left alone. */
export const FLOORS: Readonly<Record<Floor, { fights: readonly CellarFight[]; inTheWay: CellarFight | null }>> = {
  1: { fights: ['shift', 'nap'], inTheWay: 'shift' },
  2: { fights: ['wade'], inTheWay: 'wade' },
  3: { fights: ['eel'], inTheWay: 'eel' },
}
export const CELLAR_GOLD = 30

export interface Cellar {
  floor: Floor
  vitals: Record<HeroineId, Vitals>
  /** The tap's on, and the gutter's full of beer. */
  tap: boolean
  /** The plug on the second floor: nobody's looked, somebody pulled it, or you all agreed to leave it. It drains the floors below. */
  plug: 'in' | 'pulled' | 'left'
  chest: boolean
  won: CellarFight[]
  losses: Partial<Record<CellarFight, number>>
  /** They've sat at the kettle since the last fight on this floor: one rest a visit (docs/upkeep.md, "A rest"). */
  rested: boolean
  /** They've sat at the kettle at all: it's the last fire below, where Camp takes them (docs/road.md, "Losing on the road"). */
  kettle?: true
}
/** The cellar, and everything you brought down from the town. */
export interface Below { town: Town; cellar: Cellar }
export type CellarCommand =
  | { do: 'turn-tap' } | { do: 'pull-plug' } | { do: 'leave-plug' } | { do: 'open-chest' } | { do: 'patch-up' } | { do: 'sit-down' }
  | { do: 'go'; floor: Floor }
  | { do: 'won'; fight: CellarFight; vitals: Record<HeroineId, Vitals> } | { do: 'lost'; fight: CellarFight }
  | Extract<TownCommand, { do: 'sash' }>

/** Everybody's well: her full health and SP at the Crown's level, which is everybody's, as every fight builds her
 * (docs/road.md, "The dungeon"). `level` is the rpg module's; a test that leaves it out is at level 1. */
const fresh = (t: Pick<Town, 'sheets'>, id: HeroineId, level = 1): Vitals => { const { hp, sp } = statsOf(sheetOf(id, t.sheets), level); return { hp, sp } }
const allFresh = (t: Pick<Town, 'party' | 'sheets'>, level = 1): Cellar['vitals'] => Object.fromEntries(t.party.map((id) => [id, fresh(t, id, level)]))
export const startCellar = (town: Town, level = 1): Below => ({ town, cellar: { floor: 1, vitals: allFresh(town, level), tap: false, plug: 'in', chest: false, won: [], losses: {}, rested: false } })
/** Back down the ladder after a night at the inn: everybody's well, and whoever's settled stays settled. */
export const downAgain = (b: Below, town: Town, level = 1): Below => ({ town, cellar: { ...b.cellar, floor: 1, vitals: allFresh(town, level), rested: false } })
/** How full her bar is, 0 to 1. */
export const healthOf = (b: Below, id: HeroineId, level = 1): number => Math.min(1, b.cellar.vitals[id]!.hp / fresh(b.town, id, level).hp)
/** Whether you're all standing in it on this floor, or could be. */
export const flooded = (c: Pick<Cellar, 'floor' | 'tap' | 'plug'>): boolean => (c.floor === 1 ? c.tap : c.plug !== 'pulled')
/** Whether the way on from this floor is clear. */
export const wayOn = (c: Pick<Cellar, 'floor' | 'won'>): boolean => { const by = FLOORS[c.floor].inTheWay; return !by || c.won.includes(by) }

/** What Patch up would do now: the Healer's SP first, then what's in the bag. Null when there's nothing to do, or to do it with. */
export function patchUp(b: Below, level = 1): { below: Below; mends: number; ate: ('pie' | 'packed-lunch' | 'stout')[] } | null {
  const { town } = b, vitals = Object.fromEntries(Object.entries(b.cellar.vitals).map(([id, v]) => [id, { ...v }])), ate: ('pie' | 'packed-lunch' | 'stout')[] = []
  let bag = [...town.bag], mends = 0
  const full = (id: HeroineId) => fresh(town, id, level)
  const by = town.party.find((id) => sheetOf(id, town.sheets).way === 'healer') ?? town.party.find((id) => town.sashes[id] === 'healer'), { sp, heals } = SKILLS.mend
  const share = (id: HeroineId) => vitals[id]!.hp / full(id).hp, worst = () => [...town.party].sort((x, y) => share(x) - share(y))[0]!
  const eats = (what: typeof ate[number]) => { bag = bag.filter((g) => g !== what); ate.push(what) }
  const mend = () => { while (by && share(worst()) < 0.9 && vitals[by]!.sp >= sp) { const id = worst(), most = full(id).hp; vitals[id]!.hp = Math.min(most, vitals[id]!.hp + Math.round(most * heals!)); vitals[by]!.sp -= sp; mends++ } }
  mend()
  // Nobody opens the lunch for a scratch.
  if (share(worst()) < 0.6 && bag.includes('stout')) { eats('stout'); for (const id of town.party) vitals[id]!.sp = Math.min(full(id).sp, vitals[id]!.sp + 25); mend() }
  if (share(worst()) < 0.6 && bag.includes('pie')) { eats('pie'); for (const id of town.party) vitals[id]!.hp = Math.min(full(id).hp, vitals[id]!.hp + Math.round(full(id).hp * 0.35)) }
  if (share(worst()) < 0.6 && bag.includes('packed-lunch')) { eats('packed-lunch'); for (const id of town.party) vitals[id]!.hp = full(id).hp }
  return mends || ate.length ? { below: { town: { ...town, bag }, cellar: { ...b.cellar, vitals } }, mends, ate } : null
}

/** Why the rules won't take it, in a word for the screen; null when they will. */
export type CellarWhy = 'not-here' | 'in-the-way' | 'done' | 'nothing-to-do'
export function cellarRefusal({ town, cellar }: Below, c: CellarCommand, level = 1): CellarWhy | null {
  switch (c.do) {
    case 'turn-tap': return cellar.floor !== 1 ? 'not-here' : cellar.tap ? 'done' : null
    case 'pull-plug': return cellar.floor !== 2 ? 'not-here' : cellar.plug === 'pulled' ? 'done' : null
    case 'leave-plug': return cellar.floor !== 2 ? 'not-here' : cellar.plug !== 'in' ? 'done' : null
    case 'open-chest': return cellar.floor !== 1 ? 'not-here' : cellar.chest ? 'done' : !cellar.won.includes('nap') ? 'in-the-way' : null
    case 'patch-up': return patchUp({ town, cellar }, level) ? null : 'nothing-to-do'
    // The kettle waits before the boss.
    case 'sit-down': return cellar.floor !== 3 ? 'not-here' : null
    case 'go': return c.floor === cellar.floor ? 'done' : Math.abs(c.floor - cellar.floor) !== 1 ? 'not-here' : c.floor > cellar.floor && !wayOn(cellar) ? 'in-the-way' : null
    case 'won': return cellar.won.includes(c.fight) ? 'done' : !FLOORS[cellar.floor].fights.includes(c.fight) ? 'not-here' : null
    case 'lost': return cellar.won.includes(c.fight) ? 'done' : null
    case 'sash': return townStep(town, c) === town ? 'nothing-to-do' : null
  }
}

export function cellarStep(b: Below, c: CellarCommand, level = 1): Below {
  if (cellarRefusal(b, c, level)) return b
  const { town, cellar } = b, set = (more: Partial<Cellar>, also: Partial<Town> = {}): Below => ({ town: { ...town, ...also }, cellar: { ...cellar, ...more } })
  switch (c.do) {
    case 'turn-tap': return set({ tap: true })
    case 'pull-plug': return set({ plug: 'pulled' })
    case 'leave-plug': return set({ plug: 'left' })
    case 'open-chest': return set({ chest: true }, { gold: town.gold + CELLAR_GOLD, bag: [...town.bag, 'stout'] })
    case 'patch-up': return patchUp(b, level)!.below
    case 'sit-down': return set({ rested: true, kettle: true, vitals: allFresh(town, level) })
    case 'go': return set({ floor: c.floor, rested: false })
    case 'won': return set({ won: [...cellar.won, c.fight], vitals: { ...cellar.vitals, ...c.vitals }, rested: false })
    // They put you to bed, and somebody made soup.
    case 'lost': return set({ losses: { ...cellar.losses, [c.fight]: (cellar.losses[c.fight] ?? 0) + 1 }, vitals: allFresh(town, level), rested: false })
    case 'sash': return { town: townStep(town, c), cellar }
  }
}

/** What anybody brings into a fight from the town: sashes, and whoever the five invited, who helps and is counted. Charms and the
 * armoury come from the save. */
export const outfit = (t: Town): Pick<QuestOrder, 'sashes' | 'guest' | 'invited'> => ({ sashes: { ...t.sashes }, guest: t.guest, ...(t.guest && { invited: 1 }) })
const SEEDS: Readonly<Record<CellarFight, number>> = { shift: 32452843, nap: 49979687, wade: 58831231, eel: 67867967 }

/** This dungeon's trick: the road's. */
export const trickOf = (b: Pick<Below, 'town'>): Trick => ROADS[b.town.kingdom ?? 'aldenmark'].trick
export function cellarOrder({ town, cellar }: Below, fight: CellarFight, opening: Opening): QuestOrder {
  // The first floor's switch puts the trick on their end of the room (in the dark, it lights the room); below, the drain keeps it
  // off everybody.
  const trick = trickOf({ town }), [theirs, everybody] = TRICK_TAGS[trick]
  const first = trick === 'dark' ? !cellar.tap : cellar.tap
  const water = fight === 'shift' && first ? [theirs] : (fight === 'wade' || fight === 'eel') && cellar.plug !== 'pulled' ? [everybody] : []
  return {
    party: [...town.party], bonds: [], ...outfit(town), ...(town.sheets?.length && { sheets: town.sheets }), vitals: cellar.vitals, encounter: [`cellar.${fight}`, ...(opening === 'face' ? [] : [opening]), ...water].join('+'),
    seed: (town.seed + SEEDS[fight] + (cellar.losses[fight] ?? 0) * 104729) | 0,
  }
}
