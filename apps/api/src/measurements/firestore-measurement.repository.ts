import { getApps, initializeApp } from 'firebase-admin/app'
import { FieldValue, getFirestore, type Firestore } from 'firebase-admin/firestore'
import type { Measurement } from '@quest/domain'
import type { MeasurementRepository, StoredMeasurement } from './measurement.repository'

// `measurements/{id}` in the `quest` database: the play, its uid and the server's receipt time. Listing reads the newest
// by `startedAt` (a single-field index, so no composite index to create) and keeps the account's.
export class FirestoreMeasurementRepository implements MeasurementRepository {
  private firestore: Firestore | null = null

  constructor(private readonly databaseId: string) {}

  private db(): Firestore {
    if (!this.firestore) this.firestore = getFirestore(getApps()[0] ?? initializeApp(), this.databaseId)
    return this.firestore
  }

  async put(uid: string, m: Measurement): Promise<void> {
    await this.db().collection('measurements').doc(m.id).set({ ...m, uid, receivedAt: FieldValue.serverTimestamp() })
  }

  async list(uid: string, limit: number): Promise<StoredMeasurement[]> {
    const snapshot = await this.db().collection('measurements').orderBy('startedAt', 'desc').limit(limit * 4).get()
    return snapshot.docs.map((d) => d.data() as StoredMeasurement & { receivedAt?: unknown })
      .filter((m) => m.uid === uid).slice(0, limit)
      .map(({ receivedAt: _receivedAt, ...m }) => m)
  }
}
