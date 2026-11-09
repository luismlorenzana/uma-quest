import { describe, expect, it } from 'vitest'
import { autoAction } from '../rpg/battle/auto'
import { applyBattleAction, battleActionsLeft, createBattle } from '../rpg/battle/engine'
import type { BattleInput, BattleState } from '../rpg/battle/types'
import { forestFight, forestFoes } from './foes'
import { actFor, skillChoices, SLICE_PARTY, sliceParty } from './party'

function auto(input: BattleInput): BattleState {
  let s = createBattle(input).state
  for (let n = 0; n < 2_000 && s.outcome === 'active'; n++) {
    const actor = s.units.find((u) => u.side === 'ally' && u.hp > 0 && battleActionsLeft(s, u.id) > 0)!
    const step = applyBattleAction(s, autoAction(s, actor.id))
    expect(step.error).toBeUndefined()
    s = step.state
  }
  return s
}

describe("the slice's party (Q9)", () => {
  it('fights at every level of the climb, named by outfit id, the Warrior first', () => {
    for (const lv of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 15, 20, 30, 40, 50]) {
      const party = sliceParty(lv)
      expect(party.map((a) => a.id)).toEqual(SLICE_PARTY.map((p) => String(p.outfitId)))
      expect(party.map((a) => a.classId)).toEqual(['brawler', 'cleric', 'mage', 'summoner', 'spellblade'])
      for (const kind of ['random', 'miniboss', 'boss'] as const) expect(() => createBattle(forestFight(kind, lv, lv * 31, party)), `${kind} Lv ${lv}`).not.toThrow()
    }
  })
  it('carries HP and MP in (DN12)', () => {
    const p = sliceParty(3, [{ id: '106801', hp: 10, mp: 5 }])
    expect(p[0]).toMatchObject({ hp: 10, mp: 5 })
    expect('hp' in p[1]!).toBe(false)
  })
  it('builds every act the screen offers, pairs included, as the engine accepts', () => {
    for (const lv of [1, 5, 10]) {
      const input = forestFight('random', lv, 9, sliceParty(lv))
      const s = createBattle(input).state
      for (const ally of input.allies) {
        expect(applyBattleAction(s, actFor(ally, 'f1', {})).error, `${ally.classId} attack`).toBeUndefined()
        for (const sk of skillChoices(ally)) {
          if (sk.mp > ally.mp) continue
          expect(applyBattleAction(s, actFor(ally, 'f1', { skill: sk.ref })).error, `${ally.classId} ${sk.ref.id}`).toBeUndefined()
        }
      }
    }
  })
})

describe("the forest's foes (Q9)", () => {
  it('are the same for a seed, two or three in a random fight', () => {
    expect(forestFoes('random', 2, 77)).toEqual(forestFoes('random', 2, 77))
    for (let seed = 0; seed < 50; seed++) expect([2, 3]).toContain(forestFoes('random', 1, seed).length)
    expect(forestFoes('miniboss', 3, 1).map((f) => f.rank)).toEqual(['sub-boss', 'regular'])
    expect(forestFoes('boss', 5, 1)[0]).toMatchObject({ rank: 'boss', castId: 'forest-guardian' })
  })
  it('make fights the party wins on Auto at its level, as a rule', () => {
    let wins = 0, played = 0
    for (let seed = 1; seed <= 40; seed++) {
      const lv = 1 + (seed % 5)
      const end = auto(forestFight('random', lv, seed, sliceParty(lv)))
      expect(end.outcome).not.toBe('active')
      played++
      if (end.outcome === 'victory') wins++
    }
    expect(wins / played).toBeGreaterThan(0.8)
  })
})
