// uma-quest's save (NG8, Q14): local first in Dexie, synced through `quest-api`. Nothing carries over from uma-rpg (P4).
// The shape, its parse and the conflict rule are copied from uma-rpg's `packages/domain/src/save/save.ts` at 30a322a
// (its D32, D45, D260), cut to one account. Every change to the shape is a new version with its migration and tests
// (N7, SL11): `parseSave` takes any version this game ever wrote and returns the current one, and never moves
// `account.updatedAt`.

/** The save's version now. */
export const SAVE_VERSION = 2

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

/** An open dungeon run (DN18, Q11): what it found and where it may restart, **never where the party stands**. A reopened
 * run starts at its last waystone. Ids inside a run are short strings: a floor's piece is `<floor>.<n>` (a chest), a room
 * `<floor>.<room>`, a beaten foe `<floor>.miniboss` or `<floor>.boss`, a Spring its floor. */
export interface Run {
  dungeonId: string
  /** The dungeon's seed: the same seed always makes the same five floors (DN6). */
  seed: number
  /** The floor the party was last on (1–5). */
  floor: number
  /** The floor whose waystone was touched last: the run's checkpoint (DN16). Each floor has one. */
  waystone: number
  party: RunUma[]
  /** Chests opened (DN22). */
  chests: string[]
  roomsSeen: string[]
  /** Fights fought: the next fight's seed is `fightSeed(seed, floor, fightCount)` (DN7). */
  fightCount: number
  /** The mini-boss and boss beaten, gone for the run (DN9). */
  beaten: string[]
  /** When each Spring was last used, by its floor: it recharges 2 h later, for this party (DN15). */
  springs: Record<string, string>
}

export interface SaveV2 {
  version: 2
  account: Account
  /** The open dungeon run, or none (DN17: one run a party; the slice has one party). */
  run: Run | null
}

/** The save as the app and the API use it: always the current version. */
export type Save = SaveV2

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

/** A new account's save. */
export function newSave(uid: string, now: string): Save {
  return { version: SAVE_VERSION, account: { uid, createdAt: now, updatedAt: now }, run: null }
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

/** A list of short ids, at most `max`, none twice. */
function ids(value: unknown, path: string, max: number): string[] {
  if (!Array.isArray(value)) throw new SaveParseError(path, 'expected a list')
  if (value.length > max) throw new SaveParseError(path, `expected at most ${max}`)
  const out = value.map((v, i) => shortId(v, `${path}[${i}]`))
  if (new Set(out).size !== out.length) throw new SaveParseError(path, 'expected no repeats')
  return out
}

function shortId(value: unknown, path: string): string {
  if (typeof value !== 'string' || !/^[a-z0-9.-]{1,32}$/.test(value)) throw new SaveParseError(path, 'expected a short id')
  return value
}

function id(value: unknown, path: string): string {
  if (typeof value !== 'string' || value.length === 0 || value.length > 128) throw new SaveParseError(path, 'expected a non-empty string')
  return value
}

function parseAccount(value: unknown, path: string): Account {
  const o = object(value, path, ['uid', 'createdAt', 'updatedAt'])
  return { uid: id(o.uid, `${path}.uid`), createdAt: timestamp(o.createdAt, `${path}.createdAt`), updatedAt: timestamp(o.updatedAt, `${path}.updatedAt`) }
}

/** Floors a dungeon has (FLOOR_PLAN). */
const FLOORS = 5

function parseRunUma(value: unknown, path: string): RunUma {
  const o = object(value, path, ['outfitId', 'hp', 'mp', 'down'])
  const hp = count(o.hp, `${path}.hp`), down = bool(o.down, `${path}.down`)
  if (down !== (hp === 0)) throw new SaveParseError(`${path}.down`, 'expected down exactly when HP is 0')
  return { outfitId: int(o.outfitId, `${path}.outfitId`, 1, 99_999_999), hp, mp: count(o.mp, `${path}.mp`), down }
}

function parseRun(value: unknown, path: string): Run | null {
  if (value === null) return null
  const o = object(value, path, ['dungeonId', 'seed', 'floor', 'waystone', 'party', 'chests', 'roomsSeen', 'fightCount', 'beaten', 'springs'])
  if (!Array.isArray(o.party) || o.party.length < 1 || o.party.length > 5) throw new SaveParseError(`${path}.party`, 'expected one to five Umas')
  const party = o.party.map((u, i) => parseRunUma(u, `${path}.party[${i}]`))
  if (new Set(party.map((u) => u.outfitId)).size !== party.length) throw new SaveParseError(`${path}.party`, 'expected each Uma once')
  const springs = object(o.springs, `${path}.springs`, Array.from({ length: FLOORS }, (_, i) => String(i + 1)))
  return {
    dungeonId: id(o.dungeonId, `${path}.dungeonId`),
    seed: int(o.seed, `${path}.seed`, 0, 0xffff_ffff),
    floor: int(o.floor, `${path}.floor`, 1, FLOORS),
    waystone: int(o.waystone, `${path}.waystone`, 1, FLOORS),
    party,
    chests: ids(o.chests, `${path}.chests`, 64),
    roomsSeen: ids(o.roomsSeen, `${path}.roomsSeen`, 64),
    fightCount: int(o.fightCount, `${path}.fightCount`, 0, 1_000_000),
    beaten: ids(o.beaten, `${path}.beaten`, 16),
    springs: Object.fromEntries(Object.entries(springs).map(([k, v]) => [k, timestamp(v, `${path}.springs.${k}`)])),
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
    return migrateV1({ version: 1, account: parseAccount(o.account, `${path}.account`) })
  }
  if (version !== 2) throw new SaveParseError(`${path}.version`, `expected 1–${SAVE_VERSION}`)
  const o = object(value, path, ['version', 'account', 'run'])
  return { version: 2, account: parseAccount(o.account, `${path}.account`), run: parseRun(o.run, `${path}.run`) }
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
