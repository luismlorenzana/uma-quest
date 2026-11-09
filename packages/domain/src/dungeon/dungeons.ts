// The dungeons and their towns (Q20; the spec's SP1, SP38): each dungeon has one seed for good, so its five floors are the
// same for every party and every run, and the rooms seen are the dungeon's. Ids follow the spec's places: a zone's town is
// `<region>-<n>` and its dungeons `<region>-<n><letter>`. The slice has the Warrior region's first town and its forest; Q24
// adds the other nine dungeons and their seeds.

export interface DungeonInfo {
  id: string
  /** The town a party returns to when its run ends. */
  town: string
  biome: 'forest'
  /** The dungeon's level (SP32: its floors stand a level below, at and above it). */
  level: number
  /** Its one seed (SP38). */
  seed: number
  name: string
}

/** The town every account starts in: the Warrior region's inner town (CM23). */
export const HOME_TOWN = 'warrior-1'

/** The Warrior region's forest: Lv 1, the slice's dungeon (SL4, CM25). */
export const FOREST_DUNGEON: DungeonInfo = { id: 'warrior-1a', town: HOME_TOWN, biome: 'forest', level: 1, seed: 20_261_108, name: 'The forest' }

export const DUNGEONS: Readonly<Record<string, DungeonInfo>> = { [FOREST_DUNGEON.id]: FOREST_DUNGEON }

/** A dungeon by id; an unknown one is a bug, never a save to repair. */
export function dungeonInfo(id: string): DungeonInfo {
  const d = DUNGEONS[id]
  if (!d) throw new RangeError(`unknown dungeon ${id}`)
  return d
}
