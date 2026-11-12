// Assembles a measured play (R17, SL12; Q4) from the stage's frame record, its load times, the chunks this page loaded and
// the battery percentages the owner typed. The pure parts are tested; the browser reads are thin.
import { parseMeasurement, type Measurement } from '@quest/domain'
import type { FpsStats } from '@luismlorenzana/uma-stage'

export interface PlayInput {
  id: string
  build: string
  scene: string
  startedAt: string
  endedAt: string
  durationMs: number
  device: Measurement['device']
  fps: FpsStats
  loads: Record<string, number>
  chunks: Record<string, number>
  battery: { start: number; end: number } | null
  /** A run's floor (Q11): kind `run` with its fights. */
  kind?: 'play' | 'run' | 'town'
  fights?: number
  marks?: string[]
}

const ms = (n: number): number => Math.round(n * 10) / 10

/** The play, checked by the same parser the API runs, so a broken one fails here, not on the server. */
export function buildMeasurement(p: PlayInput): Measurement {
  return parseMeasurement({ ...p, kind: p.kind ?? 'play', durationMs: Math.round(p.durationMs),
    loads: Object.fromEntries(Object.entries(p.loads).filter(([, v]) => Number.isFinite(v) && v >= 0).map(([k, v]) => [k, ms(v)])) })
}

/** The gzip sizes of the scripts this page loaded, by file name, from the build's size list. */
export function loadedChunks(resourceUrls: readonly string[], sizes: Readonly<Record<string, number>>): Record<string, number> {
  const out: Record<string, number> = {}
  for (const url of resourceUrls) {
    const name = url.split('?')[0]!.split('/').pop() ?? ''
    const size = sizes[name]
    if (size !== undefined) out[name] = size
  }
  return out
}

/** A typed battery percentage, or null when it isn't one. */
export function batteryPercent(text: string): number | null {
  const n = Number(text.trim().replace('%', ''))
  return text.trim() !== '' && Number.isFinite(n) && n >= 0 && n <= 100 ? n : null
}

/** "9:41" for a remaining time in ms. */
export function clock(msLeft: number): string {
  const s = Math.max(0, Math.ceil(msLeft / 1000))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

/** The browser's side: the scripts loaded (Resource Timing) and the build's size list (`/build-sizes.json`). */
export async function chunkSizes(): Promise<Record<string, number>> {
  try {
    const res = await fetch('/build-sizes.json', { cache: 'no-store' })
    if (!res.ok) return {}
    const sizes = (await res.json()) as Record<string, number>
    const urls = performance.getEntriesByType('resource').map((e) => e.name).concat([...document.scripts].map((s) => s.src))
    return loadedChunks(urls.filter((u) => /\/assets\/[^/]+\.js(\?|$)/.test(u)), sizes)
  } catch {
    return {}
  }
}
