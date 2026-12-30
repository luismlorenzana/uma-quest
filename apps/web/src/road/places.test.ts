// docs/road.md. The road's places are real places: they parse, their doors come back, everybody worth touching can be walked up
// to, and whoever's in the way really is, because nobody walks through a person.
import { describe, expect, it } from 'vitest'
import { DRAWN_PIECES, parsePlace, placeGrid, placesProblems, type PlaceDesign } from '@luismlorenzana/uma-stage/place'
import { MAPS } from '@luismlorenzana/uma-life'
import { KINGDOMS, startTrip, STAND_INS, tripStep, type Trip } from '@quest/rules/battle'
import { stops } from '../world/places'
import { withRoad } from '../world/Walk'
import { standingIn } from './cast'
import { roadPlaces } from './places'

const HUB = MAPS.quest.areas[0]!.id, places = roadPlaces(HUB)
const design = (id: string) => places.find((p) => p.id === id)!
/** Every tile you can reach from where you come in, with these spots taken by somebody. */
function reach(place: PlaceDesign, taken: readonly string[], from = place.start): Set<string> {
  const tiles = taken.map((id) => place.spots.find((s) => s.id === id)!).map(({ x, z }) => ({ x, z })), grid = placeGrid(place, tiles), seen = new Set<string>(), queue = [[Math.floor(from.x), Math.floor(from.z)]]
  while (queue.length) {
    const [x, z] = queue.pop()! as [number, number], key = `${x},${z}`
    if (seen.has(key) || !grid.walkable(x, z)) continue
    seen.add(key); queue.push([x + 1, z], [x - 1, z], [x, z + 1], [x, z - 1])
  }
  return seen
}
/** Whether you can stand next to it. */
const beside = (seen: Set<string>, x: number, z: number) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dz]) => seen.has(`${x + dx!},${z + dz!}`))
const door = (place: PlaceDesign, id: string) => place.doors.find((d) => d.id === id)!
const trip = (): Trip => startTrip('party/1', STAND_INS.map((s) => s.id), 4)

describe('the road’s places', () => {
  it('parse, use only the kit’s pieces, and every door comes back, the hub’s way out included, on every kingdom’s road', () => {
    for (const k of KINGDOMS) for (const p of roadPlaces(HUB, k)) { expect(() => parsePlace(p), `${k} ${p.id}`).not.toThrow(); for (const prop of p.props) expect(DRAWN_PIECES, `${k} ${p.id} ${prop.piece}`).toContain(prop.piece) }
    const [street, ...rooms] = stops[0]!
    expect(placesProblems([...places, withRoad(street!), ...rooms])).toEqual([])
    expect(() => parsePlace(withRoad(street!))).not.toThrow()
  })
  it('have a spot for everybody the trip puts there', () => {
    let t = trip()
    t = tripStep(tripStep(t, { do: 'won', fight: 'toll' }), { do: 'road', command: { do: 'open-chest' } })
    t = tripStep(tripStep(t, { do: 'road', command: { do: 'pay' } }), { do: 'arrive' })
    for (const p of places) for (const s of standingIn(t, p.id)) expect(p.spots.map((x) => x.id), `${p.id} ${s.id}`).toContain(s.spot)
  })
  it('let you walk up to everybody, with whoever’s in the way standing by the way on', () => {
    const blocked: Record<string, string> = { 'road-1': 'toll', 'road-2': 'talker', 'cellar-1': 'shift', 'cellar-2': 'wade', 'cellar-3': 'eel' }
    const onward: Record<string, string> = { 'road-1': 'on', 'road-2': 'on', 'cellar-1': 'down', 'cellar-2': 'down', 'cellar-3': 'out' }
    for (const [id, who] of Object.entries(blocked)) {
      const p = design(id), everybody = p.spots.map((s) => s.id).filter((s) => s !== 'talker-aside'), on = door(p, onward[id]!), seen = reach(p, everybody)
      const spot = p.spots.find((s) => s.id === who)!
      expect(Math.hypot(spot.x - on.x, spot.z - on.z), `${id}: ${who} by the door`).toBeLessThan(3.6)
      for (const s of p.spots) expect(beside(seen, s.x, s.z), `${id} ${s.id}`).toBe(true)
    }
  })
  it('hide the chest in a nook off the road, and leave the card game where you can walk round it', () => {
    const p = design('road-2'), all = reach(p, ['cards', 'chest'])
    expect(beside(all, 23, 2)).toBe(true)
    expect(all.has('23,3')).toBe(false)
    const cards = p.spots.find((s) => s.id === 'cards')!
    expect(beside(all, cards.x, cards.z)).toBe(true)
  })
  it('put everybody in town on the street', () => {
    const p = design('town'), all = reach(p, p.spots.map((s) => s.id))
    for (const s of p.spots) expect(beside(all, s.x, s.z), s.id).toBe(true)
  })
})
