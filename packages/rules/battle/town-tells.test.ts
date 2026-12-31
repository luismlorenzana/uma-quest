// What the town tells you follows its own deal (docs/road.md, "Each five's own road"; docs/rpg/definition.md, "The first town"): the
// talker's tip names the porter's type as this five's town has her and marks it known; the clerk's Read has one of the bridge boss's
// weaknesses known from the start; and the first town's other holdings land as the definition says.
import { describe, expect, test } from 'vitest'
import { castleOrder, PEOPLE, prepare, sheetOf, STAND_INS, startTown, startTrip, townOf, townStep, tripStep, type Trip, type Way } from './index'

const ids = STAND_INS.map((s) => s.id), by = (way: Way) => ids.find((id) => sheetOf(id).way === way)!

describe('the talker’s tip', () => {
  test('names the porter’s type as a turned town has her, and the town knows it', () => {
    const turned = townOf('corvenna', 1).porter.likes
    expect(turned).not.toBe(PEOPLE.porter.likes)
    const trip = startTrip('party/3', ids, 3, [], 'corvenna'), road = { ...trip.road, wave: 1, won: ['toll', 'talker'] as never, talker: 'paid' as const }
    const there = tripStep({ ...trip, road }, { do: 'arrive' }).below!.town
    expect(there.wave).toBe(1)
    expect(there.known).toContain('porter')
    // Fought, she tells you nothing.
    const fought = tripStep({ ...trip, road: { ...road, talker: 'beaten' } }, { do: 'arrive' }).below!.town
    expect(fought.known).not.toContain('porter')
  })
})

describe('the clerk’s Read', () => {
  const atGate = (weakness: boolean): Trip => {
    const trip = startTrip('party/1', ids, 1), town = { ...startTown({ seed: 1, leader: ids[0]!, party: ids, gold: 40, pie: 'there' }), weakness }
    return { ...trip, beat: 'gate', below: { town, cellar: { floor: 3, won: ['shift', 'wade', 'eel'], vitals: {}, tap: true, plug: 'left', chest: true, losses: {}, rested: false } } }
  }
  test('has one of the bridge boss’s weaknesses known from the start', () => {
    const read = castleOrder(atGate(true), 'bridge', 'face'), boss = prepare(read).foes.find((f) => f.boss)!
    expect(read.encounter).toContain('+read')
    expect(boss.known).toHaveLength(1)
    expect(boss.weak).toContain(boss.known[0])
    expect(prepare(castleOrder(atGate(false), 'bridge', 'face')).foes.find((f) => f.boss)!.known).toEqual([])
  })
})

describe('the first town’s other holdings', () => {
  const town = () => ({ ...startTown({ seed: 1, leader: ids[0]!, party: ids, gold: 200, pie: 'there' }), scandal: 2 as const })
  test('the barkeep tells you everybody’s type, the washerwoman’s pockets and her company, the artist’s stash and the guard’s bet', () => {
    const t = town()
    expect(townStep(t, { do: 'try', who: 'barkeep', her: by('mage'), way: 'mage', how: 'properly' }).known).toEqual(expect.arrayContaining(Object.keys(PEOPLE)))
    const pockets = townStep(t, { do: 'try', who: 'washerwoman', her: by('spellblade'), way: 'spellblade', how: 'properly' })
    expect(pockets.gold).toBe(t.gold - 10 + 40)
    expect(townStep(t, { do: 'try', who: 'washerwoman', her: by('summoner'), way: 'summoner', how: 'properly' }).guest).toBe(true)
    expect(townStep(t, { do: 'try', who: 'artist', her: by('mage'), way: 'mage', how: 'properly' }).stash).toBe('known')
    expect(townStep(t, { do: 'try', who: 'guard', her: by('warrior'), way: 'warrior', how: 'properly' }).gold).toBe(t.gold - 10 + 30)
  })
})
