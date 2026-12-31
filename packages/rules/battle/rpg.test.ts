// The fight in the save: left halfway, lost, won, and told once.
import { createRules, type Save } from '@luismlorenzana/uma-engine'
import { describe, expect, test } from 'vitest'
import { advise, encounterFor, encounterOf, fightOf, KINGDOMS, prepare, reportOf, rpg, STAND_INS, step, type RpgCommand, type RpgState } from './index'

const heard: unknown[] = []
/** Somebody who loves her, with a bar to spend. */
const bonds = { id: 'life', version: 1, start: () => null, apply: () => ({ state: null }), hear: (s: null, e: unknown) => { heard.push(e); return s },
  bond: (_: null, heroine: string) => ({ heroine, tier: 'friend' as const, bar: 60, lights: 3 as const, earned: { friend: true, trusted: false, dating: false, trueLove: false }, perks: { friend: true, trusted: false, dating: false, trueLove: false }, ties: [] }) }
const rules = createRules('quest', [bonds, rpg])
const fresh = (): Save => rules.begin({ owner: 'me', player: { name: 'Rook' } as never, packs: [], id: 'one', seed: 'seed', at: 0 } as never)
const slice = (s: Save) => s.state['rpg'] as RpgState
const send = (s: Save, c: RpgCommand): Save => rules.send(s, c, 1)
const HER = STAND_INS[0]!.id
const begin = (word = 'opening', encounter = 'first.aldenmark', party = [HER]): RpgCommand => ({ type: 'rpg/begin', word, encounter, party })

/** Plays until it's over: with care, or with the same button every time. */
function plays(s: Save, careful: boolean): Save {
  for (let n = 0; n < 200; n++) {
    const now = fightOf(slice(s).fight!)
    if (now.over) return s
    const her = now.heroines[0]!, move = careful ? advise(now)! : { do: 'attack' as const, kind: her.arm, target: now.foes[0]!.id, focus: 0 }
    s = send(s, { type: 'rpg/move', move })
  }
  throw new Error('It never ended')
}

describe('a fight in the save', () => {
  test('is the same turn, on the same dice, however it’s opened', () => {
    let s = send(fresh(), begin())
    for (let i = 0; i < 3; i++) s = send(s, { type: 'rpg/move', move: advise(fightOf(slice(s).fight!))! })
    const stored = JSON.parse(JSON.stringify(slice(s).fight))
    expect(fightOf(stored)).toEqual(fightOf(slice(s).fight!))
    // Opening it again doesn't start it again, and the save replays to the same place.
    expect(slice(send(s, begin())).fight).toEqual(slice(s).fight)
    expect(slice(send(s, begin('another', 'road.two', STAND_INS.slice(0, 2).map((h) => h.id)))).fight!.moves).toEqual([])
  })
  test('a move the rules won’t take is refused, and changes nothing', () => {
    const s = send(fresh(), begin())
    expect(() => send(s, { type: 'rpg/move', move: { do: 'guard' } })).toThrow('She can’t do that now')
    expect(() => send(s, { type: 'rpg/done' })).toThrow()
    expect(() => send(s, { type: 'rpg/again' })).toThrow()
    expect(() => send(fresh(), { type: 'rpg/move', move: { do: 'guard' } })).toThrow()
    expect(() => send(fresh(), begin('x', 'nowhere'))).toThrow()
    expect(() => send(fresh(), begin('x', 'road.two', [HER, HER]))).toThrow()
  })
  test('lost and tried again, it’s paid for once and told once', () => {
    heard.length = 0
    let s = plays(send(fresh(), begin()), false)
    expect(reportOf(slice(s).fight!)).toMatchObject({ won: false, encounter: 'opening', barSpent: { [HER]: 1 } })
    s = send(s, { type: 'rpg/again' })
    expect(slice(s).fight).toMatchObject({ losses: 1, moves: [], order: { encounter: 'first.aldenmark.again', paid: true } })
    s = plays(s, true)
    const report = reportOf(slice(s).fight!)!
    expect(report).toMatchObject({ won: true, encounter: 'opening', fought: [HER], barSpent: { [HER]: 1 } })
    expect(heard).toEqual([])
    s = send(s, { type: 'rpg/done' })
    expect(slice(s).fight).toBeNull()
    expect(slice(s).won).toEqual([report.encounter])
    expect(heard).toEqual([{ type: 'battle/done', report }])
  })
  test('it can be left, and what’s been explained stays explained', () => {
    let s = send(send(fresh(), begin()), { type: 'rpg/taught', what: ['break', 'crown'] })
    s = send(send(s, { type: 'rpg/taught', what: ['crown'] }), { type: 'rpg/quick', on: true })
    s = send(s, { type: 'rpg/leave' })
    expect(slice(s)).toEqual({ level: 1, fight: null, taught: ['break', 'crown'], quick: true })
  })
  test('a sheet from the pack goes in with whoever it’s for', () => {
    const sheet = { ...STAND_INS[2]!, id: 'soul-a' }, s = send(fresh(), { ...begin('opening', 'first.sylvane', ['soul-a']), sheets: [sheet, STAND_INS[1]!] } as RpgCommand)
    expect(slice(s).fight!.order.sheets).toEqual([sheet])
    expect(fightOf(slice(s).fight!).heroines[0]).toMatchObject({ id: 'soul-a', way: 'mage', arm: sheet.arm })
  })
})

describe('which fight a story means', () => {
  test('her opening is her own kingdom’s, and a word nobody’s made a fight for is still a fight', () => {
    for (const home of KINGDOMS) for (const word of ['opening', 'party/7/somewhere/road']) for (const id of [encounterFor(word, home)]) {
      expect(encounterOf({ encounter: id }).allows).toContain('attack')
      const s = prepare({ party: ['anyone'], bonds: [], encounter: id, seed: 1 })
      expect(step(s, advise(s)!)).not.toBe(s)
    }
    expect(encounterFor('opening', 'northmarch')).toBe('first.northmarch')
    expect(encounterFor('opening', undefined)).toBe('first.aldenmark')
    expect(encounterFor('road.five', 'northmarch')).toBe('road.five')
    // A chapter's fight is its own (docs/story.md, "What each chapter fights").
    expect(encounterFor('party/7/road/road', 'place/northmarch', { kingdom: 'northmarch' })).toBe('road.umbral')
  })
})

test('opens an older profile with the same name, day and game progress', () => {
  const current = fresh()
  const saved = { ...current, player: { name: current.player.name, pronouns: 'they' } }
  const opened = rules.open(saved)
  expect(opened.changed).toBe(true)
  expect(opened.save).toEqual(current)
  expect(opened.save.player).toStrictEqual({ name: current.player.name })
  expect(rules.open(opened.save).changed).toBe(false)
})
