// The fight engine, for Q9's lazy fight chunk (never the main bundle): uma-rpg's engine copied at 35b4477, engine v21
// (Q8, D13), with uma-quest's first rules: HP carried between fights and a downed Uma staying down (DN12), heals and revives
// cast outside a fight (DN13). The manual's fights.md lists every event the screen draws.
export * from './rpg/battle'
export * from './rpg/battle/field'
export { BATTLE_ENGINE_VERSION } from './rpg/battle/caps'
export { rpgFoe, RPG_FOE_ROLES, type RpgFoeRole } from './rpg/campaign/enemies'
export { actFor, skillChoices, SLICE_PARTY, sliceParty } from './slice/party'
export {
  armorPoints, AVERAGE_OUTFIT, foldedPoints, GRADE_MAX, leadKind, MIGHT_BY_GRADE, onCurveAlly, onCurveGrade, partyBuilder, PROWESS_SPLIT, travelerAlly,
  travelerBuild, type OutfitStats, type PartyBuilder, type TravelerBuild,
} from './growth/build'
export { earnFight, JP_POOL_MAX, type FightGain } from './growth/earn'
export {
  changeClass, classSkills, equipSkills, heldSkills, openWayClass, raiseClassRank, SHEET_ERROR_WORDS, skillSlots, slotOpened,
  type SheetChange, type SheetError, type SkillLine,
} from './growth/sheet'
export { FOREST_BODIES, forestFight, forestFoes, type FightKind, type FoeBody } from './slice/foes'
export {
  afterFight, beatFoe, castOnRun, changeFloor, chestId, chestReward, DANGER_TILES, DASH_DANGER, fillDanger, floorLevel, foeId, fullParty, isBeaten,
  LOW_HP, newRun, nextFightSeed, openChest, partyLow, roomId, RUN_FLOORS, runAllies, runCarry, runCleared, runFieldSkills, runFound, runStatus,
  seeRoom, SPRING_RECHARGE_MS, springLeftMs, touchWaystone, drinkSpring, wiped,
  type ChestReward, type Encounters, type FightOutcome, type SpringError,
} from './slice/run'
export type { RpgNodeRef } from './rpg/rules'
export { rpgPresetWeapons } from './rpg/rules'
export { BAG_MAX, buyItem, ITEMS, restAtInn, applyItem, type ItemDef, type ItemError } from './slice/items'
export { sweepFight, sweeps } from './slice/sweep'
