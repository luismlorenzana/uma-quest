// Parties and their runs in save v4 (Q20; the spec's SP34, SP36, SP38, SP64). A party owns its run, its Springs and its
// chests; a dungeon owns its rooms seen. The field plays a `PartyRun`: the party's stored run joined with the rest, in the
// shape the run's rules have used since Q11, so they stay pure functions over one value. `withPartyRun` splits it back.
import { dungeonInfo } from '../dungeon/dungeons'
import { chestBit, CHESTS_PER_FLOOR, type Party, type Run, type RunUma, type Save } from './save'

/** A Spring recharges 2 h after use, for the party that used it (DN15, SP34). */
export const SPRING_RECHARGE_MS = 2 * 60 * 60_000

/** A run as the field plays it: the dungeon's seed (or a migrated run's own), the chests open (`<floor>.<n>`), the rooms
 * seen (`<floor>.<room>`) and each floor's Spring's last use (ms), whatever part of the save holds them. */
export interface PartyRun {
  dungeonId: string
  seed: number
  /** A run migrated from v3: its seed, chests and rooms are its own, and go when it ends (SP67). */
  ownSeed: boolean
  floor: number
  waystone: number
  party: RunUma[]
  chests: string[]
  roomsSeen: string[]
  fightCount: number
  beaten: string[]
  springs: Record<string, number>
}

export const partyOf = (save: Pick<Save, 'parties'>, id: string): Party | null => save.parties.find((p) => p.id === id) ?? null
/** The party being played, or none. */
export const activeParty = (save: Pick<Save, 'parties' | 'active'>): Party | null => (save.active ? partyOf(save, save.active) : null)

/** A party's Springs in one dungeon, by floor. */
function springsIn(party: Party, dungeonId: string): Record<string, number> {
  const prefix = `${dungeonId}.`
  return Object.fromEntries(Object.entries(party.springs).flatMap(([k, ms]) => (k.startsWith(prefix) ? [[k.slice(prefix.length), ms]] : [])))
}
/** A party's chests opened in one dungeon, as `<floor>.<n>`, floor by floor. */
function chestsIn(party: Party, dungeonId: string): string[] {
  const mask = party.chests[dungeonId] ?? 0
  const out: string[] = []
  for (let floor = 1; floor <= 5; floor++) for (let n = 0; n < CHESTS_PER_FLOOR; n++) if (mask & (1 << chestBit(floor, n))) out.push(`${floor}.${n}`)
  return out
}
/** Chests as a dungeon's mask (`<floor>.<n>` ids the run rules use). */
function chestMask(ids: readonly string[]): number {
  return ids.reduce((mask, id) => {
    const [floor, n] = id.split('.').map(Number) as [number, number]
    return n < CHESTS_PER_FLOOR ? mask | (1 << chestBit(floor, n)) : mask
  }, 0)
}

/** A stored run as the field plays it. */
export function joinRun(save: Pick<Save, 'dungeons'>, party: Party, run: Run): PartyRun {
  const own = run.seed !== undefined
  return {
    dungeonId: run.dungeonId, seed: own ? run.seed! : dungeonInfo(run.dungeonId).seed, ownSeed: own, floor: run.floor, waystone: run.waystone,
    party: run.party, chests: own ? run.chests ?? [] : chestsIn(party, run.dungeonId),
    roomsSeen: own ? run.roomsSeen ?? [] : save.dungeons[run.dungeonId]?.roomsSeen ?? [], fightCount: run.fightCount, beaten: run.beaten,
    springs: springsIn(party, run.dungeonId),
  }
}

/** The party's open run as the field plays it, or none. */
export function partyRun(save: Save, partyId: string): PartyRun | null {
  const party = partyOf(save, partyId)
  return party?.run ? joinRun(save, party, party.run) : null
}

/** A new run of a dungeon for a party (SP36, SP38): on floor 1 at its waystone, the party as given (full), the dungeon's
 * own seed, and the chests, rooms and Springs the save already holds. */
export function freshRun(save: Pick<Save, 'dungeons' | 'parties'>, partyId: string, dungeonId: string, party: RunUma[]): PartyRun {
  const p = partyOf(save, partyId)
  if (!p) throw new RangeError(`no party ${partyId}`)
  return { dungeonId, seed: dungeonInfo(dungeonId).seed, ownSeed: false, floor: 1, waystone: 1, party, chests: chestsIn(p, dungeonId),
    roomsSeen: save.dungeons[dungeonId]?.roomsSeen ?? [], fightCount: 0, beaten: [], springs: springsIn(p, dungeonId) }
}

const union = (a: readonly string[], b: readonly string[]): string[] => (b.every((x) => a.includes(x)) ? [...a] : [...new Set([...a, ...b])])

/** A party's Springs still recharging at `now`; one that's ready again is simply absent (SP34). */
const recharging = (springs: Record<string, number>, now: number): Record<string, number> =>
  Object.fromEntries(Object.entries(springs).filter(([, ms]) => ms + SPRING_RECHARGE_MS > now))

/**
 * The save with a party's run as played at `now`: the run stored on the party, its chests opened for good on the party,
 * its rooms seen on the dungeon (both kept on the run itself while it's a migrated one), and its Springs on the party, those
 * ready again dropped. `null` ends the run: the party returns to the dungeon's town, keeping its chests and Springs.
 */
export function withPartyRun(save: Save, partyId: string, run: PartyRun | null, now = 0): Save {
  const party = partyOf(save, partyId)
  if (!party) throw new RangeError(`no party ${partyId}`)
  const put = (next: Party): Save => ({ ...save, parties: save.parties.map((p) => (p.id === partyId ? next : p)) })
  if (!run) return party.run ? put({ ...party, run: null, at: dungeonInfo(party.run.dungeonId).town, springs: recharging(party.springs, now) }) : save
  const d = run.dungeonId
  const stored: Run = { dungeonId: d, ...(run.ownSeed ? { seed: run.seed, chests: run.chests, roomsSeen: run.roomsSeen } : {}), floor: run.floor,
    waystone: run.waystone, party: run.party, beaten: run.beaten, fightCount: run.fightCount }
  const springs = recharging(Object.fromEntries([
    ...Object.entries(party.springs).filter(([k]) => !k.startsWith(`${d}.`)),
    ...Object.entries(run.springs).map(([floor, ms]) => [`${d}.${floor}`, ms] as const),
  ]), now)
  const mask = run.ownSeed ? 0 : (party.chests[d] ?? 0) | chestMask(run.chests)
  const chests = run.ownSeed || mask === (party.chests[d] ?? 0) ? party.chests : { ...party.chests, [d]: mask }
  const next = put({ ...party, at: d, run: stored, springs, chests })
  if (run.ownSeed) return next
  const was = save.dungeons[d]
  const roomsSeen = union(was?.roomsSeen ?? [], run.roomsSeen)
  return (was ? roomsSeen.length === was.roomsSeen.length : roomsSeen.length === 0) ? next : { ...next, dungeons: { ...save.dungeons, [d]: { register: [], ...was, roomsSeen } } }
}

/** Sets who leads a party (the inn's Who leads); the same save when she already does or isn't a member. */
export function withLeader(save: Save, partyId: string, outfitId: number): Save {
  const party = partyOf(save, partyId)
  if (!party || party.leader === outfitId || !party.members.includes(outfitId)) return save
  return { ...save, parties: save.parties.map((p) => (p.id === partyId ? { ...p, leader: outfitId } : p)) }
}

/** A party's field order: its leader, then the others in its order. */
export const fieldOrderOf = (party: Pick<Party, 'members' | 'leader'>): number[] => [party.leader, ...party.members.filter((m) => m !== party.leader)]

/** Travel (Q22, SP3): the party now stands in a place, and the save has reached it. The same save when nothing changes. */
export function withPartyAt(save: Save, partyId: string, placeId: string): Save {
  const party = partyOf(save, partyId)
  if (!party) throw new RangeError(`no party ${partyId}`)
  const moved = party.at === placeId ? save : { ...save, parties: save.parties.map((p) => (p.id === partyId ? { ...p, at: placeId } : p)) }
  return moved.story.places.includes(placeId) ? moved : { ...moved, story: { ...moved.story, places: [...moved.story.places, placeId] } }
}
