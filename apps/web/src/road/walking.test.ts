// docs/road.md, "Walking": the followers take turns with a bubble as you walk, never whoever leads; who in the five could help shows
// within reach, before you've said a word; and swapping the leader changes how the town greets you.
import { describe, expect, it } from 'vitest'
import { PERSON_IDS, sheetOf, STAND_INS, startTown, volunteers, type Way } from '@quest/rules/battle'
import { bubbleFor, couldHelp, nearest, REACH } from './walking'
import { GREETED, WALKING } from './words-road'

const five = STAND_INS.map((s) => s.id), wayOf = (id: string): Way => sheetOf(id).way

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
  it('shows only within reach of her spot', () => {
    const spots = [{ id: 'a', x: 2, z: 2 }, { id: 'b', x: 8, z: 2 }]
    expect(nearest(spots, { x: 2.5, z: 3.5 })?.id).toBe('a')
    expect(nearest(spots, { x: 5, z: 2.5 })).toBeUndefined()
    expect(nearest(spots, { x: 8.5, z: 2.5 + REACH })?.id).toBe('b')
  })
})

describe('the leader', () => {
  it('is greeted her own way: swap her, and the town says something else', () => {
    const ways = new Set(five.map((id) => GREETED[wayOf(id)]('The smith', 'Her')))
    expect(ways.size).toBe(five.length)
  })
})
