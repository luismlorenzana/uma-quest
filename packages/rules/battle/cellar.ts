// The cellar (docs/rpg/definition.md, "Dungeons"): a brewery under the bridge, two floors and one trick. The first floor teaches
// the water, and the second one's standing in it. How everybody is carries over from fight to fight, so there's a Patch up, and
// a warm kettle before the bridge. Pure: a command the rules won't take returns the same thing.
import type { HeroineId } from './contracts'
import type { Opening } from './encounters'
import { sheetOf } from './kinds'
import { statsAt } from './numbers'
import type { Box, Point, Post } from './road'
import { SKILLS } from './skills'
import { townStep, type Town, type TownCommand } from './town'
import type { Charm, QuestOrder, Vitals } from './types'

export type CellarFight = 'shift' | 'nap' | 'eel'
export type CellarSpot = 'ladder' | 'tap' | 'chest' | 'steps' | 'plug' | 'kettle' | 'door'
export type Floor = 1 | 2
export interface CellarMap { start: Point; /** Where you come in from below. */ back: Point; end: number; open: readonly Box[]; solid: readonly Box[]; spots: Readonly<Partial<Record<CellarSpot, Point>>>; posts: Readonly<Partial<Record<CellarFight, Post>>>; /** What the water covers, along x. */ water: readonly [number, number] }
/** Metres, like the road's: x runs further in, z towards you. */
export const CELLAR_MAPS: Readonly<Record<Floor, CellarMap>> = {
  1: {
    start: { x: 2.4, z: 0.6 }, back: { x: 33.2, z: 0.4 }, end: 36,
    open: [{ x: 18, z: 0.1, w: 35, d: 5.6 }, { x: 25, z: -3.9, w: 1.7, d: 2.8 }, { x: 28.4, z: -5.7, w: 8.6, d: 2.6 }],
    solid: [{ x: 12.2, z: 2.0, w: 1.6, d: 1.2 }, { x: 30.6, z: 1.8, w: 2.2, d: 1.3 }],
    spots: { ladder: { x: 1.5, z: -1.6 }, tap: { x: 8.6, z: -1.9 }, chest: { x: 31.4, z: -5.6 }, steps: { x: 34.4, z: -0.4 } },
    posts: { shift: { x: 18.6, z: 0.2, sees: 6.2, looks: [{ way: -1, for: 3.0 }, { way: 1, for: 2.6 }], bars: 21.4 }, nap: { x: 28.9, z: -5.5, sees: 0, looks: [{ way: 1, for: 1 }], bars: null } },
    water: [14.6, 22.4],
  },
  2: {
    start: { x: 2.4, z: 0.4 }, back: { x: 32.4, z: 0.4 }, end: 36,
    open: [{ x: 18, z: 0.1, w: 35, d: 5.6 }],
    solid: [{ x: 13.4, z: -2.1, w: 1.8, d: 1.2 }, { x: 24.4, z: 2.0, w: 1.6, d: 1.2 }, { x: 28.4, z: -1.5, w: 1.6, d: 1.4 }],
    spots: { steps: { x: 1.5, z: -1.4 }, plug: { x: 7.6, z: -1.7 }, kettle: { x: 28.4, z: 0.1 }, door: { x: 34.4, z: -0.4 } },
    posts: { eel: { x: 18.8, z: 0.2, sees: 6.2, looks: [{ way: -1, for: 2.8 }, { way: 1, for: 2.8 }], bars: 21.6 } },
    water: [0, 25.6],
  },
}
export const CELLAR_GOLD = 30

export interface Cellar {
  floor: Floor
  vitals: Record<HeroineId, Vitals>
  /** The tap's on, and the gutter's full of beer. */
  tap: boolean
  /** The plug on the second floor: nobody's looked, somebody pulled it, or you all agreed to leave it. */
  plug: 'in' | 'pulled' | 'left'
  chest: boolean
  won: CellarFight[]
  losses: Partial<Record<CellarFight, number>>
  rested: boolean
}
/** The cellar, and everything you brought down from the town. */
export interface Below { town: Town; cellar: Cellar }
export type CellarCommand =
  | { do: 'turn-tap' } | { do: 'pull-plug' } | { do: 'leave-plug' } | { do: 'open-chest' } | { do: 'patch-up' } | { do: 'sit-down' }
  | { do: 'go'; floor: Floor }
  | { do: 'won'; fight: CellarFight; vitals: Record<HeroineId, Vitals> } | { do: 'lost'; fight: CellarFight }
  | Extract<TownCommand, { do: 'sash' }>

const fresh = (id: HeroineId): Vitals => { const { hp, sp } = statsAt(sheetOf(id).way, 1); return { hp, sp } }
const allFresh = (party: readonly HeroineId[]): Cellar['vitals'] => Object.fromEntries(party.map((id) => [id, fresh(id)]))
export const startCellar = (town: Town): Below => ({ town, cellar: { floor: 1, vitals: allFresh(town.party), tap: false, plug: 'in', chest: false, won: [], losses: {}, rested: false } })
/** How full her bar is, 0 to 1. */
export const healthOf = (b: Below, id: HeroineId): number => b.cellar.vitals[id]!.hp / fresh(id).hp
/** Whether you're all standing in it on this floor, or could be. */
export const flooded = (c: Pick<Cellar, 'floor' | 'tap' | 'plug'>): boolean => (c.floor === 1 ? c.tap : c.plug !== 'pulled')

/** What Patch up would do now: the Healer's SP first, then what's in the bag. Null when there's nothing to do, or to do it with. */
export function patchUp(b: Below): { below: Below; mends: number; ate: ('pie' | 'packed-lunch' | 'stout')[] } | null {
  const { town } = b, vitals = Object.fromEntries(Object.entries(b.cellar.vitals).map(([id, v]) => [id, { ...v }])), ate: ('pie' | 'packed-lunch' | 'stout')[] = []
  let bag = [...town.bag], mends = 0
  const by = town.party.find((id) => sheetOf(id).way === 'healer') ?? town.party.find((id) => town.sashes[id] === 'healer'), { sp, heals } = SKILLS.mend
  const share = (id: HeroineId) => vitals[id]!.hp / fresh(id).hp, worst = () => [...town.party].sort((x, y) => share(x) - share(y))[0]!
  const eats = (what: typeof ate[number]) => { bag = bag.filter((g) => g !== what); ate.push(what) }
  const mend = () => { while (by && share(worst()) < 0.9 && vitals[by]!.sp >= sp) { const id = worst(), full = fresh(id).hp; vitals[id]!.hp = Math.min(full, vitals[id]!.hp + Math.round(full * heals!)); vitals[by]!.sp -= sp; mends++ } }
  mend()
  // Nobody opens the lunch for a scratch.
  if (share(worst()) < 0.6 && bag.includes('stout')) { eats('stout'); for (const id of town.party) vitals[id]!.sp = Math.min(fresh(id).sp, vitals[id]!.sp + 25); mend() }
  if (share(worst()) < 0.6 && bag.includes('pie')) { eats('pie'); for (const id of town.party) vitals[id]!.hp = Math.min(fresh(id).hp, vitals[id]!.hp + Math.round(fresh(id).hp * 0.35)) }
  if (share(worst()) < 0.6 && bag.includes('packed-lunch')) { eats('packed-lunch'); for (const id of town.party) vitals[id]!.hp = fresh(id).hp }
  return mends || ate.length ? { below: { town: { ...town, bag }, cellar: { ...b.cellar, vitals } }, mends, ate } : null
}

export function cellarStep(b: Below, c: CellarCommand): Below {
  const { town, cellar } = b, set = (more: Partial<Cellar>, also: Partial<Town> = {}): Below => ({ town: { ...town, ...also }, cellar: { ...cellar, ...more } })
  switch (c.do) {
    case 'turn-tap': return cellar.floor !== 1 || cellar.tap ? b : set({ tap: true })
    case 'pull-plug': return cellar.floor !== 2 || cellar.plug === 'pulled' || cellar.won.includes('eel') ? b : set({ plug: 'pulled' })
    case 'leave-plug': return cellar.floor !== 2 || cellar.plug !== 'in' ? b : set({ plug: 'left' })
    case 'open-chest': return cellar.chest || !cellar.won.includes('nap') ? b : set({ chest: true }, { gold: town.gold + CELLAR_GOLD, bag: [...town.bag, 'stout'] })
    case 'patch-up': return patchUp(b)?.below ?? b
    case 'sit-down': return cellar.won.includes('eel') ? set({ rested: true, vitals: allFresh(town.party) }) : b
    case 'go': return c.floor === cellar.floor || (c.floor === 2 && !cellar.won.includes('shift')) ? b : set({ floor: c.floor })
    case 'won': return cellar.won.includes(c.fight) ? b : set({ won: [...cellar.won, c.fight], vitals: { ...cellar.vitals, ...c.vitals } })
    // They put you to bed, and somebody made soup.
    case 'lost': return cellar.won.includes(c.fight) ? b : set({ losses: { ...cellar.losses, [c.fight]: (cellar.losses[c.fight] ?? 0) + 1 }, vitals: allFresh(town.party) })
    case 'sash': { const after = townStep(town, c); return after === town ? b : { town: after, cellar } }
  }
}

const CHARMS: readonly Charm[] = ['wet-towel', 'garter']
/** What anybody brings into a fight from the town: sashes, charms and company. */
export const outfit = (t: Town): Pick<QuestOrder, 'sashes' | 'charms' | 'guest'> => ({ sashes: { ...t.sashes }, charms: CHARMS.filter((g) => t.bag.includes(g)), guest: t.guest })

export function cellarOrder({ town, cellar }: Below, fight: CellarFight, opening: Opening): QuestOrder {
  const water = fight === 'shift' && cellar.tap ? ['wet'] : fight === 'eel' && cellar.plug !== 'pulled' ? ['flooded'] : []
  return {
    party: [...town.party], bonds: [], ...outfit(town), vitals: cellar.vitals, encounter: [`cellar.${fight}`, ...(opening === 'face' ? [] : [opening]), ...water].join('+'),
    seed: (town.seed + { shift: 32452843, nap: 49979687, eel: 67867967 }[fight] + (cellar.losses[fight] ?? 0) * 104729) | 0,
  }
}

const GIRTH = 0.32
const inside = (p: Point, b: Box, grow: number): boolean => Math.abs(p.x - b.x) <= b.w / 2 + grow && Math.abs(p.z - b.z) <= b.d / 2 + grow
/** Whether she can stand here now. An unsettled crew bars the way on, and never the way back. */
export function canStandBelow(c: Pick<Cellar, 'floor' | 'won'>, p: Point): boolean {
  const map = CELLAR_MAPS[c.floor]
  if (!map.open.some((b) => inside(p, b, -0.02)) || map.solid.some((b) => inside(p, b, GIRTH))) return false
  return !(Object.entries(map.posts) as [CellarFight, Post][]).some(([id, post]) => post.bars !== null && !c.won.includes(id) && Math.abs(p.x - post.bars) < 0.4)
}
