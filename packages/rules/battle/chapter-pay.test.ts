// docs/story.md, "What each chapter fights": each chapter fight pays and costs as any fight of its weight does.
import { createRules, type Save } from '@luismlorenzana/uma-engine'
import { describe, expect, test } from 'vitest'
import { advise, encounterOf, fightOf, PAY, prepare, reportOf, rpg, SLOTS, STAND_INS, VOW_COST, type RpgCommand, type RpgState } from './index'

const five = STAND_INS.map((s) => s.id)
const life = { id: 'life', version: 1, start: () => null, apply: () => ({ state: null }), hear: (s: null) => s,
  bond: (_: null, heroine: string) => ({ heroine, tier: 'met' as const, bar: 50, lights: 0 as const, earned: { friend: false, trusted: false, dating: false, trueLove: false }, perks: { friend: false, trusted: false, dating: false, trueLove: false }, ties: [] }) }
const rules = createRules('quest', [life, rpg])
const rpgOf = (s: Save) => s.state['rpg'] as RpgState
const send = (s: Save, c: RpgCommand): Save => rules.send(s, c as never, 1)
/** A chapter's fight begun and won by a careful five, at a level that wins it. */
function won(word: string, encounter: string): { before: RpgState; after: RpgState; report: NonNullable<ReturnType<typeof reportOf>> } {
  const start = rules.begin({ owner: 'me', player: { name: 'Rook' } as never, packs: [], id: 'one', seed: 'seed', at: 0 } as never)
  let s: Save = { ...start, state: { ...start.state, rpg: { ...rpgOf(start), level: 40 } } }
  s = send(s, { type: 'rpg/begin', word, encounter, party: five })
  const before = rpgOf(s)
  for (let n = 0; n < 400 && !fightOf(rpgOf(s).fight!).over; n++) s = send(s, { type: 'rpg/move', move: advise(fightOf(rpgOf(s).fight!))! })
  const report = reportOf(rpgOf(s).fight!)!
  return { before, after: rpgOf(send(s, { type: 'rpg/done' })), report }
}

describe('a chapter’s fight', () => {
  const boss = `boss.${SLOTS.find((x) => x.rank === 'lieutenant')!.id}`
  test.each([
    ['party/1/road/road', 'road.horde', 'fight'],
    ['pair/1/herald/objective', 'cellar.eel', 'hard'],
    ['home/aldenmark/node/road', boss, 'boss'],
  ] as const)('%s, fought as %s, pays and costs as a %s does', (word, encounter, weight) => {
    expect(encounterOf(prepare({ party: five, bonds: [], encounter, seed: 1 }).order).weight).toBe(weight)
    const { before, after, report } = won(word, encounter)
    expect(report.won).toBe(true)
    for (const id of report.fought) expect(report.barSpent[id]).toBe(VOW_COST[weight])
    for (const id of report.fought) expect((after.points?.[id] ?? 0) - (before.points?.[id] ?? 0)).toBe(PAY.points[weight])
    expect(after.won).toContain(word)
  })
})
