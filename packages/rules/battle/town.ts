// The town by the bridge (docs/road.md, "The town"; docs/rpg/definition.md, "Towns and path actions"): eight people, what each of
// them holds, and what it takes to get it. Every path action has a proper way, which always works and costs something, and a cheeky
// way, which is free and might not. Pure and seeded: a command the rules won't take returns the same town.
import { LAW, type LawKind } from './laws'
import type { HeroineId } from './contracts'
import { MANNERS, sheetOf, type Manner, type Sheet, type Way } from './kinds'
import { KINGDOMS, PARTS, ROADS, type Kingdom, type Part } from './roads'
import type { Pie } from './road'
import { roll } from './run'
import type { QuestOrder } from './types'

export type Action = 'challenge' | 'relieve' | 'read' | 'invite' | 'tend'
export const ACTIONS: Readonly<Record<Way, Action>> = { warrior: 'challenge', spellblade: 'relieve', mage: 'read', summoner: 'invite', healer: 'tend' }
export type PersonId = 'porter' | 'barkeep' | 'clerk' | 'smith' | 'washerwoman' | 'mum' | 'artist' | 'guard'
/** The weak points somebody in the first town holds. Each changes a part of the castle in the siege. Every town has three, its own
 * (`cracksIn`). */
export const CRACKS = ['clause', 'hammer', 'mum'] as const
export type CrackId = string
export type GoodId = 'packed-lunch'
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
  /** Her type, and the type she can't stand. */
  likes: Manner; ick: Manner
  deals: Readonly<Partial<Record<Way, Deal>>>
  /** She only talks to people the town's already talking about. */
  from?: number
}
export const PEOPLE: Readonly<Record<PersonId, Person>> = {
  porter: { likes: 'earnest', ick: 'bold', deals: { warrior: { prize: { kind: 'key' }, properly: 'bout' }, healer: { prize: { kind: 'key' }, properly: 10 } } },
  barkeep: { likes: 'deadpan', ick: 'sweet', deals: { mage: { prize: { kind: 'types' }, properly: 8 }, healer: { prize: { kind: 'tab' }, properly: 10 } } },
  clerk: { likes: 'sweet', ick: 'sly', deals: { spellblade: { prize: { kind: 'crack', crack: 'clause' }, properly: 25 }, mage: { prize: { kind: 'weakness' }, properly: 8 } } },
  smith: { likes: 'bold', ick: 'deadpan', deals: { warrior: { prize: { kind: 'crack', crack: 'hammer' }, properly: 15 }, healer: { prize: { kind: 'bargain' }, properly: 10 } } },
  washerwoman: { likes: 'sly', ick: 'earnest', deals: { spellblade: { prize: { kind: 'gold', gold: 40 }, properly: 10 }, summoner: { prize: { kind: 'guest' }, properly: 12 } } },
  mum: { likes: 'sweet', ick: 'sly', deals: { summoner: { prize: { kind: 'crack', crack: 'mum' }, properly: 'favour' }, spellblade: { prize: { kind: 'pie' }, properly: 8 } } },
  artist: { likes: 'earnest', ick: 'deadpan', from: 2, deals: { mage: { prize: { kind: 'stash' }, properly: 8 }, spellblade: { prize: { kind: 'portrait' }, properly: 10 } } },
  guard: { likes: 'deadpan', ick: 'bold', deals: { warrior: { prize: { kind: 'gold', gold: 30 }, properly: 10 } } },
}
export const PERSON_IDS = Object.keys(PEOPLE) as PersonId[]

/** A town's three cracks, the throne's first, then the gate's and the yard's: for the first town, clause four, the hammer and the
 * mum. */
export const cracksIn = (kingdom: Kingdom = 'aldenmark'): string[] => { const { cracks } = ROADS[kingdom]; return [cracks.throne, cracks.gate, cracks.yard] }
/** Each kingdom's town: the same eight people with the same Ways, arranged its own way. Who goes for whom turns a step further each
 * kingdom along, and so do the parts of the castle the clerk, the smith and the pie lady hold a crack to. */
/** A town as a wave finds it (docs/road.md, "Each five's own road"): turned one more step each wave too. */
export function townOf(kingdom: Kingdom, wave = 0): Readonly<Record<PersonId, Person>> {
  const k = KINGDOMS.indexOf(kingdom) + wave
  const turn = (m: Manner) => MANNERS[(MANNERS.indexOf(m) + k) % MANNERS.length]!
  // The first town: the clerk's is the throne's, the smith's the gate's, the pie lady's the yard's.
  const held: Readonly<Record<string, Part>> = { clerk: PARTS[(2 + k) % 3]!, smith: PARTS[(0 + k) % 3]!, mum: PARTS[(1 + k) % 3]! }
  const people = Object.fromEntries(PERSON_IDS.map((id) => {
    const p = PEOPLE[id], deals = Object.fromEntries(Object.entries(p.deals).map(([way, d]) => [way, d!.prize.kind === 'crack' ? { ...d!, prize: { kind: 'crack' as const, crack: ROADS[kingdom].cracks[held[id]!] } } : d!]))
    return [id, { ...p, likes: turn(p.likes), ick: turn(p.ick), deals }]
  }))
  return people as Record<PersonId, Person>
}
/** Each kingdom's town, as its first wave finds it. */
export const TOWNS: Readonly<Record<Kingdom, Readonly<Record<PersonId, Person>>>> = Object.fromEntries(KINGDOMS.map((kingdom) => [kingdom, townOf(kingdom)])) as Record<Kingdom, Record<PersonId, Person>>
const WAVES = new Map<string, Readonly<Record<PersonId, Person>>>()
/** The people of this town. */
export function peopleOf(t: Pick<Town, 'kingdom' | 'wave'>): Readonly<Record<PersonId, Person>> {
  const kingdom = t.kingdom ?? 'aldenmark', key = `${kingdom}/${t.wave ?? 0}`
  if (!WAVES.has(key)) WAVES.set(key, townOf(kingdom, t.wave ?? 0))
  return WAVES.get(key)!
}

export const ODDS = { even: 50, likes: 35, ick: -25, /** She knows whose pie that was. */ pie: -25 } as const
/** What a round for the whole tavern costs. */
export const ROUND = 20
export const STASH_GOLD = 35
/** What the smith sells for the road: food. Her charms and the armoury's grades are the save's, bought here too (`smith.ts`). */
export const GOODS: Readonly<Record<GoodId, { price: number }>> = { 'packed-lunch': { price: 12 } }
/** All five sashes hang behind the bar, and each lends her its Way's skills, action and Habits. One sash, one woman, and never her own Way. */
export const SASHES: readonly Way[] = ['warrior', 'spellblade', 'mage', 'summoner', 'healer']

type Deed = `${PersonId}:${Way}`
export interface Town {
  seed: number
  /** Whose town: the road's kingdom. Earlier trips have none, and have the first town. */
  kingdom?: Kingdom
  leader: HeroineId
  party: HeroineId[]
  gold: number
  /** What became of the pie on the windowsill. She remembers. */
  pie: Pie
  /** The five's own sheets, from the pack. Anyone without one is dealt one from her id. */
  sheets?: readonly Sheet[]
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
  /** The kinds of Law in force in its kingdom (docs/realm.md): an open market, the kind watch, lunch for all. */
  laws?: readonly LawKind[]
  /** Lunch for all: the free Packed Lunch, once a road, has been had. */
  fed?: true
  /** The five's wave, which turns the town one more step (docs/road.md, "Each five's own road"). */
  wave?: number
}
export type How = 'properly' | 'cheekily'
export type TownCommand =
  | { do: 'meet'; who: PersonId }
  | { do: 'try'; who: PersonId; her: HeroineId; way: Way; how: How }
  | { do: 'bout'; her: HeroineId; won: boolean }
  | { do: 'hand-over' } | { do: 'dig' } | { do: 'round' } | { do: 'wash-up' }
  | { do: 'buy'; good: GoodId }
  /** Gold paid to the smith for what the save keeps: an armoury grade, or a charm. */
  | { do: 'spend'; gold: number }
  | { do: 'sash'; way: Way; her: HeroineId | null }

export function startTown(road: Pick<Town, 'seed' | 'leader' | 'party' | 'gold' | 'pie' | 'sheets' | 'kingdom' | 'laws' | 'wave'>): Town {
  return {
    seed: road.seed, ...(road.kingdom && { kingdom: road.kingdom }), leader: road.leader, party: [...road.party], gold: road.gold, pie: road.pie, ...(road.sheets?.length && { sheets: road.sheets }), scandal: 0, known: [], met: [], sashes: {}, done: [], blown: [], cracks: [],
    key: false, weakness: false, bargain: false, tab: false, guest: false, stash: 'unknown', errand: false, bag: [], bouts: 0, ...(road.laws?.length && { laws: [...road.laws] }), ...(road.wave && { wave: road.wave }),
  }
}

export const townDeed = (who: PersonId, way: Way): Deed => `${who}:${way}`
/** Her own Way, and her sash's. */
export const waysOf = (t: Pick<Town, 'sashes' | 'sheets'>, her: HeroineId): Way[] => { const sash = t.sashes[her]; return [sheetOf(her, t.sheets).way, ...(sash ? [sash] : [])] }
/** Whether she'll talk to you at all. */
export const talks = (t: Pick<Town, 'scandal' | 'done' | 'kingdom'>, who: PersonId): boolean => t.scandal >= (peopleOf(t)[who].from ?? 0) || t.done.some((d) => d.startsWith(`${who}:`))
/** What somebody in town still has for you. */
export const waysLeft = (t: Pick<Town, 'done' | 'key' | 'kingdom'>, who: PersonId): Way[] => { const p = peopleOf(t)[who]; return (Object.keys(p.deals) as Way[]).filter((way) => !t.done.includes(townDeed(who, way)) && !(t.key && p.deals[way]!.prize.kind === 'key')) }
/** Who in the party could try, and with what. */
export const volunteers = (t: Town, who: PersonId): { her: HeroineId; way: Way }[] => waysLeft(t, who).flatMap((way) => t.party.filter((her) => waysOf(t, her).includes(way)).map((her) => ({ her, way })))

/** The chance of a cheeky try, out of 100. */
export function oddsOf(t: Pick<Town, 'pie' | 'sheets' | 'kingdom'>, who: PersonId, her: HeroineId): number {
  const { likes, ick } = peopleOf(t)[who], { manner } = sheetOf(her, t.sheets)
  const n = ODDS.even + (manner === likes ? ODDS.likes : manner === ick ? ODDS.ick : 0) + (who === 'mum' && (t.pie === 'taken' || t.pie === 'eaten') ? ODDS.pie : 0)
  return Math.max(5, Math.min(95, n))
}
/** Whether a cheeky try comes off. It hangs on the town's seed, who's asked and how, so waiting or trying in another order never
 * changes it, and better odds only ever help. */
export function comesOff(t: Pick<Town, 'seed' | 'pie' | 'sheets' | 'kingdom'>, who: PersonId, her: HeroineId, way: Way): boolean {
  const s = { dice: t.seed | 0 }
  for (const c of townDeed(who, way)) s.dice = Math.imul(s.dice ^ c.charCodeAt(0), 0x01000193)
  roll(s)
  return roll(s) * 100 < oddsOf(t, who, her)
}
/** What the smith asks: half, once you've struck a bargain with her. */
/** The shop's price: half with a bargain struck, a quarter less in an open market, whichever's lower. */
export const smithPrice = (t: Pick<Town, 'bargain' | 'laws'>, price: number): number => Math.round(price * Math.min(t.bargain ? 0.5 : 1, t.laws?.includes('market') ? LAW.market : 1))
/** A good's price. With lunch for all, the first Packed Lunch of the road is free. */
export const priceOf = (t: Pick<Town, 'bargain' | 'laws' | 'fed'>, good: GoodId): number => (good === 'packed-lunch' && t.laws?.includes('lunch') && !t.fed ? 0 : smithPrice(t, GOODS[good].price))
/** The most Scandal there can be: three, or two under the kind watch. */
const mostScandal = (t: Pick<Town, 'laws'>): Town['scandal'] => (t.laws?.includes('watch') ? LAW.watch : 3)
export const roundPrice = (t: Pick<Town, 'tab'>): number => (t.tab ? 0 : ROUND)

/** Why the rules won't take it, in a word for the screen; null when they will. */
export type TownWhy = 'nothing-there' | 'not-hers' | 'not-talking' | 'gold' | 'scandal' | 'blown' | 'bout' | 'busy' | 'no-need'
export function townRefusal(t: Town, c: TownCommand): TownWhy | null {
  switch (c.do) {
    case 'meet': return t.met.includes(c.who) ? 'no-need' : null
    case 'try': {
      const deal = peopleOf(t)[c.who].deals[c.way]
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
    case 'spend': return !(c.gold > 0) ? 'no-need' : t.gold < c.gold ? 'gold' : null
    case 'sash': return !SASHES.includes(c.way) ? 'nothing-there' : c.her === null ? null : !t.party.includes(c.her) || sheetOf(c.her, t.sheets).way === c.way ? 'not-hers' : null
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
      const deal = peopleOf(t)[c.who].deals[c.way]!, deed = townDeed(c.who, c.way)
      // Trying anything tells you what she thinks of that sort of woman.
      const after: Town = { ...t, known: t.known.includes(c.who) ? t.known : [...t.known, c.who] }
      if (c.how === 'cheekily') {
        if (!comesOff(t, c.who, c.her, c.way)) return { ...after, blown: [...t.blown, deed], scandal: Math.min(mostScandal(t), t.scandal + 1) as Town['scandal'] }
      } else if (deal.properly === 'favour') return { ...after, errand: true }
      else after.gold -= deal.properly as number
      return win({ ...after, done: [...t.done, deed], errand: deal.properly === 'favour' ? false : t.errand }, deal.prize)
    }
    case 'bout': return c.won ? win({ ...t, bouts: t.bouts + 1, done: [...t.done, townDeed('porter', 'warrior')] }, { kind: 'key' }) : { ...t, bouts: t.bouts + 1 }
    case 'hand-over': return win({ ...t, errand: false, done: [...t.done, townDeed('mum', 'summoner')] }, peopleOf(t).mum.deals.summoner!.prize)
    case 'dig': return { ...t, stash: 'dug', gold: t.gold + STASH_GOLD }
    case 'round': return { ...t, gold: t.gold - roundPrice(t), tab: false, scandal: 0 }
    case 'wash-up': return { ...t, scandal: 2 }
    case 'buy': return { ...t, gold: t.gold - priceOf(t, c.good), bag: [...t.bag, c.good], ...(priceOf(t, c.good) === 0 && c.good === 'packed-lunch' && { fed: true as const }) }
    case 'spend': return { ...t, gold: t.gold - c.gold }
    case 'sash': {
      const sashes = Object.fromEntries(Object.entries(t.sashes).filter(([her, way]) => way !== c.way && her !== c.her)) as Town['sashes']
      return { ...t, sashes: c.her ? { ...sashes, [c.her]: c.way } : sashes }
    }
  }
}

/** The porter's fair bout: whoever steps up, alone. */
export const boutOrder = (t: Town, her: HeroineId): QuestOrder => ({ party: [her], bonds: [], sashes: { ...t.sashes }, ...(t.sheets?.length && { sheets: t.sheets.filter((s) => s.id === her) }), encounter: 'town.bout', seed: (t.seed + 15485863 + t.bouts * 104729) | 0 })

