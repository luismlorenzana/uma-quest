// docs/foes.md, "What a pack says about a foe", "Fates and threads" and "Allies": the pack's foe sheet is used where there is one; an
// ally comes only if her pack fate is `ally`; a won-over foe comes to a crowned castle's home as a road's guest, once; and the save
// keeps the fight each foe was freed in, so her fate can wait for her chapter.
import { createRules, type Save } from '@luismlorenzana/uma-engine'
import { describe, expect, test } from 'vitest'
import { advise, fightOf, foeSheetOf, kingdomOfSlot, prepare, rpg, SLOTS, STAND_INS, startTrip, step, tripStep, type FoeSheet, type RpgCommand, type RpgState, type Trip } from './index'

const five = STAND_INS.map((s) => s.id)
const life = { id: 'life', version: 1, start: () => null, apply: () => ({ state: null }), hear: (s: null) => s,
  bond: (_: null, heroine: string) => ({ heroine, tier: 'met' as const, bar: 0, lights: 0 as const, earned: { friend: false, trusted: false, dating: false, trueLove: false }, perks: { friend: false, trusted: false, dating: false, trueLove: false }, ties: [] }) }
const rules = createRules('quest', [life, rpg]), slice = (s: Save) => s.state['rpg'] as RpgState, send = (s: Save, c: RpgCommand): Save => rules.send(s, c, 1)
const begin = (more: Partial<RpgState> = {}): Save => {
  const s = rules.begin({ owner: 'me', player: { name: 'Rook' } as never, packs: [], id: 'one', seed: 'seed', at: 0 } as never)
  return { ...s, state: { ...s.state, rpg: { ...slice(s), ...more } } }
}
const lieutenants = SLOTS.filter((s) => s.rank === 'lieutenant')
const dealtAs = (fate: FoeSheet['fate']) => lieutenants.find((s) => foeSheetOf(s.id).fate === fate)!.id
const sheet = (fate: FoeSheet['fate'], more: Partial<FoeSheet> = {}): FoeSheet => ({ weak: ['axe', 'sword', 'fire'], fate, threads: [], ...more })

describe('the pack’s foe sheet', () => {
  test('gives her weaknesses and threads in the fight, and only until there is one is one dealt', () => {
    const slot = lieutenants[0]!.id, word = 'story/1/fight', begun = (foes?: Record<string, FoeSheet>) => slice(send(begin(), { type: 'rpg/begin', word, encounter: `boss.${slot}`, party: five, ...(foes && { foes }) })).fight!.order
    const packed = prepare(begun({ [slot]: sheet('waits', { threads: [{ heroine: five[1]!, kind: 'rivalry' }] }) })).foes.find((f) => f.slot === slot)!
    expect([...packed.weak].sort()).toEqual(['axe', 'fire', 'sword'])
    expect(packed.thread).toBe(five[1])
    const dealt = prepare(begun()).foes.find((f) => f.slot === slot)!
    expect([...dealt.weak].sort()).toEqual([...foeSheetOf(slot).weak].sort())
    // A sheet that doesn't read right is left out, and hers is dealt.
    const wrong = begun({ [slot]: { weak: ['axe'], fate: 'nobody', threads: [] } as never })
    expect(wrong.foes).toBeUndefined()
  })
})

describe('allies', () => {
  test('come only if beaten and her fate in the pack is ally: the pack’s first, the dealt one only until it has one', () => {
    const ally = dealtAs('ally'), not = dealtAs('sent-home')
    const call = (foes?: Record<string, FoeSheet>) => slice(send(begin({ freed: [ally, not] }), { type: 'rpg/begin', word: 'seal', encounter: 'dimmed.1', party: five, allies: [ally, not], ...(foes && { foes }) })).fight!.order.allies
    expect(call()).toEqual([ally])
    expect(call({ [ally]: sheet('sent-home') })).toBeUndefined()
    expect(call({ [not]: sheet('ally') })).toEqual([ally, not])
  })
  test('each goes for whoever’s at their head and takes the first point off her shield when it’s whole', () => {
    let s = prepare({ party: five, bonds: [], encounter: 'boss.arclight.outer.queen', seed: 4, partners: Object.fromEntries(five.map((id, i) => [id, `sister-${i + 1}`])), allies: [lieutenants[0]!.id] })
    const boss = s.foes.find((f) => f.boss)!
    for (let n = 0; n < 60 && !s.over && !s.events.some((e) => e.kind === 'ally'); n++) s = step(s, { do: 'guard' })
    const blow = s.events.find((e): e is Extract<typeof e, { kind: 'ally' }> => e.kind === 'ally')!
    expect(blow.id).toBe(boss.id)
    expect(blow.shield).toBe(boss.maxShield - 1)
  })
  test('the save keeps the fight each foe was freed in, so her fate can wait for her chapter to end', () => {
    const slot = dealtAs('ally'), word = 'party/1/lieutenant/objective'
    let s = send(begin(), { type: 'rpg/begin', word, encounter: `boss.${slot}`, party: five })
    for (let n = 0; n < 400 && !fightOf(slice(s).fight!).over; n++) s = send(s, { type: 'rpg/move', move: advise(fightOf(slice(s).fight!), { big: true })! })
    expect(fightOf(slice(s).fight!).over).toBe('won')
    s = send(s, { type: 'rpg/done' })
    expect(slice(s).freed).toContain(slot)
    expect(slice(s).freedIn).toEqual({ [slot]: word })
  }, 60_000)
})

describe('a won-over foe, as a road’s guest', () => {
  const won = dealtAs('won-over'), kingdom = kingdomOfSlot(won)!
  const crowned: Trip = { ...startTrip('party/1', five, 1, [], kingdom), beat: 'crowned' }
  const setOut = (s: Save, road: string, guest = won, foes?: Record<string, FoeSheet>) => send(s, { type: 'rpg/set-out', road, party: five, kingdom, guest, ...(foes && { foes }) })
  test('comes to a crowned castle’s home in her kingdom for the five’s next road there, in the town from the start, and only once', () => {
    let s = setOut(begin({ freed: [won], trips: { 'party/1': crowned } }), 'party/3')
    const trip = slice(s).trips!['party/3']!
    expect(trip.kitchen).toBe(won)
    expect(slice(s).guested).toEqual([won])
    const there = tripStep({ ...trip, road: { ...trip.road, won: ['toll', 'talker'], talker: 'beaten' } }, { do: 'arrive' })
    expect(there.below!.town.guest).toBe(true)
    s = setOut(s, 'party/5')
    expect(slice(s).trips!['party/5']!.kitchen).toBeUndefined()
  })
  test('never comes unless she’s beaten, won over by the pack’s fate, of that kingdom, and a castle’s crowned there', () => {
    expect(slice(setOut(begin({ trips: { 'party/1': crowned } }), 'party/3')).trips!['party/3']!.kitchen).toBeUndefined()
    expect(slice(setOut(begin({ freed: [won], trips: { 'party/1': crowned } }), 'party/3', won, { [won]: sheet('ally') })).trips!['party/3']!.kitchen).toBeUndefined()
    expect(slice(setOut(begin({ freed: [won] }), 'party/3')).trips!['party/3']!.kitchen).toBeUndefined()
  })
})
