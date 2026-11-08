import { describe, expect, it } from 'vitest'
import { batteryPerTenMinutes, parseMeasurement, type Measurement } from './measurement'

const sample = (): Measurement => ({
  id: '3f2a6e8c-9e3c-4b8b-a60a-5bc4d4e1e1dc', build: 'd78e667abcde', kind: 'play', scene: 'test-room',
  startedAt: '2026-11-08T20:00:00.000Z', endedAt: '2026-11-08T20:10:00.000Z', durationMs: 600_000,
  device: { dpr: 3, width: 852, height: 393, saver: true, standalone: true },
  fps: { mean: 29.8, low1: 24.1, min: 18.2, frames: 17_880, series: [30, 29.9, 29.6] },
  loads: { stage: 412.5, 'first-frame': 690 }, chunks: { 'TestRoom-abc.js': 182_000 },
  battery: { start: 84, end: 81 },
})

describe('a measured play (R17)', () => {
  it('round-trips through JSON', () => expect(parseMeasurement(JSON.parse(JSON.stringify(sample())))).toEqual(sample()))
  it("takes a run's floor with its fights (Q11), and fights only on a run", () => {
    const floor = { ...sample(), kind: 'run', scene: 'forest-3', battery: null, fights: 4 }
    expect(parseMeasurement(floor)).toEqual(floor)
    expect(() => parseMeasurement({ ...floor, fights: undefined })).toThrow('measurement.fights')
    expect(() => parseMeasurement({ ...sample(), fights: 2 })).toThrow('measurement.fights')
  })
  it('takes a town visit with the scenes it played (Q12)', () => {
    const visit = { ...sample(), kind: 'town', scene: 'warrior-town', battery: null, marks: ['stand-in.opening'] }
    expect(parseMeasurement(visit)).toEqual(visit)
    expect(() => parseMeasurement({ ...visit, marks: ['Opening!'] })).toThrow('measurement.marks[0]')
    expect(() => parseMeasurement({ ...visit, marks: Array.from({ length: 9 }, (_, i) => `m${i}`) })).toThrow('measurement.marks')
  })
  it('takes a play measured without the battery', () => expect(parseMeasurement({ ...sample(), battery: null }).battery).toBeNull())
  it('refuses unknown keys and bad values, naming the path', () => {
    expect(() => parseMeasurement({ ...sample(), save: {} })).toThrow(/unknown keys save/)
    expect(() => parseMeasurement({ ...sample(), id: 'x' })).toThrow('measurement.id')
    expect(() => parseMeasurement({ ...sample(), battery: { start: 120, end: 80 } })).toThrow('measurement.battery.start')
    expect(() => parseMeasurement({ ...sample(), fps: { ...sample().fps, series: ['30'] } })).toThrow('measurement.fps.series[0]')
    expect(() => parseMeasurement({ ...sample(), endedAt: '2026-11-08T19:00:00.000Z' })).toThrow('measurement.endedAt')
    expect(() => parseMeasurement({ ...sample(), kind: 'race' })).toThrow('measurement.kind')
    expect(() => parseMeasurement({ ...sample(), loads: Object.fromEntries(Array.from({ length: 17 }, (_, i) => [`l${i}`, 1])) })).toThrow('at most 16')
  })
  it('works out battery per ten minutes', () => {
    expect(batteryPerTenMinutes(sample())).toBe(3)
    expect(batteryPerTenMinutes({ battery: { start: 80, end: 78 }, durationMs: 300_000 })).toBe(4)
    expect(batteryPerTenMinutes({ battery: null, durationMs: 600_000 })).toBeNull()
    expect(batteryPerTenMinutes({ battery: { start: 80, end: 78 }, durationMs: 0 })).toBeNull()
  })
})
