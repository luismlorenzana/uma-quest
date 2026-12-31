// Act IV's fights (docs/foes.md, "The Queens", "Allies" and "The Dimmed"): each Queen builds the whole fight on her hook, against her
// kingdom's ten; an ally helps at the end of each round, as a guest does; and the Dimmed have no hook, no flirt and no thread.
import { createRules, type Save } from '@luismlorenzana/uma-engine'
import { describe, expect, test } from 'vitest'
import { BOTS, play, type Bot } from './bots'
import { DIMMED, encounterOf, isActFour, QUEEN } from './encounters'
import { TAKES_UP, think } from './foes'
import { advise, ARMS, ARTS, earnedHabits, FIRST_SKILLS, fightOf, foeSheetOf, HIT, POWERS, prepare, rpg, sheetOf, skillsOf, SLOTS, STAND_INS, step, type Fight, type QuestOrder, type RpgCommand, type RpgState } from './index'

const five = STAND_INS.map((s) => s.id), sisters = five.map((_, i) => `sister-${i + 1}`), all = [...five, ...sisters]
const partners = Object.fromEntries(five.map((id, i) => [id, sisters[i]!]))
// About what each knows by Act IV: her first road's and a little more.
const learned = Object.fromEntries(all.map((id) => [id, skillsOf(sheetOf(id).way).slice(2, 5)])), habits = Object.fromEntries(all.map((id) => [id, earnedHabits([...FIRST_SKILLS[sheetOf(id).way], ...skillsOf(sheetOf(id).way).slice(2, 5)])]))
const order = (encounter: string, more: Partial<QuestOrder> = {}): QuestOrder => ({ party: five, bonds: [], encounter, seed: 5, partners, learned, habits, ...more })
const QUEENS = SLOTS.filter((s) => s.rank === 'queen')
const rate = (o: (seed: number) => QuestOrder, bot: Bot = BOTS.player, n = 60) => Array.from({ length: n }, (_, i) => play(o(i * 31 + 1), bot)).filter((s) => s.over === 'won').length / n
const guardUntil = (s: Fight, done: (s: Fight) => boolean, most = 200): Fight => { for (let n = 0; n < most && !s.over && !done(s); n++) s = step(s, { do: 'guard' }); return s }

describe('the Queens', () => {
  test('each of the ten has a fight by her slot, against ten, with all of her road fight for a court', () => {
    expect(QUEENS.map((s) => s.power).sort()).toEqual([...POWERS].sort())
    for (const { id, power } of QUEENS) {
      const s = prepare(order(`boss.${id}`)), her = s.foes.find((f) => f.boss)!
      expect([her.slot, her.rank, her.power, her.boss?.phase]).toEqual([id, 'queen', power, 1])
      expect(s.foes.filter((f) => f !== her).every((f) => f.power === power && !f.boss)).toBe(true)
      expect(s.foes.length).toBeGreaterThan(power === 'covenant' ? 3 : 1)
      expect(isActFour(`boss.${id}`)).toBe(true)
      expect(encounterOf({ encounter: `boss.${id}` }).allows).toContain('tag')
    }
    expect(QUEEN.her).toHaveProperty('horde')
  })
  test('she asks her question every round it can be asked, where a Lieutenant asks every few', () => {
    // The Horde's: a dare as soon as the last one's over.
    const asks = (encounter: string, move: string, rounds = 6) => {
      let s = prepare(order(encounter)), n = 0
      for (let r = 1; r <= rounds && !s.over; r++) { if (s.foes[0]!.intent?.move === move) n++; s = guardUntil(s, (f) => f.round > r) }
      return n
    }
    expect(asks('boss.arclight.outer.queen', 'dare')).toBeGreaterThanOrEqual(3)
    expect(asks('boss.cindervale.outer.queen', 'claim')).toBeGreaterThanOrEqual(1)
    // The Dominion's changes the tune every round.
    expect(asks('boss.nacre.outer.queen', 'sing')).toBe(6)
  })
  test('at half her health, a court with no hook of its own takes up hers, and the rest raise something big', () => {
    expect([...TAKES_UP].sort()).toEqual(['covenant', 'ember', 'horde', 'rime', 'thorn'])
    const s = prepare(order('boss.arclight.outer.queen')), her = s.foes[0]!
    const half: Fight = { ...s, foes: s.foes.map((f, i) => (i ? f : { ...f, hp: Math.round(f.maxHp * 0.4) })) }
    let later = guardUntil(half, (f) => f.round > 1)
    expect(later.foes[0]!.boss?.phase).toBe(2)
    const moves = new Set<string>()
    for (let r = 2; r < 9 && !later.over; r++) { for (const f of later.foes.slice(1)) if (f.intent) moves.add(f.intent.move); later = guardUntil(later, (f) => f.round > r) }
    expect(moves.has('dare')).toBe(true)
    expect(her.look).toBe('darer')
  })
  test('ten that play well win each Queen about three times in four, and nobody wins with one button', () => {
    const rates = QUEENS.map(({ id }) => [id, rate((seed) => order(`boss.${id}`, { seed }))] as const)
    console.table(Object.fromEntries(rates.map(([id, r]) => [id, Math.round(r * 100)])))
    for (const [, won] of rates) { expect(won).toBeGreaterThan(0.62); expect(won).toBeLessThan(0.9) }
    for (const { id } of QUEENS) expect(rate((seed) => order(`boss.${id}`, { seed }), BOTS.masher, 10)).toBe(0)
  }, 600_000)
})

describe('the Dimmed', () => {
  test('each is weak to two arms and two arts the five have between them', () => {
    const arms = new Set<string>(ARMS), arts = new Set<string>(ARTS)
    for (const n of Object.keys(DIMMED)) {
      const s = prepare(order(`dimmed.${n}`, { partners: {} })), theirs = new Set(s.heroines.flatMap((h) => [h.arm, h.art]))
      for (const f of s.foes) {
        expect(f.weak.filter((k) => arms.has(k))).toHaveLength(2)
        expect(f.weak.filter((k) => arts.has(k))).toHaveLength(2)
        expect(f.weak.every((k) => theirs.has(k))).toBe(true)
      }
    }
  })
  test('at half her health the one at their head raises something big every third round', () => {
    const s = prepare(order('dimmed.4', { partners: {} })), head = s.foes.find((f) => f.boss)!
    head.boss = { phase: 2 }
    const on = (round: number) => think({ ...s, round }, head).move
    expect([on(3), on(6)]).toEqual(['raise', 'raise'])
    expect([on(4), on(5)].includes('raise')).toBe(false)
  })
  test('no hook, no flirt and no thread: nobody on their side has a power, a slot or a thread', () => {
    for (const n of Object.keys(DIMMED)) {
      const s = prepare(order(`dimmed.${n}`))
      expect(s.foes.every((f) => f.look === 'dimmed' && f.power === null && f.slot === null && f.thread === null)).toBe(true)
      expect(isActFour(`dimmed.${n}`)).toBe(true)
    }
    expect(prepare(order('dimmed.4')).foes.filter((f) => f.boss).map((f) => f.id)).toEqual(['head'])
  })
  test('a five that plays well wins every line-up, and the one at their head about three times in four', () => {
    const rates = Object.keys(DIMMED).map((n) => [n, rate((seed) => order(`dimmed.${n}`, { seed, partners: {} }))] as const)
    console.table(Object.fromEntries(rates))
    for (const [n, won] of rates) expect(won).toBeGreaterThan(n === '4' ? 0.62 : 0.8)
    expect(rates.find(([n]) => n === '4')![1]).toBeLessThan(0.9)
    expect(rate((seed) => order('dimmed.4', { seed, partners: {} }), BOTS.masher, 10)).toBe(0)
  }, 300_000)
})

describe('allies', () => {
  const ALLIES = ['arclight.outer.lieutenant-1', 'arclight.inner.lieutenant-1', 'nacre.outer.lieutenant-1']
  test('two at most come, and only to an Act IV fight', () => {
    expect(prepare(order('boss.arclight.outer.queen', { allies: ALLIES })).allies).toEqual(ALLIES.slice(0, 2))
    expect(prepare(order('dimmed.1', { allies: ['nowhere', ALLIES[0]!] })).allies).toEqual([ALLIES[0]])
    expect(prepare(order('ten.arclight', { allies: ALLIES })).allies).toEqual([])
  })
  test('at the end of each round each one lands a blow on whoever’s nearest her Break, and takes a point off her shield, never the last', () => {
    let f = prepare(order('dimmed.3', { partners: {}, allies: ALLIES.slice(0, 1) }))
    const help: Extract<Fight['events'][number], { kind: 'ally' }>[] = []
    for (let n = 0; n < 80 && !f.over; n++) {
      const rounds = f.round
      f = step(f, { do: 'guard' })
      const now = f.events.filter((e): e is (typeof help)[number] => e.kind === 'ally')
      help.push(...now)
      if (f.round > rounds && rounds > 0 && !f.over) expect(now.length).toBe(1)
      // Never the last point, and never the last blow: a Break and a win are yours.
      for (const e of now) { expect(e.shield).toBeGreaterThanOrEqual(1); expect(e.hp).toBeGreaterThanOrEqual(1); expect(e.amount).toBeLessThanOrEqual(Math.round(HIT.ally * 1.05)) }
    }
    expect(help.length).toBeGreaterThan(1)
    expect(new Set(help.map((e) => e.slot))).toEqual(new Set([ALLIES[0]]))
  })
  test('they make a Queen a little easier', () => {
    const hard = rate((seed) => order('boss.far-meridian.inner.queen', { seed }), BOTS.player, 40), helped = rate((seed) => order('boss.far-meridian.inner.queen', { seed, allies: ALLIES.slice(0, 2) }), BOTS.player, 40)
    expect(helped).toBeGreaterThanOrEqual(hard)
  }, 120_000)
  test('in the save, only somebody beaten whose fate is to be an ally comes, but whoever’s only looking can call anybody', () => {
    const rules = createRules('quest', [rpg]), send = (s: Save, c: RpgCommand) => rules.send(s, c, 1), slice = (s: Save) => s.state['rpg'] as RpgState
    const fresh = rules.begin({ owner: 'me', player: { name: 'Rook' } as never, packs: [], id: 'one', seed: 'seed', at: 0 } as never)
    const ally = SLOTS.find((x) => x.rank === 'lieutenant' && foeSheetOf(x.id).fate === 'ally')!.id, not = SLOTS.find((x) => x.rank === 'lieutenant' && foeSheetOf(x.id).fate !== 'ally')!.id
    const begin = (word: string, allies: string[]): RpgCommand => ({ type: 'rpg/begin', word, encounter: 'dimmed.1', party: five, allies })
    expect(slice(send(fresh, begin('seal', [ally, not]))).fight!.order.allies).toBeUndefined()
    expect(slice(send(fresh, begin('look:dimmed.1', [not]))).fight!.order.allies).toEqual([not])
    // Beat her, and she's freed; then she comes when she's called.
    let s = send(fresh, { type: 'rpg/begin', word: 'her', encounter: `boss.${ally}`, party: five })
    for (let n = 0; n < 400 && !fightOf(slice(s).fight!).over; n++) s = send(s, { type: 'rpg/move', move: advise(fightOf(slice(s).fight!), { big: true })! })
    if (fightOf(slice(s).fight!).over !== 'won') return
    s = send(s, { type: 'rpg/done' })
    expect(slice(s).freed).toContain(ally)
    expect(slice(send(s, begin('seal', [ally, not]))).fight!.order.allies).toEqual([ally])
  }, 60_000)
})
