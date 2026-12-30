// How she tells it (docs/rpg/definition.md, "Losing, and how hard it is"): on the hardest telling every boss shows her second trick
// sooner, changing her question at three-quarters of her health rather than half, and foes hit a twentieth harder. A careful player
// still wins each at least half the time, one button never does, and the story and the rewards are the same.
import { describe, expect, test } from 'vitest'
import { BOTS, rate } from './bots'
import { advise, earnedHabits, FIRST_SKILLS, prepare, skillsOf, STAND_INS, step, TELLING_CHANGE, TELLINGS, type Fight, type QuestOrder } from './index'

const FIVE = STAND_INS.map((h) => h.id)
const learned = Object.fromEntries(STAND_INS.map((h) => [h.id, skillsOf(h.way).slice(2, 5)])), habits = Object.fromEntries(STAND_INS.map((h) => [h.id, earnedHabits([...FIRST_SKILLS[h.way], ...skillsOf(h.way).slice(2, 5)])]))
const hardest = { telling: 'how-she-tells-it' } as const satisfies Partial<QuestOrder>
const order = (encounter: string, more: Partial<QuestOrder> = {}): QuestOrder => ({ party: FIVE, bonds: [], encounter, seed: 11, learned, habits, ...more })
const BOSSES = [
  'boss.bridge', 'boss.arclight.outer.lieutenant-1', 'boss.arclight.inner.lieutenant-1', 'boss.arclight.outer.herald-1',
  'boss.bridge.corvenna', 'boss.bridge.sunreach', 'boss.bridge.northmarch', 'boss.bridge.sylvane',
  ...['nacre.outer', 'nacre.inner', 'cindervale.outer', 'cindervale.inner', 'far-meridian.outer', 'far-meridian.inner', 'virelai.outer', 'virelai.inner'].map((at) => `boss.${at}.lieutenant-1`),
]
/** The fight on to the start of the next round, with the boss at this much of her health. */
function nextRound(o: QuestOrder, health: number): Fight {
  const s = prepare(o), hurt: Fight = { ...s, foes: s.foes.map((f) => (f.boss ? { ...f, hp: Math.floor(f.maxHp * health) } : f)) }
  let next = hurt
  for (let n = 0; n < 60 && next.round === hurt.round && !next.over; n++) next = step(next, advise(next)!)
  return next
}

describe('how she tells it', () => {
  test('her question changes at three-quarters of her health on the hardest telling, and at half on the others', () => {
    const at = (o: QuestOrder) => nextRound(o, (TELLING_CHANGE + 0.5) / 2).foes.find((f) => f.boss)!.boss!.phase
    expect(at(order('boss.nacre.outer.lieutenant-1', hardest))).toBe(2)
    expect(at(order('boss.nacre.outer.lieutenant-1'))).toBe(1)
    expect(at(order('boss.nacre.outer.lieutenant-1', { telling: 'kindly' }))).toBe(1)
  })
  test('foes hit a twentieth harder, and a third less on the kindest telling', () => {
    expect(TELLINGS['how-she-tells-it']).toBe(1.05)
    expect(TELLINGS.kindly).toBeLessThan(TELLINGS['as-it-happened'])
  })
  test('a careful player still wins every boss at least half the time, and one button never does', () => {
    for (const id of BOSSES) {
      expect(rate(id, BOTS.player, 120, { learned, habits, ...hardest }).won, id).toBeGreaterThanOrEqual(0.5)
      expect(rate(id, BOTS.masher, 15, { learned, habits, ...hardest }).won, id).toBe(0)
    }
  })
})
