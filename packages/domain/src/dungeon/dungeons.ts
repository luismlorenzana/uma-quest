// The dungeons and their towns (Q20, Q24; the spec's SP1, SP7, SP8, SP38): each dungeon has one seed for good, so its five
// floors are the same for every party and every run, and the rooms seen are the dungeon's. Ids follow the spec's places: a
// zone's town is `<region>-<n>` and its dungeons `<region>-<n><letter>`. Band 1's ten (Q24): their levels, weapon kinds,
// biomes and names are read from the world's places (Q22), so there's one source; each seed is chosen once and tested sound.
import type { RoomDesign } from '../world/design'
import { placeById } from '../world/places'
import { COAST_ROOMS, MARSH_ROOMS, MEADOW_ROOMS, RUINS_ROOMS } from './band1-rooms'
import { FOREST_ROOMS } from './forest-rooms'

/** Band 1's biomes, each with its room designs (SP42). */
export type DungeonBiome = 'forest' | 'meadow' | 'ruins' | 'marsh' | 'coast'

export interface DungeonInfo {
  id: string
  /** The town a party returns to when its run ends. */
  town: string
  biome: DungeonBiome
  /** The dungeon's level (SP32: its floors stand a level below, at and above it). */
  level: number
  /** Its weapon kind (SP8): the materials its mini-boss and boss drop. */
  kind: string
  /** Its one seed (SP38). */
  seed: number
  name: string
}

/** The town every account starts in: the Warrior region's inner town (CM23). */
export const HOME_TOWN = 'warrior-1'

/** Each band-1 biome's room designs. */
export const BIOME_ROOMS: Readonly<Record<DungeonBiome, readonly RoomDesign[]>> = {
  forest: FOREST_ROOMS, meadow: MEADOW_ROOMS, ruins: RUINS_ROOMS, marsh: MARSH_ROOMS, coast: COAST_ROOMS,
}

/** A dungeon from its place (level, kind, biome, name) and its seed. */
function dungeon(id: string, seed: number): DungeonInfo {
  const p = placeById(id)
  if (!p || p.kind !== 'dungeon') throw new RangeError(`not a dungeon: ${id}`)
  return { id, town: p.town!, biome: p.biome as DungeonBiome, level: p.level!, kind: p.weapon!, seed, name: p.name! }
}

/** The Warrior region's forest: Lv 1, the slice's dungeon (SL4, CM25), on the seed Q20 fixed. */
export const FOREST_DUNGEON: DungeonInfo = dungeon('warrior-1a', 20_261_108)

/** Band 1's ten dungeons (Q24), Lv 1–10, each on its own seed. */
export const BAND_1_DUNGEONS: readonly DungeonInfo[] = [
  FOREST_DUNGEON,
  dungeon('spellblade-1a', 20_261_202),
  dungeon('mage-1a', 20_261_303),
  dungeon('summoner-1a', 20_261_404),
  dungeon('healer-1a', 20_261_505),
  dungeon('warrior-1b', 20_261_606),
  dungeon('spellblade-1b', 20_261_707),
  dungeon('mage-1b', 20_261_808),
  dungeon('summoner-1b', 20_261_909),
  dungeon('healer-1b', 20_262_010),
]

export const DUNGEONS: Readonly<Record<string, DungeonInfo>> = Object.fromEntries(BAND_1_DUNGEONS.map((d) => [d.id, d]))

/** A dungeon by id; an unknown one is a bug, never a save to repair. */
export function dungeonInfo(id: string): DungeonInfo {
  const d = DUNGEONS[id]
  if (!d) throw new RangeError(`unknown dungeon ${id}`)
  return d
}

/** A dungeon's room designs, by its biome. */
export const roomsOf = (d: Pick<DungeonInfo, 'biome'>): readonly RoomDesign[] => BIOME_ROOMS[d.biome]
