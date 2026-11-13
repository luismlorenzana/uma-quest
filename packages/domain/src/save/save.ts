// uma-quest's save (NG8, Q14): local first in Dexie, synced through `quest-api`. Nothing carries over from uma-rpg (P4).
// The shape, its parse and the conflict rule are copied from uma-rpg's `packages/domain/src/save/save.ts` at 30a322a
// (its D32, D45, D260), cut to one account. Every change to the shape is a new version with its migration and tests
// (N7, SL11): `parseSave` takes any version this game ever wrote and returns the current one, and never moves
// `account.updatedAt`. Save v4 (Q20; the spec's part 6, SP62–SP68) holds the whole game: each traveler's growth, up to 20
// parties each with its own run, Springs and chests, the materials, and each dungeon's shared state.
import { HOME_TOWN } from '../dungeon/dungeons'
import { expToNext, LEVEL_MAX } from '../growth/exp'
import { RANK_MAX, RANK_OPEN } from '../growth/jp'
import { WAY_START, type Way } from '../growth/ways'
import { RPG_ALL_CLASSES, RPG_TIER0_CLASSES, RPG_WEAPONS, type RpgTier1Class, type RpgWeapon } from '../rpg/kinds'
import { BATCH_1 } from '../roster/batch1'

export { HOME_TOWN }

/** The save's version now. */
export const SAVE_VERSION = 4

export interface Account {
  /** The Firebase uid the save belongs to. */
  uid: string
  createdAt: string
  /** When the save last changed on a device: the conflict rule's clock. Only the player's own change moves it; no server
   * and no hand edit ever does (the production-save rules). */
  updatedAt: string
}

export interface SaveV1 {
  version: 1
  account: Account
}

/** An Uma of a run's party: what she carries between fights (DN12). `down` is 0 HP, kept explicit as DN18 lists it. */
export interface RunUma {
  outfitId: number
  hp: number
  mp: number
  down: boolean
}

/** v2's and v3's open dungeon run (DN18, Q11): what it found and where it may restart, never where the party stands. Ids
 * inside a run are short strings: a chest `<floor>.<n>`, a room `<floor>.<room>`, a beaten foe `<floor>.miniboss` or
 * `<floor>.boss`, a Spring its floor. */
export interface RunV3 {
  dungeonId: string
  seed: number
  floor: number
  waystone: number
  party: RunUma[]
  chests: string[]
  roomsSeen: string[]
  fightCount: number
  beaten: string[]
  /** When each Spring was last used, by its floor (ISO). */
  springs: Record<string, string>
}

export interface SaveV2 {
  version: 2
  account: Account
  run: RunV3 | null
}

/** DN14's field items, by id (Q12): counts in the bag. */
export const ITEM_IDS = ['tonic', 'party-meal', 'revive'] as const
export type ItemId = (typeof ITEM_IDS)[number]
export type Bag = Record<ItemId, number>

/** v3's story: flags, each chapter's progress, and the places reached. */
export interface StoryV3 {
  flags: string[]
  chapters: Record<string, 'open' | 'done'>
  places: string[]
}

export interface SaveV3 {
  version: 3
  account: Account
  run: RunV3 | null
  gold: number
  bag: Bag
  /** Who led the party on the field; null for the slice's own order. */
  leader: number | null
  story: StoryV3
}

// --- Save v4 (SP62) ----------------------------------------------------------------------------------------------

export type ClassId = RpgTier1Class
/** The classes a traveler can hold: Classes v3's Tier 1 (SP21). */
export const CLASS_IDS = RPG_ALL_CLASSES.filter((c) => !(RPG_TIER0_CLASSES as readonly string[]).includes(c)) as readonly ClassId[]

/** A class she holds: its rank (10–50), its branch from Rank 20, and her equipped skills (Q28). */
export interface HeldClass {
  rank: number
  branch?: 1 | 2
  equipped: string[]
}

/** A traveler: her growth, story and path, whatever party she's in (SP63, SP64). */
export interface Traveler {
  level: number
  /** EXP toward the next level. */
  exp: number
  /** Unspent Job Points. */
  jp: number
  /** The class she fights as. */
  classId: ClassId
  classes: Partial<Record<ClassId, HeldClass>>
  /** Each weapon's grade, 1–10; absent is G0. */
  weapons: Partial<Record<RpgWeapon, number>>
  /** Her armor's grade, 0–10. */
  armor: number
  /** Her character's chapters done (0–5), and whether the next is open. */
  story: { done: number; open: boolean }
  /** The dungeons she has cleared, in order (DN4). */
  path: string[]
}

/**
 * A party's open run (SP36): v3's run, less what moved to the party (Springs, chests) and the dungeon (rooms seen). A run
 * migrated from v3 keeps its own `seed`, with the chests and rooms it found under it, until it ends; a new run walks the
 * dungeon's own seed and has none of the three.
 */
export interface Run {
  dungeonId: string
  seed?: number
  chests?: string[]
  roomsSeen?: string[]
  floor: number
  waystone: number
  party: RunUma[]
  beaten: string[]
  fightCount: number
}

export interface Party {
  /** `p1` … `p20`. */
  id: string
  /** One to five outfit ids in field order. */
  members: number[]
  /** One of the members: she leads the field and the chapter. */
  leader: number
  /** The town it's in, or its run's dungeon. */
  at: string
  run: Run | null
  /** `<dungeon>.<floor>` → the Spring's last use (ms since the epoch); each recharges for this party (SP34). */
  springs: Record<string, number>
  /** Chests this party opened, for good (SP38): by dungeon, one bit a chest, bit `6 × (floor − 1) + n` for floor's chest
   * `n` (`chestBit`), so a whole game's chests stay a few bytes a dungeon. */
  chests: Record<string, number>
  /** Dungeons this party has cleared (SP40, SP41). */
  cleared: string[]
}

/** A dungeon's shared state (SP38, SP39). */
export interface DungeonState {
  claimedBy?: string
  register: number[]
  roomsSeen: string[]
}

/** The story: flags set by scenes (per lead from Q30, `<outfitId>/<flag>`, SP65) and the places reached (CM24). Each
 * chapter's state is read from its flags. */
export interface Story {
  flags: string[]
  places: string[]
}

export interface SaveV4 {
  version: 4
  account: Account
  /** The one purse (SP46). */
  gold: number
  bag: Bag
  /** `<kind>.<grade>` → 1–999 (absent is 0); empty until Q26 drops them. */
  materials: Record<string, number>
  /** By outfit id, only the travelers touched (SP63). */
  travelers: Record<string, Traveler>
  parties: Party[]
  /** The party being played. */
  active: string | null
  story: Story
  dungeons: Record<string, DungeonState>
}

/** The save as the app and the API use it: always the current version. */
export type Save = SaveV4

/** What the API stores and returns: the save and its revision (0: nothing stored yet). */
export interface SaveEnvelope {
  revision: number
  save: Save | null
}

/** A save upload: the revision it was based on, the save, and the version the client sent before any migration. */
export interface SavePut {
  baseRevision: number
  save: Save
  /** The API refuses a version older than what it stores (uma-rpg D45). */
  sentVersion: number
}

export class SaveParseError extends Error {
  readonly path: string
  constructor(path: string, message: string) {
    super(`${path}: ${message}`)
    this.name = 'SaveParseError'
    this.path = path
  }
}

/** The most parties a save holds (SP62). */
export const PARTIES_MAX = 20
/** A party's most members. */
export const PARTY_SIZE = 5
/** Floors a dungeon has (FLOOR_PLAN). */
const FLOORS = 5

const emptyBag = (): Bag => ({ tonic: 0, 'party-meal': 0, revive: 0 })

/** A traveler as she first joins: Lv 1 in her starting class (the cast's, else her Way's first) at Rank 10, G0 weapons and
 * armor, her story unstarted. */
export function newTraveler(way: Way, startClass?: ClassId): Traveler {
  const classId = startClass ?? WAY_START[way]
  return { level: 1, exp: 0, jp: 0, classId, classes: { [classId]: { rank: RANK_OPEN, equipped: [] } }, weapons: {}, armor: 0,
    story: { done: 0, open: false }, path: [] }
}

/** A traveler's entry, or her default when the save never touched her (SP63). Her Way comes from her outfit's calling. */
export function travelerOf(save: Pick<Save, 'travelers'>, outfitId: number, way: Way): Traveler {
  return save.travelers[String(outfitId)] ?? newTraveler(way)
}

/** Batch 1 as travelers, and party `p1` of the five in the slice's order (SP67). */
function firstParty(leader: number | null, at: string): { travelers: Record<string, Traveler>; party: Party } {
  const members = BATCH_1.map((b) => b.outfitId)
  return {
    travelers: Object.fromEntries(BATCH_1.map((b) => [String(b.outfitId), newTraveler(b.way)])),
    party: { id: 'p1', members, leader: leader !== null && members.includes(leader) ? leader : members[0]!, at, run: null, springs: {}, chests: {}, cleared: [] },
  }
}

/** A new account's save (Q64): empty, no travelers and no parties, so the game opens on New game. */
export function freshSave(uid: string, now: string): Save {
  return { version: SAVE_VERSION, account: { uid, createdAt: now, updatedAt: now }, gold: 0, bag: emptyBag(), materials: {}, travelers: {},
    parties: [], active: null, story: { flags: [], places: [] }, dungeons: {} }
}

/** The slice's start, kept for tests and older flows: batch 1 as party `p1` in the home town. */
export function newSave(uid: string, now: string): Save {
  const { travelers, party } = firstParty(null, HOME_TOWN)
  return { version: SAVE_VERSION, account: { uid, createdAt: now, updatedAt: now }, gold: 0, bag: emptyBag(), materials: {}, travelers,
    parties: [party], active: party.id, story: { flags: [], places: [HOME_TOWN] }, dungeons: {} }
}

/** The slice's place ids, renamed to the spec's in v4 (SP67). */
export const RENAMED_PLACES: Readonly<Record<string, string>> = { 'warrior-town': 'warrior-1', forest: 'warrior-1a' }
const renamed = (id: string): string => RENAMED_PLACES[id] ?? id

/**
 * v3 → v4 (SP67): `account`, `gold` and `bag` kept, so `updatedAt` never moves; batch 1 made travelers at Lv 1 in their
 * Way's class; one party `p1` of the five, led by v3's leader or the Warrior, at the Warrior town or its run's dungeon; an
 * open run moved to `p1` as it is, keeping its own seed, chests and rooms until it ends, and each Spring's last use moved to
 * `p1.springs`; the places renamed; the chapter's state kept as its flags (`chapters` goes).
 */
export function migrateV3(save: SaveV3): SaveV4 {
  const run = save.run
  const dungeonId = run ? renamed(run.dungeonId) : null
  const { travelers, party } = firstParty(save.leader, dungeonId ?? HOME_TOWN)
  if (run && dungeonId) {
    party.run = { dungeonId, seed: run.seed, chests: run.chests, roomsSeen: run.roomsSeen, floor: run.floor, waystone: run.waystone, party: run.party,
      beaten: run.beaten, fightCount: run.fightCount }
    party.springs = Object.fromEntries(Object.entries(run.springs).map(([floor, at]) => [`${dungeonId}.${floor}`, Date.parse(at)]))
  }
  const places = [...new Set(save.story.places.map(renamed))]
  return { version: 4, account: save.account, gold: save.gold, bag: save.bag, materials: {}, travelers, parties: [party], active: party.id,
    story: { flags: save.story.flags, places }, dungeons: {} }
}

/** v2 → v3 (Q12): no gold or items yet, the slice's own order, the story unstarted in the home town. */
export function migrateV2(save: SaveV2): SaveV3 {
  return { version: 3, account: save.account, run: save.run, gold: 0, bag: emptyBag(), leader: null, story: { flags: [], chapters: {}, places: ['warrior-town'] } }
}

/** v1 → v2 (Q11): no run open. `account` is carried as it is, so `updatedAt` never moves. */
export function migrateV1(save: SaveV1): SaveV2 {
  return { version: 2, account: save.account, run: null }
}

/** The save after the player's own change at `now`: the only thing that moves `updatedAt`. */
export function touched(save: Save, now: string): Save {
  return { ...save, account: { ...save.account, updatedAt: now } }
}

/** The conflict rule (uma-rpg D32): when two devices both changed the save, the one changed last wins whole, and a tie
 * keeps this device's. The loser is kept, never dropped: a safety copy on the device, or `saveRescues` on the server. */
export function resolveConflict(local: Save, remote: Save): Save {
  return Date.parse(local.account.updatedAt) >= Date.parse(remote.account.updatedAt) ? local : remote
}

// --- Parsing: explicit, path-reporting, strict on unknown keys so an older client can't half-write a newer save -------

type Obj = Record<string, unknown>

function object(value: unknown, path: string, keys: readonly string[]): Obj {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) throw new SaveParseError(path, 'expected an object')
  const extra = Object.keys(value).filter((k) => !keys.includes(k))
  if (extra.length > 0) throw new SaveParseError(path, `unknown keys ${extra.join(', ')}`)
  return value as Obj
}

/** A map whose keys match `key`, at most `max` entries, each value parsed. */
function record<T>(value: unknown, path: string, key: RegExp, max: number, parse: (v: unknown, path: string, k: string) => T): Record<string, T> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) throw new SaveParseError(path, 'expected an object')
  const entries = Object.entries(value)
  if (entries.length > max) throw new SaveParseError(path, `expected at most ${max}`)
  return Object.fromEntries(entries.map(([k, v]) => {
    if (!key.test(k)) throw new SaveParseError(`${path}.${k}`, 'unexpected key')
    return [k, parse(v, `${path}.${k}`, k)]
  }))
}

function count(value: unknown, path: string): number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 0) throw new SaveParseError(path, 'expected a non-negative integer')
  return value
}

function timestamp(value: unknown, path: string): string {
  if (typeof value !== 'string' || Number.isNaN(Date.parse(value))) throw new SaveParseError(path, 'expected an ISO timestamp')
  return value
}

function int(value: unknown, path: string, min: number, max: number): number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < min || value > max) throw new SaveParseError(path, `expected an integer ${min}–${max}`)
  return value
}

function bool(value: unknown, path: string): boolean {
  if (typeof value !== 'boolean') throw new SaveParseError(path, 'expected true or false')
  return value
}

const SHORT_ID = /^[a-z0-9.-]{1,32}$/
/** A story flag: a short id, or from Q30 one kept per lead, `<outfitId>/<flag>` (SP65). */
const FLAG = /^([1-9][0-9]{0,7}\/)?[a-z0-9.-]{1,32}$/
const DUNGEON = /^[a-z0-9-]{1,24}$/
const PARTY_ID = /^p([1-9]|1[0-9]|20)$/
const OUTFIT_KEY = /^[1-9][0-9]{0,7}$/

/** A list of ids matching `pattern`, at most `max`, none twice. */
function ids(value: unknown, path: string, max: number, pattern = SHORT_ID): string[] {
  if (!Array.isArray(value)) throw new SaveParseError(path, 'expected a list')
  if (value.length > max) throw new SaveParseError(path, `expected at most ${max}`)
  const out = value.map((v, i) => match(v, `${path}[${i}]`, pattern))
  if (new Set(out).size !== out.length) throw new SaveParseError(path, 'expected no repeats')
  return out
}

function match(value: unknown, path: string, pattern: RegExp): string {
  if (typeof value !== 'string' || !pattern.test(value)) throw new SaveParseError(path, 'expected a short id')
  return value
}

function id(value: unknown, path: string): string {
  if (typeof value !== 'string' || value.length === 0 || value.length > 128) throw new SaveParseError(path, 'expected a non-empty string')
  return value
}

const outfitId = (value: unknown, path: string): number => int(value, path, 1, 99_999_999)

/** A list of outfit ids, at most `max`, none twice. */
function outfits(value: unknown, path: string, min: number, max: number): number[] {
  if (!Array.isArray(value) || value.length < min || value.length > max) throw new SaveParseError(path, `expected ${min} to ${max} outfits`)
  const out = value.map((v, i) => outfitId(v, `${path}[${i}]`))
  if (new Set(out).size !== out.length) throw new SaveParseError(path, 'expected each outfit once')
  return out
}

function parseAccount(value: unknown, path: string): Account {
  const o = object(value, path, ['uid', 'createdAt', 'updatedAt'])
  return { uid: id(o.uid, `${path}.uid`), createdAt: timestamp(o.createdAt, `${path}.createdAt`), updatedAt: timestamp(o.updatedAt, `${path}.updatedAt`) }
}

function parseStoryV3(value: unknown, path: string): StoryV3 {
  const o = object(value, path, ['flags', 'chapters', 'places'])
  return {
    flags: ids(o.flags, `${path}.flags`, 512),
    chapters: record(o.chapters, `${path}.chapters`, SHORT_ID, 64, (v, p) => {
      if (v !== 'open' && v !== 'done') throw new SaveParseError(p, "expected 'open' or 'done'")
      return v
    }),
    places: ids(o.places, `${path}.places`, 64),
  }
}

function parseBag(value: unknown, path: string): Bag {
  const o = object(value, path, ITEM_IDS)
  return Object.fromEntries(ITEM_IDS.map((k) => [k, int(o[k], `${path}.${k}`, 0, 999)])) as Bag
}

function parseRunUma(value: unknown, path: string): RunUma {
  const o = object(value, path, ['outfitId', 'hp', 'mp', 'down'])
  const hp = count(o.hp, `${path}.hp`), down = bool(o.down, `${path}.down`)
  if (down !== (hp === 0)) throw new SaveParseError(`${path}.down`, 'expected down exactly when HP is 0')
  return { outfitId: outfitId(o.outfitId, `${path}.outfitId`), hp, mp: count(o.mp, `${path}.mp`), down }
}

function parseRunParty(value: unknown, path: string): RunUma[] {
  if (!Array.isArray(value) || value.length < 1 || value.length > PARTY_SIZE) throw new SaveParseError(path, 'expected one to five Umas')
  const party = value.map((u, i) => parseRunUma(u, `${path}[${i}]`))
  if (new Set(party.map((u) => u.outfitId)).size !== party.length) throw new SaveParseError(path, 'expected each Uma once')
  return party
}

const seedOf = (value: unknown, path: string): number => int(value, path, 0, 0xffff_ffff)

function parseRunV3(value: unknown, path: string): RunV3 | null {
  if (value === null) return null
  const o = object(value, path, ['dungeonId', 'seed', 'floor', 'waystone', 'party', 'chests', 'roomsSeen', 'fightCount', 'beaten', 'springs'])
  const springs = object(o.springs, `${path}.springs`, Array.from({ length: FLOORS }, (_, i) => String(i + 1)))
  return {
    dungeonId: id(o.dungeonId, `${path}.dungeonId`),
    seed: seedOf(o.seed, `${path}.seed`),
    floor: int(o.floor, `${path}.floor`, 1, FLOORS),
    waystone: int(o.waystone, `${path}.waystone`, 1, FLOORS),
    party: parseRunParty(o.party, `${path}.party`),
    chests: ids(o.chests, `${path}.chests`, 64),
    roomsSeen: ids(o.roomsSeen, `${path}.roomsSeen`, 64),
    fightCount: int(o.fightCount, `${path}.fightCount`, 0, 1_000_000),
    beaten: ids(o.beaten, `${path}.beaten`, 16),
    springs: Object.fromEntries(Object.entries(springs).map(([k, v]) => [k, timestamp(v, `${path}.springs.${k}`)])),
  }
}

function parseRun(value: unknown, path: string): Run | null {
  if (value === null) return null
  const o = object(value, path, ['dungeonId', 'seed', 'chests', 'roomsSeen', 'floor', 'waystone', 'party', 'beaten', 'fightCount'])
  const own = [o.seed, o.chests, o.roomsSeen].filter((v) => v !== undefined).length
  if (own !== 0 && own !== 3) throw new SaveParseError(path, 'expected seed, chests and roomsSeen together (a run migrated from v3) or none')
  return {
    dungeonId: match(o.dungeonId, `${path}.dungeonId`, DUNGEON),
    ...(own ? { seed: seedOf(o.seed, `${path}.seed`), chests: ids(o.chests, `${path}.chests`, 64), roomsSeen: ids(o.roomsSeen, `${path}.roomsSeen`, 64) } : {}),
    floor: int(o.floor, `${path}.floor`, 1, FLOORS),
    waystone: int(o.waystone, `${path}.waystone`, 1, FLOORS),
    party: parseRunParty(o.party, `${path}.party`),
    beaten: ids(o.beaten, `${path}.beaten`, 16),
    fightCount: int(o.fightCount, `${path}.fightCount`, 0, 1_000_000),
  }
}

const isClass = (c: unknown): c is ClassId => (CLASS_IDS as readonly unknown[]).includes(c)

function parseHeldClass(value: unknown, path: string): HeldClass {
  const o = object(value, path, ['rank', 'branch', 'equipped'])
  const rank = int(o.rank, `${path}.rank`, RANK_OPEN, RANK_MAX)
  const branch = o.branch === undefined ? undefined : int(o.branch, `${path}.branch`, 1, 2) as 1 | 2
  return { rank, ...(branch ? { branch } : {}), equipped: ids(o.equipped, `${path}.equipped`, 8, /^[A-Za-z0-9._:-]{1,64}$/) }
}

function parseTraveler(value: unknown, path: string): Traveler {
  const o = object(value, path, ['level', 'exp', 'jp', 'classId', 'classes', 'weapons', 'armor', 'story', 'path'])
  const level = int(o.level, `${path}.level`, 1, LEVEL_MAX)
  const exp = int(o.exp, `${path}.exp`, 0, level >= LEVEL_MAX ? 0 : expToNext(level) - 1)
  const classes = record(o.classes, `${path}.classes`, /^[a-z]{1,16}$/, CLASS_IDS.length, (v, p, k) => {
    if (!isClass(k)) throw new SaveParseError(p, 'expected a Tier 1 class')
    return parseHeldClass(v, p)
  }) as Partial<Record<ClassId, HeldClass>>
  if (!isClass(o.classId)) throw new SaveParseError(`${path}.classId`, 'expected a Tier 1 class')
  if (!classes[o.classId]) throw new SaveParseError(`${path}.classId`, 'expected a class she holds')
  const weapons = record(o.weapons, `${path}.weapons`, /^[a-z-]{1,16}$/, RPG_WEAPONS.length, (v, p, k) => {
    if (!(RPG_WEAPONS as readonly string[]).includes(k)) throw new SaveParseError(p, 'expected a weapon kind')
    return int(v, p, 1, 10)
  }) as Partial<Record<RpgWeapon, number>>
  const story = object(o.story, `${path}.story`, ['done', 'open'])
  return {
    level, exp, jp: int(o.jp, `${path}.jp`, 0, 99_999_999), classId: o.classId, classes, weapons, armor: int(o.armor, `${path}.armor`, 0, 10),
    story: { done: int(story.done, `${path}.story.done`, 0, 5), open: bool(story.open, `${path}.story.open`) },
    path: ids(o.path, `${path}.path`, 64, DUNGEON),
  }
}

const SPRING = /^[a-z0-9-]{1,24}\.[1-5]$/
/** A floor's chests a party's bits can hold (FLOOR_PLAN has at most 3). */
export const CHESTS_PER_FLOOR = 6
/** A chest's bit in its dungeon's mask: floor 1–5, chest 0–5. */
export const chestBit = (floor: number, n: number): number => CHESTS_PER_FLOOR * (floor - 1) + n

function parseParty(value: unknown, path: string): Party {
  const o = object(value, path, ['id', 'members', 'leader', 'at', 'run', 'springs', 'chests', 'cleared'])
  const members = outfits(o.members, `${path}.members`, 1, PARTY_SIZE)
  const leader = outfitId(o.leader, `${path}.leader`)
  if (!members.includes(leader)) throw new SaveParseError(`${path}.leader`, 'expected one of the members')
  const run = parseRun(o.run, `${path}.run`)
  run?.party.forEach((u, i) => { if (!members.includes(u.outfitId)) throw new SaveParseError(`${path}.run.party[${i}]`, 'expected a member') })
  return {
    id: match(o.id, `${path}.id`, PARTY_ID), members, leader, at: match(o.at, `${path}.at`, DUNGEON), run,
    springs: record(o.springs, `${path}.springs`, SPRING, 256, (v, p) => int(v, p, 0, 8_640_000_000_000)),
    chests: record(o.chests, `${path}.chests`, DUNGEON, 64, (v, p) => int(v, p, 1, 2 ** (CHESTS_PER_FLOOR * FLOORS) - 1)),
    cleared: ids(o.cleared, `${path}.cleared`, 64, DUNGEON),
  }
}

function parseDungeonState(value: unknown, path: string): DungeonState {
  const o = object(value, path, ['claimedBy', 'register', 'roomsSeen'])
  return {
    ...(o.claimedBy !== undefined ? { claimedBy: match(o.claimedBy, `${path}.claimedBy`, PARTY_ID) } : {}),
    register: outfits(o.register, `${path}.register`, 0, 100),
    roomsSeen: ids(o.roomsSeen, `${path}.roomsSeen`, 64),
  }
}

function parseV4(value: unknown, path: string): SaveV4 {
  const o = object(value, path, ['version', 'account', 'gold', 'bag', 'materials', 'travelers', 'parties', 'active', 'story', 'dungeons'])
  const travelers = record(o.travelers, `${path}.travelers`, OUTFIT_KEY, 100, parseTraveler)
  if (!Array.isArray(o.parties) || o.parties.length > PARTIES_MAX) throw new SaveParseError(`${path}.parties`, `expected at most ${PARTIES_MAX}`)
  const parties = o.parties.map((p, i) => parseParty(p, `${path}.parties[${i}]`))
  if (new Set(parties.map((p) => p.id)).size !== parties.length) throw new SaveParseError(`${path}.parties`, 'expected each party id once')
  const seen = new Set<number>()
  parties.forEach((p, i) => p.members.forEach((m, j) => {
    const at = `${path}.parties[${i}].members[${j}]`
    if (seen.has(m)) throw new SaveParseError(at, 'expected each traveler in one party')
    if (!travelers[String(m)]) throw new SaveParseError(at, 'expected a traveler entry')
    seen.add(m)
  }))
  const active = o.active === null ? null : match(o.active, `${path}.active`, PARTY_ID)
  if (active !== null && !parties.some((p) => p.id === active)) throw new SaveParseError(`${path}.active`, 'expected one of the parties')
  const story = object(o.story, `${path}.story`, ['flags', 'places'])
  return {
    version: 4,
    account: parseAccount(o.account, `${path}.account`),
    gold: int(o.gold, `${path}.gold`, 0, 99_999_999),
    bag: parseBag(o.bag, `${path}.bag`),
    materials: record(o.materials, `${path}.materials`, /^[a-z0-9-]{1,24}\.([1-9]|10)$/, 128, (v, p) => int(v, p, 1, 999)),
    travelers, parties, active,
    story: { flags: ids(story.flags, `${path}.story.flags`, 512, FLAG), places: ids(story.places, `${path}.story.places`, 128, DUNGEON) },
    dungeons: record(o.dungeons, `${path}.dungeons`, DUNGEON, 64, parseDungeonState),
  }
}

/** The version a stored or sent value claims, or 0 when it claims none. */
export function versionOf(value: unknown): number {
  const v = (value as { version?: unknown } | null)?.version
  return typeof v === 'number' && Number.isSafeInteger(v) ? v : 0
}

/** Parses a save of any version this game has written and returns the current one. A version from a newer app is refused,
 * so an old client never half-reads a newer save. Each older version is parsed as it was written, then migrated. */
export function parseSave(value: unknown, path = 'save'): Save {
  const version = versionOf(value)
  if (version > SAVE_VERSION) throw new SaveParseError(`${path}.version`, `version ${version} is newer than this app (${SAVE_VERSION})`)
  if (version === 1) {
    const o = object(value, path, ['version', 'account'])
    return migrateV3(migrateV2(migrateV1({ version: 1, account: parseAccount(o.account, `${path}.account`) })))
  }
  if (version === 2) {
    const o = object(value, path, ['version', 'account', 'run'])
    return migrateV3(migrateV2({ version: 2, account: parseAccount(o.account, `${path}.account`), run: parseRunV3(o.run, `${path}.run`) }))
  }
  if (version === 3) {
    const o = object(value, path, ['version', 'account', 'run', 'gold', 'bag', 'leader', 'story'])
    return migrateV3({
      version: 3,
      account: parseAccount(o.account, `${path}.account`),
      run: parseRunV3(o.run, `${path}.run`),
      gold: int(o.gold, `${path}.gold`, 0, 99_999_999),
      bag: parseBag(o.bag, `${path}.bag`),
      leader: o.leader === null ? null : outfitId(o.leader, `${path}.leader`),
      story: parseStoryV3(o.story, `${path}.story`),
    })
  }
  if (version !== 4) throw new SaveParseError(`${path}.version`, `expected 1–${SAVE_VERSION}`)
  return parseV4(value, path)
}

/** The body of `PUT /api/save`. */
export function parseSavePut(value: unknown): SavePut {
  const o = object(value, 'body', ['baseRevision', 'save'])
  return { baseRevision: count(o.baseRevision, 'body.baseRevision'), save: parseSave(o.save, 'body.save'), sentVersion: versionOf(o.save) }
}

/** The envelope `GET /api/save` returns, as the client reads it. */
export function parseSaveEnvelope(value: unknown): SaveEnvelope {
  const o = object(value, 'envelope', ['revision', 'save'])
  return { revision: count(o.revision, 'envelope.revision'), save: o.save === null ? null : parseSave(o.save, 'envelope.save') }
}
