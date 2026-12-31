// A castle defended (docs/rpg/definition.md, "Defended"; QR18): once crowned, the power comes back for it once. Hold the gate for six
// rounds against eight in two waves; the gate has its own HP, a foe can mean her blow for it, and a Heroine can guard it. Losing is
// allowed: try again, or let the gate go and win it back in a short fight.
import { describe, expect, test } from 'vitest'
import { BOTS, play, type Bot } from './bots'
import { DEFEND } from './encounters'
import {
  earnedHabits, FIRST_SKILLS, KINGDOMS, prepare, refusal, skillsOf, STAND_INS, startTrip, step, tripOrder, tripRefusal, tripStep,
  type Fight, type QuestOrder, type Trip, type TripCommand,
} from './index'

const five = STAND_INS.map((s) => s.id)
const learned = Object.fromEntries(STAND_INS.map((h) => [h.id, skillsOf(h.way).slice(2, 5)])), habits = Object.fromEntries(STAND_INS.map((h) => [h.id, earnedHabits([...FIRST_SKILLS[h.way], ...skillsOf(h.way).slice(2, 5)])]))
const order = (encounter = 'defend.aldenmark', seed = 3): QuestOrder => ({ party: five, bonds: [], encounter, seed, learned, habits })

describe('the wall', () => {
  test('eight come, the second four a couple of rounds behind, two in three meaning their blows for the gate', () => {
    const s = prepare(order()), avg = s.foes.reduce((n, f) => n + f.atk, 0) / s.foes.length
    expect(s.foes).toHaveLength(8)
    expect(s.foes.filter((f) => f.rams)).toHaveLength(6)
    expect(s.foes.filter((f) => f.eating === DEFEND.behind)).toHaveLength(4)
    expect(s.gate).toEqual({ hp: Math.round(DEFEND.gate * avg), maxHp: Math.round(DEFEND.gate * avg), guard: null, rounds: DEFEND.rounds })
    expect(s.foes.filter((f) => f.rams && !f.eating).every((f) => f.intent?.move === 'ram')).toBe(true)
    expect(refusal(prepare(order('road.horde')), { do: 'guard', gate: true })).toBe('no-target')
  })
  test('a ram takes from the gate, half of it if somebody is guarding it, until her next turn', () => {
    const rammed = (guard: boolean) => {
      let s = prepare(order())
      if (guard) s = step(s, { do: 'guard', gate: true })
      for (let n = 0; n < 20 && !s.events.some((e) => e.kind === 'rammed'); n++) s = step(s, { do: 'guard' })
      return s.events.find((e) => e.kind === 'rammed') as { amount: number; guarded: boolean }
    }
    const open = rammed(false), guarded = rammed(true)
    expect([open.guarded, guarded.guarded]).toEqual([false, true])
    expect(guarded.amount / open.amount).toBeLessThan(0.7)
    const s = step(prepare(order()), { do: 'guard', gate: true }), her = s.events.find((e) => e.kind === 'guards-gate')
    expect(her).toBeDefined()
  })
  test('held when it’s standing as the last round ends, lost when the gate falls', () => {
    let s = prepare(order())
    s = { ...s, gate: { ...s.gate!, hp: 1 } }
    for (let n = 0; n < 40 && !s.over; n++) s = step(s, { do: 'guard' })
    expect([s.over, s.gate!.hp]).toEqual(['lost', 0])
    let strong = prepare(order())
    strong = { ...strong, gate: { ...strong.gate!, hp: 1e9, maxHp: 1e9 }, heroines: strong.heroines.map((h) => ({ ...h, hp: 1e9, maxHp: 1e9 })) }
    for (let n = 0; n < 200 && !strong.over; n++) strong = step(strong, { do: 'guard' })
    expect([strong.over, strong.round]).toEqual(['won', DEFEND.rounds])
  })
  test('in every kingdom, careful play mostly holds it, and with one button it always falls at the wall', () => {
    const run = (k: string, bot: Bot, n: number) => Array.from({ length: n }, (_, i) => play(order(`defend.${k}`, i * 31 + 1), bot))
    for (const k of KINGDOMS) {
      const careful = run(k, BOTS.player, 40).filter((s) => s.over === 'won').length / 40, mashed = run(k, BOTS.masher, 10)
      expect(careful, k).toBeGreaterThan(0.65)
      expect(mashed.every((s) => s.over === 'lost' && s.gate!.hp === 0), k).toBe(true)
    }
    expect(Array.from({ length: 20 }, (_, i) => play(order('winback.aldenmark', i * 31 + 1), BOTS.player)).filter((s) => s.over === 'won').length).toBeGreaterThan(17)
  }, 120_000)
})

describe('once crowned, attacked once', () => {
  const go = (t: Trip, ...cs: TripCommand[]) => cs.reduce((x, c) => { const next = tripStep(x, c); if (next === x) throw new Error(`Refused ${JSON.stringify(c)}: ${tripRefusal(x, c)}`); return next }, t)
  const crowned = (): Trip => ({ ...startTrip('party/1', five, 4, [], 'sylvane'), beat: 'crowning' as const, castle: { won: ['bridge', 'lieutenant'], losses: {} } })
  test('crowned, the power’s due: nothing comes on the crowning visit, and it comes the next time the five are there', () => {
    const t = go(crowned(), { do: 'crown', law: 'law/1' })
    expect(t.attack).toEqual({ now: 'due', losses: {} })
    for (const f of ['defend', 'winback'] as const) expect(tripOrder(t, f, 'face')).toBeNull()
    for (const c of [{ do: 'guard' }, { do: 'let-the-gate-go' }, { do: 'lost', fight: 'defend' }] as const) expect(tripRefusal(t, c)).toBe('not-now')
    const back = go(t, { do: 'come-back' })
    expect(back.attack).toEqual({ now: 'coming', losses: {} })
    // Coming back again changes nothing, and once it's held or won back it never comes again.
    expect(tripRefusal(back, { do: 'come-back' })).toBe('not-now')
    const held = go(back, { do: 'won', fight: 'defend' })
    expect(tripRefusal(held, { do: 'come-back' })).toBe('not-now')
    expect(tripOrder(held, 'defend', 'face')).toBeNull()
    // An older save with an attack already coming keeps it.
    expect(tripOrder({ ...t, attack: { now: 'coming', losses: {} } }, 'defend', 'face')!.encounter).toBe('defend.sylvane')
  })
  test('the power’s coming once the five are back at the castle they crowned, and the wall can be held', () => {
    const t = go(crowned(), { do: 'crown', law: 'law/1' }, { do: 'come-back' })
    expect(t.attack).toEqual({ now: 'coming', losses: {} })
    expect(tripOrder(t, 'defend', 'face')!.encounter).toBe('defend.sylvane')
    expect(tripOrder(t, 'winback', 'face')).toBeNull()
    const held = go(t, { do: 'won', fight: 'defend' })
    expect(held.attack!.now).toBe('held')
    // Once is all.
    expect(tripOrder(held, 'defend', 'face')).toBeNull()
  })
  test('a lost wall can be tried again, or its gate let go and won back in a short fight; the story goes on either way', () => {
    const t = go(crowned(), { do: 'crown', law: 'law/1' }, { do: 'come-back' })
    expect(tripRefusal(t, { do: 'let-the-gate-go' })).toBe('not-now')
    const lost = go(t, { do: 'lost', fight: 'defend' })
    expect(tripOrder(lost, 'defend', 'face')!.seed).not.toBe(tripOrder(t, 'defend', 'face')!.seed)
    const gone = go(lost, { do: 'let-the-gate-go' })
    expect(gone.attack!.now).toBe('let-go')
    expect(tripOrder(gone, 'winback', 'face')!.encounter).toBe('winback.sylvane')
    expect(go(gone, { do: 'won', fight: 'winback' }).attack!.now).toBe('won-back')
  })
})
