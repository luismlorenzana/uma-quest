// uma-quest's rules: pure, no I/O. Q14 brought save v1, Q11 save v2 (the dungeon run), Q12 save v3 (the story, gold, items),
// Q20 save v4 (travelers, parties, the dungeons' shared state).
export const GAME = 'uma-quest' as const

export {
  chestBit, CHESTS_PER_FLOOR, CLASS_IDS, freshSave, HOME_TOWN, ITEM_IDS, migrateV1, migrateV2, migrateV3, newSave, newTraveler, parseSave, parseSaveEnvelope, parseSavePut, PARTIES_MAX,
  PARTY_SIZE, RENAMED_PLACES, resolveConflict, SAVE_VERSION, SaveParseError, touched, travelerOf, versionOf,
  type Account, type Bag, type ClassId, type DungeonState, type HeldClass, type ItemId, type Party, type Run, type RunUma, type RunV3, type Save,
  type SaveEnvelope, type SavePut, type SaveV1, type SaveV2, type SaveV3, type SaveV4, type Story, type StoryV3, type Traveler,
} from './save/save'
export {
  activeParty, fieldOrderOf, freshRun, joinRun, partyOf, partyRun, SPRING_RECHARGE_MS, withLeader, withPartyAt, withPartyRun, type PartyRun,
} from './save/party'
export { BAND_1_DUNGEONS, BIOME_ROOMS, dungeonInfo, DUNGEONS, FOREST_DUNGEON, roomsOf, type DungeonBiome, type DungeonInfo } from './dungeon/dungeons'
export { BATCH_1 } from './roster/batch1'
export { buildRoster, callingRowV3, KNOWN_ROSTER, KNOWN_WAYS, WAVE_2, wayOf, type Roster, type RosterEntry, type StrategyGrades } from './roster/roster'
export {
  addToParty, classOf, disbandParty, FILL_ORDER, freePartyId, HEALER_CLASSES, isHealerClass, joinBlock, lodgeOf, newParty, PARTY_ERROR_WORDS, partyWarning,
  partyWith, removeFromParty, type PartyChange, type PartyError,
} from './roster/parties'
export { noHealer, PICK_WORDS, pickBlock, START_PLACE, startParty, startsHealing, suggest, SUGGEST_ORDER, swapIn, type PickBlock, type StartError } from './roster/start'
export { candidates, canRecruit, recruit, RECRUIT_WORDS, rosterFromSave, umaGroups, waitingAt, waitsAt, type RecruitError } from './roster/recruit'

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
export {
  BANDS, BUILT_PLACES, canTravelTo, dungeonLevel, isBuilt, isTravellable, placeById, placeName, reachedWithHub, REGION_KINDS, REGIONS, WORLD_LINKS,
  WORLD_PLACES, ZONE_BIOMES, zonePlaces, type Biome, type Place, type PlaceKind, type Region,
} from './world/places'

export { FOREST_ROOMS } from './dungeon/forest-rooms'
export { COAST_ROOMS, MARSH_ROOMS, MEADOW_ROOMS, RUINS_ROOMS } from './dungeon/band1-rooms'
export { FLOOR_PLAN, floorProblems, generateDungeon, generateFloor, MAX_ATTEMPTS, SLOT, type Dungeon, type Floor, type FloorRoom } from './dungeon/generate'
export { fightSeed, mix, rng, type Rng } from './dungeon/rng'
export { exploreGoal, pathTo, roomAt, stepsFrom, type ExploreGoal } from './dungeon/explore'

export {
  expFromOne, expToNext, EXP_DIVISOR, FIGHT_EXP, fightExp, GAP_MAX, GAP_MIN, gainExp, LEVEL_MAX, levelGap, partyAverage, type GrowthFight,
} from './growth/exp'
export { fightJp, JP_PER_EXP, jpToRank, onCurveRank, OPEN_CLASS_JP, RANK_MAX, RANK_OPEN, raiseRank, rankCost, type RankError } from './growth/jp'
export { CLASS_NAME, depthsOpen, isWay, openClass, WAY_NAME, WAY_START, WAY_TIER0, wayClasses, WAYS, type OpenError, type Way } from './growth/ways'
export { actFor, skillChoices, SLICE_PARTY, sliceParty } from './slice/party'
export { FOREST_BODIES, forestFight, forestFoes, type FightKind, type FoeBody } from './slice/foes'

export {
  BUBBLES, chapterState, dueScene, EMOTE_BUBBLE, EMOTES, LINE_MAX, looseSteps, parseChapter, SCENE_FACINGS, ScriptParseError, splitText, withFlag,
  type Bubble, type CastMember, type Chapter, type Emote, type Scene, type SceneFacing, type Step, type Trigger,
} from './story/script'
export {
  classFrom, parseCast, parseOpening, parseStoryIndex, parseWorldNames, PLACEHOLDER_CAST, PLACEHOLDER_OPENING, sameUma, startClassOf, STORY_FILE,
  StoryPackError, type CastEntry, type Opening, type PackFile, type StoryIndex, type WorldNames,
} from './story/pack'
export { STAND_IN_CHAPTER } from './story/stand-in'
export { WARRIOR_TOWN, WARRIOR_TOWNSFOLK } from './town/warrior-town'
export { HEALER_TOWN, HUB, MAGE_TOWN, SPELLBLADE_TOWN, SUMMONER_TOWN, TOWNS, type TownEntry, type TownExtra, type TownFolk } from './town/towns'
export {
  addMaterials, BAND_KINDS, bandOf, bossDrop, chestFind, chestGold, clearDungeon, dropWords, fightGold, firstClearGold, goldUnit, MATERIAL_MAX, materialId,
  type ChestFind, type Clear, type Drop,
} from './economy/pay'
export {
  armorOnSale, armorPrice, bandGearCost, EXCHANGE_RATE, exchangeMaterials, GEAR_GRADE_MAX, materialLines, raiseArmor, raiseWeapon, SMITH_ERROR_WORDS,
  weaponPrice, type MaterialLine, type SmithChange, type SmithError,
} from './economy/smith'
