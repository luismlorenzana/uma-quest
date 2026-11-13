// The party menu's rules (Q27; the spec's SP23, SP63, SP70; the campaign's CM4, CM5): pure, each returning the new save or
// why not. Up to 20 parties; a new one fills one of each Way; never two outfits of one character; one healer class a
// party; no healer only warns. Parties change at any inn unless they're on a run (a run is a party in a dungeon, SP36).
// A traveler joining a party gets her save entry (SP63); one in no party rests at the Hub's lodge (SP6).
import { WAY_START, type Way } from '../growth/ways'
import { fieldOrderOf, partyOf } from '../save/party'
import { PARTIES_MAX, PARTY_SIZE, travelerOf, type ClassId, type Party, type Save } from '../save/save'
import type { Roster, RosterEntry } from './roster'

/** The healer classes: the engine refuses a second in one party (v15), so the menu refuses it at once (SP23). */
export const HEALER_CLASSES: readonly ClassId[] = ['paladin', 'cleric']
export const isHealerClass = (c: ClassId): boolean => HEALER_CLASSES.includes(c)

/** The order a new party fills its Ways (the slice's, SL3): the Warrior first, so she leads. */
export const FILL_ORDER: readonly Way[] = ['warrior', 'healer', 'mage', 'summoner', 'spellblade']

export type PartyError =
  | 'parties-full' | 'nobody-free' | 'no-party' | 'on-run' | 'party-full' | 'in-party' | 'not-member' | 'same-character'
  | 'second-healer' | 'last-member' | 'other-on-run' | 'only-party' | 'not-in-roster'
export type PartyChange = { save: Save; partyId: string } | { error: PartyError }

/** What a refusal says, for the menu's one line. */
export const PARTY_ERROR_WORDS: Readonly<Record<PartyError, string>> = {
  'parties-full': `${PARTIES_MAX} parties already stand`,
  'nobody-free': 'Every traveler is already in a party',
  'no-party': 'No such party',
  'on-run': 'That party is in a dungeon; it changes once its run ends',
  'party-full': 'A party has five at most',
  'in-party': 'She is already in this party',
  'not-member': 'She is not in this party',
  'same-character': 'Another outfit of hers is already in this party',
  'second-healer': 'One healer class a party: it already has one',
  'last-member': 'She is her party\'s last member; disband it instead',
  'other-on-run': 'Her party is in a dungeon; she joins once its run ends',
  'only-party': 'The last party can\'t be disbanded',
  'not-in-roster': 'She is not on the roster yet',
}

const entryOf = (roster: Roster, outfitId: number): RosterEntry | undefined => roster.find((e) => e.outfitId === outfitId)

/** The class she fights as: her save entry's, else her Way's first (an untouched traveler, SP63). */
export function classOf(save: Pick<Save, 'travelers'>, roster: Roster, outfitId: number): ClassId | null {
  const t = save.travelers[String(outfitId)]
  if (t) return t.classId
  const e = entryOf(roster, outfitId)
  return e ? WAY_START[e.way] : null
}

/** The party she's in, or none (she rests at the lodge). */
export const partyWith = (save: Pick<Save, 'parties'>, outfitId: number): Party | null => save.parties.find((p) => p.members.includes(outfitId)) ?? null

/** Why she can't join these members (five at most, one outfit of a character, one healer class), or null. */
export function joinBlock(save: Pick<Save, 'travelers'>, roster: Roster, members: readonly number[], outfitId: number, classId?: ClassId):
  'party-full' | 'same-character' | 'second-healer' | null {
  if (members.length >= PARTY_SIZE) return 'party-full'
  const character = entryOf(roster, outfitId)?.characterId
  if (character !== undefined && members.some((m) => m !== outfitId && entryOf(roster, m)?.characterId === character)) return 'same-character'
  const cls = classId ?? classOf(save, roster, outfitId)
  if (cls && isHealerClass(cls) && members.some((m) => { const c = m === outfitId ? null : classOf(save, roster, m); return c !== null && isHealerClass(c) })) return 'second-healer'
  return null
}

/** The save with her entry made, if she had none (SP63). */
function withEntry(save: Save, roster: Roster, outfitId: number): Save | null {
  if (save.travelers[String(outfitId)]) return save
  const e = entryOf(roster, outfitId)
  if (!e) return null
  return { ...save, travelers: { ...save.travelers, [String(outfitId)]: travelerOf(save, outfitId, e.way) } }
}

/** A party with a member gone: the lead passes to the next in field order when she led. */
function without(party: Party, outfitId: number): Party {
  const members = party.members.filter((m) => m !== outfitId)
  return { ...party, members, leader: party.leader === outfitId ? fieldOrderOf(party).filter((m) => m !== outfitId)[0]! : party.leader }
}

const put = (save: Save, next: Party): Save => ({ ...save, parties: save.parties.map((p) => (p.id === next.id ? next : p)) })

/** The lowest party id not taken, `p1` … `p20`, or null. */
export function freePartyId(save: Pick<Save, 'parties'>): string | null {
  for (let n = 1; n <= PARTIES_MAX; n++) if (!save.parties.some((p) => p.id === `p${n}`)) return `p${n}`
  return null
}

/**
 * A new party standing at `at` (SP70): one of each Way, in FILL_ORDER, each the first traveler of that Way in no party whose
 * character and healer class it can take; the first filled leads.
 */
export function newParty(save: Save, roster: Roster, at: string): PartyChange {
  const id = save.parties.length < PARTIES_MAX ? freePartyId(save) : null
  if (!id) return { error: 'parties-full' }
  const members: number[] = []
  for (const way of FILL_ORDER) {
    const pick = roster.find((e) => e.way === way && !partyWith(save, e.outfitId) && !members.includes(e.outfitId) && !joinBlock(save, roster, members, e.outfitId))
    if (pick) members.push(pick.outfitId)
  }
  if (!members.length) return { error: 'nobody-free' }
  let next = save
  for (const m of members) next = withEntry(next, roster, m)!
  const party: Party = { id, members, leader: members[0]!, at, run: null, springs: {}, chests: {}, cleared: [] }
  return { save: { ...next, parties: [...next.parties, party] }, partyId: id }
}

/** She joins a party (SP70): moved from her own party if she's in one, unless it's on a run or she's its last member. */
export function addToParty(save: Save, roster: Roster, partyId: string, outfitId: number): PartyChange {
  const party = partyOf(save, partyId)
  if (!party) return { error: 'no-party' }
  if (party.run) return { error: 'on-run' }
  if (party.members.includes(outfitId)) return { error: 'in-party' }
  if (!save.travelers[String(outfitId)] && !entryOf(roster, outfitId)) return { error: 'not-in-roster' }
  const block = joinBlock(save, roster, party.members, outfitId)
  if (block) return { error: block }
  const other = partyWith(save, outfitId)
  if (other?.run) return { error: 'other-on-run' }
  if (other && other.members.length === 1) return { error: 'last-member' }
  let next = withEntry(save, roster, outfitId)!
  if (other) next = put(next, without(other, outfitId))
  next = put(next, { ...partyOf(next, partyId)!, members: [...party.members, outfitId] })
  return { save: next, partyId }
}

/** She leaves a party for the lodge (SP6); never its last member, never during a run. */
export function removeFromParty(save: Save, partyId: string, outfitId: number): PartyChange {
  const party = partyOf(save, partyId)
  if (!party) return { error: 'no-party' }
  if (party.run) return { error: 'on-run' }
  if (!party.members.includes(outfitId)) return { error: 'not-member' }
  if (party.members.length === 1) return { error: 'last-member' }
  return { save: put(save, without(party, outfitId)), partyId }
}

/**
 * A party disbanded: its travelers rest at the lodge, its chests, Springs and clears go with it, and a dungeon it claimed
 * keeps its claim and register under its id (DN4). Never the last party or one on a run; the active party moves to the
 * first left when it was this one. `partyId` is the active party after.
 */
export function disbandParty(save: Save, partyId: string): PartyChange {
  const party = partyOf(save, partyId)
  if (!party) return { error: 'no-party' }
  if (party.run) return { error: 'on-run' }
  if (save.parties.length === 1) return { error: 'only-party' }
  const parties = save.parties.filter((p) => p.id !== partyId)
  const active = save.active === partyId ? parties[0]!.id : save.active
  return { save: { ...save, parties, active }, partyId: active ?? parties[0]!.id }
}

/** The party's warning (CM4): none of its classes heals. Never a refusal. */
export function partyWarning(save: Pick<Save, 'travelers'>, roster: Roster, members: readonly number[]): 'no-healer' | null {
  return members.some((m) => { const c = classOf(save, roster, m); return c !== null && isHealerClass(c) }) ? null : 'no-healer'
}

/** The travelers in no party, in the roster's order: the lodge (SP6). */
export function lodgeOf(save: Pick<Save, 'parties'>, roster: Roster): RosterEntry[] {
  return roster.filter((e) => !partyWith(save, e.outfitId))
}
