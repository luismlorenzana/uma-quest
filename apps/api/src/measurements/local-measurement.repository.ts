import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import type { Measurement } from '@quest/domain'
import type { MeasurementRepository, StoredMeasurement } from './measurement.repository'

// Local dev: one JSON file of plays by id, written atomically, calls serialized in-process.
export class LocalMeasurementRepository implements MeasurementRepository {
  private queue: Promise<unknown> = Promise.resolve()

  constructor(private readonly file: string) {}

  private serialize<T>(fn: () => Promise<T>): Promise<T> {
    const run = this.queue.then(fn, fn)
    this.queue = run.catch(() => undefined)
    return run
  }

  private async read(): Promise<Record<string, StoredMeasurement>> {
    try {
      return JSON.parse(await readFile(this.file, 'utf8')) as Record<string, StoredMeasurement>
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code === 'ENOENT') return {}
      throw err
    }
  }

  put(uid: string, m: Measurement): Promise<void> {
    return this.serialize(async () => {
      const data = await this.read()
      data[m.id] = { ...m, uid }
      await mkdir(dirname(this.file), { recursive: true })
      await writeFile(`${this.file}.tmp`, JSON.stringify(data, null, 2))
      await rename(`${this.file}.tmp`, this.file)
    })
  }

  list(uid: string, limit: number): Promise<StoredMeasurement[]> {
    return this.serialize(async () => Object.values(await this.read()).filter((m) => m.uid === uid)
      .sort((a, b) => b.startedAt.localeCompare(a.startedAt)).slice(0, limit))
  }
}
