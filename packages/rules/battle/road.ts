// The road (docs/road.md, "The road"; docs/rpg/definition.md, "The road"): three screens out of town, and the five walking them
// together. Foes stand where you can see them, doing something, and two are in the way: the toll gate, and the talker who'd
// rather make an offer. The state is small and plain, and a command the rules won't take changes nothing.
import type { HeroineId } from './contracts'
import type { Opening } from './encounters'
import { sheetOf, type Manner, type Sheet, type Way } from './kinds'
import type { Power } from './powers'
import { INNER_TALKERS, ROADS, type Kingdom, type RoadDeal } from './roads'
import { roll } from './run'
import { SASHES } from './town'
import type { QuestOrder } from './types'

export interface Point { x: number; z: number }
export type Pie = 'there' | 'left' | 'taken' | 'eaten'
export const ROAD_FIGHTS = ['toll', 'talker', 'cards'] as const
export type RoadFight = typeof ROAD_FIGHTS[number]
export type RoadSpot = 'pie' | 'chest' | 'fire'
/** What they're doing when you find them. Whoever's asleep can't see you coming. */
export type Doing = 'asleep' | 'offer' | 'cards'
export interface RoadFoe {
  screen: 1 | 2 | 3
  encounter: string
  /** Nobody walks past her until she's settled. */
  inTheWay: boolean
  doing: Doing
  /** What's in her pockets. */
  gold: number
}
/** The three screens, and who's on them. This is the first road's; every road has the same three, with its own powers on them
 * (`roadEncounter`). */
export const THE_ROAD = {
  screens: 3,
  foes: {
    toll: { screen: 1, encounter: 'road.five', inTheWay: true, doing: 'asleep', gold: 25 },
    talker: { screen: 2, encounter: 'road.horde', inTheWay: true, doing: 'offer', gold: 15 },
    cards: { screen: 2, encounter: 'road.covenant', inTheWay: false, doing: 'cards', gold: 20 },
  } as const satisfies Readonly<Record<RoadFight, RoadFoe>>,
  spots: { pie: 1, chest: 2, fire: 3 } as const satisfies Readonly<Record<RoadSpot, 1 | 2 | 3>>,
} as const
/** The talker's price for the way past, and, on the first road, who she goes for and who she can't stand. */
export const TALKER = { price: 20, likes: 'bold' as Manner, ick: 'deadpan' as Manner } as const
export const CHEST_GOLD = 40
/** The fight a group on this road is: the toll gate is everybody's, the talker is the kingdom's outer power and the card game its
 * inner one. */
export function roadEncounter(road: Pick<Road, 'kingdom' | 'side'>, fight: RoadFight): string {
  const powers = roadPowers(road)
  return fight === 'toll' ? THE_ROAD.foes.toll.encounter : `road.${fight === 'talker' ? powers.talker : powers.cards}`
}
/** The powers on this road: whose talker, and whose card game. The second five of a pair has them the other way round. */
export function roadPowers(road: Pick<Road, 'kingdom' | 'side'>): { talker: Power; cards: Power } {
  const def = ROADS[road.kingdom ?? 'aldenmark']
  return road.side ? { talker: def.inner, cards: def.outer } : { talker: def.outer, cards: def.inner }
}
/** Who this road's talker goes for, and who she can't stand. */
const tastesOf = (road: Pick<Road, 'kingdom' | 'side'>) => (road.side ? INNER_TALKERS[roadPowers(road).talker] ?? ROADS[road.kingdom ?? 'aldenmark'].talker : ROADS[road.kingdom ?? 'aldenmark'].talker)

export type Talker = 'there' | 'paid' | 'charmed' | 'cross' | 'beaten' | 'waved'
export interface Road {
  seed: number
  /** Whose road it is: the five's own kingdom's. Earlier trips have none, and take the first road. */
  kingdom?: Kingdom
  /** The five, whoever leads first. */
  party: HeroineId[]
  sheets?: readonly Sheet[]
  gold: number
  pie: Pie
  opened: RoadSpot[]
  won: RoadFight[]
  talker: Talker
  losses: Partial<Record<RoadFight, number>>
  /** No tolls in this kingdom: the toll gate's hands waved the five through, with nothing in the box. */
  waved?: true
  /** The five's own road (docs/road.md): the second of a pair has the inner power talking and the outer at cards, and the wave turns
   * the town. A road from before the deal is the first of its pair in the first wave. */
  side?: 0 | 1
  wave?: number
  /** Sashes changed at the road's campfire (docs/rpg/definition.md, "Sashes"): they come into its fights, and into town. */
  sashes?: Partial<Record<HeroineId, Way>>
}
export type RoadCommand =
  | { do: 'take-pie' } | { do: 'leave-pie' } | { do: 'open-chest' } | { do: 'sit-down' }
  /** Settling with the talker: pay her, or send somebody to charm her. */
  | { do: 'pay' } | { do: 'flirt'; her: HeroineId }
  | { do: 'won'; fight: RoadFight } | { do: 'lost'; fight: RoadFight }
  /** Come back far stronger, and she waves the five through: settled, unfought, with nothing from her pockets. */
  | { do: 'waved'; fight: RoadFight }
  /** A sash, at the campfire: one sash, one woman, and never her own Way; `her: null` takes it back. */
  | { do: 'sash'; way: Way; her: HeroineId | null }

export function startRoad(party: readonly HeroineId[], seed: number, sheets: readonly Sheet[] = [], kingdom: Kingdom = 'aldenmark', waved = false, deal: RoadDeal = { side: 0, wave: 0 }): Road {
  return {
    seed: seed | 0, kingdom, party: [...party], ...(sheets.length && { sheets: [...sheets] }), gold: 0, pie: 'there', opened: [], won: waved ? ['toll'] : [], talker: 'there', losses: {}, ...(waved && { waved: true as const }),
    ...(deal.side && { side: deal.side }), ...(deal.wave && { wave: deal.wave }),
  }
}

/** Whether she's been dealt with, one way or another. */
export const settled = (road: Pick<Road, 'won' | 'talker'>, fight: RoadFight): boolean => (fight === 'talker' ? road.talker !== 'there' && road.talker !== 'cross' : road.won.includes(fight))
/** Whether the way from this screen on is clear. */
export const wayOnFrom = (road: Pick<Road, 'won' | 'talker'>, screen: number): boolean =>
  ROAD_FIGHTS.every((id) => THE_ROAD.foes[id].screen !== screen || !THE_ROAD.foes[id].inTheWay || settled(road, id))
/** Whether you can walk on into town. */
export const roadClear = (road: Pick<Road, 'won' | 'talker'>): boolean => [1, 2, 3].every((screen) => wayOnFrom(road, screen))

/** The chance a cheeky try on the talker comes off, out of 100: the town's own odds. */
export function talkerOdds(road: Pick<Road, 'sheets' | 'kingdom'>, her: HeroineId): number {
  const { manner } = sheetOf(her, road.sheets), { likes, ick } = tastesOf(road)
  return 50 + (manner === likes ? 35 : manner === ick ? -25 : 0)
}
/** Whether it comes off. It hangs on the road's seed and who went, so asking again never changes it. */
export function talkerComesOff(road: Pick<Road, 'seed' | 'sheets' | 'kingdom'>, her: HeroineId): boolean {
  const s = { dice: road.seed ^ 0x5bd1e995 }
  for (const c of her) s.dice = Math.imul(s.dice ^ c.charCodeAt(0), 0x01000193)
  roll(s)
  return roll(s) * 100 < talkerOdds(road, her)
}

export type RoadWhy = 'done' | 'gold' | 'not-hers' | 'too-soon' | 'nothing-there'
export function roadRefusal(road: Road, c: RoadCommand): RoadWhy | null {
  switch (c.do) {
    case 'take-pie': case 'leave-pie': return road.pie === 'there' ? null : 'done'
    case 'open-chest': return road.opened.includes('chest') ? 'done' : null
    case 'sit-down': return road.opened.includes('fire') ? 'done' : null
    case 'pay': return road.talker !== 'there' ? 'done' : road.gold < TALKER.price ? 'gold' : null
    case 'flirt': return road.talker !== 'there' ? 'done' : road.party.includes(c.her) ? null : 'not-hers'
    case 'won': return settled(road, c.fight) ? 'done' : null
    case 'lost': return settled(road, c.fight) ? 'done' : null
    case 'waved': return settled(road, c.fight) ? 'done' : null
    case 'sash': return !SASHES.includes(c.way) ? 'nothing-there' : c.her === null ? null : !road.party.includes(c.her) || sheetOf(c.her, road.sheets).way === c.way ? 'not-hers' : null
  }
}

export function roadStep(road: Road, c: RoadCommand): Road {
  if (roadRefusal(road, c)) return road
  switch (c.do) {
    case 'take-pie': return { ...road, pie: 'taken' }
    case 'leave-pie': return { ...road, pie: 'left' }
    case 'open-chest': return { ...road, opened: [...road.opened, 'chest'], gold: road.gold + CHEST_GOLD }
    case 'sit-down': return { ...road, opened: [...road.opened, 'fire'] }
    case 'pay': return { ...road, talker: 'paid', gold: road.gold - TALKER.price }
    case 'flirt': return { ...road, talker: talkerComesOff(road, c.her) ? 'charmed' : 'cross' }
    case 'won': {
      const after: Road = { ...road, won: [...road.won, c.fight], gold: road.gold + THE_ROAD.foes[c.fight].gold, ...(c.fight === 'talker' && { talker: 'beaten' as const }) }
      // A hand stopped for the pie, and that was the end of it.
      return c.fight === 'toll' && road.pie === 'taken' ? { ...after, pie: 'eaten' } : after
    }
    case 'lost': return { ...road, losses: { ...road.losses, [c.fight]: (road.losses[c.fight] ?? 0) + 1 } }
    case 'waved': return { ...road, won: [...road.won, c.fight], ...(c.fight === 'talker' && { talker: 'waved' as const }) }
    case 'sash': {
      const sashes = Object.fromEntries(Object.entries(road.sashes ?? {}).filter(([her, way]) => way !== c.way && her !== c.her)) as NonNullable<Road['sashes']>
      const next = c.her ? { ...sashes, [c.her]: c.way } : sashes
      const { sashes: _, ...rest } = road
      return Object.keys(next).length ? { ...rest, sashes: next } : rest
    }
  }
}

/** How a fight opens when you reach her (docs/rpg/definition.md, "How a fight starts is up to you"): from behind, or while she's
 * asleep, your five go first and every foe has a shield down. Face to face it's an ordinary start. `caught` is hers to say: she
 * saw you first, or you made her cross. */
export function openingOf(at: { foe: Point; faces: 'left' | 'right' | 'front' | 'back'; her: Point; asleep: boolean }): Opening {
  if (at.asleep) return 'behind'
  const look = { left: { x: -1, z: 0 }, right: { x: 1, z: 0 }, front: { x: 0, z: 1 }, back: { x: 0, z: -1 } }[at.faces]
  return (at.her.x - at.foe.x) * look.x + (at.her.z - at.foe.z) * look.z < -0.2 ? 'behind' : 'face'
}

const SEEDS: Readonly<Record<RoadFight, number>> = { toll: 7919, talker: 15731, cards: 27449 }
export function roadOrder(road: Road, fight: RoadFight, opening: Opening): QuestOrder {
  const how = fight === 'talker' && road.talker === 'cross' ? 'caught' : opening
  const tags = [...(how === 'face' ? [] : [how]), ...(fight === 'toll' && road.pie === 'taken' ? ['pie'] : [])]
  return {
    party: [...road.party], bonds: [], ...(road.sashes && { sashes: { ...road.sashes } }), ...(road.sheets?.length && { sheets: road.sheets }), encounter: [roadEncounter(road, fight), ...tags].join('+'),
    seed: (road.seed + SEEDS[fight] + (road.losses[fight] ?? 0) * 104729) | 0,
  }
}
