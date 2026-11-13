import { describe, expect, it } from 'vitest'
import { rpgClassName } from '../rpg/class-tree'
import { classOf } from '../roster/parties'
import { KNOWN_ROSTER, WAVE_2 } from '../roster/roster'
import { newSave, parseSave, type Save, type Traveler } from '../save/save'
import { AVERAGE_OUTFIT, travelerAlly, travelerBuild } from './build'
import { jpToRank, OPEN_CLASS_JP } from './jp'
import {
  changeClass, classSkills, equipSkills, heldSkills, openWayClass, raiseClassRank, skillSlots, slotOpened, type SheetChange,
} from './sheet'
import { CLASS_NAME, wayClasses } from './ways'

const T0 = '2026-11-12T12:00:00.000Z'
const json = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T
const ok = (c: SheetChange): Save => { if ('error' in c) throw new Error(c.error); expect(parseSave(json(c.save))).toEqual(c.save); return c.save }
const err = (c: SheetChange) => ('error' in c ? c.error : 'ok')
const WARRIOR = 106801, HEALER = 106701, SPELLBLADE = 113401
const withJp = (save: Save, id: number, jp: number, level = 1): Save => ({ ...save, travelers: { ...save.travelers, [String(id)]: { ...save.travelers[String(id)]!, jp, level } } })
const t = (save: Save, id: number): Traveler => save.travelers[String(id)]!
const cls = (save: Save) => (id: number) => classOf(save, KNOWN_ROSTER, id)

describe('the traveler sheet (SP20–SP24, SP72)', () => {
  it('names every class as the engine does', () => {
    for (const c of Object.keys(CLASS_NAME) as (keyof typeof CLASS_NAME)[]) expect(CLASS_NAME[c]).toBe(rpgClassName(c))
  })

  it('raises a rank for 120 + 16 × rank JP, to 50, refusing short of JP', () => {
    let save = withJp(newSave('u', T0), WARRIOR, 300)
    expect(err(raiseClassRank(withJp(save, WARRIOR, 279), WARRIOR, 'warrior', 'brawler'))).toBe('jp')
    save = ok(raiseClassRank(save, WARRIOR, 'warrior', 'brawler'))
    expect(t(save, WARRIOR).classes.brawler!.rank).toBe(11)
    expect(t(save, WARRIOR).jp).toBe(20)
    let rich = withJp(newSave('u', T0), WARRIOR, jpToRank(50))
    for (let r = 10; r < 50; r++) rich = ok(raiseClassRank(rich, WARRIOR, 'warrior', 'brawler'))
    expect(t(rich, WARRIOR)).toMatchObject({ jp: 0, classes: { brawler: { rank: 50 } } })
    expect(err(raiseClassRank(withJp(rich, WARRIOR, 9_999), WARRIOR, 'warrior', 'brawler'))).toBe('max')
    expect(err(raiseClassRank(save, WARRIOR, 'warrior', 'paladin'))).toBe('not-held')
  })

  it('opens one of her Way\'s classes at Rank 10 for 3,600 JP, only her Way\'s, once', () => {
    const save = withJp(newSave('u', T0), SPELLBLADE, OPEN_CLASS_JP)
    expect(wayClasses('spellblade')).toEqual(['spellblade', 'tomeblade', 'armsummoner', 'paladin'])
    const opened = ok(openWayClass(save, SPELLBLADE, 'spellblade', 'paladin'))
    expect(t(opened, SPELLBLADE)).toMatchObject({ jp: 0, classId: 'spellblade', classes: { spellblade: { rank: 10 }, paladin: { rank: 10, equipped: [] } } })
    expect(err(openWayClass(opened, SPELLBLADE, 'spellblade', 'paladin'))).toBe('held')
    expect(err(openWayClass(save, SPELLBLADE, 'spellblade', 'cleric'))).toBe('not-her-way')
    expect(err(openWayClass(withJp(save, SPELLBLADE, 3_599), SPELLBLADE, 'spellblade', 'tomeblade'))).toBe('jp')
  })

  it('makes an untouched traveler\'s entry when she first spends', () => {
    const save = newSave('u', T0)
    expect(save.travelers[String(WAVE_2.mage)]).toBeUndefined()
    expect(err(raiseClassRank(save, WAVE_2.mage, 'mage', 'mage'))).toBe('jp')
  })

  it('opens skills by rank and slots by level: 3, then one more at Lv 10, 20, 30, 40', () => {
    expect([1, 9, 10, 19, 20, 30, 40, 50].map(skillSlots)).toEqual([3, 3, 4, 4, 5, 6, 7, 7])
    expect(slotOpened(9, 10)).toBe(true)
    expect(slotOpened(10, 11)).toBe(false)
    expect(slotOpened(18, 21)).toBe(true)
    expect(heldSkills('brawler', 10)).toHaveLength(6) // depths 1 and 2 on three weapons
    expect(heldSkills('brawler', 20)).toHaveLength(9)
    expect(heldSkills('brawler', 40)).toHaveLength(15)
  })

  it('equips up to her slots of the skills her rank opens; [] is Auto', () => {
    const save = newSave('u', T0)
    const open = heldSkills('brawler', 10).map((r) => r.id)
    const three = [open[1]!, open[3]!, open[5]!]
    const set = ok(equipSkills(save, WARRIOR, 'warrior', 'brawler', three))
    expect(t(set, WARRIOR).classes.brawler!.equipped).toEqual(three)
    expect(err(equipSkills(save, WARRIOR, 'warrior', 'brawler', open.slice(0, 4)))).toBe('slots')
    expect(err(equipSkills(save, WARRIOR, 'warrior', 'brawler', [heldSkills('brawler', 20).at(-1)!.id]))).toBe('unknown-skill')
    expect(err(equipSkills(save, WARRIOR, 'warrior', 'paladin', []))).toBe('not-held')
    // The build fights with exactly her pick; Auto gives the build's own.
    const picked = travelerAlly(AVERAGE_OUTFIT, travelerBuild(WARRIOR, t(set, WARRIOR)))
    expect(picked.loadout.map((r) => r.id)).toEqual(three)
    const auto = travelerAlly(AVERAGE_OUTFIT, travelerBuild(WARRIOR, t(save, WARRIOR)))
    expect(auto.loadout).toHaveLength(3)
    const lines = classSkills(t(set, WARRIOR), WARRIOR, 'brawler')
    expect(lines).toMatchObject({ auto: false, slots: 3 })
    expect(lines.skills).toHaveLength(6)
    expect(lines.skills.filter((s) => s.equipped).map((s) => s.id)).toEqual(three)
    expect(lines.skills.every((s) => s.label && s.mp >= 0 && s.depth >= 1)).toBe(true)
    expect(classSkills(t(save, WARRIOR), WARRIOR, 'brawler').auto).toBe(true)
  })

  it('drops an equipped skill she no longer holds, never failing the fight', () => {
    const save = newSave('u', T0)
    const tr = t(save, WARRIOR)
    const ally = travelerAlly(AVERAGE_OUTFIT, travelerBuild(WARRIOR, { ...tr, classes: { brawler: { rank: 10, equipped: ['not-a-skill', heldSkills('brawler', 10)[0]!.id] } } }))
    expect(ally.loadout.map((r) => r.id)).toEqual([heldSkills('brawler', 10)[0]!.id])
  })

  it('changes class at an inn, each keeping its rank; never on a run or into a second healer class (SP23)', () => {
    let save = withJp(newSave('u', T0), SPELLBLADE, OPEN_CLASS_JP + 300)
    save = ok(openWayClass(save, SPELLBLADE, 'spellblade', 'tomeblade'))
    save = ok(raiseClassRank(save, SPELLBLADE, 'spellblade', 'tomeblade'))
    const changed = ok(changeClass(save, SPELLBLADE, 'spellblade', 'tomeblade', cls(save)))
    expect(t(changed, SPELLBLADE)).toMatchObject({ classId: 'tomeblade', classes: { spellblade: { rank: 10 }, tomeblade: { rank: 11 } } })
    expect(err(changeClass(changed, SPELLBLADE, 'spellblade', 'tomeblade', cls(changed)))).toBe('same-class')
    expect(err(changeClass(changed, SPELLBLADE, 'spellblade', 'paladin', cls(changed)))).toBe('second-healer') // the healer check comes first
    const paladin = ok(openWayClass(withJp(changed, SPELLBLADE, OPEN_CLASS_JP), SPELLBLADE, 'spellblade', 'paladin'))
    expect(err(changeClass(paladin, SPELLBLADE, 'spellblade', 'paladin', cls(paladin)))).toBe('second-healer') // p1 has the Cleric
    const noCleric = { ...paladin, parties: paladin.parties.map((p) => ({ ...p, members: p.members.filter((m) => m !== HEALER) })) }
    expect(t(ok(changeClass(noCleric, SPELLBLADE, 'spellblade', 'paladin', cls(noCleric))), SPELLBLADE).classId).toBe('paladin')
    const run = { dungeonId: 'warrior-1a', floor: 1, waystone: 1, party: [], beaten: [], fightCount: 0 }
    const onRun = { ...save, parties: save.parties.map((p) => ({ ...p, run })) }
    expect(err(changeClass(onRun, SPELLBLADE, 'spellblade', 'tomeblade', cls(onRun)))).toBe('on-run')
    expect(err(changeClass(save, SPELLBLADE, 'spellblade', 'armsummoner', cls(save)))).toBe('not-held')
  })

  it('fights at her current class\'s rank', () => {
    let save = withJp(newSave('u', T0), WARRIOR, jpToRank(20))
    for (let r = 10; r < 20; r++) save = ok(raiseClassRank(save, WARRIOR, 'warrior', 'brawler'))
    expect(travelerBuild(WARRIOR, t(save, WARRIOR)).classRank).toBe(20)
  })
})
