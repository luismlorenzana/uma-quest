// The measured plays' API and stores (Q4). Invented numbers only.
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { BadRequestException } from '@nestjs/common'
import type { Measurement } from '@quest/domain'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { LocalMeasurementRepository } from './local-measurement.repository'
import { FirestoreMeasurementRepository } from './firestore-measurement.repository'
import { MeasurementsController } from './measurements.controller'
import { measurementRepository } from './measurements.module'

const play = (id: string, startedAt: string): Measurement => ({
  id, build: 'local', kind: 'play', scene: 'test-room', startedAt, endedAt: startedAt, durationMs: 0,
  device: { dpr: 2, width: 800, height: 400, saver: false, standalone: false },
  fps: { mean: 60, low1: 55, min: 40, frames: 0, series: [] }, loads: {}, chunks: {}, battery: null,
})
let dir = ''
let repo: LocalMeasurementRepository
beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'quest-measure-'))
  repo = new LocalMeasurementRepository(join(dir, 'measurements.json'))
})
afterEach(() => rm(dir, { recursive: true, force: true }))

describe('POST and GET /api/measurements', () => {
  it("keeps a play and lists the account's newest first", async () => {
    const api = new MeasurementsController(repo)
    await expect(api.record('u', play('play-0001', '2026-11-08T10:00:00.000Z'))).resolves.toEqual({ ok: true, id: 'play-0001' })
    await api.record('u', play('play-0002', '2026-11-08T11:00:00.000Z'))
    await api.record('other', play('play-0003', '2026-11-08T12:00:00.000Z'))
    expect((await api.list('u')).map((m) => m.id)).toEqual(['play-0002', 'play-0001'])
    expect((await api.list('u'))[0]).toMatchObject({ uid: 'u', scene: 'test-room' })
  })
  it('keeps one copy when a device sends the same play twice', async () => {
    const api = new MeasurementsController(repo)
    await api.record('u', play('play-0001', '2026-11-08T10:00:00.000Z'))
    await api.record('u', play('play-0001', '2026-11-08T10:00:00.000Z'))
    expect(await api.list('u')).toHaveLength(1)
  })
  it('refuses a broken play with a 400 and stores nothing', async () => {
    const api = new MeasurementsController(repo)
    await expect(api.record('u', { ...play('play-0001', '2026-11-08T10:00:00.000Z'), save: {} })).rejects.toBeInstanceOf(BadRequestException)
    expect(await api.list('u')).toEqual([])
  })
})

describe('the measurement store choice', () => {
  const config = (values: Record<string, string>) => ({ get: <T>(key: string) => values[key] as T })
  it('is the local file in dev and Firestore in production', () => {
    expect(measurementRepository(config({}))).toBeInstanceOf(LocalMeasurementRepository)
    expect(measurementRepository(config({ PERSISTENCE: 'firestore', FIRESTORE_DATABASE: 'quest' }))).toBeInstanceOf(FirestoreMeasurementRepository)
    expect(() => measurementRepository(config({ PERSISTENCE: 'firestore' }))).toThrow(/FIRESTORE_DATABASE/)
  })
})
