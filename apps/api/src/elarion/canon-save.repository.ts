import { getApps, initializeApp } from 'firebase-admin/app'
import { getFirestore, type DocumentSnapshot, type Firestore } from 'firebase-admin/firestore'
import { canonEnvelope, type CanonSaveEnvelope, type CanonSnapshot } from '@quest/domain/elarion'

export const EMPTY_CANON_SAVE: CanonSaveEnvelope = { revision: 0, snapshot: null }
export const CANON_SAVE_REPOSITORY = Symbol('CANON_SAVE_REPOSITORY')

export class CanonSaveConflict extends Error {
  constructor(readonly current: CanonSaveEnvelope) { super('Elarion canon save revision changed') }
}

export interface CanonSaveRepository {
  load(uid: string): Promise<CanonSaveEnvelope>
  put(uid: string, baseRevision: number, snapshot: CanonSnapshot): Promise<CanonSaveEnvelope>
}

function commit(current: CanonSaveEnvelope, base: number, snapshot: CanonSnapshot): CanonSaveEnvelope {
  if (current.revision !== base) {
    if (JSON.stringify(current.snapshot) === JSON.stringify(snapshot)) return current
    throw new CanonSaveConflict(current)
  }
  if (current.snapshot && (current.snapshot.campaign.revision >= snapshot.campaign.revision
    || JSON.stringify(current.snapshot.crownbearer) !== JSON.stringify(snapshot.crownbearer)
    || current.snapshot.receipts.some((receipt, index) => JSON.stringify(receipt) !== JSON.stringify(snapshot.receipts[index])))) {
    throw new CanonSaveConflict(current)
  }
  return { revision: base + 1, snapshot }
}

export class MemoryCanonSaveRepository implements CanonSaveRepository {
  private readonly saved = new Map<string, CanonSaveEnvelope>()

  async load(uid: string) { return structuredClone(this.saved.get(uid) ?? EMPTY_CANON_SAVE) }

  async put(uid: string, base: number, snapshot: CanonSnapshot) {
    const next = commit(this.saved.get(uid) ?? EMPTY_CANON_SAVE, base, snapshot)
    this.saved.set(uid, structuredClone(next))
    return structuredClone(next)
  }
}

/** Quest's named Firestore database uses a separate per-owner canon document. */
export class FirestoreCanonSaveRepository implements CanonSaveRepository {
  private firestore?: Firestore
  constructor(private readonly database: string) {}

  private db() {
    this.firestore ??= getFirestore(getApps()[0] ?? initializeApp(), this.database)
    return this.firestore
  }

  private envelope(doc: DocumentSnapshot) {
    if (!doc.exists) return EMPTY_CANON_SAVE
    const data = doc.data()!
    return canonEnvelope({ revision: data.revision, snapshot: JSON.parse(data.snapshot) })
  }

  async load(uid: string) { return this.envelope(await this.db().collection('canonSoulSaves').doc(uid).get()) }

  put(uid: string, base: number, snapshot: CanonSnapshot) {
    const db = this.db()
    const ref = db.collection('canonSoulSaves').doc(uid)
    return db.runTransaction(async tx => {
      const current = this.envelope(await tx.get(ref))
      const next = commit(current, base, snapshot)
      if (next !== current) tx.set(ref, { revision: next.revision, snapshot: JSON.stringify(next.snapshot) })
      return next
    })
  }
}
