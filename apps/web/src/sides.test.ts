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

  it('counts battles, a dungeon and a crowning, a third each, and tolerates a restored save', () => {
    const at = (beat: string) => ({ 'party/1': { beat } })
    const saved = (won?: unknown, trips?: unknown) => ({ state: { life: { bonds: {} }, rpg: { won, trips, fight: null } } }) as unknown as Parameters<typeof sides.deed>[0]
    expect(sides.deed(saved(undefined))).toBe(0)
    expect(sides.deed(saved(['a', 'a']))).toBeCloseTo(1 / 9, 2)
    expect(sides.deed(saved(['a', 'b', 'c', 'd']))).toBeCloseTo(1 / 3, 2)
    expect(sides.deed(saved(['a', 'b', 'c'], at('throne')))).toBeCloseTo(2 / 3, 2)
    expect(sides.deed(JSON.parse(JSON.stringify(saved(['a', 'b', 'c'], at('crowned')))))).toBe(1)
  })
})
