// The town by the bridge (docs/rpg/definition.md, "Towns and path actions"): eight people, what each of them holds, and what it
// takes to get it. Every path action has a proper way, which always works and costs something, and a cheeky way, which is free
// and might not. Pure and seeded: a command the rules won't take returns the same town.
import type { HeroineId } from './contracts'
import { sheetOf, type Manner, type Way } from './kinds'
import type { Box, Point, Road } from './road'
import { roll } from './run'
import type { QuestOrder } from './types'

export type Action = 'challenge' | 'relieve' | 'read' | 'invite' | 'tend'
export const ACTIONS: Readonly<Record<Way, Action>> = { warrior: 'challenge', spellblade: 'relieve', mage: 'read', summoner: 'invite', healer: 'tend' }
export type PersonId = 'porter' | 'barkeep' | 'clerk' | 'smith' | 'washerwoman' | 'mum' | 'artist' | 'guard'
/** The weak points somebody in town holds. Each changes the boss on the bridge. */
export const CRACKS = ['clause', 'hammer', 'mum'] as const
export type CrackId = typeof CRACKS[number]
export type GoodId = 'wet-towel' | 'packed-lunch' | 'garter'
export type Prize =
  | { kind: 'key' } | { kind: 'crack'; crack: CrackId } | { kind: 'gold'; gold: number }
  /** What sort of woman everybody in town goes for. */
  | { kind: 'types' }
  /** One of the Champion's weaknesses, known from the start. */
  | { kind: 'weakness' }
  | { kind: 'bargain' } | { kind: 'tab' } | { kind: 'stash' } | { kind: 'pie' } | { kind: 'portrait' }
  | { kind: 'guest' }
export interface Deal {
  prize: Prize
  /** What doing it properly costs: gold, a fair bout, or a favour first. */
  properly: number | 'bout' | 'favour'
}
export interface Person {
  at: Point
  /** Her type, and the type she can't stand. */
  likes: Manner; ick: Manner
  deals: Readonly<Partial<Record<Way, Deal>>>
  /** She only talks to people the town's already talking about. */
  from?: number
}
export const PEOPLE: Readonly<Record<PersonId, Person>> = {
  porter: { at: { x: 6.6, z: -2.0 }, likes: 'earnest', ick: 'bold', deals: { warrior: { prize: { kind: 'key' }, properly: 'bout' }, healer: { prize: { kind: 'key' }, properly: 10 } } },
  barkeep: { at: { x: 12.4, z: -2.3 }, likes: 'deadpan', ick: 'sweet', deals: { mage: { prize: { kind: 'types' }, properly: 8 }, healer: { prize: { kind: 'tab' }, properly: 10 } } },
  clerk: { at: { x: 18.4, z: -2.1 }, likes: 'sweet', ick: 'sly', deals: { spellblade: { prize: { kind: 'crack', crack: 'clause' }, properly: 25 }, mage: { prize: { kind: 'weakness' }, properly: 8 } } },
  smith: { at: { x: 24.3, z: -2.1 }, likes: 'bold', ick: 'deadpan', deals: { warrior: { prize: { kind: 'crack', crack: 'hammer' }, properly: 15 }, healer: { prize: { kind: 'bargain' }, properly: 10 } } },
  washerwoman: { at: { x: 29.4, z: -2.1 }, likes: 'sly', ick: 'earnest', deals: { spellblade: { prize: { kind: 'gold', gold: 40 }, properly: 10 }, summoner: { prize: { kind: 'guest' }, properly: 12 } } },
  mum: { at: { x: 34.2, z: -2.1 }, likes: 'sweet', ick: 'sly', deals: { summoner: { prize: { kind: 'crack', crack: 'mum' }, properly: 'favour' }, spellblade: { prize: { kind: 'pie' }, properly: 8 } } },
  artist: { at: { x: 38.6, z: -2.2 }, likes: 'earnest', ick: 'deadpan', from: 2, deals: { mage: { prize: { kind: 'stash' }, properly: 8 }, spellblade: { prize: { kind: 'portrait' }, properly: 10 } } },
  guard: { at: { x: 43.4, z: -0.9 }, likes: 'deadpan', ick: 'bold', deals: { warrior: { prize: { kind: 'gold', gold: 30 }, properly: 10 } } },
}
export const PERSON_IDS = Object.keys(PEOPLE) as PersonId[]

export const ODDS = { even: 50, likes: 35, ick: -25, /** She knows whose pie that was. */ pie: -25 } as const
/** What a round for the whole tavern costs. */
export const ROUND = 20
export const STASH_GOLD = 35
/** What the smith sells. Charms and the washerwoman count in every fight from the cellar on. */
export const GOODS: Readonly<Record<GoodId, { price: number }>> = { 'wet-towel': { price: 20 }, 'packed-lunch': { price: 12 }, garter: { price: 24 } }
/** Two sashes hang behind the bar, and each lends her its Way's action. One sash, one woman, and never her own Way. */
export const SASHES: readonly Way[] = ['warrior', 'healer']

export const TOWN = {
  start: { x: 1.8, z: 0.6 } as Point,
  open: [{ x: 22.6, z: 0.1, w: 45.2, d: 5.4 }] as readonly Box[],
  /** The well. */
  solid: [{ x: 21.4, z: 2.0, w: 1.5, d: 1.3 }] as readonly Box[],
  stash: { x: 20.2, z: 1.2 } as Point,
  cellar: { x: 4.2, z: -1.9 } as Point,
} as const

type Deed = `${PersonId}:${Way}`
export interface Town {
  seed: number
  leader: HeroineId
  party: HeroineId[]
  gold: number
  /** What became of the pie on the windowsill. She remembers. */
  pie: Road['pie']
  scandal: 0 | 1 | 2 | 3
  /** Whose type you know. */
  known: PersonId[]
  met: PersonId[]
  sashes: Partial<Record<HeroineId, Way>>
  done: Deed[]
  /** Cheeky tries that went wrong. Nobody falls for the same one twice. */
  blown: Deed[]
  cracks: CrackId[]
  key: boolean
  weakness: boolean
  bargain: boolean
  tab: boolean
  guest: boolean
  stash: 'unknown' | 'known' | 'dug'
  /** A hot pie for the guard, from the Champion's mum. */
  errand: boolean
  bag: (GoodId | 'pie' | 'portrait' | 'stout')[]
  bouts: number
}
export type How = 'properly' | 'cheekily'
export type TownCommand =
  | { do: 'meet'; who: PersonId }
  | { do: 'try'; who: PersonId; her: HeroineId; way: Way; how: How }
  | { do: 'bout'; her: HeroineId; won: boolean }
  | { do: 'hand-over' } | { do: 'dig' } | { do: 'round' } | { do: 'wash-up' }
  | { do: 'buy'; good: GoodId }
  | { do: 'sash'; way: Way; her: HeroineId | null }

export function startTown(road: Pick<Road, 'seed' | 'leader' | 'party' | 'gold' | 'pie'>): Town {
  return {
    seed: road.seed, leader: road.leader, party: [...road.party], gold: road.gold, pie: road.pie, scandal: 0, known: [], met: [], sashes: {}, done: [], blown: [], cracks: [],
    key: false, weakness: false, bargain: false, tab: false, guest: false, stash: 'unknown', errand: false, bag: [], bouts: 0,
  }
}

export const townDeed = (who: PersonId, way: Way): Deed => `${who}:${way}`
/** Her own Way, and her sash's. */
export const waysOf = (t: Pick<Town, 'sashes'>, her: HeroineId): Way[] => { const sash = t.sashes[her]; return [sheetOf(her).way, ...(sash ? [sash] : [])] }
/** Whether she'll talk to you at all. */
export const talks = (t: Pick<Town, 'scandal' | 'done'>, who: PersonId): boolean => t.scandal >= (PEOPLE[who].from ?? 0) || t.done.some((d) => d.startsWith(`${who}:`))
/** What somebody in town still has for you. */
export const waysLeft = (t: Pick<Town, 'done' | 'key'>, who: PersonId): Way[] => (Object.keys(PEOPLE[who].deals) as Way[]).filter((way) => !t.done.includes(townDeed(who, way)) && !(t.key && PEOPLE[who].deals[way]!.prize.kind === 'key'))
/** Who in the party could try, and with what. */
export const volunteers = (t: Town, who: PersonId): { her: HeroineId; way: Way }[] => waysLeft(t, who).flatMap((way) => t.party.filter((her) => waysOf(t, her).includes(way)).map((her) => ({ her, way })))

/** The chance of a cheeky try, out of 100. */
export function oddsOf(t: Pick<Town, 'pie'>, who: PersonId, her: HeroineId): number {
  const { likes, ick } = PEOPLE[who], { manner } = sheetOf(her)
  const n = ODDS.even + (manner === likes ? ODDS.likes : manner === ick ? ODDS.ick : 0) + (who === 'mum' && (t.pie === 'taken' || t.pie === 'eaten') ? ODDS.pie : 0)
  return Math.max(5, Math.min(95, n))
}
/** Whether a cheeky try comes off. It hangs on the town's seed, who's asked and how, so waiting or trying in another order never
 * changes it, and better odds only ever help. */
export function comesOff(t: Pick<Town, 'seed' | 'pie'>, who: PersonId, her: HeroineId, way: Way): boolean {
  const s = { dice: t.seed | 0 }
  for (const c of townDeed(who, way)) s.dice = Math.imul(s.dice ^ c.charCodeAt(0), 0x01000193)
  roll(s)
  return roll(s) * 100 < oddsOf(t, who, her)
}
export const priceOf = (t: Pick<Town, 'bargain'>, good: GoodId): number => Math.round(GOODS[good].price * (t.bargain ? 0.5 : 1))
export const roundPrice = (t: Pick<Town, 'tab'>): number => (t.tab ? 0 : ROUND)

/** Why the rules won't take it, in a word for the screen; null when they will. */
export type TownWhy = 'nothing-there' | 'not-hers' | 'not-talking' | 'gold' | 'scandal' | 'blown' | 'bout' | 'busy' | 'no-need'
export function townRefusal(t: Town, c: TownCommand): TownWhy | null {
  switch (c.do) {
    case 'meet': return t.met.includes(c.who) ? 'no-need' : null
    case 'try': {
      const deal = PEOPLE[c.who].deals[c.way]
      if (!deal || !waysLeft(t, c.who).includes(c.way)) return 'nothing-there'
      if (!t.party.includes(c.her) || !waysOf(t, c.her).includes(c.way)) return 'not-hers'
      if (!talks(t, c.who)) return 'not-talking'
      if (c.how === 'cheekily') return t.blown.includes(townDeed(c.who, c.way)) ? 'blown' : t.scandal >= 3 ? 'scandal' : null
      if (deal.properly === 'bout') return 'bout'
      if (deal.properly === 'favour') return t.errand ? 'busy' : null
      return t.gold < deal.properly ? 'gold' : null
    }
    case 'bout': return t.key ? 'nothing-there' : t.party.includes(c.her) && waysOf(t, c.her).includes('warrior') ? null : 'not-hers'
    case 'hand-over': return t.errand ? null : 'nothing-there'
    case 'dig': return t.stash === 'known' ? null : 'nothing-there'
    case 'round': return !t.scandal ? 'no-need' : t.gold < roundPrice(t) ? 'gold' : null
    case 'wash-up': return t.scandal >= 3 ? null : 'no-need'
    case 'buy': return t.bag.includes(c.good) ? 'no-need' : t.gold < priceOf(t, c.good) ? 'gold' : null
    case 'sash': return !SASHES.includes(c.way) ? 'nothing-there' : c.her === null ? null : !t.party.includes(c.her) || sheetOf(c.her).way === c.way ? 'not-hers' : null
  }
}

const calmer = (t: Town): Town['scandal'] => Math.max(0, t.scandal - 1) as Town['scandal']
function win(t: Town, prize: Prize): Town {
  switch (prize.kind) {
    case 'key': return { ...t, key: true }
    case 'crack': return { ...t, cracks: [...t.cracks, prize.crack] }
    case 'gold': return { ...t, gold: t.gold + prize.gold }
    case 'types': return { ...t, known: [...PERSON_IDS] }
    case 'weakness': return { ...t, weakness: true }
    case 'bargain': return { ...t, bargain: true }
    case 'tab': return { ...t, tab: true }
    case 'stash': return { ...t, stash: 'known' }
    case 'guest': return { ...t, guest: true }
    case 'pie': return { ...t, bag: [...t.bag, 'pie'] }
    case 'portrait': return { ...t, bag: [...t.bag, 'portrait'], scandal: calmer(t) }
  }
}

export function townStep(t: Town, c: TownCommand): Town {
  if (townRefusal(t, c)) return t
  switch (c.do) {
    case 'meet': return { ...t, met: [...t.met, c.who] }
    case 'try': {
      const deal = PEOPLE[c.who].deals[c.way]!, deed = townDeed(c.who, c.way)
      // Trying anything tells you what she thinks of that sort of woman.
      const after: Town = { ...t, known: t.known.includes(c.who) ? t.known : [...t.known, c.who] }
      if (c.how === 'cheekily') {
        if (!comesOff(t, c.who, c.her, c.way)) return { ...after, blown: [...t.blown, deed], scandal: Math.min(3, t.scandal + 1) as Town['scandal'] }
      } else if (deal.properly === 'favour') return { ...after, errand: true }
      else after.gold -= deal.properly as number
      return win({ ...after, done: [...t.done, deed], errand: deal.properly === 'favour' ? false : t.errand }, deal.prize)
    }
    case 'bout': return c.won ? win({ ...t, bouts: t.bouts + 1, done: [...t.done, townDeed('porter', 'warrior')] }, { kind: 'key' }) : { ...t, bouts: t.bouts + 1 }
    case 'hand-over': return win({ ...t, errand: false, done: [...t.done, townDeed('mum', 'summoner')] }, { kind: 'crack', crack: 'mum' })
    case 'dig': return { ...t, stash: 'dug', gold: t.gold + STASH_GOLD }
    case 'round': return { ...t, gold: t.gold - roundPrice(t), tab: false, scandal: 0 }
    case 'wash-up': return { ...t, scandal: 2 }
    case 'buy': return { ...t, gold: t.gold - priceOf(t, c.good), bag: [...t.bag, c.good] }
    case 'sash': {
      const sashes = Object.fromEntries(Object.entries(t.sashes).filter(([her, way]) => way !== c.way && her !== c.her)) as Town['sashes']
      return { ...t, sashes: c.her ? { ...sashes, [c.her]: c.way } : sashes }
    }
  }
}

/** The porter's fair bout: whoever steps up, alone. */
export const boutOrder = (t: Town, her: HeroineId): QuestOrder => ({ party: [her], bonds: [], sashes: { ...t.sashes }, encounter: 'town.bout', seed: (t.seed + 15485863 + t.bouts * 104729) | 0 })

const GIRTH = 0.32
const inside = (p: Point, b: Box, grow: number): boolean => Math.abs(p.x - b.x) <= b.w / 2 + grow && Math.abs(p.z - b.z) <= b.d / 2 + grow
/** Whether she can stand here: on the street, and not on top of anybody. */
export function canStandInTown(p: Point): boolean {
  return TOWN.open.some((b) => inside(p, b, -GIRTH)) && !TOWN.solid.some((b) => inside(p, b, GIRTH)) && !PERSON_IDS.some((id) => Math.hypot(p.x - PEOPLE[id].at.x, p.z - PEOPLE[id].at.z) < 0.75)
}
