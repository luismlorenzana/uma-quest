import { describe, expect, it } from 'vitest'
import { freshSave, parseSave, type Save } from '../save/save'
import { parseCast, PLACEHOLDER_CAST } from '../story/pack'
import { noHealer, pickBlock, startParty, suggest, swapIn } from './start'

const T0 = '2026-11-13T12:00:00.000Z'
const json = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T
const { cast: CAST } = parseCast([
  { outfitId: 1, way: 'warrior' }, { outfitId: 2, way: 'healer' }, { outfitId: 3, way: 'healer' }, { outfitId: 4, way: 'spellblade', startClass: 'Paladin' },
  { outfitId: 5, way: 'mage' }, { outfitId: 6, way: 'summoner' }, { outfitId: 7, way: 'spellblade' }, { outfitId: 8, way: 'mage', sameAs: 5 },
  { outfitId: 9, way: 'healer', startClass: 'Tome Summoner' }, { outfitId: 10, way: 'warrior' },
])

describe('Choose five (Q64)', () => {
  it('starts a new account empty: no travelers, no party, nothing active', () => {
    const s = freshSave('u', T0)
    expect(s).toMatchObject({ travelers: {}, parties: [], active: null, gold: 0, story: { flags: [], places: [] } })
    expect(parseSave(json(s))).toEqual(s)
  })

  it('blocks a sixth, a second healer class and a second outfit of one Uma; a healer Way in another class is fine', () => {
    expect(pickBlock(CAST, [], 1)).toBeNull()
    expect(pickBlock(CAST, [1], 1)).toBe('picked')
    expect(pickBlock(CAST, [2], 3)).toBe('second-healer')
    expect(pickBlock(CAST, [2], 4)).toBe('second-healer') // a Spellblade who starts as a Paladin heals
    expect(pickBlock(CAST, [2], 9)).toBeNull() // a Healer who starts as a Tome Summoner doesn't
    expect(pickBlock(CAST, [5], 8)).toBe('same-uma')
    expect(pickBlock(CAST, [1, 2, 5, 6, 7], 10)).toBe('full')
    expect(pickBlock(CAST, [], 99)).toBe('not-in-cast')
    expect(noHealer(CAST, [1, 5])).toBe(true)
    expect(noHealer(CAST, [1, 2])).toBe(false)
    expect(noHealer(CAST, [])).toBe(false)
  })

  it('swaps one place, keeping the rules', () => {
    expect(swapIn(CAST, [1, 2, 5, 6, 7], 1, 3)).toEqual([1, 3, 5, 6, 7]) // healer for healer
    expect(swapIn(CAST, [1, 2, 5, 6, 7], 0, 3)).toBeNull() // a second healer
    expect(swapIn(CAST, [1, 2], 5, 3)).toBeNull()
  })

  it('suggests one of each Way for the empty places, re-rolling by seed, never breaking a rule', () => {
    for (let seed = 1; seed <= 50; seed++) {
      const s = suggest(CAST, [], seed)
      expect(s).toHaveLength(5)
      expect(new Set(s.map((id) => CAST.find((e) => e.outfitId === id)!.way)).size).toBe(5)
      s.forEach((id, i) => expect(pickBlock(CAST, s.slice(0, i), id)).toBeNull())
    }
    expect(suggest(CAST, [3], 7)[0]).toBe(3) // keeps the picks
    expect(new Set(Array.from({ length: 20 }, (_, i) => suggest(CAST, [], i + 1).join())).size).toBeGreaterThan(1)
    expect(suggest(PLACEHOLDER_CAST, [], 1)).toHaveLength(5)
  })

  it('sets out: five entries in their starting classes, p1 at the Hub led by the first, active', () => {
    const r = startParty(freshSave('u', T0), CAST, [9, 1, 5, 6, 7])
    if ('error' in r) throw new Error(r.error)
    const s: Save = r.save
    expect(s.parties).toEqual([{ id: 'p1', members: [9, 1, 5, 6, 7], leader: 9, at: 'hub', run: null, springs: {}, chests: {}, cleared: [] }])
    expect(s.active).toBe('p1')
    expect(s.story.places).toEqual(['hub'])
    expect(s.travelers['9']).toMatchObject({ level: 1, classId: 'summoner', classes: { summoner: { rank: 10 } } })
    expect(s.travelers['1']!.classId).toBe('brawler')
    expect(parseSave(json(s))).toEqual(s)
    expect(startParty(s, CAST, [9, 1, 5, 6, 7])).toEqual({ error: 'has-party' })
    expect(startParty(freshSave('u', T0), CAST, [1, 2])).toEqual({ error: 'not-five' })
    expect(startParty(freshSave('u', T0), CAST, [1, 2, 3, 5, 6])).toEqual({ error: 'second-healer' })
  })
})
