// docs/world.md. Check the actual kit, doors and seating, including the list on a phone without WebGL.
import { describe, expect, it } from 'vitest'
import { DRAWN_PIECES, parsePlace, placesProblems, seatPeople } from '@luismlorenzana/uma-stage/place'
import { MAPS } from '@luismlorenzana/uma-life'
import { stops } from './places'
import { courts } from './Map'

describe('the map', () => {
  it('keeps seats and strongholds separate from courts and academies', () => {
    expect(courts).toHaveLength(5)
    expect(new Set(courts.flatMap(c => [c.id, c.school, ...c.districts.map(d => d.id)])).size).toBe(60)
    for (const court of courts) {
      expect(court.districts.filter(d => d.role === 'Seat')).toHaveLength(8)
      expect(court.districts.slice(8).map(d => d.role)).toEqual(['Border keep', 'Court keep'])
    }
  })

  it('connects each street to all its rooms and seats everyone at their assigned stop', () => {
    for (const [i, area] of MAPS.quest.areas.entries()) {
      const designs = stops[i]!.map(parsePlace)
      expect(placesProblems(designs)).toEqual([])
      expect(designs[0]?.id).toBe(area.id)
      for (const design of designs) {
        for (const prop of design.props) expect(DRAWN_PIECES).toContain(prop.piece)
      }
      for (const spot of area.spots) {
        const room = designs.find(d => d.spots.some(s => s.id === spot.id))!
        expect(room.id).toBe(spot.indoors ? spot.id : area.id)
        expect(seatPeople(room, 'morning', [{ id: 'guest', spot: spot.id }]).seated.get('guest')?.id).toBe(spot.id)
      }
    }
  })
})
