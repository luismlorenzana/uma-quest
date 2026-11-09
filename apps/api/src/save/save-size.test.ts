// The whole game in one document (SP63, Q20): 100 travelers in 20 parties, each party with an open run, its Springs
// recharging and every chest it could open; every dungeon claimed, registered and mapped; the materials and flags full,
// every weapon at G10. Band 1 complete (Phase 5's ten dungeons, Lv 10, two classes each) measures about 105 KB and the whole
// game maxed (Lv 50, every class of her Way with its loadout, all 50 dungeons on her path) about 255 KB (D31): both far
// under Firestore's 1 MB document and the API's 1 MB body. Invented data only.
import { chestBit, newSave, parseSave, wayClasses, WAYS, type Save, type Traveler } from '@quest/domain'
import { describe, expect, it } from 'vitest'

const T0 = '2026-11-08T12:00:00.000Z'
const REGIONS = ['warrior', 'spellblade', 'mage', 'summoner', 'healer']
const ALL_DUNGEONS = REGIONS.flatMap((r) => [1, 2, 3, 4, 5].flatMap((z) => [`${r}-${z}a`, `${r}-${z}b`]))
/** Band 1: each region's first zone (SP1's inner ring). */
const BAND_1 = ALL_DUNGEONS.filter((d) => /-1[ab]$/.test(d))
const ALL_CHESTS = [[1, 2], [2, 2], [3, 3], [4, 3], [5, 1]].reduce((m, [f, k]) => { for (let n = 0; n < k!; n++) m |= 1 << chestBit(f!, n); return m }, 0)
const bytes = (save: Save): number => new TextEncoder().encode(JSON.stringify(save)).length

function fullSave(input: { dungeons: readonly string[]; level: number; classes: number; slots: number }): Save {
  const { dungeons, level } = input
  const base = newSave('u', T0)
  const ids = Array.from({ length: 100 }, (_, i) => 100_101 + i * 100)
  const travelers: Record<string, Traveler> = {}
  ids.forEach((id, i) => {
    const held = wayClasses(WAYS[i % 5]!).slice(0, input.classes)
    const classes = Object.fromEntries(held.map((c) => [c, { rank: level >= 39 ? 50 : 20, branch: 2 as const,
      equipped: Array.from({ length: input.slots }, (_, k) => `${c}-greatsword.${(k % 5) + 1}${k > 4 ? 'b' : ''}`) }]))
    travelers[String(id)] = { level, exp: 0, jp: 9_999_999, classId: held[0]!, classes,
      weapons: { greatsword: 10, axe: 10, lance: 10, bow: 10, katana: 10, 'tome-fire': 10, 'tome-ice': 10, 'tome-lightning': 10, 'tome-light': 10, 'tome-dark': 10 },
      armor: 10, story: { done: 5, open: false }, path: [...dungeons] }
  })
  const now = Date.parse(T0)
  const parties = Array.from({ length: 20 }, (_, p) => {
    const members = ids.slice(p * 5, p * 5 + 5)
    const at = dungeons[p % dungeons.length]!
    return {
      id: `p${p + 1}`, members, leader: members[0]!, at, cleared: [...dungeons], chests: Object.fromEntries(dungeons.map((d) => [d, ALL_CHESTS])),
      springs: { [`${at}.1`]: now, [`${at}.3`]: now },
      run: { dungeonId: at, floor: 4, waystone: 3, party: members.map((outfitId) => ({ outfitId, hp: 4_321, mp: 321, down: false })), beaten: ['3.miniboss'], fightCount: 999 },
    }
  })
  const towns = [...new Set(dungeons.map((d) => d.slice(0, -1)))]
  return {
    ...base, gold: 99_999_999, bag: { tonic: 999, 'party-meal': 999, revive: 999 }, travelers, parties, active: 'p1',
    materials: Object.fromEntries(['hide', 'ore', 'wood', 'silk', 'crystal', 'bone', 'scale', 'fang', 'feather', 'resin'].flatMap((k) => Array.from({ length: 10 }, (_, g) => [`${k}.${g + 1}`, 999]))),
    story: { flags: ids.flatMap((id) => [1, 2, 3, 4, 5].map((c) => `${id}/chapter-${c}.done`)), places: [...towns, ...dungeons, 'hub'] },
    dungeons: Object.fromEntries(dungeons.map((d, i) => [d, { claimedBy: `p${(i % 20) + 1}`, register: ids.slice(0, 25),
      roomsSeen: [1, 2, 3, 4, 5].flatMap((f) => Array.from({ length: 8 }, (_, r) => `${f}.${r}`)).slice(0, 34) }])),
  }
}

describe('the size of a whole save (SP63)', () => {
  it('band 1 complete: 100 travelers at Lv 10, 20 parties, ten dungeons — under 128 KB', () => {
    const save = fullSave({ dungeons: BAND_1, level: 10, classes: 2, slots: 4 })
    expect(parseSave(JSON.parse(JSON.stringify(save)))).toEqual(save)
    expect(bytes(save)).toBeLessThan(128 * 1024)
  })
  it('the whole game maxed: Lv 50, every class of her Way, all 50 dungeons — under half of Firestore’s 1 MB', () => {
    const save = fullSave({ dungeons: ALL_DUNGEONS, level: 50, classes: 4, slots: 7 })
    expect(parseSave(JSON.parse(JSON.stringify(save)))).toEqual(save)
    expect(bytes(save)).toBeLessThan(512 * 1024)
  })
  it('a new account is a few kilobytes', () => expect(bytes(newSave('u', T0))).toBeLessThan(2 * 1024))
})
