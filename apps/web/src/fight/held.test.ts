import { SLICE_LEVELS, sliceParty } from '@quest/domain/fight'
import { describe, expect, it } from 'vitest'
import { heldFrames } from './held'

/** Every weapon the slice's five carry at any level. */
const weapons = [...new Set(Array.from({ length: SLICE_LEVELS.max }, (_, i) => sliceParty(i + 1)).flat().flatMap((a) => a.weapons))]

describe("UA8's held items (Q18)", () => {
  it('has a frame with a grip inside its cell for every weapon the slice carries', () => {
    expect(weapons.length).toBeGreaterThan(5)
    for (const w of weapons) {
      const f = heldFrames(w)
      expect(f, w).not.toBeNull()
      expect(f!.frame.grip.x).toBeGreaterThan(0)
      expect(f!.frame.grip.x).toBeLessThan(f!.frame.w)
      expect(f!.frame.grip.y).toBeLessThan(f!.frame.h)
    }
  })
  it('draws the bow while she shoots and opens a tome while she casts', () => {
    expect(Object.keys(heldFrames('bow')!.during)).toEqual(['shoot'])
    for (const tome of ['tome-fire', 'tome-ice', 'tome-lightning', 'tome-light', 'tome-dark']) {
      const f = heldFrames(tome)!
      expect(Object.keys(f.during)).toEqual(['cast'])
      expect(f.frame.scale).toBeCloseTo(0.55)
      expect(f.during.cast!.x).not.toBe(f.frame.x)
    }
    expect(heldFrames('greatsword')!.during).toEqual({})
  })
  it('finds nothing for a kind the atlas lacks, so the placeholder stands in', () => {
    expect(heldFrames('scythe')).toBeNull()
  })
})
