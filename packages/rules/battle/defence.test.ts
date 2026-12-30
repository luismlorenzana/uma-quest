// The castle defended, as a siege (docs/siege.md, "The castle defended, as a siege"): its kingdom's outer power at the castle's own
// posts, no cracks, the steward on the walls, the garrison's stores, and held or let go and won back.
import { createRules, type Save } from '@luismlorenzana/uma-engine'
import type { StoresState } from '@luismlorenzana/uma-life'
import { describe, expect, test } from 'vitest'
import { adviseSiege, kingdom, LAW, ROADS, rpg, siegeStep, STAND_INS, startTrip, tripRefusal, tripStep, UPKEEP, type Kingdom, type RpgCommand, type RpgState, type Siege, type Trip } from './index'

const five = STAND_INS.map((s) => s.id)
const life = { id: 'life', version: 1, start: () => null, apply: () => ({ state: null }), hear: (s: null) => s,
  bond: (_: null, heroine: string) => ({ heroine, tier: 'met' as const, bar: 0, lights: 0 as const, earned: { friend: false, trusted: false, dating: false, trueLove: false }, perks: { friend: false, trusted: false, dating: false, trueLove: false }, ties: [] }) }
const rules = createRules('quest', [life, rpg, kingdom])
const rpgOf = (s: Save) => s.state['rpg'] as RpgState, storesOf = (s: Save) => s.state['stores'] as StoresState & { stewards?: Record<string, string> }
const send = (s: Save, c: RpgCommand): Save => rules.send(s, c, 1)
const castle = (k: Kingdom = 'aldenmark', more: Partial<Trip> = {}): Trip => ({ ...startTrip('party/1', five, 1, [], k), beat: 'crowned', law: 'law/own-1', attack: { now: 'coming', losses: {} }, ...more })
function begin(trip: Trip, have?: Partial<Record<'rations' | 'materials', number>>, stewards?: Record<string, string>): Save {
  const s = rules.begin({ owner: 'me', player: { name: 'Rook' } as never, packs: [], id: 'one', seed: 'seed', at: 0 } as never)
  return { ...s, state: { ...s.state, rpg: { ...rpgOf(s), trips: { [trip.id]: trip } }, stores: { ...storesOf(s), have: { ...storesOf(s).have, ...have }, ...(stewards && { stewards }) } } }
}
const guard = (s: Save) => send(s, { type: 'rpg/trip', road: 'party/1', command: { do: 'guard' } })
const tripOf = (s: Save) => rpgOf(s).trips!['party/1']!
function play(s: Siege, careful: boolean): Siege {
  for (let n = 0; n < 20 && !s.over; n++) for (const c of careful ? adviseSiege(s) : [{ do: 'hold' as const }]) s = siegeStep(s, c)
  return s
}

describe('the castle defended', () => {
  test('begins only when the power’s come back, as a siege of its kingdom’s outer power at the castle’s posts, with no cracks', () => {
    expect(tripRefusal({ ...castle(), attack: { now: 'held', losses: {} } }, { do: 'guard' })).toBe('not-now')
    const g = tripOf(guard(begin(castle('sunreach'), { rations: 9, materials: 9 }))).guard!
    expect(g).toMatchObject({ power: ROADS.sunreach.outer, cracks: [], round: 1 })
  })
  test('takes the garrison’s stores from the kingdom’s, and every post holds less for each store short', () => {
    const full = guard(begin(castle(), { rations: 9, materials: 9 }))
    expect(storesOf(full).have).toEqual({ rations: 9 - UPKEEP.walls.rations, materials: 9 - UPKEEP.walls.materials })
    const short = guard(begin(castle(), { rations: 0, materials: 0 }))
    expect(tripOf(short).guard!.weak).toBe(2 * UPKEEP.short)
  })
  test('has the castle’s steward on the walls, and its own levy', () => {
    const posted = tripOf(guard(begin(castle(), { rations: 9, materials: 9 }, { 'party/1': five[0]! }))).guard!
    expect(posted.guests).toBe(1)
    const levied = tripOf(guard(begin(castle('aldenmark', { lawKind: 'levy' }), { rations: 9, materials: 9 }))).guard!
    expect(levied.sturdy).toBe(LAW.levy.gate)
  })
  test('held, the power goes home for good, told once and paid as a boss; lost, the gate can be let go and won back', () => {
    let s = guard(begin(castle(), { rations: 9, materials: 9 }))
    const held = { ...tripOf(s), guard: { ...tripOf(s).guard!, over: 'held' as const } }
    s = { ...s, state: { ...s.state, rpg: { ...rpgOf(s), trips: { 'party/1': held } } } }
    const after = send(s, { type: 'rpg/trip', road: 'party/1', command: { do: 'held-it' } })
    expect(tripOf(after).attack!.now).toBe('held')
    expect(rpgOf(after).won).toContain('defend/party/1')
    const lost = { ...castle(), guard: { ...tripOf(s).guard!, over: 'lost' as const } }
    expect(tripRefusal(lost, { do: 'let-the-gate-go' })).toBeNull()
    expect(tripStep(lost, { do: 'let-the-gate-go' }).attack!.now).toBe('let-go')
    expect(tripRefusal(castle(), { do: 'held-it' })).toBe('not-now')
  })
  test('a careful player holds each kingdom’s defence between 3 in 5 and 19 in 20 with the garrison stocked, and nobody without the Crown', () => {
    for (const k of Object.keys(ROADS) as Kingdom[]) {
      let careful = 0, none = 0
      for (let i = 0; i < 200; i++) {
        const at = castle(k), g = tripStep({ ...at, road: { ...at.road, seed: i * 7919 + 3 } }, { do: 'guard' }).guard!
        if (play(g, true).over === 'held') careful++
        if (play(g, false).over === 'held') none++
      }
      expect(careful / 200, k).toBeGreaterThanOrEqual(0.6)
      expect(careful / 200, k).toBeLessThanOrEqual(0.95)
      expect(none, k).toBe(0)
    }
  })
})
