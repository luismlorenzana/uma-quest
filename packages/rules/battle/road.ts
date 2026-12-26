// The Toll Road (docs/rpg/definition.md): one stretch you walk, from the end of her street to the toll gate. The map is data,
// the state is small and plain, and a command the rules won't take changes nothing.
import type { BattleOrder, HeroineId } from './contracts'
import type { Opening } from './encounters'
import { STAND_INS } from './kinds'

export type FightId = 'hands' | 'gate'
export type SpotId = 'pie' | 'chest' | 'fire'
export interface Point { x: number; z: number }
export interface Box { x: number; z: number; w: number; d: number }
/** Somebody standing about: where, how far she sees, and which way she looks for how long. */
export interface Post extends Point {
  sees: number
  looks: readonly { way: 1 | -1; for: number }[]
  /** Nobody walks past here until she's settled; null when she isn't in the way. */
  bars: number | null
}

/** Metres. x runs along the road, away from town; z runs from the hedges (negative) to you. */
export const TOLL_ROAD = {
  start: { x: 3, z: 0.6 } as Point,
  end: 82,
  /** Nobody walks past the fire with only two. */
  fireside: 58.5,
  /** Where she may walk: the road and its verges, a nook behind the hedge, and a way round behind the gate. */
  open: [
    { x: 41, z: 0.2, w: 84, d: 6 },
    { x: 44.5, z: -5.6, w: 6.6, d: 3.6 }, { x: 43.2, z: -3.5, w: 1.5, d: 2.2 },
    { x: 61.6, z: -3.9, w: 1.6, d: 3 }, { x: 69.6, z: -5.6, w: 17.6, d: 1.7 }, { x: 77.6, z: -3.9, w: 1.6, d: 3 },
  ] as readonly Box[],
  /** What's in her way. */
  solid: [
    { x: 21.5, z: 2.1, w: 3, d: 1.8 }, { x: 25, z: -2.0, w: 2.2, d: 1.5 }, { x: 34, z: 1.9, w: 1.4, d: 1.4 },
    { x: 55, z: -0.9, w: 1.5, d: 1.2 }, { x: 66, z: 2.4, w: 2.2, d: 1.4 },
  ] as readonly Box[],
  spots: { pie: { x: 15.4, z: -2.2 }, chest: { x: 46.4, z: -5.9 }, fire: { x: 55, z: 0.7 } } as Readonly<Record<SpotId, Point>>,
  /** The two in the road look one way, then the other. The four stand behind their gate, and only ever look down the road. */
  fights: {
    hands: { x: 29.5, z: 0.3, sees: 6, looks: [{ way: -1, for: 3.4 }, { way: 1, for: 2.6 }], bars: 31.5 },
    gate: { x: 70.5, z: 0.1, sees: 6.5, looks: [{ way: -1, for: 1 }], bars: 68.4 },
  } as Readonly<Record<FightId, Post & { bars: number }>>,
} as const
/** Half as wide as she is. */
const GIRTH = 0.32

const inside = (p: Point, b: Box, grow: number): boolean => Math.abs(p.x - b.x) <= b.w / 2 + grow && Math.abs(p.z - b.z) <= b.d / 2 + grow

export interface Road {
  seed: number
  leader: HeroineId
  /** The leader first. Two set out, and five leave the fire. */
  party: HeroineId[]
  gold: number
  pie: 'there' | 'left' | 'taken' | 'eaten'
  opened: SpotId[]
  won: FightId[]
  losses: Partial<Record<FightId, number>>
}
export type RoadCommand =
  | { do: 'take-pie' } | { do: 'leave-pie' } | { do: 'open-chest' } | { do: 'sit-down' }
  | { do: 'won'; fight: FightId } | { do: 'lost'; fight: FightId }

export const CHEST_GOLD = 40
export const TOLL_BOX = 25

/** She sets out with one friend: the next of the five. */
export function startRoad(leader: HeroineId, seed: number): Road {
  const five = STAND_INS.map((s) => s.id), at = five.indexOf(leader)
  return { seed: seed | 0, leader, party: [leader, five[(at + 1) % five.length]!], gold: 0, pie: 'there', opened: [], won: [], losses: {} }
}

/** Whether she can stand here now. An unsettled fight bars the road itself, and not the way round. */
export function canStand(road: Pick<Road, 'won' | 'party'>, p: Point): boolean {
  if (!TOLL_ROAD.open.some((b) => inside(p, b, -GIRTH + 0.3)) || TOLL_ROAD.solid.some((b) => inside(p, b, GIRTH))) return false
  if (p.x < 0.6 || p.x > TOLL_ROAD.end || (road.party.length < 5 && p.x > TOLL_ROAD.fireside)) return false
  return !(['hands', 'gate'] as const).some((id) => !road.won.includes(id) && Math.abs(p.x - TOLL_ROAD.fights[id].bars) < 0.4 && p.z > -3.4)
}

/** Which way they're looking, `t` seconds in. */
export const looking = (id: FightId, t: number): 1 | -1 => lookingFrom(TOLL_ROAD.fights[id], t)
export function lookingFrom({ looks }: Pick<Post, 'looks'>, t: number): 1 | -1 {
  const round = looks.reduce((n, l) => n + l.for, 0)
  let left = t % round
  for (const l of looks) { if (left < l.for) return l.way; left -= l.for }
  return looks[0]!.way
}
/** Whether they see her: in front of them, near enough, and not off to the side. */
export const sees = (id: FightId, t: number, p: Point): boolean => seesFrom(TOLL_ROAD.fights[id], t, p)
export function seesFrom(f: Post, t: number, p: Point): boolean {
  const dx = (p.x - f.x) * lookingFrom(f, t), dz = Math.abs(p.z - f.z)
  return dx > 0 && Math.hypot(dx, dz) < f.sees && dz < dx * 1.2
}
/** How a fight opens when they meet (docs/rpg/definition.md, "The road"): `seen` is whether they'd noticed her, and `facing`
 * which way she was looking. */
export function openingOf(at: { seen: boolean; foe: Point; her: Point; facing: 1 | -1 }): Opening {
  if (!at.seen) return 'behind'
  return (at.foe.x - at.her.x) * at.facing < -0.2 ? 'caught' : 'face'
}

export function fightOrder(road: Road, id: FightId, opening: Opening): BattleOrder {
  const tries = road.losses[id] ?? 0
  const tags = [...(opening === 'face' ? [] : [opening]), ...(id === 'gate' && road.pie === 'taken' ? ['pie'] : [])]
  return { party: [...road.party], bonds: [], encounter: [id === 'hands' ? 'road.two' : 'road.five', ...tags].join('+'), seed: (road.seed + (id === 'gate' ? 7919 : 0) + tries * 104729) | 0 }
}

export function roadStep(road: Road, c: RoadCommand): Road {
  switch (c.do) {
    case 'take-pie': return road.pie === 'there' ? { ...road, pie: 'taken' } : road
    case 'leave-pie': return road.pie === 'there' ? { ...road, pie: 'left' } : road
    case 'open-chest': return road.opened.includes('chest') ? road : { ...road, opened: [...road.opened, 'chest'], gold: road.gold + CHEST_GOLD }
    case 'sit-down': return !road.won.includes('hands') || road.party.length > 2 ? road : { ...road, opened: [...road.opened, 'fire'], party: [...road.party, ...STAND_INS.map((s) => s.id).filter((id) => !road.party.includes(id))].slice(0, 5) }
    case 'won': {
      if (road.won.includes(c.fight) || (c.fight === 'gate' && road.party.length < 5)) return road
      return { ...road, won: [...road.won, c.fight], ...(c.fight === 'gate' && { gold: road.gold + TOLL_BOX, pie: road.pie === 'taken' ? 'eaten' as const : road.pie }) }
    }
    case 'lost': return road.won.includes(c.fight) ? road : { ...road, losses: { ...road.losses, [c.fight]: (road.losses[c.fight] ?? 0) + 1 } }
  }
}
