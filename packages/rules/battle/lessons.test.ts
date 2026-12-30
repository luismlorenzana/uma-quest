// One new idea a fight (QR33), and the three tellings (QR27), through the save: the road played in order shows nothing before it's
// taught, and the telling picked at a campfire changes a fight's numbers. Both outlast a reload.
import { createRules, type Save } from '@luismlorenzana/uma-engine'
import { describe, expect, test } from 'vitest'
import { advise, fightOf, movesOf, prepare, refusal, rpg, STAND_INS, step, taughtBy, TEACHING, type Fight, type Move, type RpgCommand, type RpgState, type TripCommand, type TripFight } from './index'

const five = STAND_INS.map((s) => s.id), [, spellblade, , , healer] = five as [string, string, string, string, string]
const life = { id: 'life', version: 1, start: () => null, apply: () => ({ state: null }), hear: (s: null) => s,
  bond: (_: null, heroine: string) => ({ heroine, tier: 'met' as const, bar: 0, lights: 0 as const, earned: { friend: false, trusted: false, dating: false, trueLove: false }, perks: { friend: false, trusted: false, dating: false, trueLove: false }, ties: [] }) }
const rules = createRules('quest', [life, rpg])
const fresh = (): Save => rules.begin({ owner: 'me', player: { name: 'Rook' } as never, packs: [], id: 'one', seed: 'seed', at: 0 } as never)
const slice = (s: Save) => s.state['rpg'] as RpgState
const send = (s: Save, c: RpgCommand): Save => rules.send(s, c, 1)
/** Everything a fight could ever let you do. */
const EVERY: readonly Move['do'][] = ['attack', 'skill', 'guard', 'crown', 'sign', 'lunch', 'flourish', 'strike', 'party-crown']
/** What this fight lets the player do at all. */
const allowed = (f: Fight) => EVERY.filter((m) => refusal(f, { do: m } as Move) !== 'not-yet-taught')
/** Every move any foe meant, over the whole fight. */
const HOOKS = ['dare', 'clause', 'offer', 'claim', 'carry', 'propose', 'wed', 'sing', 'trade', 'hide', 'faces']
const hooked = (f: Fight) => f.events.some((e) => e.kind === 'move' && HOOKS.includes(e.intent.move)) || prepare(f.order).foes.some((x) => x.locked.length > 0)

/** Plays the running fight with care until it's won, trying again after a loss, and checking every turn that nothing untaught is
 * offered. */
function through(s: Save, taught: readonly Move['do'][]): Save {
  for (let n = 0, tries = 0; n < 2000; n++) {
    const f = fightOf(slice(s).fight!)
    if (f.over === 'won') return s
    if (f.over) { if (++tries > 6) throw new Error('Stuck'); s = send(s, { type: 'rpg/again' }); continue }
    for (const m of movesOf(f)) expect(taught, `${f.order.encounter} offers ${m.do}`).toContain(m.do)
    s = send(s, { type: 'rpg/move', move: advise(f)! })
  }
  throw new Error('It never ended')
}

describe('the road, played in order', () => {
  test('shows nothing before it’s taught: skills on the road, the Crown in the dungeon, a hook after it, and no Flourish until a boss', () => {
    let s = send(fresh(), { type: 'rpg/begin', word: 'opening', encounter: 'first.aldenmark', party: [five[0]!] })
    expect(allowed(fightOf(slice(s).fight!))).toEqual(['attack'])
    s = send(through(s, taughtBy('street')), { type: 'rpg/done' })
    expect(slice(s).lesson).toBe('street')
    s = send(s, { type: 'rpg/set-out', road: 'party/1', party: five })
    const go = (c: TripCommand) => { s = send(s, { type: 'rpg/trip', road: 'party/1', command: c }) }
    const fight = (f: TripFight, expected: readonly Move['do'][], hooks: boolean) => {
      s = send(s, { type: 'rpg/road-fight', road: 'party/1', fight: f, opening: 'face' })
      expect(allowed(fightOf(slice(s).fight!)), f).toEqual(expected)
      s = through(s, expected)
      expect(hooked(fightOf(slice(s).fight!)), `${f} hooks`).toBe(hooks)
      s = send(s, { type: 'rpg/done' })
    }
    const five_: Move['do'][] = ['attack', 'skill', 'guard'], crown: Move['do'][] = [...five_, 'crown']
    fight('toll', five_, false)
    // The road's power fights come before the dungeon, so they're the same lesson, with nobody's hook.
    fight('cards', five_, false)
    fight('talker', five_, false)
    go({ do: 'road', command: { do: 'open-chest' } }); go({ do: 'arrive' })
    go({ do: 'town', command: { do: 'try', who: 'porter', her: healer, way: 'healer', how: 'properly' } }); go({ do: 'down' })
    fight('shift', crown, false)
    expect(slice(s).lesson).toBe('crown')
    go({ do: 'cellar', command: { do: 'patch-up' } }); go({ do: 'cellar', command: { do: 'go', floor: 2 } })
    // The junior clerk's one clause: the first hook, small.
    fight('wade', [...crown, 'sign'], true)
    expect(slice(s).lesson).toBe('hook')
    go({ do: 'cellar', command: { do: 'go', floor: 3 } })
    fight('eel', crown, false)
    void spellblade
  })
  test('once it’s taught, it stays taught: a later road’s power fight has its hook', () => {
    const s0 = send(fresh(), { type: 'rpg/set-out', road: 'party/2', party: five })
    const taught: RpgState = { ...slice(s0), lesson: 'hook' }
    const world = { random: () => () => 0.5, bond: life.bond.bind(null, null) } as never
    const { state } = rpg.apply(taught, { type: 'rpg/road-fight', road: 'party/2', fight: 'talker', opening: 'face' }, world)
    expect(state.fight!.order.taught).toBe('hook')
    expect(allowed(fightOf(state.fight!))).toEqual(['attack', 'skill', 'guard', 'crown', 'sign', 'lunch'])
    expect(hooked(prepare(state.fight!.order)) || prepare(state.fight!.order).foes.some((f) => f.power === 'horde')).toBe(true)
  })
  test('the ladder is the definition’s, and a fight opened only to look at has everything', () => {
    expect(TEACHING).toEqual(['street', 'road', 'five', 'crown', 'hook', 'gift', 'all'])
    expect(taughtBy('all')).toEqual(EVERY)
    const s = send(fresh(), { type: 'rpg/begin', word: 'look:yard.eight', encounter: 'yard.eight', party: five })
    expect(slice(s).fight!.order.taught).toBeUndefined()
  })
})

describe('the telling', () => {
  test('Kindly makes the foes a third gentler, and the save keeps it through a reload', () => {
    const order = { party: five, bonds: [], encounter: 'road.five', seed: 7 }
    const blow = (telling?: 'kindly') => { let f = prepare({ ...order, ...(telling && { telling }) }); for (let n = 0; n < 40 && !f.events.some((e) => e.kind === 'hurt'); n++) f = step(f, { do: 'guard' }); return f.events.find((e) => e.kind === 'hurt')! }
    const kind = blow('kindly'), plain = blow()
    expect(kind.kind === 'hurt' && plain.kind === 'hurt' && kind.amount / plain.amount).toBeCloseTo(0.67, 1)
    let s = send(fresh(), { type: 'rpg/telling', telling: 'kindly' })
    expect(() => send(s, { type: 'rpg/telling', telling: 'gently' as never })).toThrow()
    s = JSON.parse(JSON.stringify(s)) as Save
    s = send(send(s, { type: 'rpg/set-out', road: 'party/1', party: five }), { type: 'rpg/road-fight', road: 'party/1', fight: 'toll', opening: 'face' })
    expect(slice(s).fight!.order).toMatchObject({ telling: 'kindly', taught: 'five' })
    expect(slice(JSON.parse(JSON.stringify(s)) as Save)).toMatchObject({ telling: 'kindly' })
  })
})
