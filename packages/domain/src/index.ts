// uma-quest's rules: pure, no I/O. Q14 brings save v1.
export const GAME = 'uma-quest' as const

export {
  newSave, parseSave, parseSaveEnvelope, parseSavePut, resolveConflict, SAVE_VERSION, SaveParseError, touched, versionOf,
  type Account, type Save, type SaveEnvelope, type SavePut, type SaveV1,
} from './save/save'

export { batteryPerTenMinutes, MEASUREMENT_MAX_MS, MeasurementParseError, parseMeasurement, type Measurement } from './measure/measurement'

export {
  canStep, CELL_CHARS, DesignParseError, gridOf, MAX_LEVEL, parseRoomDesign, parseTownDesign, reachable, ROOM_MAX, ROOM_TAGS, SIDES, socketTile,
  SPOT_KINDS, TOWN_MAX, townGrid, WALL_LEVELS,
  type BuildingKind, type CellKind, type Grid, type MarkerKind, type RoomDesign, type RoomTag, type Side, type SpotKind, type Tile, type TownDesign,
} from './world/design'
export {
  KIT_REQUIRED, KIT_ROLES, KIT_SIZES, KIT_TILE, kitMissing, KitParseError, kitVariants, parseKitAtlas, pickVariant,
  type KitAtlas, type KitFrame, type KitLight, type KitRole,
} from './world/kit'

export { FOREST_ROOMS } from './dungeon/forest-rooms'
export { FLOOR_PLAN, floorProblems, generateDungeon, generateFloor, MAX_ATTEMPTS, SLOT, type Dungeon, type Floor, type FloorRoom } from './dungeon/generate'
export { fightSeed, mix, rng, type Rng } from './dungeon/rng'

export { actFor, skillChoices, SLICE_LEVELS, SLICE_PARTY, sliceParty } from './slice/party'
export { FOREST_BODIES, forestFight, forestFoes, type FightKind, type FoeBody } from './slice/foes'
