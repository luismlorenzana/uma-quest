import Dexie, { type Table } from 'dexie'
import {
  applyCommand, CANON_SAVE_FAMILY, CANON_SAVE_SCHEMA, canonSnapshot, checkCanonCheckpoint, completedKingdom, crownbearerIdentity, districtLedger, kingdomOf, newCampaign, relationshipOf, resumeCampaign, sameContent, SAVE_VERSION, SISTER_SAVE_VERSION, type Campaign, type CampaignReceipt, type CanonSaveEnvelope, type CanonSnapshot, type Command, type ContentRef, type CrownbearerIdentity, type LegacyCampaign, type WorldEvidence,
} from '@quest/domain/elarion'
import { adoptionOf, isCanonRelease, readCampaignRelease, readCanonCampaign, type ElarionFiles, type LoadedRelease } from './pack'

type Receipt = CampaignReceipt

export type Profile = {
  account: string
  id: string
  name: string
  ref: ContentRef
  campaign: Campaign
  receipts: Receipt[]
  crownbearer?: CrownbearerIdentity
  cloud?: { revision: number; campaignRevision: number }
  restoredFrom?: { id: string; revision: number }
  finaleClaim?: { rite: string; ending: string }
}
export type Archive = Profile & { archivedRevision: number }

class ElarionDatabase extends Dexie {
  declare expeditions: Table<LegacyCampaign, string>
  declare profiles: Table<Profile, [string, string]>
  declare archives: Table<Archive, [string, string, number]>

  constructor() {
    super('uma-quest-elarion')
    this.version(1).stores({ expeditions: '' })
    this.version(2).stores({ profiles: '[account+id], account', archives: '[account+id+archivedRevision], account' })
  }
}

class CanonDatabase extends Dexie {
  declare profiles: Table<Profile, [string, string]>
  declare archives: Table<Archive, [string, string, number]>

  constructor() {
    super('uma-quest-canon')
    this.version(1).stores({ profiles: '[account+id], account', archives: '[account+id+archivedRevision], account' })
  }
}

export const elarionDB = new ElarionDatabase()
const canonDB = new CanonDatabase()

function checked(profile: Profile | undefined): Profile {
  if (!profile) throw new Error('Expedition save missing.')
  if (profile.campaign.version !== SAVE_VERSION && profile.campaign.version !== SISTER_SAVE_VERSION) throw new Error('This expedition needs a compatible game build.')
  return profile
}

export async function newProfile(account: string, id: string, release: LoadedRelease, campaign = newCampaign(release.input)) {
  const profile = { account, id, name: release.input.name, ref: release.ref, campaign, receipts: [] }
  await elarionDB.profiles.add(profile)
  return profile
}

export async function expeditionProfiles(account: string) {
  return profileFamily(account, elarionDB)
}

async function profileFamily(account: string, db: ElarionDatabase | CanonDatabase) {
  const [profiles, archives] = await Promise.all([
    db.profiles.where('account').equals(account).toArray(),
    db.archives.where('account').equals(account).toArray(),
  ])
  return { profiles, archives }
}

export function openAuthored(account: string, release: LoadedRelease) {
  if (release.ref.kind !== 'authored' || isCanonRelease(release)) throw new Error('Select an authored expedition.')
  return elarionDB.transaction('rw', elarionDB.profiles, async () => {
    const current = await elarionDB.profiles.where('account').equals(account).and(p => sameContent(p.ref, release.ref)).first()
    return current ? checked(current) : newProfile(account, crypto.randomUUID(), release)
  })
}

const CANON_PROFILE = 'elarion-canon-souls'

export async function loadCanonProfile(account: string) {
  const saved = await canonDB.profiles.get([account, CANON_PROFILE])
  if (!saved) return null
  const profile = checked(saved)
  if (!profile.crownbearer) throw new Error('This Crownbearer save is unavailable.')
  crownbearerIdentity(profile.crownbearer.name, profile.crownbearer.pronouns)
  return profile
}

export function editCrownbearer(profile: Profile, identity: CrownbearerIdentity) {
  const crownbearer = crownbearerIdentity(identity.name, identity.pronouns)
  return canonDB.transaction('rw', canonDB.profiles, async () => {
    const saved = await loadCanonProfile(profile.account)
    if (!profile.crownbearer || !saved || !sameContent(saved.ref, profile.ref)
      || saved.campaign.revision !== profile.campaign.revision) {
      throw new Error('The save changed. Use Continue from Title to reload.')
    }
    if (saved.crownbearer?.name === crownbearer.name && saved.crownbearer.pronouns === crownbearer.pronouns) return saved
    const updated = { ...saved, crownbearer, campaign: { ...saved.campaign, revision: saved.campaign.revision + 1 } }
    await canonDB.profiles.put(updated)
    return updated
  })
}

export function snapshotOf(profile: Profile) {
  return canonSnapshot({
    schema: CANON_SAVE_SCHEMA, family: CANON_SAVE_FAMILY, crownbearer: profile.crownbearer,
    ref: profile.ref, campaign: profile.campaign, receipts: profile.receipts,
  })
}

export async function restoreCanonCloud(account: string, envelope: CanonSaveEnvelope, observed: Profile | null, files?: ElarionFiles) {
  const snapshot = envelope.snapshot
  if (!snapshot) return observed
  const release = await readCampaignRelease(snapshot.ref, files)
  if (!isCanonRelease(release)) throw new Error('The saved canon release is unavailable.')
  checkCanonCheckpoint(snapshot, release.input)
  return canonDB.transaction('rw', canonDB.profiles, async () => {
    const existing = await loadCanonProfile(account)
    if (!sameProfileRevision(existing, observed)) return existing
    if (existing && existing.cloud?.campaignRevision !== existing.campaign.revision) return existing
    const restored: Profile = { account, id: CANON_PROFILE, name: release.input.name, ref: snapshot.ref,
      campaign: snapshot.campaign, receipts: snapshot.receipts, crownbearer: snapshot.crownbearer,
      cloud: { revision: envelope.revision, campaignRevision: snapshot.campaign.revision } }
    await canonDB.profiles.put(restored)
    return restored
  })
}

function sameProfileRevision(a: Profile | null, b: Profile | null) {
  if (!a || !b) return a === b
  return a.campaign.revision === b.campaign.revision && a.cloud?.revision === b.cloud?.revision && sameContent(a.ref, b.ref)
}

export async function acknowledgeCanonCloud(account: string, base: number, acknowledged: number, snapshot: CanonSnapshot) {
  return canonDB.transaction('rw', canonDB.profiles, async () => {
    const current = await loadCanonProfile(account)
    if (!current || (current.cloud?.revision ?? 0) !== base || current.campaign.revision < snapshot.campaign.revision) return
    await canonDB.profiles.put({ ...current, cloud: { revision: acknowledged, campaignRevision: snapshot.campaign.revision } })
  })
}

export async function startCanonProfile(account: string, expected: ContentRef, identity: CrownbearerIdentity, files?: ElarionFiles) {
  const crownbearer = crownbearerIdentity(identity.name, identity.pronouns)
  const release = await readCanonCampaign(files)
  if (!sameContent(release.ref, expected)) throw new Error('The story release changed. Reopen it before starting.')
  const profile = await canonDB.transaction('rw', canonDB.profiles, async () => {
    const current = await loadCanonProfile(account)
    if (current) {
      if (!sameContent(current.ref, expected)) throw new Error('A Crownbearer save already exists. Continue from the title.')
      return current
    }
    const profile: Profile = { account, id: CANON_PROFILE, name: release.input.name, ref: release.ref,
      campaign: newCampaign(release.input), receipts: [], crownbearer }
    await canonDB.profiles.add(profile)
    return profile
  })
  return { profile, release }
}

export async function loadProfile(account: string, id: string) {
  return checked(await elarionDB.profiles.get([account, id]))
}

export function resumeArchive(account: string, id: string, revision: number, release: LoadedRelease) {
  return elarionDB.transaction('rw', elarionDB.profiles, elarionDB.archives, async () => {
    const archive = await elarionDB.archives.get([account, id, revision])
    const prior = checked(archive)
    if (prior.crownbearer || !sameContent(prior.ref, release.ref)) throw new Error('The archived release could not be verified.')
    const existing = await elarionDB.profiles.where('account').equals(account)
      .and(p => p.restoredFrom?.id === id && p.restoredFrom.revision === revision && sameContent(p.ref, release.ref)).first()
    if (existing) return checked(existing)
    // Continuing from an archive writes a new live profile.
    const { archivedRevision: _, finaleClaim: _claim, ...snapshot } = archive!
    const profile: Profile = { ...snapshot, id: crypto.randomUUID(), restoredFrom: { id, revision } }
    await elarionDB.profiles.add(profile)
    return profile
  })
}

function receiptOf(before: Campaign, after: Campaign, command: Command, ref: ContentRef): Receipt | null {
  const marker = { revision: after.revision, ref }
  const district = before.sister?.district
  const provisions = districtLedger(after, district).provisions - districtLedger(before, district).provisions
  if (before.sister && after.sister) {
    const oldWheel = before.sister.wheel
    const wheel = after.sister.wheel
    if (command.kind === 'book-date' && wheel.booking) {
      const { date, venue, day } = wheel.booking
      return { ...marker, kind: 'date', date, venue, day, result: 'booked' }
    }
    if (wheel.history.length > oldWheel.history.length) return { ...marker, kind: 'date', ...wheel.history.at(-1)! }
    if (command.kind === 'start' && after.battle?.input.preparation && before.chapter) {
      const prep = after.battle.input.preparation
      const vowSpent = Object.fromEntries(Object.entries(prep.vows).map(([id, bond]) =>
        [id, bond.vow - after.sister!.bonds[id]!.vow]))
      return { ...marker, kind: 'departure', chapter: before.chapter, district: prep.district, vowSpent }
    }
  }
  const contact = before.sister?.contacts?.active
  if (contact) {
    const next = after.sister?.contacts
    const recorded = next?.records[contact.contact]?.[contact.event]
    return !next?.active && recorded ? { ...marker, kind: 'contact', contact: contact.contact, event: contact.event, outcome: recorded.outcome } : null
  }
  if (command.kind === 'choose') {
    if (before.scene && before.read.includes(before.scene) && before.choices[command.id] === command.option) return null
    return { ...marker, kind: 'choice', choice: command.id, option: command.option }
  }
  if (command.kind === 'build' || command.kind === 'muster') {
    return { ...marker, kind: 'cost', item: command.kind === 'build' ? command.project : command.company, provisions, ...(district && { district }) }
  }
  if (command.kind === 'resolve' && before.battle?.result && before.chapter) {
    const awards = after.sister && Object.fromEntries(Object.keys(after.sister.ledgers).flatMap(key => {
      const change = districtLedger(after, key).provisions - districtLedger(before, key).provisions
      return change ? [[key, change]] : []
    }))
    return { ...marker, kind: 'battle', chapter: before.chapter, result: before.battle.result, provisions, ...(awards && { awards }) }
  }
  return null
}

/** Only this account's exact saved and archived releases can witness its kingdom progress. */
export async function readWorldEvidence(account: string, opened: LoadedRelease, profile: string): Promise<WorldEvidence> {
  const { profiles, archives } = await profileFamily(account, isCanonRelease(opened) ? canonDB : elarionDB)
  const cache = new Map<string, Promise<LoadedRelease>>()
  const read = (ref: Extract<ContentRef, { kind: 'authored' }>) => {
    if (sameContent(ref, opened.ref)) return Promise.resolve(opened)
    const key = ref.manifest.path
    let pending = cache.get(key)
    if (!pending) {
      pending = readCampaignRelease(ref)
      cache.set(key, pending)
    }
    return pending
  }
  const kingdoms: WorldEvidence['kingdoms'][number][] = []
  const finale = kingdomOf(opened.input)?.finale
  const finaleElsewhere = finale ? profiles.some(row => row.id !== profile
    && row.finaleClaim?.rite === finale.rite && row.finaleClaim.ending === finale.ending) : false
  for (const row of [...profiles, ...archives]) {
    if (row.ref.kind !== 'authored') continue
    try {
      const release = await read(row.ref)
      if (!sameContent(release.ref, row.ref)) continue
      const progress = completedKingdom(release.input, row.campaign)
      if (progress) kingdoms.push(progress)
    } catch {
      // An unavailable pin may be retried. It contributes no progress while it is unverified.
    }
  }
  return { kingdoms, finaleElsewhere }
}

/** The scope, immutable pin, revision, state and settlement receipt are checked or written together. */
export function saveExpeditionAction(profile: Profile, release: LoadedRelease, command: Command, evidence?: WorldEvidence) {
  const key: [string, string] = [profile.account, profile.id]
  const db: Dexie & Pick<CanonDatabase, 'profiles' | 'archives'> = profile.crownbearer ? canonDB : elarionDB
  return db.transaction('rw', db.profiles, async () => {
    const current = checked(await db.profiles.get(key))
    if (!sameContent(profile.ref, current.ref) || !sameContent(release.ref, current.ref)
      || !!current.crownbearer !== isCanonRelease(release)) {
      throw new Error('This expedition switched releases. Reopen it to continue.')
    }
    const finale = kingdomOf(release.input)?.finale
    const checksFinale = finale && command.kind === 'chapter' && (command.id === finale.rite || command.id === finale.ending)
    if (checksFinale) {
      const other = await db.profiles.where('account').equals(current.account)
        .and(row => row.id !== current.id && !!row.crownbearer === !!current.crownbearer && row.finaleClaim?.rite === finale.rite
          && row.finaleClaim.ending === finale.ending).first()
      if (other) throw new Error('Continue the expedition that opened the First Hall.')
    }
    const next = applyCommand(release.input, current.campaign, command, profile.campaign.revision, evidence)
    if (next === current.campaign) return current
    const receipt = receiptOf(current.campaign, next, command, current.ref)
    const chapter = current.campaign.scene
    const finished = chapter && next.read.length > current.campaign.read.length && next.read.at(-1) === chapter
    const episode = finished ? relationshipOf(release.input, chapter) : undefined
    const marker = { revision: next.revision, ref: current.ref }
    const sceneReceipt: Receipt | undefined = episode && finished
      ? { ...marker, kind: 'relationship', chapter, actor: episode.actor, episode: episode.kind }
      : finished && current.crownbearer ? { ...marker, kind: 'chapter', chapter } : undefined
    const receipts = receipt || sceneReceipt
      ? [...current.receipts, ...(receipt ? [receipt] : []), ...(sceneReceipt ? [sceneReceipt] : [])] : current.receipts
    const claim = checksFinale && command.id === finale.rite && next.scene === finale.rite
      ? { rite: finale.rite, ending: finale.ending } : current.finaleClaim
    const updated = { ...current, campaign: next, receipts,
      ...(claim && { finaleClaim: claim }) }
    await db.profiles.put(updated)
    return updated
  })
}

export function adoptRelease(profile: Profile, previous: LoadedRelease, candidate: LoadedRelease) {
  const db: Dexie & Pick<CanonDatabase, 'profiles' | 'archives'> = profile.crownbearer ? canonDB : elarionDB
  return db.transaction('rw', db.profiles, db.archives, async () => {
    const current = checked(await db.profiles.get([profile.account, profile.id]))
    if (current.campaign.revision !== profile.campaign.revision || !sameContent(current.ref, previous.ref)
      || !sameContent(current.ref, profile.ref)) throw new Error('Expedition changed. Reopen it to try again.')
    if (!!current.crownbearer !== isCanonRelease(previous) || !!current.crownbearer !== isCanonRelease(candidate)) {
      throw new Error('This release belongs to a different save family.')
    }
    const decision = adoptionOf(current.campaign, previous, candidate)
    if (decision === 'busy') throw new Error(current.campaign.sister?.contacts?.active
      ? 'Finish the current conversation before updating.'
      : 'Finish the current scene or battle, or settle the booking before updating.')
    if (decision === 'incompatible') throw new Error('This release needs a new expedition. Your earlier save is available.')
    const revision = current.campaign.revision + 1
    const campaign = candidate.adoptFrom?.mapping === 'append-only-v1'
      ? resumeCampaign(candidate.input, current.campaign) : current.campaign
    await db.archives.add({ ...current, archivedRevision: current.campaign.revision })
    const result: Profile = {
      ...current, name: candidate.input.name, ref: candidate.ref, campaign: { ...campaign, revision },
      receipts: [...current.receipts, { kind: 'adoption', previous: current.ref, revision, ref: candidate.ref }],
    }
    await db.profiles.put(result)
    return result
  })
}
