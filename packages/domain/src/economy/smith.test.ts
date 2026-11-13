import { describe, expect, it } from 'vitest'
import { AVERAGE_OUTFIT, MIGHT_BY_GRADE, travelerAlly, travelerBuild } from '../growth/build'
import { newSave, parseSave, type Save } from '../save/save'
import {
  armorOnSale, armorPrice, bandGearCost, exchangeMaterials, materialLines, raiseArmor, raiseWeapon, weaponPrice, type SmithChange,
} from './smith'

const T0 = '2026-11-12T12:00:00.000Z'
const WARRIOR = 106801
const json = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T
const ok = (c: SmithChange): Save => { if ('error' in c) throw new Error(c.error); expect(parseSave(json(c.save))).toEqual(c.save); return c.save }
const err = (c: SmithChange) => ('error' in c ? c.error : 'ok')
const rich = (gold = 10_000, materials: Record<string, number> = {}): Save => ({ ...newSave('u', T0), gold, materials })

describe('the shop and the smith (SP49–SP53)', () => {
  it('prices each grade: armor 150 × g, a weapon 100 × g', () => {
    expect([1, 2, 5, 10].map(armorPrice)).toEqual([150, 300, 750, 1_500])
    expect([1, 2, 5, 10].map(weaponPrice)).toEqual([100, 200, 500, 1_000])
  })

  it('sells armor to G2b in band b\'s towns and G2 at the Hub; nothing outside a town', () => {
    expect(armorOnSale('hub')).toBe(2)
    expect(armorOnSale('warrior-1')).toBe(2)
    expect(armorOnSale('mage-3')).toBe(6)
    expect(armorOnSale('healer-5')).toBe(10)
    expect(armorOnSale('warrior-1a')).toBe(0)
  })

  it('raises armor one grade at a time, gated by the shop and the purse', () => {
    let save = rich(450)
    save = ok(raiseArmor(save, WARRIOR, 'hub'))
    expect(save.travelers[String(WARRIOR)]!.armor).toBe(1)
    expect(save.gold).toBe(300)
    save = ok(raiseArmor(save, WARRIOR, 'hub'))
    expect(save).toMatchObject({ gold: 0 })
    expect(save.travelers[String(WARRIOR)]!.armor).toBe(2)
    expect(err(raiseArmor({ ...save, gold: 9_999 }, WARRIOR, 'hub'))).toBe('not-sold')
    expect(err(raiseArmor(save, WARRIOR, 'spellblade-2'))).toBe('gold')
    const top = { ...save, gold: 9_999, travelers: { ...save.travelers, [String(WARRIOR)]: { ...save.travelers[String(WARRIOR)]!, armor: 10 } } }
    expect(err(raiseArmor(top, WARRIOR, 'healer-5'))).toBe('max')
    expect(err(raiseArmor(save, 900001, 'hub'))).toBe('no-traveler')
  })

  it('raises a weapon kind for gold and one material of its grade, any of the ten kinds', () => {
    let save = rich(300, { 'greatsword.1': 1, 'greatsword.2': 2, 'bow.1': 1 })
    save = ok(raiseWeapon(save, WARRIOR, 'greatsword'))
    expect(save.travelers[String(WARRIOR)]!.weapons.greatsword).toBe(1)
    expect(save).toMatchObject({ gold: 200, materials: { 'greatsword.2': 2, 'bow.1': 1 } })
    expect(save.materials['greatsword.1']).toBeUndefined() // a spent material leaves the save at 0
    save = ok(raiseWeapon(save, WARRIOR, 'greatsword'))
    expect(save).toMatchObject({ gold: 0, materials: { 'greatsword.2': 1 } })
    expect(err(raiseWeapon({ ...save, gold: 999 }, WARRIOR, 'greatsword'))).toBe('material') // G3 needs greatsword.3
    expect(err(raiseWeapon(save, WARRIOR, 'bow'))).toBe('gold')
    expect(ok(raiseWeapon({ ...save, gold: 100 }, WARRIOR, 'bow')).travelers[String(WARRIOR)]!.weapons.bow).toBe(1) // not her class's: still hers
    expect(err(raiseWeapon(save, WARRIOR, 'staff'))).toBe('kind')
    // The fight reads the grade's might.
    const ally = travelerAlly(AVERAGE_OUTFIT, travelerBuild(WARRIOR, save.travelers[String(WARRIOR)]!))
    expect(ally.might?.greatsword).toBe(MIGHT_BY_GRADE[2])
  })

  it('exchanges three of one kind for one of another at the same grade, free', () => {
    let save = rich(0, { 'axe.1': 4, 'katana.1': 998 })
    save = ok(exchangeMaterials(save, 'axe', 'lance', 1))
    expect(save.materials).toEqual({ 'axe.1': 1, 'katana.1': 998, 'lance.1': 1 })
    expect(err(exchangeMaterials(save, 'axe', 'lance', 1))).toBe('few')
    expect(err(exchangeMaterials(save, 'lance', 'lance', 1))).toBe('same-kind')
    const full = ok(exchangeMaterials({ ...save, materials: { 'axe.2': 6, 'katana.2': 998 } }, 'axe', 'katana', 2))
    expect(full.materials['katana.2']).toBe(999)
    expect(err(exchangeMaterials(full, 'axe', 'katana', 2))).toBe('full')
    expect(err(exchangeMaterials(save, 'axe', 'mace', 1))).toBe('kind')
  })

  it('lists materials by grade, then the regions\' kind order', () => {
    expect(materialLines({ 'tome-light.2': 1, 'axe.1': 3, 'greatsword.1': 2, 'greatsword.2': 6 }).map((m) => m.id))
      .toEqual(['greatsword.1', 'axe.1', 'greatsword.2', 'tome-light.2'])
  })

  it('holds SP49\'s band budget: gear for five is 6,750 in band 1, 42,750 in band 5', () => {
    expect([1, 2, 3, 4, 5].map((b) => 5 * bandGearCost(b))).toEqual([6_750, 15_750, 24_750, 33_750, 42_750])
  })
})
