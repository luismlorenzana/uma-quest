// Measured plays leave the phone through a queue (Q4): kept in IndexedDB first, then sent to POST /api/measurements, and
// dropped once the server has them. A play the server refuses as broken (400) is dropped too, so it can't block the rest.
import type { Measurement } from '@quest/domain'
import { ApiError, request } from '../api/client'
import { dropMeasurement, queuedMeasurements, queueMeasurement } from '../save/db'

export interface FlushResult { sent: number; waiting: number }

let flushing: Promise<FlushResult> | null = null

/** Sends every queued play; concurrent calls share one pass. */
export function flushMeasurements(): Promise<FlushResult> {
  flushing ??= (async () => {
    let sent = 0
    for (const { id, play } of await queuedMeasurements()) {
      try {
        await request('/api/measurements', { method: 'POST', body: JSON.stringify(play) })
        await dropMeasurement(id)
        sent++
      } catch (err) {
        if (err instanceof ApiError && err.status === 400) await dropMeasurement(id)
        else break // offline or signed out: try again later
      }
    }
    return { sent, waiting: (await queuedMeasurements()).length }
  })().finally(() => {
    flushing = null
  })
  return flushing
}

/** Keeps a play on the phone, then tries to send it. Resolves whether it reached the server. */
export async function saveMeasurement(m: Measurement): Promise<{ synced: boolean; kept: boolean }> {
  const kept = await queueMeasurement(m.id, m)
  if (!kept) {
    try {
      await request('/api/measurements', { method: 'POST', body: JSON.stringify(m) })
      return { synced: true, kept: false }
    } catch {
      return { synced: false, kept: false }
    }
  }
  const { waiting } = await flushMeasurements()
  return { synced: waiting === 0, kept: true }
}
