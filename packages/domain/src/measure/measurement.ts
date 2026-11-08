// A measured play (R17, SL12; Q4): what the app records about itself on the owner's iPhone, synced to quest-api's
// `measurements` collection in the `quest` database. Never part of the save. iOS hides the battery from web apps, so the
// owner types its percentage at the start and end of a measured play.

/** One play's numbers. */
export interface Measurement {
  /** Made on the device (a UUID); writing the same one twice keeps one. */
  id: string
  /** The app build that played it. */
  build: string
  /** `play`: a measured play (Q4). `run`: one floor of a dungeon run (Q11). `town`: one visit to a town (Q12). Runs and
   * towns are recorded as they're played, with no prompt. */
  kind: 'play' | 'run' | 'town'
  /** Where it was played: `test-room` from Q4; a run's floor as `forest-3` (Q11). */
  scene: string
  /** A run's fights on that floor; absent from a measured play. */
  fights?: number
  /** What happened worth finding later: the chapter's scenes played (`stand-in.opening`), at most eight. */
  marks?: string[]
  startedAt: string
  endedAt: string
  /** Time played, with the app hidden left out. */
  durationMs: number
  device: { dpr: number; width: number; height: number; saver: boolean; standalone: boolean }
  /** Rendered frames: the mean, the 1 % low (the fps of the slowest 1 % of frames), the slowest frame, the count, and the
   * mean of every 10 s in order. */
  fps: { mean: number; low1: number; min: number; frames: number; series: number[] }
  /** Load times in ms, by name (the stage's chunk, the first frame …). */
  loads: Record<string, number>
  /** Gzip bytes of the chunks the play loaded, by file name (no folder). */
  chunks: Record<string, number>
  /** The battery percentages the owner typed, or null for a play not measured for battery. */
  battery: { start: number; end: number } | null
}

export class MeasurementParseError extends Error {
  constructor(readonly path: string, message: string) {
    super(`${path}: ${message}`)
    this.name = 'MeasurementParseError'
  }
}

type Obj = Record<string, unknown>
function object(value: unknown, path: string, keys: readonly string[]): Obj {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) throw new MeasurementParseError(path, 'expected an object')
  const extra = Object.keys(value).filter((k) => !keys.includes(k))
  if (extra.length > 0) throw new MeasurementParseError(path, `unknown keys ${extra.join(', ')}`)
  return value as Obj
}
function num(value: unknown, path: string, min: number, max: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max) throw new MeasurementParseError(path, `expected a number ${min}–${max}`)
  return value
}
function text(value: unknown, path: string, pattern: RegExp): string {
  if (typeof value !== 'string' || !pattern.test(value)) throw new MeasurementParseError(path, `expected ${pattern}`)
  return value
}
function time(value: unknown, path: string): string {
  if (typeof value !== 'string' || Number.isNaN(Date.parse(value))) throw new MeasurementParseError(path, 'expected an ISO timestamp')
  return value
}
function bool(value: unknown, path: string): boolean {
  if (typeof value !== 'boolean') throw new MeasurementParseError(path, 'expected true or false')
  return value
}
function record(value: unknown, path: string, maxKeys: number, max: number): Record<string, number> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) throw new MeasurementParseError(path, 'expected an object')
  const entries = Object.entries(value)
  if (entries.length > maxKeys) throw new MeasurementParseError(path, `at most ${maxKeys} entries`)
  return Object.fromEntries(entries.map(([k, v]) => [text(k, `${path} key`, KEY), num(v, `${path}.${k}`, 0, max)]))
}

const ID = /^[A-Za-z0-9-]{8,64}$/
const KEY = /^[A-Za-z0-9._@-]{1,96}$/
const DAY = 24 * 3600 * 1000
/** A play's longest: 12 h, so its 10 s series has at most 4,320 entries. */
export const MEASUREMENT_MAX_MS = 12 * 3600 * 1000

export function parseMeasurement(value: unknown): Measurement {
  const o = object(value, 'measurement', ['id', 'build', 'kind', 'scene', 'startedAt', 'endedAt', 'durationMs', 'device', 'fps', 'loads', 'chunks', 'battery', 'fights', 'marks'])
  if (o.kind !== 'play' && o.kind !== 'run' && o.kind !== 'town') throw new MeasurementParseError('measurement.kind', "expected 'play', 'run' or 'town'")
  if (o.marks !== undefined && (!Array.isArray(o.marks) || o.marks.length > 8)) throw new MeasurementParseError('measurement.marks', 'expected at most 8')
  if ((o.kind === 'run') !== (o.fights !== undefined)) throw new MeasurementParseError('measurement.fights', 'expected exactly on a run')
  const startedAt = time(o.startedAt, 'measurement.startedAt')
  const endedAt = time(o.endedAt, 'measurement.endedAt')
  const span = Date.parse(endedAt) - Date.parse(startedAt)
  if (span < 0 || span > DAY) throw new MeasurementParseError('measurement.endedAt', 'expected within a day after startedAt')
  const d = object(o.device, 'measurement.device', ['dpr', 'width', 'height', 'saver', 'standalone'])
  const f = object(o.fps, 'measurement.fps', ['mean', 'low1', 'min', 'frames', 'series'])
  if (!Array.isArray(f.series) || f.series.length > MEASUREMENT_MAX_MS / 10_000) throw new MeasurementParseError('measurement.fps.series', 'expected a list of 10 s means')
  const battery = o.battery === null ? null : object(o.battery, 'measurement.battery', ['start', 'end'])
  return {
    id: text(o.id, 'measurement.id', ID),
    build: text(o.build, 'measurement.build', /^[A-Za-z0-9._-]{1,64}$/),
    kind: o.kind as Measurement['kind'],
    ...(o.fights !== undefined ? { fights: num(o.fights, 'measurement.fights', 0, 10_000) } : {}),
    ...(o.marks !== undefined ? { marks: (o.marks as unknown[]).map((m, i) => text(m, `measurement.marks[${i}]`, /^[a-z0-9.-]{1,32}$/)) } : {}),
    scene: text(o.scene, 'measurement.scene', /^[a-z0-9-]{1,32}$/),
    startedAt,
    endedAt,
    durationMs: num(o.durationMs, 'measurement.durationMs', 0, MEASUREMENT_MAX_MS),
    device: {
      dpr: num(d.dpr, 'measurement.device.dpr', 0.5, 5), width: num(d.width, 'measurement.device.width', 1, 10_000),
      height: num(d.height, 'measurement.device.height', 1, 10_000), saver: bool(d.saver, 'measurement.device.saver'),
      standalone: bool(d.standalone, 'measurement.device.standalone'),
    },
    fps: {
      mean: num(f.mean, 'measurement.fps.mean', 0, 1000), low1: num(f.low1, 'measurement.fps.low1', 0, 1000),
      min: num(f.min, 'measurement.fps.min', 0, 1000), frames: num(f.frames, 'measurement.fps.frames', 0, 1e8),
      series: f.series.map((v, i) => num(v, `measurement.fps.series[${i}]`, 0, 1000)),
    },
    loads: record(o.loads, 'measurement.loads', 16, 600_000),
    chunks: record(o.chunks, 'measurement.chunks', 64, 50_000_000),
    battery: battery === null ? null : { start: num(battery.start, 'measurement.battery.start', 0, 100), end: num(battery.end, 'measurement.battery.end', 0, 100) },
  }
}

/** Battery used per ten minutes of play, in percentage points; null without both percentages or with no time played. */
export function batteryPerTenMinutes(m: Pick<Measurement, 'battery' | 'durationMs'>): number | null {
  if (!m.battery || m.durationMs <= 0) return null
  return ((m.battery.start - m.battery.end) * 600_000) / m.durationMs
}
