// Uma Design's export holds together: every chart has its numbers in shape, a spec page that exists, and nothing but
// numbers and the rules' words. With DESIGN_EXPORT=1 (`pnpm design:export`) it also writes the full export to
// .cache/design/design.json, where uma-platform's tools/design/sync.mjs reads it.
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { designExport } from './design'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..', '..')

describe('the design export', () => {
  const exported = designExport({ runs: 12, builtAt: '2027-01-01T00:00:00.000Z' })
  it('gives each chart a stable id, a pillar, a spec page that exists, and one number for every x', () => {
    expect(exported.schema).toBe(1)
    expect(new Set(exported.charts.map(c => c.id)).size).toBe(exported.charts.length)
    for (const chart of exported.charts) {
      expect(['bonds', 'place', 'fight', 'bigger']).toContain(chart.pillar)
      expect(existsSync(join(root, chart.spec.path)), chart.spec.path).toBe(true)
      expect(chart.series.length).toBeGreaterThan(0)
      for (const series of chart.series) {
        expect(series.values).toHaveLength(chart.x.values.length)
        for (const v of series.values) expect(v === null || Number.isFinite(v)).toBe(true)
      }
    }
    expect(existsSync(join(root, exported.life.spec.path))).toBe(true)
  })
  it('charts every pillar: the fight, the bigger mode, bonds on Quest’s own tuning, and the place’s stores', () => {
    for (const pillar of ['fight', 'bigger', 'bonds', 'place']) expect(exported.charts.some(c => c.pillar === pillar), pillar).toBe(true)
    const refill = exported.charts.find(c => c.id === 'bonds.refill')!
    expect(refill.series.map(s => s.id)).toEqual(['quest', 'shared'])
    expect(exported.charts.find(c => c.id === 'bigger.powers')!.x.values).toHaveLength(10)
  })
  it('reads its numbers from the rules: the Ways, the learning, the Vow and the siege', () => {
    const chart = (id: string) => exported.charts.find(c => c.id === id)!
    expect(chart('fight.ways').series.map(s => s.id)).toEqual(['hp', 'sp', 'atk', 'mag', 'def', 'res', 'spd'])
    expect(chart('growth.hp').series).toHaveLength(5)
    expect(chart('growth.catchup').series[0]!.values[12]).toBe(1)
    expect(chart('bigger.waves').series).toHaveLength(5)
    expect(chart('fight.queens').series.map(s => s.id)).toEqual(['alone', 'allies'])
    for (const id of ['fight.winrate', 'fight.queens', 'bigger.held']) expect(chart(id).series[0]!.values.every(v => v !== null && v >= 0 && v <= 100)).toBe(true)
    expect(exported.life.tuning.bar).toMatchObject({ talk: 5, supper: 10 })
    expect(exported.stores.config.stores).toHaveProperty('rations')
    expect(existsSync(join(root, exported.stores.spec.path))).toBe(true)
    expect(chart('place.stores').series.map(s => s.id)).toEqual(['rations', 'materials'])
  })
  it.runIf(process.env.DESIGN_EXPORT === '1')('writes the full export', () => {
    const file = join(root, '.cache', 'design', 'design.json')
    mkdirSync(dirname(file), { recursive: true })
    writeFileSync(file, JSON.stringify(designExport()) + '\n')
    console.log(`Wrote ${file}`)
  }, 600_000)
})
