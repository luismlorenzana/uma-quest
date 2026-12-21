import Dexie, { type Table } from 'dexie'
import {
  applyCommand, completedKingdom, districtLedger, fromFlintmereV1, kingdomOf, newCampaign, relationshipOf, resumeCampaign, sameContent, SAVE_VERSION, SISTER_SAVE_VERSION, type Campaign, type Command, type ContentRef, type LegacyCampaign, type RelationshipScene, type WorldEvidence,
} from '@quest/domain/elarion'
import { adoptionOf, FLINTMERE, JUNIPER_ROUTE, readCampaignRelease, TWO_BANKS, type LoadedRelease } from './pack'

type Receipt = { revision: number; ref: ContentRef } & (
  | { kind: 'choice'; choice: string; option: string }
  | { kind: 'cost'; item: string; provisions: number; district?: string }
  | { kind: 'battle'; chapter: string; result: 'victory' | 'defeat'; provisions: number; awards?: Record<string, number> }
  | { kind: 'date'; date: string; venue: string; day: number; instance?: number; result: 'booked' | 'completed' | 'declined' }
  | { kind: 'contact'; contact: string; event: string; outcome: 'read' | 'accepted' | 'declined' }
  | { kind: 'relationship'; chapter: string; actor: string; episode: RelationshipScene['kind'] }
  | { kind: 'departure'; chapter: string; district: string; vowSpent: Record<string, number> }
  | { kind: 'adoption'; previous: ContentRef }
)

export type Profile = {
  account: string
  id: string
  name: string
  ref: ContentRef
  campaign: Campaign
  receipts: Receipt[]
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

export const elarionDB = new ElarionDatabase()

function checked(profile: Profile | undefined): Profile {
  if (!profile) throw new Error('Expedition save missing.')
  if (profile.campaign.version !== SAVE_VERSION && profile.campaign.version !== SISTER_SAVE_VERSION) throw new Error('This expedition needs a compatible game build.')
  return profile
}

async function newProfile(account: string, id: string, release: LoadedRelease, campaign = newCampaign(release.input)) {
  const profile = { account, id, name: release.input.name, ref: release.ref, campaign, receipts: [] }
  await elarionDB.profiles.add(profile)
  return profile
}

export async function expeditionProfiles(account: string) {
  const [profiles, archives] = await Promise.all([
    elarionDB.profiles.where('account').equals(account).toArray(),
    elarionDB.archives.where('account').equals(account).toArray(),
  ])
  return { profiles, archives }
}

export function openFlintmere(account: string) {
  return elarionDB.transaction('rw', elarionDB.profiles, elarionDB.expeditions, async () => {
    const current = await elarionDB.profiles.get([account, 'flintmere'])
    if (current) return checked(current)
    const legacy = await elarionDB.expeditions.get(account)
    if (legacy && legacy.version !== 1) throw new Error('This Flintmere save needs a compatible game build.')
    return newProfile(account, 'flintmere', FLINTMERE, legacy && fromFlintmereV1(legacy))
  })
}

function openBuiltIn(account: string, id: string, release: LoadedRelease) {
  return elarionDB.transaction('rw', elarionDB.profiles, async () => {
    const current = await elarionDB.profiles.get([account, id])
    return current ? checked(current) : newProfile(account, id, release)
  })
}

export function openTwoBanks(account: string) {
  return openBuiltIn(account, 'two-banks', TWO_BANKS)
}

export function openJuniperRoute(account: string) {
  return openBuiltIn(account, 'juniper-route', JUNIPER_ROUTE)
}

export function openAuthored(account: string, release: LoadedRelease) {
  if (release.ref.kind !== 'authored') throw new Error('Select an authored Elarion release.')
  return elarionDB.transaction('rw', elarionDB.profiles, async () => {
    const current = await elarionDB.profiles.where('account').equals(account).and(p => sameContent(p.ref, release.ref)).first()
    return current ? checked(current) : newProfile(account, crypto.randomUUID(), release)
  })
}

export async function loadProfile(account: string, id: string) {
  return checked(await elarionDB.profiles.get([account, id]))
}

export function resumeArchive(account: string, id: string, revision: number, release: LoadedRelease) {
  return elarionDB.transaction('rw', elarionDB.profiles, elarionDB.archives, async () => {
    const archive = await elarionDB.archives.get([account, id, revision])
    const prior = checked(archive)
    if (!sameContent(prior.ref, release.ref)) throw new Error('The archived release could not be verified.')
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
  if (command.kind === 'choose') return { ...marker, kind: 'choice', choice: command.id, option: command.option }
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
  const { profiles, archives } = await expeditionProfiles(account)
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
  return elarionDB.transaction('rw', elarionDB.profiles, async () => {
    const current = checked(await elarionDB.profiles.get(key))
    if (!sameContent(profile.ref, current.ref) || !sameContent(release.ref, current.ref)) {
      throw new Error('This expedition switched releases. Reopen it to continue.')
    }
    const finale = kingdomOf(release.input)?.finale
    const checksFinale = finale && command.kind === 'chapter' && (command.id === finale.rite || command.id === finale.ending)
    if (checksFinale) {
      const other = await elarionDB.profiles.where('account').equals(current.account)
        .and(row => row.id !== current.id && row.finaleClaim?.rite === finale.rite
          && row.finaleClaim.ending === finale.ending).first()
      if (other) throw new Error('Continue the expedition that opened the First Hall.')
    }
    const next = applyCommand(release.input, current.campaign, command, profile.campaign.revision, evidence)
    if (next === current.campaign) return current
    const receipt = receiptOf(current.campaign, next, command, current.ref)
    const chapter = current.campaign.scene
    const episode = chapter && next.read.length > current.campaign.read.length && next.read.at(-1) === chapter
      ? relationshipOf(release.input, chapter) : undefined
    const relationship: Receipt | undefined = episode && chapter ? {
      kind: 'relationship', chapter, actor: episode.actor, episode: episode.kind, revision: next.revision, ref: current.ref,
    } : undefined
    const receipts = receipt || relationship
      ? [...current.receipts, ...(receipt ? [receipt] : []), ...(relationship ? [relationship] : [])] : current.receipts
    const claim = checksFinale && command.id === finale.rite && next.scene === finale.rite
      ? { rite: finale.rite, ending: finale.ending } : current.finaleClaim
    const updated = { ...current, campaign: next, receipts,
      ...(claim && { finaleClaim: claim }) }
    await elarionDB.profiles.put(updated)
    return updated
  })
}

export function adoptRelease(profile: Profile, previous: LoadedRelease, candidate: LoadedRelease) {
  return elarionDB.transaction('rw', elarionDB.profiles, elarionDB.archives, async () => {
    const current = checked(await elarionDB.profiles.get([profile.account, profile.id]))
    if (current.campaign.revision !== profile.campaign.revision || !sameContent(current.ref, previous.ref)
      || !sameContent(current.ref, profile.ref)) throw new Error('Expedition changed. Reopen it to try again.')
    const decision = adoptionOf(current.campaign, previous, candidate)
    if (decision === 'busy') throw new Error(current.campaign.sister?.contacts?.active
      ? 'Finish the current conversation before updating.'
      : 'Finish the current scene or battle, or settle the booking before updating.')
    if (decision === 'incompatible') throw new Error('This release needs a new expedition. Your earlier save is available.')
    const revision = current.campaign.revision + 1
    const campaign = candidate.adoptFrom?.mapping === 'append-only-v1'
      ? resumeCampaign(candidate.input, current.campaign) : current.campaign
    await elarionDB.archives.add({ ...current, archivedRevision: current.campaign.revision })
    const result: Profile = {
      ...current, name: candidate.input.name, ref: candidate.ref, campaign: { ...campaign, revision },
      receipts: [...current.receipts, { kind: 'adoption', previous: current.ref, revision, ref: candidate.ref }],
    }
    await elarionDB.profiles.put(result)
    return result
  })
}
