import { describe, expect, it } from 'vitest'
import {
  chestBit, CLASS_IDS, HOME_TOWN, migrateV1, migrateV2, migrateV3, newSave, newTraveler, parseSave, parseSaveEnvelope, parseSavePut, resolveConflict, SAVE_VERSION,
  SaveParseError, touched, travelerOf, versionOf, type Party, type RunV3, type Save, type SaveV3, type Traveler,
} from './save'

const T0 = '2026-11-08T12:00:00.000Z'
const T1 = '2026-11-08T12:05:00.000Z'
const BATCH = [106801, 106701, 112901, 111501, 113401]

/** A v3 run, as the slice wrote them (the live save's shape). */
const RUN_V3: RunV3 = {
  dungeonId: 'forest', seed: 4_000_000_000, floor: 3, waystone: 3,
  party: [{ outfitId: 106801, hp: 120, mp: 10, down: false }, { outfitId: 106701, hp: 0, mp: 4, down: true }],
  chests: ['1.0', '2.1'], roomsSeen: ['1.0', '1.3', '3.2'], fightCount: 12, beaten: ['3.miniboss'], springs: { 1: T0 },
}
const ACCOUNT = { uid: 'u1', createdAt: T0, updatedAt: T1 }
const V3: SaveV3 = {
  version: 3, account: ACCOUNT, run: RUN_V3, gold: 340, bag: { tonic: 2, 'party-meal': 1, revive: 0 }, leader: 112901,
  story: { flags: ['stand-in.opened', 'stand-in.boss'], chapters: { 'stand-in': 'open' }, places: ['warrior-town', 'forest'] },
}
const json = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T
const p1 = (save: Save): Party => save.parties[0]!
const withParty = (save: Save, change: Partial<Party>): unknown => ({ ...save, parties: [{ ...p1(save), ...change }] })
const withTraveler = (save: Save, id: number, change: Partial<Traveler> | Record<string, unknown>): unknown =>
  ({ ...save, travelers: { ...save.travelers, [id]: { ...save.travelers[String(id)], ...change } } })

describe('save v4 (SP62)', () => {
  it('is version 4', () => expect(SAVE_VERSION).toBe(4))

  it('starts an account: batch 1 as travelers at Lv 1 in party p1 at the Warrior town, playing it', () => {
    const save = newSave('u1', T0)
    expect(save).toMatchObject({ version: 4, account: { uid: 'u1', createdAt: T0, updatedAt: T0 }, gold: 0, materials: {}, active: 'p1',
      story: { flags: [], places: [HOME_TOWN] }, dungeons: {} })
    expect(HOME_TOWN).toBe('warrior-1')
    expect(save.parties).toEqual([{ id: 'p1', members: BATCH, leader: 106801, at: 'warrior-1', run: null, springs: {}, chests: {}, cleared: [] }])
    expect(Object.keys(save.travelers).map(Number).sort()).toEqual([...BATCH].sort())
    expect(save.travelers['106801']).toEqual({ level: 1, exp: 0, jp: 0, classId: 'brawler', classes: { brawler: { rank: 10, equipped: [] } }, weapons: {},
      armor: 0, story: { done: 0, open: false }, path: [] })
    expect(BATCH.map((id) => save.travelers[String(id)]!.classId)).toEqual(['brawler', 'cleric', 'mage', 'summoner', 'spellblade'])
  })

  it('round-trips through JSON, and never moves updatedAt but on a change', () => {
    const save = newSave('u1', T0)
    expect(parseSave(json(save))).toEqual(save)
    expect(touched(save, T1).account).toEqual({ uid: 'u1', createdAt: T0, updatedAt: T1 })
    expect(save.account.updatedAt).toBe(T0)
    expect(parseSave(touched(save, T1)).account.updatedAt).toBe(T1)
  })

  it('round-trips a full save: grown travelers, parties with runs, materials, dungeons', () => {
    const base = newSave('u1', T0)
    const save: Save = {
      ...base, gold: 99_999_999, materials: { 'hide.1': 4, 'ore.10': 999 },
      travelers: { ...base.travelers, 106801: { level: 50, exp: 0, jp: 38_220, classId: 'paladin', classes: { brawler: { rank: 50, branch: 2, equipped: ['brawler-greatsword-3a'] }, paladin: { rank: 30, equipped: [] } },
        weapons: { greatsword: 10, 'tome-light': 4 }, armor: 10, story: { done: 5, open: false }, path: ['warrior-1a', 'warrior-1b'] } },
      parties: [
        { ...p1(base), leader: 112901, at: 'warrior-1a', springs: { 'warrior-1a.1': 1_762_600_000_000, 'warrior-1a.3': 1_762_603_600_000 }, chests: { 'warrior-1a': (1 << chestBit(1, 0)) | (1 << chestBit(5, 2)) },
          cleared: ['warrior-1a'], run: { dungeonId: 'warrior-1a', floor: 4, waystone: 3, party: [{ outfitId: 106801, hp: 0, mp: 2, down: true }], beaten: ['3.miniboss'], fightCount: 9 } },
      ],
      active: 'p1', story: { flags: ['stand-in.opened', '106801/chapter-1.met'], places: ['warrior-1', 'warrior-1a'] },
      dungeons: { 'warrior-1a': { claimedBy: 'p1', register: [106801, 106701], roomsSeen: ['1.0', '4.3'] } },
    }
    expect(parseSave(json(save))).toEqual(save)
  })

  it('keeps a run migrated from v3 with its own seed, chests and rooms, and refuses half of them', () => {
    const save = parseSave(V3)
    expect(parseSave(json(save))).toEqual(save)
    const { seed: _seed, ...noSeed } = p1(save).run!
    expect(() => parseSave(withParty(save, { run: noSeed }))).toThrow(/seed, chests and roomsSeen together/)
  })

  it('reads a traveler never touched as Lv 1 in her Way’s class (SP63)', () => {
    const save = newSave('u1', T0)
    expect(travelerOf(save, 106801, 'warrior')).toBe(save.travelers['106801'])
    expect(travelerOf(save, 100703, 'summoner')).toEqual(newTraveler('summoner'))
    expect(newTraveler('summoner').classId).toBe('summoner')
    expect(CLASS_IDS).toEqual(['brawler', 'mage', 'spellblade', 'cleric', 'summoner', 'paladin', 'armsummoner', 'tomeblade'])
  })
})

describe('save v4 refuses, naming the path', () => {
  const base = newSave('u1', T0)
  it('unknown keys anywhere', () => {
    expect(() => parseSave({ ...base, elixirs: 5 })).toThrow(/unknown keys elixirs/)
    expect(() => parseSave({ ...base, run: null })).toThrow(/unknown keys run/)
    expect(() => parseSave({ ...base, story: { ...base.story, chapters: {} } })).toThrow(/save.story: unknown keys chapters/)
    expect(() => parseSave(withParty(base, { at: 'warrior-1', x: 1 } as never))).toThrow(/parties\[0\]: unknown keys x/)
    expect(() => parseSave(withTraveler(base, 106801, { name: 'x' }))).toThrow(/travelers.106801: unknown keys name/)
  })
  it('the purse, bag and materials out of bounds', () => {
    expect(() => parseSave({ ...base, gold: -1 })).toThrow('save.gold')
    expect(() => parseSave({ ...base, gold: 100_000_000 })).toThrow('save.gold')
    expect(() => parseSave({ ...base, bag: { tonic: 1 } })).toThrow('save.bag.party-meal')
    expect(() => parseSave({ ...base, materials: { 'hide.1': 0 } })).toThrow('save.materials.hide.1')
    expect(() => parseSave({ ...base, materials: { 'hide.11': 1 } })).toThrow('save.materials.hide.11')
    expect(() => parseSave({ ...base, materials: { 'hide.1': 1000 } })).toThrow('save.materials.hide.1')
  })
  it('a broken traveler', () => {
    expect(() => parseSave(withTraveler(base, 106801, { level: 51 }))).toThrow('save.travelers.106801.level')
    expect(() => parseSave(withTraveler(base, 106801, { exp: 136 }))).toThrow('save.travelers.106801.exp')
    expect(() => parseSave(withTraveler(base, 106801, { level: 50, exp: 1 }))).toThrow('save.travelers.106801.exp')
    expect(() => parseSave(withTraveler(base, 106801, { jp: -1 }))).toThrow('save.travelers.106801.jp')
    expect(() => parseSave(withTraveler(base, 106801, { classId: 'recruit' }))).toThrow('save.travelers.106801.classId')
    expect(() => parseSave(withTraveler(base, 106801, { classId: 'paladin' }))).toThrow(/a class she holds/)
    expect(() => parseSave(withTraveler(base, 106801, { classes: { brawler: { rank: 9, equipped: [] } } }))).toThrow('save.travelers.106801.classes.brawler.rank')
    expect(() => parseSave(withTraveler(base, 106801, { classes: { brawler: { rank: 20, branch: 3, equipped: [] } } }))).toThrow('classes.brawler.branch')
    expect(() => parseSave(withTraveler(base, 106801, { classes: { brawler: { rank: 10, equipped: [] }, duelist: { rank: 10, equipped: [] } } }))).toThrow('classes.duelist')
    expect(() => parseSave(withTraveler(base, 106801, { weapons: { greatsword: 11 } }))).toThrow('save.travelers.106801.weapons.greatsword')
    expect(() => parseSave(withTraveler(base, 106801, { weapons: { greatsword: 0 } }))).toThrow('save.travelers.106801.weapons.greatsword')
    expect(() => parseSave(withTraveler(base, 106801, { weapons: { spear: 1 } }))).toThrow('save.travelers.106801.weapons.spear')
    expect(() => parseSave(withTraveler(base, 106801, { armor: 11 }))).toThrow('save.travelers.106801.armor')
    expect(() => parseSave(withTraveler(base, 106801, { story: { done: 6, open: false } }))).toThrow('save.travelers.106801.story.done')
    expect(() => parseSave(withTraveler(base, 106801, { path: ['warrior-1a', 'warrior-1a'] }))).toThrow(/no repeats/)
    expect(() => parseSave({ ...base, travelers: { ...base.travelers, abc: base.travelers['106801'] } })).toThrow('save.travelers.abc')
  })
  it('a broken party', () => {
    expect(() => parseSave(withParty(base, { id: 'p21' }))).toThrow('save.parties[0].id')
    expect(() => parseSave(withParty(base, { members: [] }))).toThrow('save.parties[0].members')
    expect(() => parseSave(withParty(base, { members: [...BATCH, 100703] }))).toThrow('save.parties[0].members')
    expect(() => parseSave(withParty(base, { members: [106801, 106801] }))).toThrow(/each outfit once/)
    expect(() => parseSave(withParty(base, { leader: 100703 }))).toThrow('save.parties[0].leader')
    expect(() => parseSave(withParty(base, { at: 'Warrior Town' }))).toThrow('save.parties[0].at')
    expect(() => parseSave(withParty(base, { springs: { 'warrior-1a.6': 1 } }))).toThrow('save.parties[0].springs.warrior-1a.6')
    expect(() => parseSave(withParty(base, { springs: { 'warrior-1a.1': -1 } }))).toThrow('save.parties[0].springs.warrior-1a.1')
    expect(() => parseSave(withParty(base, { chests: ['warrior-1a/1.0'] as never }))).toThrow('save.parties[0].chests')
    expect(() => parseSave(withParty(base, { chests: { 'warrior-1a': 0 } }))).toThrow('save.parties[0].chests.warrior-1a')
    expect(() => parseSave(withParty(base, { chests: { 'warrior-1a': 2 ** 30 } }))).toThrow('save.parties[0].chests.warrior-1a')
    expect(() => parseSave(withParty(base, { chests: { 'Warrior 1a': 1 } }))).toThrow('save.parties[0].chests.Warrior 1a')
  })
  it('a party member with no traveler, or in two parties', () => {
    const { 106801: _w, ...rest } = base.travelers
    expect(() => parseSave({ ...base, travelers: rest })).toThrow(/members\[0\]: expected a traveler entry/)
    expect(() => parseSave({ ...base, parties: [p1(base), { ...p1(base), id: 'p2' }] })).toThrow(/expected each traveler in one party/)
    expect(() => parseSave({ ...base, parties: [p1(base), p1(base)] })).toThrow(/each traveler in one party|each party id once/)
  })
  it('a broken run', () => {
    const run = { dungeonId: 'warrior-1a', floor: 3, waystone: 3, party: [{ outfitId: 106801, hp: 10, mp: 0, down: false }], beaten: [], fightCount: 0 }
    expect(parseSave(withParty(base, { run })).parties[0]!.run).toEqual(run)
    expect(() => parseSave(withParty(base, { run: { ...run, floor: 6 } }))).toThrow('save.parties[0].run.floor')
    expect(() => parseSave(withParty(base, { run: { ...run, party: [] } }))).toThrow('save.parties[0].run.party')
    expect(() => parseSave(withParty(base, { run: { ...run, party: [{ outfitId: 100703, hp: 1, mp: 0, down: false }] } }))).toThrow(/run.party\[0\]: expected a member/)
    expect(() => parseSave(withParty(base, { run: { ...run, party: [{ outfitId: 106801, hp: 0, mp: 0, down: false }] } }))).toThrow('run.party[0].down')
    expect(() => parseSave(withParty(base, { run: { ...run, at: { x: 3, z: 4 } } as never }))).toThrow(/run: unknown keys at/)
    expect(() => parseSave(withParty(base, { run: { ...run, springs: {} } as never }))).toThrow(/run: unknown keys springs/)
  })
  it('an active party that isn’t one, too many parties, broken dungeons and flags', () => {
    expect(() => parseSave({ ...base, active: 'p2' })).toThrow('save.active')
    expect(parseSave({ ...base, active: null }).active).toBeNull()
    expect(() => parseSave({ ...base, parties: Array.from({ length: 21 }, () => p1(base)) })).toThrow(/at most 20/)
    expect(() => parseSave({ ...base, dungeons: { 'warrior-1a': { register: [], roomsSeen: ['Room 1'] } } })).toThrow('save.dungeons.warrior-1a.roomsSeen[0]')
    expect(() => parseSave({ ...base, dungeons: { 'warrior-1a': { claimedBy: 'party', register: [], roomsSeen: [] } } })).toThrow('save.dungeons.warrior-1a.claimedBy')
    expect(() => parseSave({ ...base, story: { ...base.story, flags: ['Opened!'] } })).toThrow('save.story.flags[0]')
    expect(() => parseSave({ ...base, story: { ...base.story, places: [HOME_TOWN, HOME_TOWN] } })).toThrow(/no repeats/)
  })
})

describe('migration (SP67)', () => {
  const v1 = { version: 1, account: ACCOUNT }
  const v2 = { version: 2, account: ACCOUNT, run: RUN_V3 }

  it('reads v3 as v4: gold, bag and account kept, batch 1 in p1 led by v3’s leader, the run moved to p1 as it is', () => {
    const save = parseSave(V3)
    expect(save.version).toBe(4)
    expect(save.account).toEqual(ACCOUNT)
    expect(save.gold).toBe(340)
    expect(save.bag).toEqual(V3.bag)
    expect(save.active).toBe('p1')
    expect(save.materials).toEqual({})
    expect(save.dungeons).toEqual({})
    expect(save.parties).toEqual([{
      id: 'p1', members: BATCH, leader: 112901, at: 'warrior-1a', chests: {}, cleared: [],
      run: { dungeonId: 'warrior-1a', seed: 4_000_000_000, chests: ['1.0', '2.1'], roomsSeen: ['1.0', '1.3', '3.2'], floor: 3, waystone: 3,
        party: RUN_V3.party, beaten: ['3.miniboss'], fightCount: 12 },
      springs: { 'warrior-1a.1': Date.parse(T0) },
    }])
    expect(Object.values(save.travelers).every((t) => t.level === 1 && t.exp === 0 && t.jp === 0 && t.armor === 0)).toBe(true)
    expect(save.story).toEqual({ flags: ['stand-in.opened', 'stand-in.boss'], places: ['warrior-1', 'warrior-1a'] })
  })

  it('reads v3 with no run and no leader: p1 in the Warrior town led by the Warrior', () => {
    const save = parseSave({ ...V3, run: null, leader: null })
    expect(p1(save)).toMatchObject({ leader: 106801, at: 'warrior-1', run: null, springs: {} })
  })

  it('reads v2 and v1 into the same shape', () => {
    const fromV2 = parseSave(v2)
    expect(fromV2.version).toBe(4)
    expect(p1(fromV2).run).toMatchObject({ dungeonId: 'warrior-1a', seed: RUN_V3.seed, floor: 3 })
    expect(fromV2.story).toEqual({ flags: [], places: ['warrior-1'] })
    const fromV1 = parseSave(v1)
    expect(fromV1).toEqual({ ...newSave('u1', T0), account: ACCOUNT })
    expect(migrateV1(v1 as never)).toEqual({ version: 2, account: ACCOUNT, run: null })
    expect(migrateV2({ version: 2, account: ACCOUNT, run: null }).version).toBe(3)
    expect(migrateV3(V3)).toEqual(parseSave(V3))
  })

  it.each([['v1', v1], ['v2', v2], ['v3', V3]])('never moves updatedAt migrating %s, and the result parses as v4', (_name, old) => {
    const save = parseSave(json(old))
    expect(save.account.updatedAt).toBe(T1)
    expect(parseSave(json(save))).toEqual(save)
  })

  it('keeps each older version strict', () => {
    expect(() => parseSave({ ...v1, run: null })).toThrow(/unknown keys run/)
    expect(() => parseSave({ ...v2, gold: 1 })).toThrow(/unknown keys gold/)
    expect(() => parseSave({ ...V3, travelers: {} })).toThrow(/unknown keys travelers/)
    expect(() => parseSave({ ...V3, run: { ...RUN_V3, floor: 6 } })).toThrow('save.run.floor')
    expect(() => parseSave({ ...V3, story: { ...V3.story, chapters: { 'stand-in': 'half' } } })).toThrow('save.story.chapters.stand-in')
  })

  it('migrates an upload, keeping the version sent', () => {
    expect(parseSavePut({ baseRevision: 1, save: V3 })).toEqual({ baseRevision: 1, save: parseSave(V3), sentVersion: 3 })
  })
})

describe('the conflict rule (uma-rpg D32)', () => {
  const older = newSave('u1', T0)
  const newer = touched(older, T1)
  it('keeps the save changed last, whole', () => {
    expect(resolveConflict(older, newer)).toBe(newer)
    expect(resolveConflict(newer, older)).toBe(newer)
  })
  it("keeps this device's on a tie", () => {
    const other = newSave('u1', T0)
    expect(resolveConflict(older, other)).toBe(older)
  })
})

describe('parsing', () => {
  it('refuses a version newer than this app', () => {
    expect(() => parseSave({ ...newSave('u1', T0), version: 5 })).toThrow(/newer than this app/)
  })
  it('refuses a missing or broken version', () => {
    expect(() => parseSave({ account: newSave('u1', T0).account })).toThrow(SaveParseError)
    expect(() => parseSave(null)).toThrow(SaveParseError)
  })
  it('refuses bad dates and an empty uid, naming the path', () => {
    expect(() => parseSave({ version: 1, account: { uid: 'u1', createdAt: 'soon', updatedAt: T0 } })).toThrow('save.account.createdAt')
    expect(() => parseSave({ version: 1, account: { uid: '', createdAt: T0, updatedAt: T0 } })).toThrow('save.account.uid')
    expect(() => parseSave({ version: 1, account: { ...newSave('u1', T0).account, name: 'x' } })).toThrow(/save\.account: unknown keys name/)
  })
  it('reads the version a value claims', () => {
    expect(versionOf({ version: 1 })).toBe(1)
    expect(versionOf({ version: '1' })).toBe(0)
    expect(versionOf(null)).toBe(0)
  })
  it('parses an upload with the version sent', () => {
    const put = parseSavePut({ baseRevision: 3, save: newSave('u1', T0) })
    expect(put).toEqual({ baseRevision: 3, save: newSave('u1', T0), sentVersion: 4 })
    expect(() => parseSavePut({ baseRevision: -1, save: newSave('u1', T0) })).toThrow('body.baseRevision')
    expect(() => parseSavePut({ baseRevision: 0, save: newSave('u1', T0), extra: 1 })).toThrow(/unknown keys extra/)
  })
  it('parses the envelope the API returns, empty or full', () => {
    expect(parseSaveEnvelope({ revision: 0, save: null })).toEqual({ revision: 0, save: null })
    expect(parseSaveEnvelope({ revision: 2, save: newSave('u1', T0) })).toEqual({ revision: 2, save: newSave('u1', T0) })
  })
})
