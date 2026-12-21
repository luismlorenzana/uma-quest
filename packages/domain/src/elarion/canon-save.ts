import type { Battle } from './battle'
import { SISTER_SAVE_VERSION, type Campaign } from './campaign'
import { crownbearerIdentity, type CrownbearerIdentity } from './identity'
import type { CampaignInput, RelationshipScene } from './input'
import { parseAuthoredRef, type AuthoredRef, type ContentRef } from './release'

export const CANON_SAVE_FAMILY = 'quest-elarion-canon'
export const CANON_SAVE_SCHEMA = 1

export type CampaignReceipt = { revision: number; ref: ContentRef } & (
  | { kind: 'choice'; choice: string; option: string }
  | { kind: 'cost'; item: string; provisions: number; district?: string }
  | { kind: 'battle'; chapter: string; result: 'victory' | 'defeat'; provisions: number; awards?: Record<string, number> }
  | { kind: 'date'; date: string; venue: string; day: number; instance?: number; result: 'booked' | 'completed' | 'declined' }
  | { kind: 'contact'; contact: string; event: string; outcome: 'read' | 'accepted' | 'declined' }
  | { kind: 'chapter'; chapter: string }
  | { kind: 'relationship'; chapter: string; actor: string; episode: RelationshipScene['kind'] }
  | { kind: 'departure'; chapter: string; district: string; vowSpent: Record<string, number> }
  | { kind: 'adoption'; previous: ContentRef }
)

export type CanonSnapshot = {
  schema: typeof CANON_SAVE_SCHEMA
  family: typeof CANON_SAVE_FAMILY
  crownbearer: CrownbearerIdentity
  ref: AuthoredRef
  campaign: Extract<Campaign, { version: typeof SISTER_SAVE_VERSION }>
  receipts: CampaignReceipt[]
}

export type CanonSaveEnvelope = { revision: number; snapshot: CanonSnapshot | null }

function invalid(): never { throw new Error('Invalid Elarion canon save') }
const row = (value: unknown): Record<string, unknown> =>
  value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : invalid()
const count = (v: unknown): v is number => typeof v === 'number' && Number.isSafeInteger(v) && v >= 0
const ids = (v: unknown): v is string[] => Array.isArray(v) && v.every(id => typeof id === 'string')
const phases = ['openings', 'chapters', 'scene', 'road', 'district', 'claim', 'castle', 'battle', 'recovery', 'assault', 'expedition', 'shared', 'complete']
const kinds = ['choice', 'cost', 'battle', 'date', 'contact', 'chapter', 'relationship', 'departure', 'adoption']

export function canonSnapshot(value: unknown): CanonSnapshot {
  const data = row(value)
  if (data.schema !== CANON_SAVE_SCHEMA || data.family !== CANON_SAVE_FAMILY) invalid()
  const saved = row(data.crownbearer)
  if (typeof saved.name !== 'string' || typeof saved.pronouns !== 'string') invalid()
  const crownbearer = crownbearerIdentity(saved.name, saved.pronouns)
  const ref = parseAuthoredRef(data.ref)
  const c = row(data.campaign)
  if (c.version !== SISTER_SAVE_VERSION || !count(c.revision) || !count(c.cursor)
    || typeof c.phase !== 'string' || !phases.includes(c.phase) || !ids(c.read) || !ids(c.completed)
    || (c.chapter !== null && typeof c.chapter !== 'string') || (c.scene !== null && typeof c.scene !== 'string')
    || ((c.phase === 'scene') !== (typeof c.scene === 'string')) || (c.scene !== null && c.chapter !== c.scene)
    || ((c.phase === 'battle') !== (c.battle !== null))) invalid()
  row(c.choices)
  row(c.loadouts)
  const sister = row(c.sister)
  if (typeof sister.district !== 'string' || typeof sister.hubPlace !== 'string') invalid()
  row(sister.ledgers)
  row(sister.bonds)
  const wheel = row(sister.wheel)
  if (!count(wheel.day) || wheel.day === 0 || !['Dawnbell', 'Highbell', 'Starbell'].includes(String(wheel.bell))
    || !Array.isArray(wheel.history)) invalid()
  if (wheel.booking !== null) row(wheel.booking)
  if (!Array.isArray(data.receipts)) invalid()
  let last = 0
  for (const item of data.receipts) {
    const receipt = row(item)
    if (!count(receipt.revision) || receipt.revision < last || receipt.revision > c.revision
      || typeof receipt.kind !== 'string' || !kinds.includes(receipt.kind)) invalid()
    parseAuthoredRef(receipt.ref)
    if (receipt.kind === 'adoption') parseAuthoredRef(receipt.previous)
    last = receipt.revision
  }
  return { schema: CANON_SAVE_SCHEMA, family: CANON_SAVE_FAMILY, crownbearer, ref,
    campaign: c as CanonSnapshot['campaign'], receipts: data.receipts as CampaignReceipt[] }
}

export function canonEnvelope(value: unknown): CanonSaveEnvelope {
  const data = row(value)
  if (!count(data.revision) || (data.revision === 0) !== (data.snapshot === null)) invalid()
  return { revision: data.revision, snapshot: data.snapshot === null ? null : canonSnapshot(data.snapshot) }
}

export function canonSaveUpload(value: unknown) {
  const data = row(value)
  if (!count(data.baseRevision)) invalid()
  return { baseRevision: data.baseRevision, snapshot: canonSnapshot(data.snapshot) }
}

/** Check the mutable checkpoint against the immutable chapter and venue graph before loading or writing it. */
export function checkCanonCheckpoint(snapshot: CanonSnapshot, input: CampaignInput) {
  if (input.schema !== 2 || !input.canon) invalid()
  const { campaign: c } = snapshot
  const { sister } = c
  const hub = input.presentation?.maps?.[input.canon.hub.district]
  if (!hub || !Object.hasOwn(hub.places, sister.hubPlace!)
    || !Object.hasOwn(input.districts, sister.district) || !Object.hasOwn(sister.ledgers, sister.district)
    || c.read.some(id => !Object.hasOwn(input.chapters, id) || input.chapters[id]?.kind !== 'scene')
    || c.completed.some(id => !Object.hasOwn(input.chapters, id) || input.chapters[id]?.kind !== 'encounter')
    || (c.chapter && !Object.hasOwn(input.chapters, c.chapter))) invalid()
  if (!c.read.includes(input.canon.opening) && c.scene !== input.canon.opening) invalid()
  const dated = (date: string, venue: string) =>
    Object.hasOwn(input.crownwheel.dates, date) && input.crownwheel.dates[date]!.venues.includes(venue)
  const { booking, history } = sister.wheel
  if ((booking && !dated(booking.date, booking.venue)) || history.some(item => !item || !dated(item.date, item.venue))) invalid()
  if (c.battle) checkBattle(c.battle, c.chapter!, input)
}

function checkBattle(battle: Battle, chapter: string, input: CampaignInput) {
  const current = input.chapters[chapter]
  if (current?.kind !== 'encounter' || battle.input?.id !== chapter || !Array.isArray(battle.actions)
    || !Array.isArray(battle.allies) || !Array.isArray(battle.foes)
    || !battle.input.encounter || !Object.hasOwn(input.encounters, battle.input.encounter)) invalid()
}
