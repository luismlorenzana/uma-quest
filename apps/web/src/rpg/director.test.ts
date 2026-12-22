import { describe, expect, test } from 'vitest'
import { advise, prepare, replay, result, STAND_INS, type BattleOrder, type Fight, type Move } from '@quest/domain/battle'
import { Director, type Sounding, type Stage } from './director'
import type { SoundSlot } from './sound'

/** A stage that takes no time and writes down what it was asked for. */
function fake() {
  const asked: string[] = [], played: SoundSlot[] = [], layers: number[] = []
  const at = Promise.resolve()
  const stage = new Proxy({}, { get: (_, name: string) => (...args: unknown[]) => { if (name !== 'wait') asked.push([name, ...args.filter((a) => typeof a !== 'object')].join(' ')); return at } }) as Stage
  const sound: Sounding = { play: (slot) => played.push(slot), layers: (n) => layers.push(n), hush: () => {}, music: (slot) => { if (slot) played.push(slot) } }
  return { stage, sound, asked, played, layers }
}
const order = (id: string, encounter = 'first.aldenmark'): BattleOrder => ({ party: [id], bonds: [], encounter, seed: 5 })
async function fight(id: string, choose: (s: Fight) => Move) {
  const f = fake(), d = new Director(order(id), f.stage, f.sound, { lesson: 0 })
  for (let n = 0; !d.snapshot().fight.over; n++) { if (n > 40) throw new Error('This fight never ends'); expect(await d.act(choose(d.snapshot().fight))).toBe(true) }
  return { ...f, d }
}

describe('the director', () => {
  test('ends on exactly the fight the rules made, for every stand-in', async () => {
    for (const { id } of STAND_INS) {
      const { d } = await fight(id, (s) => advise(s)!), { fight: seen, busy } = d.snapshot()
      expect(busy).toBe(false)
      expect(seen).toEqual(replay(seen.order, seen.moves))
      expect(result(seen)?.won).toBe(true)
    }
  })
  test('plays a won fight in order: the Crown, the lift, the Break, the end', async () => {
    const { asked, played } = await fight('stand-in-warrior', (s) => advise(s)!)
    const at = (what: string) => asked.findIndex((a) => a.startsWith(what))
    expect(at('crownArrives')).toBeGreaterThan(at('shoves'))
    expect([at('crownArrives') < at('lifts'), at('lifts') < at('holds'), at('holds') < at('breaks'), at('breaks') < at('ends')]).toEqual([true, true, true, true])
    expect(asked).not.toContain('throws bruiser stand-in-warrior')
    expect(asked.at(-1)).toBe('ends true stand-in-warrior bruiser')
    // She's always back in her place before anybody else moves.
    asked.forEach((a, i) => { if (a.startsWith('approach')) expect(asked.slice(i).find((b) => /^(backHome|approach|lifts|holds|shoves|throws|ends)/.test(b) && b !== a)).toMatch(/^backHome/) })
    for (const slot of ['effect/crown.ring', 'effect/shield.chip.4', 'effect/break', 'effect/splash', 'music/won'] as const) expect(played).toContain(slot)
  })
  test('plays a lost one to the trough', async () => {
    const { asked, d } = await fight('stand-in-warrior', () => ({ do: 'attack', kind: 'axe', target: 'bruiser', focus: 0 }))
    expect(asked.slice(-3)).toEqual(['throws bruiser stand-in-warrior', 'kneels stand-in-warrior', 'ends false stand-in-warrior bruiser'])
    expect(d.snapshot().fight.heroines[0]!.hp).toBe(0)
  })
  test("takes one move at a time, and none the rules refuse", async () => {
    const f = fake(), d = new Director(order('stand-in-warrior'), f.stage, f.sound, { lesson: 0 }), hit: Move = { do: 'attack', kind: 'axe', target: 'bruiser', focus: 0 }
    expect(await d.act({ ...hit, focus: 2 })).toBe(false)
    const [first, second] = await Promise.all([d.act(hit), d.act(hit)])
    expect([first, second]).toEqual([true, false])
    expect(d.snapshot().fight.moves).toHaveLength(1)
  })
  test('asks only for sounds the engine can take', async () => {
    const { played } = await fight('stand-in-mage', (s) => advise(s)!)
    // uma-engine's isSoundSlot.
    for (const slot of played) expect(slot).toMatch(/^(?:music|place|effect|ui)\/[a-z0-9]+(?:[.-][a-z0-9]+)*$/)
  })
  test('starts another try with the Crown there', () => {
    const f = fake()
    expect(new Director(order('stand-in-healer', 'first.aldenmark.again'), f.stage, f.sound, { again: true }).snapshot().fight).toEqual(prepare(order('stand-in-healer', 'first.aldenmark.again')))
  })
})
