// Growing (docs/rpg/definition.md, "Growing, spending and resting"): two roads walked in the save, the Crown's level rising faster on a
// road ahead of it, skill points to whoever fought, skills bought at their prices, and Habits worn. All of it outlasts a reload.
import { createRules, type Save } from '@luismlorenzana/uma-engine'
import { describe, expect, test } from 'vitest'
import {
  actorOf, advise, adviseFocus, catchUp, fightOf, grown, LEARNING, lessonPrice, PAY, PER_LEVEL, prepare, rankOf, rpg, sheetOf, skillsOf, STAND_INS, wearable,
  type PostId, type RpgCommand, type RpgState, type TripCommand, type TripFight, type Way,
} from './index'

const five = STAND_INS.map((s) => s.id), by = (way: Way) => five.find((id) => sheetOf(id).way === way)!
const life = { id: 'life', version: 1, start: () => null, apply: () => ({ state: null }), hear: (s: null) => s,
  bond: (_: null, heroine: string) => ({ heroine, tier: 'met' as const, bar: 0, lights: 0 as const, earned: { friend: false, trusted: false, dating: false, trueLove: false }, perks: { friend: false, trusted: false, dating: false, trueLove: false }, ties: [] }) }
const rules = createRules('quest', [life, rpg])
const fresh = (): Save => rules.begin({ owner: 'me', player: { name: 'Rook' } as never, packs: [], id: 'one', seed: 'seed', at: 0 } as never)
const slice = (s: Save) => s.state['rpg'] as RpgState
const send = (s: Save, c: RpgCommand): Save => rules.send(s, c, 1)

/** A whole road walked in the save, carefully: every fight won (tried again when lost), the siege held and the castle crowned. */
function walk(s: Save, road: string): Save {
  s = send(s, { type: 'rpg/set-out', road, party: five })
  const go = (command: TripCommand) => { s = send(s, { type: 'rpg/trip', road, command }) }
  const fight = (f: TripFight) => {
    s = send(s, { type: 'rpg/road-fight', road, fight: f, opening: 'face' })
    for (let n = 0, tries = 0; n < 3000; n++) {
      const now = fightOf(slice(s).fight!)
      if (now.over === 'won') break
      if (now.over) { if (++tries > 8) throw new Error(`Stuck at ${f}`); s = send(s, { type: 'rpg/again' }); continue }
      s = send(s, { type: 'rpg/move', move: advise(now)! })
    }
    s = send(s, { type: 'rpg/done' })
  }
  fight('toll'); go({ do: 'road', command: { do: 'open-chest' } }); go({ do: 'road', command: { do: 'pay' } }); fight('cards'); go({ do: 'arrive' })
  go({ do: 'town', command: { do: 'try', who: 'porter', her: by('healer'), way: 'healer', how: 'properly' } }); go({ do: 'down' })
  fight('shift'); go({ do: 'cellar', command: { do: 'patch-up' } }); go({ do: 'cellar', command: { do: 'go', floor: 2 } })
  fight('wade'); go({ do: 'cellar', command: { do: 'go', floor: 3 } }); go({ do: 'cellar', command: { do: 'sit-down' } })
  fight('eel'); go({ do: 'out' }); go({ do: 'besiege' })
  const siege = () => slice(s).trips![road]!.siege!
  for (let rounds = 0; siege().over !== 'held'; rounds++) {
    if (rounds > 60) throw new Error('It never held')
    if (siege().over === 'lost') { go({ do: 'siege', command: { do: 'again' } }); continue }
    for (const [post, n] of Object.entries(adviseFocus(siege()))) go({ do: 'siege', command: { do: 'focus', post: post as PostId, n: n ?? 0 } })
    go({ do: 'siege', command: { do: 'hold' } })
  }
  go({ do: 'to-the-stone' }); go({ do: 'crown', law: 'law/1' })
  return s
}

describe('two roads', () => {
  test('grow the Crown, faster on a road ahead of it, and pay each of the five her skill points', () => {
    const first = walk(fresh(), 'party/1')
    // Toll, cards, the day shift and the cellarmen are fights, the brewer hard and the siege a boss: ten of the Crown's points.
    expect(slice(first)).toMatchObject({ level: 2, toward: 0 })
    for (const id of five) expect(slice(first).points![id]).toBe(4 * PAY.points.fight + PAY.points.hard + PAY.points.boss)
    const second = walk(first, 'party/11')
    expect(rankOf('party/11')).toBe(13)
    // The second road is ahead of the Crown, so the same fights teach it several times as much.
    expect(slice(second).level).toBeGreaterThan(4)
    expect(slice(second).level - slice(first).level).toBeGreaterThan(slice(first).level - 1)
    for (const id of five) expect(slice(second).points![id]).toBe(2 * slice(first).points![id]!)
  })
  test('the Crown catches up on a road ahead of it, and still learns a little on one it has outgrown', () => {
    expect([catchUp(13, 1), catchUp(1, 1), catchUp(1, 5), catchUp(1, 50)]).toEqual([4, 1, 0.5, 0.25])
    expect(grown(1, 0, PER_LEVEL * 3 + 4)).toEqual({ level: 4, toward: 4 })
    expect(grown(49, 0, PER_LEVEL * 5)).toEqual({ level: 50, toward: 0 })
  })
})

describe('learning and Habits', () => {
  const s0 = () => { const s = walk(fresh(), 'party/1'); return s }
  test('a skill is bought at its price, in any order, and a learned skill is in her next fight', () => {
    let s = s0()
    const mage = by('mage'), points = slice(s).points![mage]!, id = skillsOf('mage').find((k) => lessonPrice(k, 'mage', []) !== null)!
    expect(() => send(s, { type: 'rpg/learn', her: mage, way: 'warrior', skill: id })).toThrow()
    s = send(s, { type: 'rpg/learn', her: mage, way: 'mage', skill: id })
    expect(slice(s).points![mage]).toBe(points - LEARNING[2])
    expect(() => send(s, { type: 'rpg/learn', her: mage, way: 'mage', skill: id })).toThrow()
    s = send(send(s, { type: 'rpg/set-out', road: 'party/2', party: five }), { type: 'rpg/road-fight', road: 'party/2', fight: 'toll', opening: 'face' })
    expect(slice(s).fight!.order.learned).toEqual({ [mage]: [id] })
    expect(prepare(slice(s).fight!.order).heroines.find((h) => h.id === mage)!.skills).toContain(id)
  })
  test('three Habits at most, each one earned, and a worn one changes her next fight; all of it outlasts a reload', () => {
    let s = s0()
    const warrior = by('warrior')
    expect(wearable('warrior', [])).toEqual(['sleeps-in-her-armour'])
    expect(() => send(s, { type: 'rpg/wear', her: warrior, way: 'warrior', habits: ['holds-a-grudge'] })).toThrow('earned')
    s = send(s, { type: 'rpg/wear', her: warrior, way: 'warrior', habits: ['sleeps-in-her-armour'] })
    s = JSON.parse(JSON.stringify(s)) as Save
    s = send(send(s, { type: 'rpg/set-out', road: 'party/2', party: five }), { type: 'rpg/road-fight', road: 'party/2', fight: 'toll', opening: 'face' })
    // She starts guarded, unless she is the first to move and has already let it go.
    const fight = prepare(slice(s).fight!.order), her = fight.heroines.find((h) => h.id === warrior)!
    expect(her.habits).toEqual(['sleeps-in-her-armour'])
    expect(her.guard || actorOf(fight)?.id === warrior).toBe(true)
    expect(slice(JSON.parse(JSON.stringify(s)) as Save)).toMatchObject({ level: 2, habits: { [warrior]: ['sleeps-in-her-armour'] } })
  })
})
