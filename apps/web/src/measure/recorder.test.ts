import { describe, expect, it } from 'vitest'
import { batteryPercent, buildMeasurement, clock, loadedChunks } from './recorder'

describe('assembling a measured play (R17)', () => {
  const input = {
    id: '3f2a6e8c-9e3c-4b8b-a60a-5bc4d4e1e1dc', build: 'local', scene: 'test-room',
    startedAt: '2026-11-08T20:00:00.000Z', endedAt: '2026-11-08T20:10:02.000Z', durationMs: 600_000.4,
    device: { dpr: 3, width: 852, height: 393, saver: true, standalone: true },
    fps: { mean: 29.9, low1: 25, min: 20, frames: 17_940, series: [30] },
    loads: { stage: 412.345, 'first-frame': 690.01, app: Number.NaN }, chunks: { 'TestRoom-a.js': 160_000 }, battery: { start: 84, end: 81 },
  }
  it("rounds and checks it with the API's own parser", () => {
    const m = buildMeasurement(input)
    expect(m).toMatchObject({ kind: 'play', durationMs: 600_000, loads: { stage: 412.3, 'first-frame': 690 } })
    expect('app' in m.loads).toBe(false)
  })
  it('refuses a broken play before it leaves the phone', () => {
    expect(() => buildMeasurement({ ...input, battery: { start: 140, end: 0 } })).toThrow('measurement.battery.start')
  })
  it("keeps the sizes of the scripts this page loaded, by file name", () => {
    const sizes = { 'index-a.js': 130_000, 'TestRoom-b.js': 180_000, 'Other-c.js': 5 }
    expect(loadedChunks(['https://uma-quest.web.app/assets/index-a.js', 'http://localhost:5184/assets/TestRoom-b.js?v=1'], sizes))
      .toEqual({ 'index-a.js': 130_000, 'TestRoom-b.js': 180_000 })
  })
  it('reads a typed battery percentage', () => {
    expect(batteryPercent('84')).toBe(84)
    expect(batteryPercent(' 81% ')).toBe(81)
    expect(batteryPercent('')).toBeNull()
    expect(batteryPercent('120')).toBeNull()
    expect(batteryPercent('abc')).toBeNull()
  })
  it('shows the time left', () => {
    expect(clock(600_000)).toBe('10:00')
    expect(clock(61_001)).toBe('1:02')
    expect(clock(-5)).toBe('0:00')
  })
})
