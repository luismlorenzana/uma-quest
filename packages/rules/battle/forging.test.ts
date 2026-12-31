// Forging together (docs/upkeep.md, "Forging together"): at a crowned castle's home, two of its own five work the forge's grade-raise
// with the kingdom's materials. It costs the raise and nothing more, and Life hears it as a moment they shared, told in the next fight
// they're both in.
import { createRules, type Save } from '@luismlorenzana/uma-engine'
import type { StoresState } from '@luismlorenzana/uma-life'
import { describe, expect, test } from 'vitest'
import { GATHER, kingdom, prepare, rpg, STAND_INS, startTrip, type RpgCommand, type RpgState, type Trip } from './index'

const five = STAND_INS.map((s) => s.id)
const life = { id: 'life', version: 1, start: () => null, apply: () => ({ state: null }), hear: (s: null) => s,
  bond: (_: null, heroine: string) => ({ heroine, tier: 'met' as const, bar: 50, lights: 0 as const, earned: { friend: false, trusted: false, dating: false, trueLove: false }, perks: { friend: false, trusted: false, dating: false, trueLove: false }, ties: [] }) }
const rules = createRules('quest', [life, rpg, kingdom])
const rpgOf = (s: Save) => s.state['rpg'] as RpgState, storesOf = (s: Save) => s.state['stores'] as StoresState
const send = (s: Save, c: RpgCommand): Save => rules.send(s, c as never, 1)
const town = { seed: 1, leader: five[0]!, party: five, gold: 0, pie: 'there', scandal: 0, known: [], met: [], sashes: {}, done: [], blown: [], cracks: [], key: false, weakness: false, bargain: false, tab: false, guest: false, stash: 'unknown', errand: false, bag: [], bouts: 0 }
const home: Trip = { ...startTrip('party/1', five, 1), beat: 'crowned', law: 'law/own-1', below: { town, cellar: { floor: 1, vitals: {}, tap: false, plug: 'in', chest: false, won: [], losses: {}, rested: false } } as never }
function begin(trip: Trip = home, materials = 10): Save {
  const s = rules.begin({ owner: 'me', player: { name: 'Rook' } as never, packs: [], id: 'one', seed: 'seed', at: 0 } as never)
  return { ...s, state: { ...s.state, rpg: { ...rpgOf(s), trips: { [trip.id]: trip } }, stores: { ...storesOf(s), have: { rations: 10, materials } } } }
}
const pair = [five[0]!, five[1]!] as const
const together = (s: Save, with2: readonly [string, string] = pair, by: 'materials' | 'gold' = 'materials') => send(s, { type: 'rpg/forge', road: 'party/1', kind: 'axe', with: by, together: with2 as never })

describe('forging together', () => {
  test('spends the raise’s materials and nothing more, and raises the grade', () => {
    const s = together(begin())
    expect(rpgOf(s).armoury!.axe).toBe(2)
    expect(storesOf(s).have.materials).toBe(10 - (GATHER.forge + 1))
    expect(rpgOf(s).forged).toEqual(pair)
  })
  test('tells the moment in the next fight they’re both in, once', () => {
    let s = together(begin())
    s = send(s, { type: 'rpg/begin', word: 'look:forge', encounter: 'road.horde', party: five })
    const order = rpgOf(s).fight!.order
    expect(order.forged).toEqual([...pair])
    expect(prepare(order).moments).toContainEqual({ kind: 'shared-forge', by: pair[0], whom: pair[1] })
    // A fight without one of them doesn't tell it.
    const without = send(together(begin()), { type: 'rpg/begin', word: 'look:other', encounter: 'road.horde', party: [five[0]!, five[2]!] })
    expect(rpgOf(without).fight!.order.forged).toBeUndefined()
  })
  test('is refused without two of the castle’s own five, with too few materials, away from a crowned home, or for gold', () => {
    expect(() => together(begin(), [pair[0], pair[0]])).toThrow()
    expect(() => together(begin(), [pair[0], 'somebody-else'])).toThrow()
    expect(() => together(begin(home, 1))).toThrow()
    expect(() => together(begin({ ...home, beat: 'town' }))).toThrow()
    expect(() => together(begin(), pair, 'gold')).toThrow()
  })
})
