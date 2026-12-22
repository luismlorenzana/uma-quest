import { describe, expect, test } from 'vitest'
import { CRACKS, GOODS, PEOPLE, PERSON_IDS, STAND_INS, startRoad, startTown, TOWN, WAYS, type Point, type Town, type Way } from '@quest/domain/battle'
import { TownWalk } from './town-walk'
import { CRACK, FOLK, got, HANDED, prizeName, SHOP, TALK, TOWN_REMARKS } from './words-town'

const town = (more: Partial<Town> = {}): Town => ({ ...startTown({ ...startRoad(STAND_INS[0]!.id, 1), party: STAND_INS.map((s) => s.id) }), ...more })
function go(w: TownWalk, to: Point) { for (let i = 0; i < 60 * 30; i++) { const dx = to.x - w.her.x, dz = to.z - w.her.z, far = Math.hypot(dx, dz); if (far < 0.12) return; const k = Math.min(1, far * 3) / far; w.tick(1 / 60, { x: dx * k, z: dz * k }, false) } }

describe('walking the town', () => {
  test('she can get within reach of everybody, one after another', () => {
    const w = new TownWalk(town())
    for (const id of PERSON_IDS) {
      const { at } = PEOPLE[id]
      go(w, { x: w.her.x, z: 0.3 }); go(w, { x: at.x - 0.6, z: 0.3 }); go(w, { x: at.x - 0.6, z: at.z + 1 })
      expect(w.near()).toEqual({ kind: 'person', who: id })
    }
  })
  test('the cellar and the stash only matter once you know', () => {
    const at = (p: Point, more: Partial<Town>) => new TownWalk(town(more), p).near()
    expect(at(TOWN.stash, {})).toBeNull()
    expect(at(TOWN.stash, { stash: 'known' })).toEqual({ kind: 'stash' })
    expect(at(TOWN.cellar, {})?.kind).not.toBe('cellar')
    expect(at(TOWN.cellar, { key: true })).toEqual({ kind: 'cellar' })
  })
})

describe('the words', () => {
  const lines = PERSON_IDS.flatMap((id) => Object.entries(FOLK[id].ways).flatMap(([way, l]) => [...(PEOPLE[id].deals[way as Way]!.properly === 'bout' ? [] : l.properly), ...l.cheekily, l.works, l.fails]))
  test('every deal has its lines, and nobody has lines for a deal she hasn’t got', () => {
    for (const id of PERSON_IDS) expect(Object.keys(FOLK[id].ways).sort()).toEqual(Object.keys(PEOPLE[id].deals).sort())
    for (const l of [...lines, ...HANDED]) expect(l.length).toBeGreaterThan(5)
    for (const c of CRACKS) expect(CRACK[c].name && CRACK[c].does && CRACK[c].heard).toBeTruthy()
    for (const g of Object.keys(GOODS) as (keyof typeof GOODS)[]) expect(SHOP[g].does).toBeTruthy()
    for (const id of PERSON_IDS) for (const d of Object.values(PEOPLE[id].deals)) { expect(prizeName(d.prize)).toBeTruthy(); expect(got(d.prize)).toBeTruthy() }
    expect(TALK).toHaveLength(4)
    for (const r of TOWN_REMARKS) for (const w of WAYS) expect(r.says[w]).toBeTruthy()
  })
  test('no line’s too long to read on a small phone, and each louder word is closed', () => {
    for (const l of [...lines, ...HANDED, ...TALK]) { expect(l.length, l).toBeLessThan(170); expect((l.match(/\*/g) ?? []).length % 2, l).toBe(0) }
  })
  test('whoever steps up is named by `{her}`, never by who we guess she is', () => {
    for (const l of lines) for (const s of ['The Warrior', 'The Spellblade', 'The Mage', 'The Summoner', 'The Healer']) expect(l).not.toContain(s)
  })
})
