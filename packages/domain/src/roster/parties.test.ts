import { describe, expect, it } from 'vitest'
import { newSave, parseSave, PARTIES_MAX, type Save } from '../save/save'
import {
  addToParty, classOf, disbandParty, FILL_ORDER, freePartyId, joinBlock, lodgeOf, newParty, partyWarning, partyWith, removeFromParty, type PartyChange,
} from './parties'
import { buildRoster, callingRowV3, KNOWN_ROSTER, wayOf, WAVE_2, type Roster, type StrategyGrades } from './roster'

const T0 = '2026-11-12T12:00:00.000Z'
const json = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T
const ok = (c: PartyChange): Save => { if ('error' in c) throw new Error(c.error); expect(parseSave(json(c.save))).toEqual(c.save); return c.save }
const err = (c: PartyChange) => ('error' in c ? c.error : 'ok')

/** Batch 1 and wave 2 with made-up characters (one per outfit), plus a second outfit of the wave-2 Mage's character. */
const ROSTER: Roster = [
  ...KNOWN_ROSTER.map((e) => ({ ...e, characterId: e.outfitId % 10_000 })),
  { outfitId: 111602, way: 'mage', characterId: WAVE_2.mage % 10_000 },
]

describe('the calling by running style (uma-rpg CV19 at c91d000)', () => {
  const at = (best: (keyof StrategyGrades)[], top: 'S' | 'A' = 'A'): StrategyGrades => ({ front: 'B', pace: 'B', late: 'B', end: 'B', ...Object.fromEntries(best.map((s) => [s, top])) })
  it('reads the five rows, the first that fits', () => {
    expect([at(['front']), at(['pace']), at(['pace', 'late']), at(['end']), at(['late'])].map(callingRowV3)).toEqual([1, 2, 3, 4, 5])
  })
  it('gives every combination of best styles its row', () => {
    const styles = ['front', 'pace', 'late', 'end'] as const
    for (let i = 1; i < 16; i++) {
      const set = styles.filter((_, k) => i & (1 << k))
      const want = set.includes('front') ? 1 : set.includes('pace') ? (set.length === 1 ? 2 : 3) : set.includes('end') ? 4 : 5
      expect(callingRowV3(at([...set])), set.join(' + ')).toBe(want)
    }
    expect(callingRowV3({ front: 'A', pace: 'B', late: 'S', end: 'B' })).toBe(5) // a better grade wins
  })
  it('names the board\'s Way first, then the calling\'s', () => {
    expect(wayOf(106801)).toBe('warrior')
    expect(wayOf(WAVE_2.healer)).toBe('healer')
    expect(wayOf(900001, at(['pace']))).toBe('spellblade')
    expect(wayOf(900001, at(['late']))).toBe('healer')
    expect(wayOf(900001)).toBeNull()
  })
  it('builds the roster: batch 1 first, then by id, skipping an outfit with no Way', () => {
    const r = buildRoster([113301, 900002, 106701, 106801, 900001, 106801], (id) => (id === 900001 ? { characterId: 9001, strategy: at(['end']) } : undefined))
    expect(r.map((e) => [e.outfitId, e.way])).toEqual([[106801, 'warrior'], [106701, 'healer'], [113301, 'spellblade'], [900001, 'summoner']])
    expect(r[3]!.characterId).toBe(9001)
  })
})

describe('the party menu (SP70)', () => {
  it('starts with p1, batch 1, and wave 2 at the lodge', () => {
    const save = newSave('u', T0)
    expect(save.parties.map((p) => p.id)).toEqual(['p1'])
    const batch1 = save.parties[0]!.members
    expect(lodgeOf(save, ROSTER).map((e) => e.outfitId)).toEqual(ROSTER.filter((e) => !batch1.includes(e.outfitId)).map((e) => e.outfitId))
    expect(classOf(save, ROSTER, WAVE_2.healer)).toBe('cleric')
  })

  it('fills a new party with one of each Way, the Warrior leading, at the town, entries made', () => {
    const save = ok(newParty(newSave('u', T0), ROSTER, 'mage-1'))
    const p2 = save.parties[1]!
    expect(p2).toMatchObject({ id: 'p2', at: 'mage-1', run: null, leader: WAVE_2.warrior, springs: {}, chests: {}, cleared: [] })
    expect(p2.members).toEqual(FILL_ORDER.map((w) => WAVE_2[w]))
    for (const m of p2.members) expect(save.travelers[String(m)]).toMatchObject({ level: 1, armor: 0 })
    expect(save.active).toBe('p1')
  })

  it('fills what it can, and refuses when nobody is free or 20 parties stand', () => {
    let save = ok(newParty(newSave('u', T0), ROSTER, 'hub'))
    const p3 = ok(newParty(save, ROSTER, 'hub'))
    expect(p3.parties[2]!.members).toEqual([111602]) // the Mage's second outfit, alone
    save = p3
    expect(err(newParty(save, ROSTER, 'hub'))).toBe('nobody-free')
    const many = { ...save, parties: Array.from({ length: PARTIES_MAX }, (_, i) => ({ ...save.parties[0]!, id: `p${i + 1}`, members: [] as number[] })) }
    expect(err(newParty(many, ROSTER, 'hub'))).toBe('parties-full')
    expect(freePartyId({ parties: [{ id: 'p1' }, { id: 'p3' }] as Save['parties'] })).toBe('p2')
  })

  it('refuses two outfits of one character and a second healer class at once (CM4, SP23)', () => {
    const save = ok(newParty(newSave('u', T0), ROSTER, 'hub'))
    // p2 holds the wave-2 Mage; her character's other outfit can't join it, but can join p1.
    const p2Full = save.parties[1]!
    expect(err(addToParty(save, ROSTER, 'p2', 111602))).toBe('party-full')
    const room = ok(removeFromParty(save, 'p2', WAVE_2.spellblade))
    expect(err(addToParty(room, ROSTER, 'p2', 111602))).toBe('same-character')
    expect(joinBlock(room, ROSTER, p2Full.members.filter((m) => m !== WAVE_2.spellblade), 111602)).toBe('same-character')
    // p1's Cleric is its healer; a second Cleric is refused.
    const p1Room = ok(removeFromParty(room, 'p1', 113401))
    expect(err(addToParty(p1Room, ROSTER, 'p1', WAVE_2.healer))).toBe('second-healer')
    // A Spellblade who fights as a Paladin is a healer too.
    const paladin = { ...p1Room, travelers: { ...p1Room.travelers, [String(WAVE_2.spellblade)]: { ...p1Room.travelers[String(WAVE_2.spellblade)]!, classId: 'paladin' as const, classes: { paladin: { rank: 10, equipped: [] } } } } }
    expect(err(addToParty(paladin, ROSTER, 'p1', WAVE_2.spellblade))).toBe('second-healer')
  })

  it('moves a traveler between parties, but never a party\'s last member or out of a run', () => {
    let save = ok(newParty(newSave('u', T0), ROSTER, 'hub'))
    save = ok(removeFromParty(save, 'p1', 113401))
    expect(partyWith(save, 113401)).toBeNull()
    save = ok(removeFromParty(save, 'p2', WAVE_2.warrior))
    expect(save.parties[1]!.leader).toBe(WAVE_2.healer) // the lead passes on
    save = ok(addToParty(save, ROSTER, 'p1', WAVE_2.warrior))
    expect(err(addToParty(save, ROSTER, 'p1', WAVE_2.mage))).toBe('party-full')
    // The wave-2 Mage moves from p2 to p1.
    save = ok(removeFromParty(save, 'p1', 106801))
    save = ok(addToParty(save, ROSTER, 'p1', WAVE_2.mage))
    expect(partyWith(save, WAVE_2.mage)?.id).toBe('p1')
    expect(save.parties[1]!.members).not.toContain(WAVE_2.mage)
    // p3 takes who's free: the Warrior, the Mage's other outfit, the Spellblade; then down to its last member.
    save = ok(newParty(save, ROSTER, 'hub'))
    expect(save.parties[2]!.members).toEqual([106801, 111602, 113401])
    save = ok(removeFromParty(ok(removeFromParty(save, 'p3', 111602)), 'p3', 113401))
    expect(err(addToParty(save, ROSTER, 'p2', 106801))).toBe('last-member')
    expect(err(removeFromParty(save, 'p3', 106801))).toBe('last-member')
    // A party on a run changes nothing, and nobody leaves it.
    const run = { dungeonId: 'warrior-1a', floor: 1, waystone: 1, party: [], beaten: [], fightCount: 0 }
    const onRun = { ...save, parties: save.parties.map((p) => (p.id === 'p2' ? { ...p, run } : p)) }
    expect(err(addToParty(onRun, ROSTER, 'p2', 113401))).toBe('on-run')
    expect(err(removeFromParty(onRun, 'p2', WAVE_2.healer))).toBe('on-run')
    expect(err(addToParty(onRun, ROSTER, 'p3', WAVE_2.summoner))).toBe('other-on-run')
    expect(err(addToParty(save, ROSTER, 'p1', WAVE_2.mage))).toBe('in-party')
    expect(err(removeFromParty(save, 'p1', 106801))).toBe('not-member')
    expect(err(addToParty(save, ROSTER, 'p9', 106801))).toBe('no-party')
    expect(err(addToParty(save, [], 'p3', 900001))).toBe('not-in-roster')
  })

  it('disbands a party to the lodge, keeping its claims on the board; never the last party', () => {
    let save = ok(newParty(newSave('u', T0), ROSTER, 'hub'))
    save = { ...save, active: 'p2', dungeons: { 'warrior-1a': { claimedBy: 'p2', register: [WAVE_2.warrior], roomsSeen: [] } } }
    const after = ok(disbandParty(save, 'p2'))
    expect(after.parties.map((p) => p.id)).toEqual(['p1'])
    expect(after.active).toBe('p1')
    expect(after.dungeons['warrior-1a']).toEqual({ claimedBy: 'p2', register: [WAVE_2.warrior], roomsSeen: [] })
    expect(lodgeOf(after, ROSTER).map((e) => e.outfitId)).toContain(WAVE_2.warrior)
    expect(after.travelers[String(WAVE_2.warrior)]).toBeDefined() // her growth stays hers
    expect(err(disbandParty(after, 'p1'))).toBe('only-party')
  })

  it('warns, never refuses, when no class heals (CM4)', () => {
    let save = newSave('u', T0)
    expect(partyWarning(save, ROSTER, save.parties[0]!.members)).toBeNull()
    save = ok(removeFromParty(save, 'p1', 106701))
    expect(partyWarning(save, ROSTER, save.parties[0]!.members)).toBe('no-healer')
  })
})
