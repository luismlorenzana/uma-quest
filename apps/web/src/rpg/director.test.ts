import { describe, expect, test } from 'vitest'
import { advise, prepare, replay, result, STAND_INS, type Fight, type Move, type QuestOrder } from '@quest/domain/battle'
import { Director, type Sounding, type Stage } from './director'
import type { SoundSlot } from './sound'

/** A stage that takes no time and writes down what it was asked for. */
function fake() {
  const asked: string[] = [], played: SoundSlot[] = [], layers: number[] = [], lists: string[][] = []
  const at = Promise.resolve()
  const stage = new Proxy({}, { get: (_, name: string) => (...args: unknown[]) => { if (name === 'breaks') lists.push(args[0] as string[]); if (name !== 'wait' && name !== 'settles') asked.push([name, ...args.filter((a) => typeof a !== 'object')].join(' ')); return at } }) as Stage
  const sound: Sounding = { play: (slot) => played.push(slot), layers: (n) => layers.push(n), hush: () => {}, music: (slot) => { if (slot) played.push(slot) } }
  return { stage, sound, asked, played, layers, lists }
}
const order = (id: string, encounter = 'first.aldenmark'): QuestOrder => ({ party: [id], bonds: [], encounter, seed: 5 })
async function fight(id: string, choose: (s: Fight) => Move) {
  const f = fake(), d = new Director(order(id), f.stage, f.sound, { script: 'street', lesson: 0 })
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
    expect(asked.at(-1)).toBe('ends true')
    // She's always back in her place before anybody else moves.
    asked.forEach((a, i) => { if (a.startsWith('approach')) expect(asked.slice(i).find((b) => /^(backHome|approach|lifts|holds|shoves|throws|ends)/.test(b) && b !== a)).toMatch(/^backHome/) })
    for (const slot of ['effect/crown.ring', 'effect/shield.chip.4', 'effect/break', 'effect/splash', 'music/won'] as const) expect(played).toContain(slot)
  })
  test('plays a lost one to the trough', async () => {
    const { asked, d } = await fight('stand-in-warrior', () => ({ do: 'attack', kind: 'axe', target: 'bruiser', focus: 0 }))
    expect(asked.slice(-3)).toEqual(['throws bruiser stand-in-warrior', 'kneels stand-in-warrior', 'ends false'])
    expect(d.snapshot().fight.heroines[0]!.hp).toBe(0)
  })
  test("takes one move at a time, and none the rules refuse", async () => {
    const f = fake(), d = new Director(order('stand-in-warrior'), f.stage, f.sound, { script: 'street', lesson: 0 }), hit: Move = { do: 'attack', kind: 'axe', target: 'bruiser', focus: 0 }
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
  test('ends on exactly the fight the rules made, two against two and five against four, however it began', async () => {
    const five = STAND_INS.map((s) => s.id)
    for (const [encounter, party, script] of [['road.two', five.slice(1, 3), 'hands'], ['road.two+caught', five.slice(0, 2), 'hands'], ['road.five', five, 'gate'], ['road.five+behind+pie', five, 'gate'], ['road.five+caught', five, 'gate'], ['cellar.shift+wet', five, 'shift'], ['cellar.shift+caught+wet', five, 'shift'], ['cellar.nap+behind', five, 'nap'], ['cellar.eel+flooded', five, 'eel'], ['cellar.eel', five, 'eel']] as const) for (const seed of [1, 2, 3, 4]) {
      const f = fake(), d = new Director({ party: [...party], bonds: [], encounter, seed, ...(encounter.startsWith('cellar') && { guest: seed > 2, charms: ['wet-towel'], sashes: { [five[2]!]: 'warrior' }, vitals: Object.fromEntries(five.map((id) => [id, { hp: 280, sp: 40 }])) }) }, f.stage, f.sound, { script, lesson: 0 })
      await d.opens()
      for (let n = 0; !d.snapshot().fight.over; n++) { if (n > 200) throw new Error('This fight never ends'); expect(await d.act(advise(d.snapshot().fight)!)).toBe(true) }
      const { fight: seen } = d.snapshot()
      expect(seen).toEqual(replay(seen.order, seen.moves))
      expect(f.asked.at(-1)).toBe(`ends ${seen.over === 'won'}`)
    }
  })
  test('plays what the foes did before anybody could choose', async () => {
    const f = fake(), d = new Director({ party: STAND_INS.map((s) => s.id), bonds: [], encounter: 'road.five+caught', seed: 1 }, f.stage, f.sound, { script: 'gate', lesson: 0 })
    await d.opens()
    expect(f.asked.filter((a) => /^(shoves|heaves)/.test(a))).toHaveLength(4)
    expect(d.snapshot()).toMatchObject({ busy: false, fight: d.snapshot().fight })
    expect(d.snapshot().fight).toEqual(prepare(d.snapshot().fight.order))
  })
  test('one skill that Breaks several is one held breath', async () => {
    const f = fake(), five = STAND_INS.map((s) => s.id)
    for (let seed = 1; seed < 40; seed++) {
      const d = new Director({ party: five, bonds: [], encounter: 'road.five+behind', seed }, f.stage, f.sound, { script: 'gate', lesson: 0 })
      while (!d.snapshot().fight.over) await d.act(advise(d.snapshot().fight)!)
    }
    // The stage is asked once, with all of them.
    expect(f.lists.some((l) => l.length > 1)).toBe(true)
  })
  test('it is nobody\'s turn until the camera has come to rest', async () => {
    const f = fake(), order1 = order('stand-in-warrior')
    let rest = () => {}
    const stage = new Proxy(f.stage, { get: (t, name) => (name === 'settles' ? () => new Promise<void>((done) => { rest = done }) : t[name as keyof Stage]) })
    const d = new Director(order1, stage, f.sound, { script: 'street', lesson: 0 }), going = d.act({ do: 'attack', kind: 'axe', target: 'bruiser', focus: 0 })
    await new Promise((done) => setTimeout(done, 30))
    expect(d.snapshot().busy).toBe(true)
    rest()
    await going
    expect(d.snapshot().busy).toBe(false)
  })
  test('names whoever the line is about', () => {
    const f = fake(), d = new Director({ party: STAND_INS.slice(0, 2).map((s) => s.id), bonds: [], encounter: 'road.two+behind', seed: 1 }, f.stage, f.sound, { script: 'hands', name: () => 'Somebody' })
    expect(d.snapshot().line).toContain('Somebody coughed')
  })
  test('starts another try with the Crown there', () => {
    const f = fake()
    expect(new Director(order('stand-in-healer', 'first.aldenmark.again'), f.stage, f.sound, { script: 'street', again: true }).snapshot().fight).toEqual(prepare(order('stand-in-healer', 'first.aldenmark.again')))
  })
})
