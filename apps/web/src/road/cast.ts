// docs/road.md. Who's standing where on the road, as the trip has it now: the foes nobody's settled, the townsfolk, and the
// things you can touch. Everything here is read from the trip; nothing's decided twice.
import { beaten, kingdomOfTrip, PERSON_IDS, ROADS, roadPowers, settled, talks, THE_ROAD, type Foe, type Power, type PersonId, type RoadFight, type Trip, type TripFight } from '@quest/rules/battle'
import { floorOf } from './places'

export type Thing = 'pie' | 'chest' | 'fire' | 'inn' | 'well' | 'hatch' | 'ladder' | 'tap' | 'plug' | 'kettle' | 'gate' | 'law'
export type Who =
  | { kind: 'foe'; fight: TripFight; asleep: boolean; watchful: boolean; look: Foe['look']; power: Power }
  | { kind: 'person'; person: PersonId }
  | { kind: 'thing'; thing: Thing }
export interface Standing { id: string; spot: string; who: Who; quiet?: boolean }

/** How each group looks from the road, and what it's doing. The road's two power groups are its kingdom's (`groupOf`). */
const GROUPS: Readonly<Record<TripFight, { look: Foe['look']; power: Power; asleep: boolean; watchful: boolean }>> = {
  toll: { look: 'sergeant', power: 'horde', asleep: true, watchful: false },
  talker: { look: 'darer', power: 'horde', asleep: false, watchful: false },
  cards: { look: 'clerk', power: 'covenant', asleep: false, watchful: true },
  bout: { look: 'sergeant', power: 'horde', asleep: false, watchful: false },
  shift: { look: 'hand', power: 'horde', asleep: false, watchful: true },
  nap: { look: 'sergeant', power: 'horde', asleep: true, watchful: false },
  wade: { look: 'sergeant', power: 'horde', asleep: false, watchful: true },
  eel: { look: 'brewer', power: 'horde', asleep: false, watchful: false },
  // A boss waits to be faced, as the dungeon's does.
  bridge: { look: 'toll', power: 'horde', asleep: false, watchful: false },
  lieutenant: { look: 'horde-lieutenant', power: 'horde', asleep: false, watchful: false },
  defend: { look: 'hand', power: 'horde', asleep: false, watchful: false },
  winback: { look: 'hand', power: 'horde', asleep: false, watchful: false },
}
/** Who leads each power's line-up, as she's drawn. */
const LEADS: Readonly<Record<Power, Foe['look']>> = {
  horde: 'darer', covenant: 'clerk', ember: 'dragon', velvet: 'dancer', fang: 'leader', thorn: 'gardener', umbral: 'shade', rime: 'bride', dominion: 'singer', tails: 'face',
}
function groupOf(trip: Trip, fight: TripFight) {
  // The road's own talker and card players (docs/road.md, "Each five's own road"); the bridge's champion is always the outer power's.
  const def = ROADS[kingdomOfTrip(trip)], on = roadPowers(trip.road)
  const power = fight === 'talker' ? on.talker : fight === 'cards' ? on.cards : fight === 'bridge' && def.outer !== 'horde' ? def.outer : null
  return power ? { ...GROUPS[fight], power, look: LEADS[power] } : GROUPS[fight]
}
const thing = (what: Thing, spot: string = what): Standing => ({ id: `thing:${what}`, spot, who: { kind: 'thing', thing: what } })

export function standingIn(trip: Trip, place: string): Standing[] {
  const foe = (fight: TripFight, spot: string = fight): Standing => ({ id: `foe:${fight}`, spot, who: { kind: 'foe', fight, ...groupOf(trip, fight) } })
  const { road, below } = trip, onRoad = (f: RoadFight) => (settled(road, f) ? [] : [foe(f)])
  switch (place) {
    case 'road-1': return [...(road.pie === 'there' ? [thing('pie')] : []), ...onRoad('toll')]
    case 'road-2': return [
      ...(road.talker === 'there' || road.talker === 'cross' ? [foe('talker')] : road.talker === 'beaten' ? [] : [{ ...foe('talker', 'talker-aside'), quiet: true }]),
      ...onRoad('cards'), ...(road.opened.includes('chest') ? [] : [thing('chest')]),
    ]
    case 'road-3': return [{ ...thing('fire'), ...(road.opened.includes('fire') && { quiet: true }) }]
    case 'town': {
      const town = below?.town
      return [
        thing('hatch'), thing('inn'), ...(town?.stash === 'known' ? [thing('well')] : []), ...(trip.law ? [thing('law')] : []),
        ...PERSON_IDS.map((person): Standing => ({ id: `person:${person}`, spot: person, who: { kind: 'person', person }, ...(town && !talks(town, person) && { quiet: true }) })),
      ]
    }
    case 'gate': return [thing('gate'), ...(beaten(trip, 'bridge') ? [] : [foe('bridge')])]
  }
  const floor = floorOf(place), cellar = below?.cellar
  if (!floor || !cellar) return []
  const left = (f: TripFight) => (cellar.won.includes(f as never) ? [] : [foe(f)])
  if (floor === 1) return [thing('ladder'), ...(cellar.tap ? [] : [thing('tap')]), ...left('shift'), ...left('nap'), ...(cellar.chest ? [] : [thing('chest')])]
  if (floor === 2) return [thing('ladder'), ...(cellar.plug === 'pulled' || cellar.won.includes('eel') ? [] : [thing('plug')]), ...left('wade')]
  return [thing('kettle'), ...left('eel')]
}

/** Who's on which screen, for the road's own groups. */
export const screenOf = (fight: RoadFight): string => `road-${THE_ROAD.foes[fight].screen}`
