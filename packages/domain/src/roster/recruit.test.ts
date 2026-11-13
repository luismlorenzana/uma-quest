import { describe, expect, it } from 'vitest'
import { freshSave, newSave, parseSave } from '../save/save'
import { withPartyAt } from '../save/party'
import { parseCast } from '../story/pack'
import { addToParty, lodgeOf, joinBlock } from './parties'
import { candidates, canRecruit, recruit, rosterFromSave, umaGroups, waitingAt, waitsAt } from './recruit'
import { startParty } from './start'

const T0 = '2026-11-13T12:00:00.000Z'
const json = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T
const { cast: CAST } = parseCast([
  { outfitId: 1, way: 'warrior' }, { outfitId: 2, way: 'healer', name: 'A sister' }, { outfitId: 3, way: 'mage', waitsAt: 'hub' },
  { outfitId: 4, way: 'summoner', waitsAt: 'mage-3' }, { outfitId: 5, way: 'spellblade' }, { outfitId: 6, way: 'mage', sameAs: 3 },
  { outfitId: 7, way: 'warrior', startClass: 'Arms Summoner' },
])
const started = () => { const r = startParty(freshSave('u', T0), CAST, [1, 2, 3, 5, 7]); if ('error' in r) throw new Error(r.error); return r.save }

describe('recruiting the cast (Q85)', () => {
  it('waits each one at the cast\'s place, else her Way\'s band-1 town; open from the Hub in band 1', () => {
    expect(waitsAt(CAST[0]!)).toBe('warrior-1')
    expect(waitsAt(CAST[2]!)).toBe('hub')
    const s = freshSave('u', T0)
    expect(canRecruit(s, CAST[0]!)).toBe(true) // one tap from the Hub
    expect(canRecruit(s, CAST[2]!)).toBe(true)
    expect(canRecruit(s, CAST[3]!)).toBe(false) // mage-3 isn't built
  })

  it('lists who waits, and how many at each place', () => {
    const s = started()
    expect(candidates(s, CAST).map((e) => e.outfitId)).toEqual([4, 6])
    expect([...waitingAt(s, CAST)]).toEqual([['mage-3', 1], ['mage-1', 1]])
  })

  it('recruits her to the lodge at Lv 1 in her starting class; refuses the rest', () => {
    const s = started()
    const r = recruit(s, CAST, 6)
    if ('error' in r) throw new Error(r.error)
    expect(r.save.travelers['6']).toMatchObject({ level: 1, classId: 'mage' })
    expect(r.save.parties).toEqual(s.parties) // in no party: at the lodge
    expect(parseSave(json(r.save))).toEqual(r.save)
    expect(recruit(r.save, CAST, 6)).toEqual({ error: 'on-roster' })
    expect(recruit(s, CAST, 4)).toEqual({ error: 'not-open' })
    expect(recruit(s, CAST, 99)).toEqual({ error: 'not-in-cast' })
    expect(started().travelers['7']!.classId).toBe('armsummoner') // her starting class from the cast
  })

  it('groups outfits into Umas only by the cast', () => {
    expect([...umaGroups(CAST)].filter(([a, b]) => a !== b)).toEqual([[6, 3]])
    const { cast } = parseCast([{ outfitId: 9, way: 'mage', sameAs: 8 }, { outfitId: 8, way: 'mage', sameAs: 7 }, { outfitId: 7, way: 'mage' }])
    expect(new Set(umaGroups(cast).values())).toEqual(new Set([7]))
  })

  it('builds the roster from the save: the cast\'s Ways, names and Umas, then the rest by their own Way', () => {
    const roster = rosterFromSave([106801, 6, 2, 3], CAST, (id) => (id === 106801 ? 'warrior' : null))
    expect(roster).toEqual([
      { outfitId: 2, way: 'healer', characterId: 2, name: 'A sister' },
      { outfitId: 3, way: 'mage', characterId: 3 },
      { outfitId: 6, way: 'mage', characterId: 3 },
      { outfitId: 106801, way: 'warrior', characterId: 106801 },
    ])
    expect(rosterFromSave([42], CAST, () => null)).toEqual([])
  })

  it('keeps one Uma a party by the cast, and the lodge is the recruited in no party', () => {
    let s = recruit(started(), CAST, 6)
    if ('error' in s) throw new Error(s.error)
    const roster = rosterFromSave(Object.keys(s.save.travelers).map(Number), CAST, () => null)
    expect(joinBlock(s.save, roster, [1, 3], 6)).toBe('same-character')
    expect(lodgeOf(s.save, roster).map((e) => e.outfitId)).toEqual([6])
    const moved = addToParty({ ...s.save, parties: s.save.parties.map((p) => ({ ...p, members: p.members.filter((m) => m !== 5) })) }, roster, 'p1', 6)
    expect(moved).toEqual({ error: 'same-character' })
    // The owner's kind of save: travelers outside the cast keep their place on the roster.
    const old = withPartyAt(newSave('u', T0), 'p1', 'hub')
    expect(rosterFromSave(Object.keys(old.travelers).map(Number), CAST, () => 'warrior')).toHaveLength(5)
  })
})
