// Each five's own road (docs/road.md, "Each five's own road"): dealt from its kingdom's by its side of its sister pair and its wave, so
// no two of the forty are the same.
import { describe, expect, test } from 'vitest'
import { dealOf, dealtFives, encounterOf, peopleOf, PERSON_IDS, roadEncounter, roadPowers, ROADS, STAND_INS, startTrip, talkerOdds, tripStep, type Trip } from './index'

const five = STAND_INS.map((s) => s.id)
const into = (t: Trip): Trip => tripStep({ ...t, road: { ...t.road, won: ['toll', 'talker'], talker: 'beaten' } }, { do: 'arrive' })

describe('the deal', () => {
  test('the first of a pair (odd fives) and the second, and the four waves of ten', () => {
    expect([dealOf(1), dealOf(2), dealOf(11), dealOf(22), dealOf(40)]).toEqual([{ side: 0, wave: 0 }, { side: 1, wave: 0 }, { side: 0, wave: 1 }, { side: 1, wave: 2 }, { side: 1, wave: 3 }])
  })
  test('the second of a pair has the inner power talking and the outer at cards, with the inner talker’s tastes', () => {
    const first = startTrip('party/1', five, 1, [], 'aldenmark').road, second = startTrip('party/2', five, 1, [], 'aldenmark').road
    expect(roadPowers(first)).toEqual({ talker: 'horde', cards: 'covenant' })
    expect(roadPowers(second)).toEqual({ talker: 'covenant', cards: 'horde' })
    expect([roadEncounter(second, 'talker'), roadEncounter(second, 'cards')]).toEqual(['road.covenant', 'road.horde'])
    // The Covenant's talker goes for the earnest.
    const earnest = STAND_INS.find((s) => s.manner === 'earnest')
    if (earnest) expect(talkerOdds(second, earnest.id)).toBe(85)
    for (const k of Object.keys(ROADS) as (keyof typeof ROADS)[]) {
      const road = startTrip('party/2', five, 1, [], k).road
      for (const f of ['talker', 'cards'] as const) expect(() => encounterOf({ encounter: roadEncounter(road, f) })).not.toThrow()
    }
  })
  test('the wave turns the town one more step: who goes for whom, and who holds which crack', () => {
    const one = into(startTrip('party/1', five, 1, [], 'aldenmark')).below!.town, eleven = into(startTrip('party/11', five, 1, [], 'aldenmark')).below!.town
    expect([one.wave, eleven.wave]).toEqual([undefined, 1])
    const a = peopleOf(one), b = peopleOf(eleven)
    expect(PERSON_IDS.some((id) => a[id].likes !== b[id].likes)).toBe(true)
    const crack = (p: typeof a, who: 'clerk' | 'smith' | 'mum') => Object.values(p[who].deals).find((d) => d?.prize.kind === 'crack')?.prize
    expect(crack(a, 'clerk')).not.toEqual(crack(b, 'clerk'))
  })
  test('no two of the forty roads are the same, and a road from before the deal is the first of its pair in the first wave', () => {
    const seen = new Set(dealtFives().map(({ number, kingdom }) => {
      const t = into(startTrip(`party/${number}`, five, 1, [], kingdom)), town = peopleOf(t.below!.town)
      return JSON.stringify([kingdom, roadPowers(t.road), PERSON_IDS.map((id) => [town[id].likes, town[id].ick, Object.values(town[id].deals).map((d) => d?.prize.kind === 'crack' && d.prize.crack)])])
    }))
    expect(seen.size).toBe(40)
    const old = { ...startTrip('party/12', five, 1, [], 'aldenmark').road }
    delete old.side; delete old.wave
    expect(roadPowers(old)).toEqual(roadPowers(startTrip('party/1', five, 1, [], 'aldenmark').road))
  })
})
