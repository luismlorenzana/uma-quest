import { describe, expect, it } from 'vitest'
import { AtlasPlayer } from '@luismlorenzana/uma-stage'
import type { SpriteSet } from '@luismlorenzana/uma-data'
import { actionMs, blinkRate, keyExpression, KEY_ACTIONS, playerActions, sampleMotion } from './keyMotion'

const POSES = ['ready', 'weary', 'windup', 'strike', 'follow', 'cast-charge', 'cast-release', 'guard', 'limit', 'hurt', 'down', 'victory']

describe('adult traveler actions (Q45)', () => {
  it('play only her twelve poses, and every action the fight stage asks for', () => {
    for (const a of Object.values(KEY_ACTIONS)) for (const [pose] of a.frames) expect(POSES).toContain(pose)
    for (const name of ['idle', 'weary', 'swing', 'thrust', 'shoot', 'cast', 'limit', 'guard', 'hurt', 'down', 'victory']) expect(KEY_ACTIONS[name]).toBeDefined()
  })

  it('keep the approved animatics\' timings', () => {
    expect(actionMs('swing')).toBe(180 + 90 + 160 + 270)
    expect(actionMs('cast')).toBe(300 + 220 + 200)
    expect(KEY_ACTIONS.swing!.frames[KEY_ACTIONS.swing!.impact!]![0]).toBe('strike')
    expect(KEY_ACTIONS.cast!.frames[KEY_ACTIONS.cast!.release!]![0]).toBe('cast-release')
    expect(KEY_ACTIONS.limit!.frames[KEY_ACTIONS.limit!.release!]![0]).toBe('limit')
  })

  it('land a swing on the strike, repeat it for extra hits, and end', () => {
    const p = new AtlasPlayer({ actions: playerActions() } as unknown as Pick<SpriteSet, 'actions'>)
    p.play('swing', { repeats: 1 })
    const kinds: string[] = []
    for (let t = 0; t < 2000; t += 10) kinds.push(...p.tick(10).map((e) => e.kind))
    expect(kinds.filter((k) => k === 'impact')).toHaveLength(2)
    expect(kinds.at(-1)).toBe('end')
  })

  it('hold a fall and a guard until released, and revive standing', () => {
    const p = new AtlasPlayer({ actions: playerActions() } as unknown as Pick<SpriteSet, 'actions'>)
    p.play('down')
    p.tick(5000)
    expect(p.held).toBe(true)
    expect((p.frame as unknown as { pose: string }).pose).toBe('down')
    p.play('down', { reverse: true })
    p.tick(5000)
    expect(p.done).toBe(true)
    expect((p.frame as unknown as { pose: string }).pose).toBe('ready')
  })

  it('lunge to her target and come home; reduced motion stays put', () => {
    expect(sampleMotion('swing', 0, 0, 0, false).travel).toBe(0)
    expect(sampleMotion('swing', 1, 0.5, 300, false).travel).toBe(1)
    expect(sampleMotion('swing', 3, 1, 700, false).travel).toBeCloseTo(0)
    expect(sampleMotion('swing', 1, 0.5, 300, true)).toEqual({ travel: 0, dx: 0, dy: 0, alpha: 1 })
    expect(sampleMotion('cast', 1, 0.5, 400, false).travel).toBe(0)
  })

  it('give her face the moment and her personality', () => {
    expect(keyExpression('ready', 'cheery')).toBe('default')
    expect(keyExpression('windup', 'fiery')).toBe('shout')
    expect(keyExpression('windup', 'gentle')).toBe('focus')
    expect(keyExpression('weary', 'timid')).toBe('weary')
    expect(blinkRate('serious')).toBeLessThan(blinkRate('cheery'))
  })
})
