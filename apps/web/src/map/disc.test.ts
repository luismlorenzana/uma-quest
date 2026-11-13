import { REGIONS } from '@quest/domain'
import { describe, expect, it } from 'vitest'
import { discLayout, MIN_TAP, sectorMiddle, sectorSize, zoneAt } from './disc'

// The turned stage's 844 × 390 (D14).
const d = discLayout(844, 390)

describe('the world map’s disc (Q22, SP1)', () => {
  it('fits the stage’s height against its left edge', () => {
    expect(d.radii).toHaveLength(6)
    expect(d.cy - d.radii[5]!).toBeGreaterThanOrEqual(0)
    expect(d.cx - d.radii[5]!).toBeGreaterThanOrEqual(0)
    expect(d.cx + d.radii[5]!).toBeLessThan(844 / 2)
  })

  it('makes the Hub and every zone-1 sector a tap target of at least 44 px', () => {
    expect(d.radii[0]! * 2).toBeGreaterThanOrEqual(MIN_TAP)
    expect(sectorSize(d, 1).narrow).toBeGreaterThanOrEqual(MIN_TAP)
    // Bands 2–5 are closed in Phase 5; each region's four together are deeper than a tap, and each ring's arc is wide.
    expect(d.radii[5]! - d.radii[1]!).toBeGreaterThanOrEqual(MIN_TAP)
    for (const b of [2, 3, 4, 5]) expect(sectorSize(d, b).arc).toBeGreaterThanOrEqual(MIN_TAP)
  })

  it('lands every zone’s middle on that zone, so no two sectors overlap', () => {
    expect(zoneAt(d, d.cx, d.cy)).toEqual({ kind: 'hub' })
    for (const region of REGIONS) for (let band = 1; band <= 5; band++) {
      const m = sectorMiddle(d, region, band)
      expect(zoneAt(d, m.x, m.y)).toEqual({ kind: 'zone', region, band })
    }
    expect(zoneAt(d, d.cx, d.cy - d.radii[1]! + 4)).toMatchObject({ region: 'warrior', band: 1 })
    expect(zoneAt(d, d.cx + d.radii[5]! + 10, d.cy)).toBeNull()
  })
})
