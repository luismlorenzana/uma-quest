// docs/foes.md, "Fates and threads" and "Allies": a beaten foe's fate holds once the chapter that beat her has ended; a chapter's story
// names its allies among its foes; the player picks from whoever's free to be called; and a won-over foe comes as a road's guest once.
import { describe, expect, it } from 'vitest'
import { foeSheetOf, kingdomOfSlot, SLOTS, type FoeSheet, type RpgState } from '@quest/rules/battle'
import { alliesNamed } from '../chapters/routes'
import { alliesToCall, fateHolds, joinedCourts, kitchenGuest } from './fates'

const lieutenants = SLOTS.filter((s) => s.rank === 'lieutenant')
const dealtAs = (fate: FoeSheet['fate']) => lieutenants.find((s) => foeSheetOf(s.id).fate === fate)!.id
const nothingDone = () => false, allDone = () => true

describe('a beaten foe’s fate', () => {
  const ally = dealtAs('ally'), chapter = 'party/1/lieutenant'
  const rpg = (freedIn?: Record<string, string>): RpgState => ({ level: 1, fight: null, taught: [], quick: false, freed: [ally], ...(freedIn && { freedIn }) })
  it('holds once the chapter that beat her has ended, and at once if she was beaten anywhere else', () => {
    expect(fateHolds(rpg({ [ally]: `${chapter}/objective` }), ally, nothingDone)).toBe(false)
    expect(fateHolds(rpg({ [ally]: `${chapter}/objective` }), ally, (id) => id === chapter)).toBe(true)
    expect(fateHolds(rpg({ [ally]: 'road/party/1/lieutenant' }), ally, nothingDone)).toBe(true)
    expect(fateHolds(rpg(), ally, nothingDone)).toBe(true)
    expect(fateHolds({ ...rpg(), freed: [] }, ally, allDone)).toBe(false)
  })
  it('lets her be called on as an ally only then, and only if her fate in the pack is ally', () => {
    const save = rpg({ [ally]: `${chapter}/objective` })
    expect(alliesToCall(save, {}, nothingDone)).toEqual([])
    expect(alliesToCall(save, {}, allDone)).toEqual([ally])
    expect(alliesToCall(save, { [ally]: { weak: ['axe', 'bow', 'fire'], fate: 'court', threads: [] } }, allDone)).toEqual([])
    expect(joinedCourts(save, { [ally]: { weak: ['axe', 'bow', 'fire'], fate: 'court', threads: [] } }, allDone)).toEqual([ally])
  })
  it('brings a won-over foe as her kingdom’s next road’s guest, once', () => {
    const won = dealtAs('won-over'), kingdom = kingdomOfSlot(won)!
    const save: RpgState = { level: 1, fight: null, taught: [], quick: false, freed: [won], freedIn: { [won]: `${chapter}/objective` } }
    expect(kitchenGuest(save, {}, kingdom, nothingDone)).toBeUndefined()
    expect(kitchenGuest(save, {}, kingdom, allDone)).toBe(won)
    expect(kitchenGuest({ ...save, guested: [won] }, {}, kingdom, allDone)).toBeUndefined()
  })
})

describe('allies the story names', () => {
  it('are the Lieutenants and Heralds among an Act IV chapter’s foes, two at most, and nobody before Act IV', () => {
    const [a, b, c] = lieutenants.map((s) => s.id), queen = SLOTS.find((s) => s.rank === 'queen')!.id
    expect(alliesNamed(`boss.${queen}`, [queen, a!, b!, c!])).toEqual([a, b])
    expect(alliesNamed('dimmed.3', [a!])).toEqual([a])
    expect(alliesNamed(`boss.${a}`, [a!, b!])).toEqual([])
  })
})
