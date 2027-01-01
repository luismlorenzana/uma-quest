// docs/road.md, "Walking": the four behind follow whoever leads; the followers take turns with a bubble as you walk, never whoever
// leads; who in the five could help shows within reach, before you've said a word; swapping the leader changes how the town greets
// you; one button says what it'll do; and the pin and the road map find the way.
import { describe, expect, it } from 'vitest'
import { PERSON_IDS, sheetOf, STAND_INS, startCellar, startTown, startTrip, talks, volunteers, type Trip, type Way } from '@quest/rules/battle'
import type { Standing } from './cast'
import { bubbleFor, buttonFor, couldHelp, followersOf, pinFor, seenOn } from './walking'
import { BUTTON, GREETED, WALKING } from './words-road'

const five = STAND_INS.map((s) => s.id), wayOf = (id: string): Way => sheetOf(id).way
const fresh = startTrip('party/1', five, 1), setOut: Trip = { ...fresh, road: { ...fresh.road, won: [], talker: 'there' } }
const town = startTown({ seed: 1, leader: five[0]!, party: five, gold: 0, pie: 'there' })
const below = (won: Trip['road']['won']): Trip => ({ ...setOut, beat: 'dungeon', road: { ...setOut.road, won, talker: 'paid' }, below: startCellar(town) })

describe('the five walking', () => {
  it('has the four behind whoever leads follow her, in the five’s order, and a swap changes who follows', () => {
    expect(followersOf(five, five[0]!)).toEqual(five.slice(1))
    expect(followersOf(five, five[2]!)).toEqual([five[0], five[1], five[3], five[4]])
    expect(followersOf(five, five[2]!)).not.toContain(five[2])
  })
})

describe('the five’s bubbles', () => {
  it('come from the followers in turn, never whoever leads, each with her Way’s lines', () => {
    const leader = five[2]!, said = Array.from({ length: 8 }, (_, n) => bubbleFor(five, leader, n, wayOf)!)
    expect(said.map((b) => b.who)).not.toContain(leader)
    expect(new Set(said.slice(0, 4).map((b) => b.who)).size).toBe(4)
    for (const b of said) expect(WALKING[wayOf(b.who)]).toContain(b.text)
    expect(said[4]!.text).not.toBe(said[0]!.text)
    expect(bubbleFor([leader], leader, 0, wayOf)).toBeNull()
  })
})

describe('who could help', () => {
  it('is whoever in the five has a deal with her, each once, and nobody when she won’t talk', () => {
    const town = startTown({ seed: 1, leader: five[0]!, party: five, gold: 0, pie: 'there' })
    const who = PERSON_IDS.find((p) => volunteers(town, p).length)!
    const helpers = couldHelp(town, who)
    expect(helpers.length).toBeGreaterThan(0)
    expect(new Set(helpers).size).toBe(helpers.length)
    expect(helpers.every((her) => volunteers(town, who).some((o) => o.her === her))).toBe(true)
  })
  it('is nobody for somebody who won’t talk', () => {
    const quiet = PERSON_IDS.find((p) => !talks(town, p))!
    expect(couldHelp(town, quiet)).toEqual([])
  })
})

describe('the leader', () => {
  it('is greeted her own way: swap her, and the town says something else', () => {
    const ways = new Set(five.map((id) => GREETED[wayOf(id)]('The smith', 'Her')))
    expect(ways.size).toBe(five.length)
  })
})

describe('the one button', () => {
  const at = (who: Standing['who']): Standing => ({ id: 'x', spot: 'x', who })
  it('says what it’ll do: talk to somebody, a bad idea to pick a fight, open, climb', () => {
    expect(buttonFor(at({ kind: 'person', person: PERSON_IDS[0]! }), setOut, 1)).toBe(BUTTON.talk)
    expect(buttonFor(at({ kind: 'thing', thing: 'chest' }), setOut, 1)).toBe(BUTTON.open)
    expect(buttonFor(at({ kind: 'thing', thing: 'ladder' }), setOut, 1)).toBe(BUTTON.climb)
    const foe = (fight: 'toll' | 'talker'): Standing['who'] => ({ kind: 'foe', fight, asleep: false, watchful: false, look: 'toll', power: 'horde' } as unknown as Standing['who'])
    expect(buttonFor(at(foe('toll')), setOut, 1)).toBe(BUTTON.fight)
    expect(buttonFor(at(foe('talker')), setOut, 1)).toBe(BUTTON.talk)
    expect(buttonFor(at(foe('toll')), setOut, 99)).toBe(BUTTON.talk)
  })
})

describe('finding the way', () => {
  it('pins the way on: the road’s next screen, the cellar’s hatch once the key’s found, the way down, the gate', () => {
    expect(pinFor(setOut, 'road-1')).toEqual({ door: 'on' })
    expect(pinFor(setOut, 'road-3')).toEqual({ door: 'town' })
    expect(pinFor(below([]), 'town')).toBeUndefined()
    expect(pinFor({ ...below([]), below: { ...below([]).below!, town: { ...town, key: true } } }, 'town')).toEqual({ spot: 'hatch' })
    expect(pinFor(below([]), 'cellar-2')).toEqual({ door: 'down' })
    expect(pinFor(below([]), 'cellar-3')).toEqual({ door: 'out' })
    expect(pinFor(below([]), 'gate')).toEqual({ spot: 'gate' })
  })
  it('fills the road map in as far as the trip’s got, whatever’s been walked into, and here, so a reload keeps it', () => {
    expect(seenOn(setOut, [], 'road-1')).toEqual(['road-1'])
    expect(seenOn(setOut, ['road-2'], 'road-1').sort()).toEqual(['road-1', 'road-2'])
    const down = seenOn(below(['toll']), [], 'cellar-1')
    expect(down).toEqual(expect.arrayContaining(['road-1', 'road-2', 'road-3', 'town', 'cellar-1']))
    expect(down).not.toContain('cellar-2')
    expect(seenOn({ ...below(['toll']), below: { ...below([]).below!, cellar: { ...below([]).below!.cellar, won: ['shift'] } } }, [], 'cellar-1')).toContain('cellar-2')
    expect(seenOn({ ...below(['toll']), beat: 'crowned' }, [], 'town')).toEqual(expect.arrayContaining(['cellar-3', 'gate']))
  })
})
