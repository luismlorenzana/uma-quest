// The traveler sheet's rules (Q28; the spec's SP20–SP24, SP72): growth spent. JP buys Class Rank in a class she holds
// (120 + 16 × rank, to 50) or opens another class of her Way at Rank 10 (3,600), anywhere outside a fight; she equips up to
// her slots of the skills her rank opens in a class (an empty list is Auto, the build's pick); and she changes class only
// at an inn, never giving her party a second healer class (SP23). Pure, each returning the new save or why not. On the
// fight subpath: it reads the engine's trees. Branches, capstones and masteries are Phase 6's (SP25).
import { BATTLE_ENGINE_VERSION } from '../rpg/battle/caps'
import { battleSkillFor } from '../rpg/battle/skills'
import { rpgNode } from '../rpg/catalog'
import type { RpgTier1Class } from '../rpg/kinds'
import { RPG_ACTIVE_SLOT_GATES, rpgActiveSlots, rpgHeldSkills, rpgPresetWeapons, type RpgNodeRef } from '../rpg/rules'
import { isHealerClass, partyWith } from '../roster/parties'
import { travelerOf, type ClassId, type Save, type Traveler } from '../save/save'
import { AVERAGE_OUTFIT, travelerAlly, type OutfitStats } from './build'
import { RANK_OPEN, raiseRank } from './jp'
import { openClass, type Way } from './ways'

export type SheetError = 'not-held' | 'jp' | 'max' | 'not-her-way' | 'held' | 'slots' | 'unknown-skill' | 'on-run' | 'second-healer' | 'same-class'
export type SheetChange = { save: Save } | { error: SheetError }

/** What a refusal says, for the sheet's one line. */
export const SHEET_ERROR_WORDS: Readonly<Record<SheetError, string>> = {
  'not-held': 'She doesn\'t hold that class',
  jp: 'Not enough JP',
  max: 'Class Rank 50 is the top',
  'not-her-way': 'That class isn\'t one of her Way\'s',
  held: 'She already holds that class',
  slots: 'More skills than her slots',
  'unknown-skill': 'Her rank doesn\'t open that skill',
  'on-run': 'Her party is in a dungeon; classes change at an inn',
  'second-healer': 'One healer class a party: her party already has one',
  'same-class': 'She already fights as that class',
}

/** The save with her entry made if she had none (SP63), and changed. */
function withTraveler(save: Save, outfitId: number, way: Way, change: (t: Traveler) => Traveler | SheetError): SheetChange {
  const t = travelerOf(save, outfitId, way)
  const next = change(t)
  return typeof next === 'string' ? { error: next } : { save: { ...save, travelers: { ...save.travelers, [String(outfitId)]: next } } }
}

/** One Class Rank in a class she holds (SP20). */
export function raiseClassRank(save: Save, outfitId: number, way: Way, classId: ClassId): SheetChange {
  return withTraveler(save, outfitId, way, (t) => {
    const held = t.classes[classId]
    if (!held) return 'not-held'
    const r = raiseRank({ jp: t.jp, rank: held.rank })
    if ('error' in r) return r.error
    return { ...t, jp: r.jp, classes: { ...t.classes, [classId]: { ...held, rank: r.rank } } }
  })
}

/** Another class of her Way opened at Rank 10 for 3,600 JP (SP22). */
export function openWayClass(save: Save, outfitId: number, way: Way, classId: ClassId): SheetChange {
  return withTraveler(save, outfitId, way, (t) => {
    const r = openClass({ way, jp: t.jp, classes: t.classes }, classId)
    if ('error' in r) return r.error
    return { ...t, jp: r.jp, classes: { ...t.classes, [classId]: { rank: RANK_OPEN, equipped: [] } } }
  })
}

/** The skills a class's rank opens on its three weapons' trees (depths 1–2 at Rank 10, 3 at 20, 4 at 30, 5 at 40),
 * shallowest first, weapons in slot order. */
export function heldSkills(classId: RpgTier1Class, rank: number): RpgNodeRef[] {
  return rpgHeldSkills({ classId, weapons: rpgPresetWeapons(classId), tier: 1, classRank: rank, tree: [], legacy: [] })
}

/** Her skill slots at a level: 3, one more at Lv 10, 20, 30 and 40. */
export const skillSlots = (level: number): number => rpgActiveSlots(level)
/** Whether climbing from one level to another opened a skill slot (the level-up toast). */
export const slotOpened = (from: number, to: number): boolean => RPG_ACTIVE_SLOT_GATES.some((g) => from < g && to >= g)

/** Her equipped skills in a class (SP72): each a skill her rank opens there, each once, up to her slots; [] is Auto. */
export function equipSkills(save: Save, outfitId: number, way: Way, classId: ClassId, ids: readonly string[]): SheetChange {
  return withTraveler(save, outfitId, way, (t) => {
    const held = t.classes[classId]
    if (!held) return 'not-held'
    const open = heldSkills(classId, held.rank).map((r) => r.id)
    if (ids.some((id) => !open.includes(id))) return 'unknown-skill'
    const unique = [...new Set(ids)]
    if (unique.length > skillSlots(t.level)) return 'slots'
    return { ...t, classes: { ...t.classes, [classId]: { ...held, equipped: unique } } }
  })
}

/**
 * She fights as another class she holds (SP23), at an inn: never while her party is on a run, and never a healer class
 * when another member of her party already fights as one. Each class keeps its own rank and equipped skills.
 */
export function changeClass(save: Save, outfitId: number, way: Way, classId: ClassId, classOfMember: (id: number) => ClassId | null): SheetChange {
  const party = partyWith(save, outfitId)
  if (party?.run) return { error: 'on-run' }
  if (isHealerClass(classId) && party?.members.some((m) => m !== outfitId && (() => { const c = classOfMember(m); return c !== null && isHealerClass(c) })())) {
    return { error: 'second-healer' }
  }
  return withTraveler(save, outfitId, way, (t) => {
    if (!t.classes[classId]) return 'not-held'
    if (t.classId === classId) return 'same-class'
    return { ...t, classId }
  })
}

/** A skill as the sheet lists it. */
export interface SkillLine { id: string; weapon: string; depth: number; label: string; mp: number; equipped: boolean }

/** A class's skills her rank opens, with their names and MP, and whether she has each equipped (or would, on Auto). */
export function classSkills(t: Traveler, outfitId: number, classId: ClassId, outfit: OutfitStats = AVERAGE_OUTFIT): { skills: SkillLine[]; auto: boolean; slots: number } {
  const held = t.classes[classId]
  const rank = held?.rank ?? RANK_OPEN
  const equipped = held?.equipped ?? []
  const ally = travelerAlly(outfit, { id: String(outfitId), level: t.level, classId, classRank: rank, grades: t.weapons, armor: t.armor, ...(equipped.length ? { equipped } : {}) })
  const refs = heldSkills(classId, rank)
  const all = { ...ally, loadout: refs }
  const on = new Set(ally.loadout.map((r) => r.id))
  const skills = refs.flatMap((ref) => {
    const node = rpgNode(ref.id)
    const s = battleSkillFor(all, ref, BATTLE_ENGINE_VERSION)
    return node && s ? [{ id: ref.id, weapon: node.weapon as string, depth: node.depth, label: s.label, mp: s.mp, equipped: on.has(ref.id) }] : []
  })
  return { skills, auto: equipped.length === 0, slots: skillSlots(t.level) }
}
