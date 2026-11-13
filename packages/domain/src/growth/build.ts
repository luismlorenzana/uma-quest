// A traveler as a fight takes her (Q19; the spec's part 2, SP26–SP30). Her six numbers are uma-rpg's formulas at tier 1
// (`projectRpgStats`) on her outfit's base and growth and her class's leans; her build adds, all from uma-rpg's Tier 1 as
// copied at 78235c6 (its `world/balance-party.ts`, `economy/planet.ts`, `economy/grades.ts`, `economy/bonus.ts`):
// - Extra Stats folded into level growth (SP27): the Planet's nodes (+1, +2, +4, +6, +8 to all six core stats) open at
//   Lv 1, 11, 21, 31 and 41, and each moon's (+2 … +10) at Lv 6, 16, 26, 36 and 46, the levels uma-rpg's jewels opened
//   them, with no jewels: Prowess split by her class (`PROWESS_SPLIT`), Vigor to HP and MP, Guard to DEF and M.DEF;
// - her weapons' might by grade (Tier 1's row) on each slotted kind (SP28);
// - one armor suit (SP29), a grade being uma-rpg's five pieces and its preset's three accessories at it: +15 HP, +4 DEF,
//   +4 M.DEF, +3 MP, 1.2% evasion, 5 × ⌈grade ÷ 2⌉ + 2 × grade offense to her class's channel (the pieces' and two
//   Pendants' or Charms'), and 2 × grade flat offense on her lead kind (the preset's Orb, `presetKind`'s rule);
// - her class's own Limit Break from Lv 5, its Bond growing with her level (uma-rpg's balance member inherited it from her
//   class's first Hero seat; uma-quest has no Heroes, so it's simply hers).
// No templates, accessories or Heroes. On the fight subpath: it reads the engine's trees.
import type { Stats } from '@luismlorenzana/uma-data'
import type { BattleAlly } from '../rpg/battle/types'
import { BATTLE_ENGINE_VERSION } from '../rpg/battle/caps'
import { rpgNode } from '../rpg/catalog'
import { heroLimitHall, heroLimitIds, heroSeatHome } from '../rpg/hero-id'
import { isRpgTome, rpgTwinKind, rpgWeaponKind, type RpgDamageKind, type RpgTier1Class, type RpgWeapon } from '../rpg/kinds'
import {
  projectRpgStats, RPG_CLASS_ARMOR, rpgActiveSlots, rpgHand, rpgLearnedSkills, rpgPresetWeapons, type RpgNodeRef, type RpgProfile,
} from '../rpg/rules'
import { LEVEL_MAX } from './exp'
import { onCurveRank, RANK_OPEN } from './jp'
import type { Traveler } from '../save/save'

/** An outfit's base stats at her starting stars and her growth rates (0.1 = +10%), from master data's `outfits` set. */
export interface OutfitStats { baseStats: Stats; growthRates: Stats }
/** The balance member's outfit (SP30): 110 in each stat, +10% growth on Speed, Stamina and Power (uma-rpg's average Uma). */
export const AVERAGE_OUTFIT: OutfitStats = {
  baseStats: { speed: 110, stamina: 110, power: 110, guts: 110, wit: 110 },
  growthRates: { speed: 0.1, stamina: 0.1, power: 0.1, guts: 0, wit: 0 },
}

/** A weapon's might by grade, G0–G10 (uma-rpg's Tier 1 row). */
export const MIGHT_BY_GRADE = [0, 1, 4, 8, 12, 19, 26, 35, 45, 57, 68] as const
export const GRADE_MAX = 10
/** The grade a band's play gives (SP51): 2b − 1 in the first half of band b, 2b in the second, as uma-rpg's level-worn
 * grades (5g − 4). */
export const onCurveGrade = (level: number): number => Math.min(GRADE_MAX, Math.floor((level + 4) / 5))

/** The Planet's and moons' Tier 1 points by node, and the levels they open at (uma-rpg EP2–EP5). */
const PLANET = [1, 2, 4, 6, 8] as const
const MOON = [2, 4, 6, 8, 10] as const
const planetAt = (level: number): number => PLANET.reduce((s, p, i) => s + (level >= 10 * (i + 1) - 9 ? p : 0), 0)
const moonAt = (level: number): number => MOON.reduce((s, p, i) => s + (level >= 10 * (i + 1) - 4 ? p : 0), 0)
/** Prowess's share to ATK by class (uma-rpg EP23, Classes v3's CV18). */
export const PROWESS_SPLIT: Readonly<Record<RpgTier1Class, number>> = {
  brawler: 100, mage: 0, spellblade: 70, summoner: 30, paladin: 80, cleric: 20, armsummoner: 70, tomeblade: 30,
}
/** HP a point is worth, and evasion (per mille) a Speed point (uma-rpg's pacing). */
const POINT_HP = 5
const POINT_EVASION_PERMILLE = 6

interface Points { hp: number; mp: number; atk: number; matk: number; def: number; mdef: number; speed: number }
const none = (): Points => ({ hp: 0, mp: 0, atk: 0, matk: 0, def: 0, mdef: 0, speed: 0 })

/** Extra Stats folded into level growth at a level (SP27), for a class. */
export function foldedPoints(level: number, classId: RpgTier1Class): Points {
  const planet = planetAt(level), moon = moonAt(level)
  const share = PROWESS_SPLIT[classId], larger = Math.max(share, 100 - share)
  const lead = Math.floor((2 * moon * larger + 100) / 200)
  const prowess = share >= 50 ? { atk: lead, matk: moon - lead } : { atk: moon - lead, matk: lead }
  return { hp: planet + moon, mp: planet + moon, atk: planet + prowess.atk, matk: planet + prowess.matk, def: planet + moon, mdef: planet + moon, speed: 0 }
}

/** One armor suit at a grade (SP29): uma-rpg's five pieces and two stat accessories at that grade, their offense to her
 * class's channel. */
export function armorPoints(grade: number, classId: RpgTier1Class): Points {
  const g = Math.max(0, Math.min(GRADE_MAX, Math.round(grade)))
  const offense = 5 * Math.ceil(g / 2) + 2 * g
  const physical = RPG_CLASS_ARMOR[classId] === 'physical'
  return { hp: (15 * g) / POINT_HP, mp: 3 * g, atk: physical ? offense : 0, matk: physical ? 0 : offense, def: 4 * g, mdef: 4 * g, speed: 2 * g }
}

/** The kind her suit's Orb sits on (uma-rpg's `presetKind`): her first weapon's, or for a pair her lead half's kind that
 * twins her lone weapon, else her lead half's first. */
export function leadKind(classId: RpgTier1Class, weapons: readonly RpgWeapon[]): RpgDamageKind {
  const hand = rpgHand({ classId })
  const first = rpgWeaponKind(weapons[0]!)
  if (!hand.pair) return first
  const tomeLeads = hand.lead === 'tome'
  const lead = weapons.filter((w) => isRpgTome(w) === tomeLeads).map(rpgWeaponKind)
  const lone = weapons.find((w) => isRpgTome(w) !== tomeLeads)
  const twin = lone ? rpgTwinKind(rpgWeaponKind(lone)) : undefined
  return twin && lead.includes(twin) ? twin : lead[0] ?? first
}

/** What she brings: her class and rank, her three slotted weapons (her class's presets unless given), each weapon's grade,
 * her armor's grade, and what she carries in (DN12). */
export interface TravelerBuild {
  id: string
  level: number
  classId: RpgTier1Class
  classRank: number
  weapons?: readonly RpgWeapon[]
  /** Grade by weapon (G0 when absent). */
  grades: Readonly<Partial<Record<RpgWeapon, number>>>
  armor: number
  /** Her equipped skills in this class (Q28), by node id: exactly her loadout when given; empty or absent is Auto. */
  equipped?: readonly string[]
  hp?: number
  mp?: number
}

/** Her class's own Limit Break from Lv 5 (the seat whose home is her class), its Bond growing with her level. */
function classLimit(classId: RpgTier1Class, level: number): BattleAlly['inherits'] {
  if (level < 5) return undefined
  const seat = heroLimitIds(BATTLE_ENGINE_VERSION).find((id) => heroSeatHome(id, BATTLE_ENGINE_VERSION) === classId)
  if (!seat) return undefined
  return [{ limit: seat, bond: Math.min(10, Math.floor(level / 2.3)), from: `hero-${heroLimitHall(seat)}` }]
}

/** A traveler as the engine takes her (SP26): her outfit's stats at her level and class, her build, her loadout (the
 * deepest skills her rank opens, one weapon at a time, up to her slots), and her carried HP and MP. */
export function travelerAlly(outfit: OutfitStats, build: TravelerBuild): BattleAlly {
  const level = Math.max(1, Math.min(LEVEL_MAX, Math.round(build.level)))
  const weapons = build.weapons ? [...build.weapons] : rpgPresetWeapons(build.classId)
  const profile: RpgProfile = { outfitId: build.id, baseStats: outfit.baseStats, growthRates: outfit.growthRates, classId: build.classId, weapons,
    tier: 1, level, exp: 0, tree: [], legacy: [], classRank: build.classRank }
  const base = projectRpgStats(profile)
  const p = none()
  for (const add of [foldedPoints(level, build.classId), armorPoints(build.armor, build.classId)]) for (const k of Object.keys(p) as (keyof Points)[]) p[k] += add[k]
  const up = (value: number, points: number, per = 1) => Math.round(value + points * per)
  const stats = { ...base, hp: up(base.hp, p.hp, POINT_HP), mp: up(base.mp, p.mp), atk: up(base.atk, p.atk), matk: up(base.matk, p.matk),
    pdef: up(base.pdef, p.def), mdef: up(base.mdef, p.mdef) }
  const evasion = Math.round(POINT_EVASION_PERMILLE * p.speed)
  const might: Partial<Record<RpgDamageKind, number>> = {}
  for (const w of weapons) { const m = MIGHT_BY_GRADE[Math.max(0, Math.min(GRADE_MAX, build.grades[w] ?? 0))]!; if (m > 0) might[rpgWeaponKind(w)] = m }
  const known = rpgLearnedSkills(profile).sort((a, b) => rpgNode(b.id)!.depth - rpgNode(a.id)!.depth)
  const slots = rpgActiveSlots(level)
  const loadout: RpgNodeRef[] = []
  // Her own pick (Q28): the skills she still holds, each once, up to her slots; a skill she no longer holds is dropped.
  if (build.equipped?.length) for (const id of build.equipped) { const r = known.find((k) => k.id === id); if (r && !loadout.includes(r) && loadout.length < slots) loadout.push(r) }
  for (let pass = 0; pass < 5 && loadout.length < slots && !build.equipped?.length; pass++) {
    for (const w of weapons) {
      const next = known.find((r) => rpgNode(r.id)!.weapon === w && !loadout.some((x) => x.id === r.id))
      if (next && loadout.length < slots) loadout.push(next)
    }
  }
  const inherits = classLimit(build.classId, level)
  const armor = Math.max(0, Math.min(GRADE_MAX, Math.round(build.armor)))
  const flat = armor > 0 ? { [leadKind(build.classId, weapons)]: 2 * armor } : undefined
  const ally: BattleAlly = { id: build.id, classId: build.classId, weapons, tier: 1, level, stats, tree: [], legacy: [], loadout, mp: stats.mp,
    classRank: build.classRank, ...(Object.keys(might).length ? { might } : {}), ...(evasion > 0 ? { evasion } : {}), ...(inherits ? { inherits } : {}),
    ...(flat ? { flat } : {}) }
  const hp = build.hp === undefined ? undefined : Math.min(Math.max(0, Math.round(build.hp)), stats.hp)
  const mp = build.mp === undefined ? undefined : Math.min(Math.max(0, Math.round(build.mp)), stats.mp)
  return { ...ally, ...(mp !== undefined ? { mp } : {}), ...(hp !== undefined && hp < stats.hp ? { hp } : {}) }
}

/** The balance member at a level (SP30): the average outfit, all JP into her class, weapons and armor at the band's grades. */
export function onCurveAlly(classId: RpgTier1Class, level: number, id: string, carry?: { hp: number; mp: number }): BattleAlly {
  const grade = onCurveGrade(level)
  const weapons = rpgPresetWeapons(classId)
  return travelerAlly(AVERAGE_OUTFIT, { id, level, classId, classRank: onCurveRank(level), weapons,
    grades: Object.fromEntries(weapons.map((w) => [w, grade])), armor: grade, ...(carry ?? {}) })
}

/** Her build from her save entry (Q20, Q28): her level, her class's rank and equipped skills, her weapons' grades and her
 * armor, on her class's preset weapons. */
export function travelerBuild(outfitId: number, t: Traveler, carry?: { hp: number; mp: number }): TravelerBuild {
  const held = t.classes[t.classId]
  return { id: String(outfitId), level: t.level, classId: t.classId, classRank: held?.rank ?? RANK_OPEN, grades: t.weapons, armor: t.armor,
    ...(held?.equipped.length ? { equipped: held.equipped } : {}), ...(carry ?? {}) }
}

/** Builds a party member for a fight or the field: her traveler on her own outfit, carrying HP and MP when given. */
export type PartyBuilder = (outfitId: number, carry?: { hp: number; mp: number }) => BattleAlly

/** The party's builder from the save's travelers and each outfit's stats from master data (SP26); an outfit whose stats
 * haven't loaded stands on the average outfit. A member without an entry is a bug: save v4 refuses one. */
export function partyBuilder(travelers: Readonly<Record<string, Traveler>>, outfits: (outfitId: number) => OutfitStats | undefined): PartyBuilder {
  return (outfitId, carry) => {
    const t = travelers[String(outfitId)]
    if (!t) throw new RangeError(`no traveler ${outfitId}`)
    return travelerAlly(outfits(outfitId) ?? AVERAGE_OUTFIT, travelerBuild(outfitId, t, carry))
  }
}
