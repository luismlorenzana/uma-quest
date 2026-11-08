import { describe, expect, it } from 'vitest'
import * as fight from './fight'
import * as main from './index'

describe('@quest/domain/fight', () => {
  it('exports the engine, its field rules and the foe builder', () => {
    expect(typeof fight.createBattle).toBe('function')
    expect(typeof fight.applyBattleAction).toBe('function')
    expect(typeof fight.autoAction).toBe('function')
    expect(typeof fight.castInField).toBe('function')
    expect(typeof fight.fightCarry).toBe('function')
    expect(typeof fight.rpgFoe).toBe('function')
    expect(fight.BATTLE_ENGINE_VERSION).toBe(21)
  })
  it("stays out of the main entry, so the web's first screen never loads it", () => {
    expect('createBattle' in main).toBe(false)
  })
})
