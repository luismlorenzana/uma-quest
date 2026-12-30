// Ten side by side (docs/rpg/definition.md, "Ten side by side"; QR23): sister fives against a pair's Herald and both its Lieutenants.
// Each of the five has a partner in the second row, who can't be hit, gets a little back each round, and tags in on her turn.
import { describe, expect, test } from 'vitest'
import { BOTS, play, type Bot } from './bots'
import { actorOf, earnedHabits, FIRST_SKILLS, prepare, refusal, sheetOf, skillsOf, STAND_INS, step, type Fight, type QuestOrder } from './index'

const five = STAND_INS.map((s) => s.id), sisters = five.map((_, i) => `sister-${i + 1}`), all = [...five, ...sisters]
const partners = Object.fromEntries(five.map((id, i) => [id, sisters[i]!]))
// About what each knows by the end of her first road.
const learned = Object.fromEntries(all.map((id) => [id, skillsOf(sheetOf(id).way).slice(2, 5)])), habits = Object.fromEntries(all.map((id) => [id, earnedHabits([...FIRST_SKILLS[sheetOf(id).way], ...skillsOf(sheetOf(id).way).slice(2, 5)])]))
const order = (more: Partial<QuestOrder> = {}): QuestOrder => ({ party: five, bonds: [], encounter: 'ten.arclight', seed: 5, partners, learned, habits, ...more })
const guardUntil = (s: Fight, done: (s: Fight) => boolean, most = 200): Fight => { for (let n = 0; n < most && !s.over && !done(s); n++) s = step(s, { do: 'guard' }); return s }

describe('ten side by side', () => {
  test('the Herald comes with both Lieutenants, and each of the five has her partner in the second row', () => {
    const s = prepare(order())
    expect(s.foes.map((f) => [f.id, f.slot, f.boss?.phase])).toEqual([
      ['herald', 'arclight.outer.herald-1', 1], ['lieutenant-1', 'arclight.outer.lieutenant-1', 1], ['lieutenant-2', 'arclight.inner.lieutenant-1', 1],
    ])
    expect(s.heroines.map((h) => [h.id, h.partner])).toEqual(five.map((id, i) => [id, sisters[i]]))
    expect(s.bench.map((h) => [h.id, h.partner])).toEqual(sisters.map((id, i) => [id, five[i]]))
    expect(() => prepare(order({ partners: { [five[0]!]: five[1]! } }))).toThrow()
  })
  test('on her turn she tags her partner in, free and once a round: the partner acts instead, with her own Focus', () => {
    const s = prepare(order()), her = actorOf(s)!, partner = s.bench.find((b) => b.id === her.partner)!, turn = s.turn
    const tagged = step(s, { do: 'tag' })
    expect(actorOf(tagged)!.id).toBe(partner.id)
    expect([tagged.turn, tagged.heroines.some((h) => h.id === her.id), tagged.bench.some((b) => b.id === her.id)]).toEqual([turn, false, true])
    expect(tagged.events.map((e) => e.kind)).toEqual(['tag', 'turn'])
    expect(actorOf(tagged)!.focus).toBeGreaterThanOrEqual(partner.focus)
    // Not again this round, by either of them.
    expect(refusal(tagged, { do: 'tag' })).toBe('used')
    expect(refusal(prepare(order({ partners: {} })), { do: 'tag' })).toBe('no-target')
  })
  test('the second row is never hit, and gets a little back each round', () => {
    let s = prepare(order())
    s = { ...s, bench: s.bench.map((b) => ({ ...b, hp: Math.round(b.maxHp / 2), sp: 0 })) }
    // Whoever was in the second row before a move and is still there after it took no blow in between.
    const hurtBack: string[] = []
    for (let n = 0; n < 40 && !s.over; n++) {
      const before = new Set(s.bench.map((b) => b.id))
      s = step(s, { do: 'guard' })
      for (const e of s.events) if (e.kind === 'hurt' && before.has(e.id) && s.bench.some((b) => b.id === e.id)) hurtBack.push(e.id)
    }
    expect(hurtBack).toEqual([])
    expect(s.events.length).toBeGreaterThan(0)
    const rested = prepare(order()), half = { ...rested, bench: rested.bench.map((b) => ({ ...b, hp: Math.round(b.maxHp / 2) })) }
    const later = guardUntil(half, (f) => f.round > 1)
    expect(later.bench.every((b, i) => b.hp > half.bench[i]!.hp)).toBe(true)
  })
  test('whoever kneels, her partner steps in at the next round, and it isn’t lost while anybody in the second row is standing', () => {
    let s = prepare(order())
    const down = s.heroines[0]!
    s = { ...s, heroines: s.heroines.map((h, i) => (i === 0 ? { ...h, hp: 0 } : h)) }
    s = guardUntil(s, (f) => f.round > 1)
    expect(s.heroines.some((h) => h.id === down.partner)).toBe(true)
    expect(s.bench.some((b) => b.id === down.id)).toBe(true)
    // Five alone, against the same three, lose much sooner than ten do.
    const lasted = (o: QuestOrder) => guardUntil(prepare(o), () => false, 400).round
    expect(lasted(order())).toBeGreaterThan(lasted(order({ partners: {} })))
  })
  test('ten that play well and tag win about three times in four; five alone mostly don’t, and nobody does with one button', () => {
    const rate = (o: (seed: number) => QuestOrder, bot: Bot = BOTS.player, n = 80) => Array.from({ length: n }, (_, i) => play(o(i * 31 + 1), bot)).filter((s) => s.over === 'won').length / n
    const ten = rate((seed) => order({ seed })), alone = rate((seed) => order({ seed, partners: {} }))
    expect(ten).toBeGreaterThan(0.62)
    expect(ten).toBeLessThan(0.9)
    expect(alone).toBeLessThan(0.45)
    expect(rate((seed) => order({ seed }), BOTS.masher, 20)).toBe(0)
  }, 120_000)
})
