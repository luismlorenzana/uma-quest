import type { Measurement } from '@quest/domain'

/** A stored measured play: the record as the device sent it, plus who sent it. */
export type StoredMeasurement = Measurement & { uid: string }

// The owner's measured plays (R17, SL12; Q4): `measurements/{id}` in the `quest` database, a local JSON file in dev.
// Never part of the save, and never read by the game: Q13's page lists them.
export interface MeasurementRepository {
  /** Keeps a play; the same id again replaces it (a device retrying a send). */
  put(uid: string, m: Measurement): Promise<void>
  /** The account's latest plays, newest first. */
  list(uid: string, limit: number): Promise<StoredMeasurement[]>
}

export const MEASUREMENT_REPOSITORY = Symbol('MEASUREMENT_REPOSITORY')
export const MEASUREMENTS_LISTED = 50
