// The smith's (docs/rpg/definition.md, "Growing, spending and resting"; `smith.ts`): the armoury, everybody's, bought grade by grade
// with a road's gold in its town; two charms each; and all five sashes behind the bar. Each of them changes a fight.
import { createRules, type Save } from '@luismlorenzana/uma-engine'
import { describe, expect, test } from 'vitest'
import {
  ARMOURY, CHARM_IDS, CHARMS, FIRST_SKILLS, gradePrice, heroineIn, prepare, rpg, SASHES, sheetOf, STAND_INS, step,
  type Charm, type Fight, type QuestOrder, type RpgCommand, type RpgState, type TripCommand, type Way,
} from './index'

const five = STAND_INS.map((s) => s.id), by = (way: Way) => five.find((id) => sheetOf(id).way === way)!
const [W, M] = [by('warrior'), by('mage')]
const life = { id: 'life', version: 1, start: () => null, apply: () => ({ state: null }), hear: (s: null) => s,
  bond: (_: null, heroine: string) => ({ heroine, tier: 'met' as const, bar: 0, lights: 0 as const, earned: { friend: false, trusted: false, dating: false, trueLove: false }, perks: { friend: false, trusted: false, dating: false, trueLove: false }, ties: [] }) }
const rules = createRules('quest', [life, rpg])
const slice = (s: Save) => s.state['rpg'] as RpgState
const send = (s: Save, c: RpgCommand): Save => rules.send(s, c, 1)
/** A five in its town, with the road's gold and a little more from the washerwoman's errand. */
function inTown(): Save {
  let s = rules.begin({ owner: 'me', player: { name: 'Rook' } as never, packs: [], id: 'one', seed: 'seed', at: 0 } as never)
  s = send(s, { type: 'rpg/set-out', road: 'party/1', party: five })
  const go = (command: TripCommand) => { s = send(s, { type: 'rpg/trip', road: 'party/1', command }) }
  go({ do: 'won', fight: 'toll' }); go({ do: 'road', command: { do: 'open-chest' } }); go({ do: 'won', fight: 'talker' }); go({ do: 'arrive' })
  return s
}
const gold = (s: Save) => slice(s).trips!['party/1']!.below!.town.gold
const order = (more: Partial<QuestOrder> = {}, encounter = 'yard.three', party = five): QuestOrder => ({ party, bonds: [], encounter, seed: 7, ...more })
const her = (s: Fight, id: string) => heroineIn(s, id)!
/** Her turn, with nothing else in the way. */
const herTurn = (s: Fight, id: string): Fight => ({ ...s, events: [], turns: [id, ...s.turns.filter((x) => x !== id)], turn: 0, heroines: s.heroines.map((h) => ({ ...h, ready: h.id === id })) })

describe('the armoury', () => {
  test('a road’s smith raises a grade for the town’s gold, everybody’s, and it outlasts the road', () => {
    let s = inTown()
    const before = gold(s)
    s = send(s, { type: 'rpg/forge', road: 'party/1', kind: 'axe' })
    expect(slice(s).armoury).toEqual({ axe: 2 })
    expect(gold(s)).toBe(before - gradePrice(2))
    expect(() => send(s, { type: 'rpg/forge', road: 'party/1', kind: 'banjo' as never })).toThrow()
    // Out of gold, and out of town.
    const broke: Save = { ...s, state: { ...s.state, rpg: { ...slice(s), trips: { 'party/1': { ...slice(s).trips!['party/1']!, below: { ...slice(s).trips!['party/1']!.below!, town: { ...slice(s).trips!['party/1']!.below!.town, gold: 1 } } } } } } }
    expect(() => send(broke, { type: 'rpg/forge', road: 'party/1', kind: 'axe' })).toThrow('gold')
    expect(() => send(send(s, { type: 'rpg/trip', road: 'party/1', command: { do: 'down' } }), { type: 'rpg/forge', road: 'party/1', kind: 'axe' })).toThrow()
    expect(ARMOURY).toHaveLength(11)
    // The grade is in every fight after.
    s = send(s, { type: 'rpg/begin', word: 'look:yard', encounter: 'yard.three', party: five })
    expect(slice(s).fight!.order.armoury).toEqual({ axe: 2 })
  })
  test('a grade makes every hit of its kind harder, and armour takes some off every blow', () => {
    const swing = (armoury?: QuestOrder['armoury']) => {
      const s = herTurn(prepare(order({ ...(armoury && { armoury }) })), W), foe = s.foes[0]!
      return step(s, { do: 'attack', kind: her(s, W).arm, target: foe.id, focus: 0 }).events.find((e) => e.kind === 'hit')! as { amount: number }
    }
    expect(swing({ [her(prepare(order()), W).arm]: 10 }).amount / swing().amount).toBeCloseTo(1.27, 1)
    const blow = (armoury?: QuestOrder['armoury']) => {
      let s = prepare(order({ ...(armoury && { armoury }) }, 'yard.three', [W]))
      for (let n = 0; n < 20; n++) { const hurt = s.events.find((e) => e.kind === 'hurt'); if (hurt) return (hurt as { amount: number }).amount; s = step(s, { do: 'guard' }) }
      throw new Error('Nobody hit her')
    }
    expect(blow({ armour: 10 }) / blow()).toBeCloseTo(0.775, 1)
  })
})

describe('charms', () => {
  test('bought from the smith, kept by the five, two each, and never more of one than they have', () => {
    let s = inTown()
    const before = gold(s)
    s = send(send(s, { type: 'rpg/buy-charm', road: 'party/1', charm: 'garter' }), { type: 'rpg/buy-charm', road: 'party/1', charm: 'wet-towel' })
    expect(slice(s).owned).toEqual({ garter: 1, 'wet-towel': 1 })
    expect(gold(s)).toBe(before - CHARMS.garter.price - CHARMS['wet-towel'].price)
    s = send(s, { type: 'rpg/charms', her: W, charms: ['garter', 'wet-towel'] })
    expect(() => send(s, { type: 'rpg/charms', her: M, charms: ['garter'] })).toThrow()
    expect(() => send(s, { type: 'rpg/charms', her: W, charms: ['garter', 'wet-towel', 'garter'] })).toThrow()
    s = send(s, { type: 'rpg/begin', word: 'look:yard', encounter: 'yard.three', party: five })
    expect(slice(s).fight!.order.charms).toEqual({ [W]: ['garter', 'wet-towel'] })
  })
  test('each one changes a fight', () => {
    const wearing = (c: Charm, party = five, encounter = 'yard.three') => ({ on: prepare(order({ charms: { [party[0]!]: [c] } }, encounter, party)), off: prepare(order({}, encounter, party)) })
    expect(CHARM_IDS).toHaveLength(6)
    let w = wearing('wet-towel'); expect([w.on.foes[0]!.soaked, w.off.foes[0]!.soaked]).toEqual([true, false])
    w = wearing('garter'); expect(her(w.on, five[0]!).focus - her(w.off, five[0]!).focus).toBe(1)
    w = wearing('lucky-spoon')
    const first = (s: Fight) => step(herTurn(s, five[0]!), { do: 'attack', kind: her(s, five[0]!).arm, target: s.foes[0]!.id, focus: 0 }).events.find((e) => e.kind === 'hit') as { crit?: true }
    expect([!!first(w.on).crit, !!first(w.off).crit]).toEqual([true, false])
    // The odd socks: she's first in round one, whatever her Speed.
    w = wearing('odd-socks', [M, ...five.filter((x) => x !== M)]); expect(w.on.turns[0]).toBe(M)
    // The love letter: the first foe to aim at her, alone, reads it and is Flustered, which may already be spent by her first blow.
    w = wearing('love-letter', [W]); const flustered = (s: Fight) => s.events.some((e) => e.kind === 'trouble' && e.is === 'flustered'); expect([flustered(w.on), flustered(w.off)]).toEqual([true, false])
    // The spare plaster: the first time she'd kneel, she's left on 1 HP.
    const fall = (s: Fight) => { let now: Fight = { ...s, events: [], heroines: s.heroines.map((h) => ({ ...h, hp: 1 })) }; for (let n = 0; n < 30 && !now.events.some((e) => e.kind === 'hurt'); n++) now = step(now, { do: 'guard' }); return now.events.some((e) => e.kind === 'still-up' && e.id === W) }
    // Before Gifts are taught, so a Stubborn one doesn't do the same.
    const early = (c?: Charm) => prepare(order({ taught: 'hook', ...(c && { charms: { [W]: [c] } }) }, 'yard.three', [W]))
    expect([fall(early('spare-plaster')), fall(early())]).toEqual([true, false])
  })
})

describe('sashes', () => {
  test('all five hang behind the bar, and each gives whoever wears it her Way’s first skills and one more kind of hit', () => {
    expect(SASHES).toEqual(['warrior', 'spellblade', 'mage', 'summoner', 'healer'])
    for (const way of SASHES) {
      const who = five.find((id) => sheetOf(id).way !== way)!, on = her(prepare(order({ sashes: { [who]: way } })), who), off = her(prepare(order()), who)
      for (const skill of FIRST_SKILLS[way]) expect(on.skills, way).toContain(skill)
      expect(off.skills.some((k) => FIRST_SKILLS[way].includes(k)), way).toBe(false)
      expect(on.sash, way).toBe(way)
    }
  })
})
