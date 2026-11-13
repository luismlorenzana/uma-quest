import { describe, expect, it } from 'vitest'
import { gridOf, parseTownDesign, reachable, townGrid } from '../world/design'
import { TOWNS } from './towns'

/** The props every town kit draws, by the Warrior kit's names (Q32's contract). */
const KIT_PROPS = new Set(['well', 'stall-1', 'stall-2', 'fence', 'barrel', 'crate', 'bench', 'flower-box', 'noticeboard', 'banner', 'tree-1', 'lantern'])

describe.each(Object.entries(TOWNS))('the town %s (Q12, Q23)', (id, t) => {
  const d = t.design
  it('parses, its id its key, 24–36 tiles a side (the slice’s Warrior town 30 × 22)', () => {
    expect(parseTownDesign(structuredClone(d))).toEqual(d)
    expect(d.id).toBe(id)
    const w = d.cells[0]!.length, depth = d.cells.length
    expect(w).toBeGreaterThanOrEqual(24); expect(w).toBeLessThanOrEqual(36)
    expect(depth).toBeGreaterThanOrEqual(id === 'warrior-1' ? 22 : 24); expect(depth).toBeLessThanOrEqual(36)
  })
  it('has an inn, a shop, a gate and a spawn, a chapter marker in every zone town, and the Hub its lodge and register', () => {
    const kinds = d.markers.map((m) => m.kind)
    for (const k of ['inn', 'shop', 'world-map', 'spawn'] as const) expect(kinds, k).toContain(k)
    if (id !== 'hub') expect(kinds).toContain('chapter')
    if (id === 'hub') expect(t.extras.map((e) => e.kind).sort()).toEqual(['lodge', 'register'])
  })
  it('reaches every marker, door front, path point, extra and townsperson from the spawn, props blocking', () => {
    const blocked = new Set([...(d.props ?? []).map((p) => `${p.x},${p.z}`), ...d.buildings.flatMap((b) => {
      const out: string[] = []
      for (let z = b.z; z < b.z + b.d; z++) for (let x = b.x; x < b.x + b.w; x++) out.push(`${x},${z}`)
      return out
    })])
    const g = gridOf(d, blocked)
    const spawn = d.markers.find((m) => m.kind === 'spawn')!
    const seen = reachable(g, spawn)
    const need = [
      ...d.markers.filter((m) => m.kind !== 'world-map'), ...t.extras,
      ...d.buildings.map((b) => ({ x: b.x + b.door, z: b.z + b.d })),
      ...d.paths.flatMap((p) => p.points),
      ...t.folk.flatMap((f) => ('stand' in f ? [f.stand] : [])),
    ]
    for (const p of need) expect(seen.has(`${p.x},${p.z}`), `${id} ${p.x},${p.z}`).toBe(true)
    expect(townGrid(d).w).toBe(d.cells[0]!.length)
  })
  it('names only the town kits’ props, and keeps them off markers, door fronts, paths and townsfolk', () => {
    for (const p of d.props ?? []) expect(KIT_PROPS.has(p.name), p.name).toBe(true)
    const busy = new Set([
      ...d.markers.map((m) => `${m.x},${m.z}`), ...t.extras.map((e) => `${e.x},${e.z}`),
      ...d.buildings.map((b) => `${b.x + b.door},${b.z + b.d}`), ...d.paths.flatMap((p) => p.points.map((q) => `${q.x},${q.z}`)),
      ...t.folk.flatMap((f) => ('stand' in f ? [`${f.stand.x},${f.stand.z}`] : [])),
    ])
    for (const p of d.props ?? []) expect(busy.has(`${p.x},${p.z}`), `${id} prop ${p.name} at ${p.x},${p.z}`).toBe(false)
  })
  it('stands its townsfolk on walkable tiles and walks them on its own paths', () => {
    expect(t.folk.length).toBe(id === 'warrior-1' ? 3 : 4)
    for (const f of t.folk) {
      if ('path' in f) expect(d.paths.some((p) => p.id === f.path), f.path).toBe(true)
      else expect(d.cells[f.stand.z]![f.stand.x], `${f.outfitId}`).toBe('.')
    }
  })
})
