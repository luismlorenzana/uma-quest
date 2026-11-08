import { FOREST_ROOMS, generateDungeon, gridOf } from '@quest/domain'
import { describe, expect, it } from 'vitest'
import { besideTile, floorPieces, pieceNear } from './pieces'

const dungeon = generateDungeon({ id: 'forest', biome: 'forest', level: 1, seed: 2026, designs: FOREST_ROOMS })

describe("a floor's pieces", () => {
  it('lists every piece but decorations, chests numbered on their floor', () => {
    const f = dungeon.floors[2]!
    const pieces = floorPieces(f)
    expect(pieces.map((p) => p.kind).sort()).toEqual(['chest', 'chest', 'chest', 'entrance', 'exit-down', 'miniboss', 'spring', 'waystone'])
    expect(pieces.filter((p) => p.kind === 'chest').map((p) => p.id)).toEqual(['3.0', '3.1', '3.2'])
    expect(pieces.find((p) => p.kind === 'miniboss')!.id).toBe('3.miniboss')
  })
  it('finds the nearest piece in reach, skipping what is ruled out', () => {
    const pieces = floorPieces(dungeon.floors[0]!)
    const ws = pieces.find((p) => p.kind === 'waystone')!
    const at = { x: ws.x + 0.5, z: ws.z + 1.5 }
    expect(pieceNear(pieces, at, 1.5)!.kind).toBe('waystone')
    expect(pieceNear(pieces, at, 1.5, (p) => p.kind !== 'waystone')?.kind).not.toBe('waystone')
    expect(pieceNear(pieces, { x: -10, z: -10 }, 1.5)).toBeNull()
  })
  it('arrives on a free floor tile beside a piece, on its level', () => {
    for (const f of dungeon.floors) {
      const g = gridOf(f)
      for (const p of floorPieces(f)) {
        const t = besideTile(f, p)
        expect(Math.max(Math.abs(t.x - p.x), Math.abs(t.z - p.z))).toBe(1)
        expect(g.kind(t.x, t.z)).toBe('floor')
        expect(f.spots.some((s) => s.x === t.x && s.z === t.z)).toBe(false)
      }
    }
  })
})
