import { describe, expect, it } from 'vitest'
import sides from './sides'

const save = (bonds: Record<string, { tier: string }>, won?: unknown, busy = false) => ({
  state: { life: { bonds }, rpg: { won, fight: busy ? {} : null } },
}) as unknown as Parameters<typeof sides.heart>[0]

describe('the two sides in docs/story.md', () => {
  it('uses the deepest bond and waits for a quiet moment', () => {
    expect(sides.heart(save({}))).toBe(0)
    expect(sides.heart(save({ a: { tier: 'met' }, b: { tier: 'trusted' } }))).toBeCloseTo(3 / 5)
    expect(sides.heart(save({ a: { tier: 'true-love' } }))).toBe(1)
    expect(sides.free(save({}))).toBe(true)
    expect(sides.free(save({}, undefined, true))).toBe(false)
    expect(sides.free({ ...save({}), state: { life: { evening: {} }, rpg: {} } })).toBe(false)
  })

  it('counts distinct wins, stops at three and tolerates a restored save', () => {
    expect(sides.deed(save({}, undefined))).toBe(0)
    expect(sides.deed(save({}, ['a', 'a']))).toBeCloseTo(1 / 3)
    const saved = save({}, ['a', 'b', 'c'])
    expect(sides.deed(JSON.parse(JSON.stringify(saved)))).toBe(1)
    expect(sides.deed(save({}, ['a', 'b', 'c', 'd']))).toBe(1)
  })
})
