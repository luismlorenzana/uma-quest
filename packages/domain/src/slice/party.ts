// The slice's party in a fight (Q9, D19): batch 1's five (SL3) as the Tier 1 classes of their callings, at a level's stats
// from a frozen table, carrying HP and MP from the run (DN12). And the acts a player picks, made valid for the engine,
// pairs included (a Spell Blade's and a Summoner's act is one weapon half and one tome half).
import { rpgHand } from '../rpg/rules'
import { isRpgTome } from '../rpg/kinds'
import type { RpgNodeRef, RpgWeapon } from '../rpg/rules'
import type { BattleAction, BattleAlly, BattleHalf } from '../rpg/battle/types'
import { battleSkillFor } from '../rpg/battle/skills'
import { BATTLE_ENGINE_VERSION } from '../rpg/battle/caps'
import { rpgNode } from '../rpg/catalog'
import { SLICE_PARTY_TABLE } from './party-table'

/** Batch 1 in party order (SL3), the Warrior leading at the front. */
export const SLICE_PARTY = [
  { outfitId: 106801, calling: 'warrior', classId: 'brawler' },
  { outfitId: 106701, calling: 'healer', classId: 'cleric' },
  { outfitId: 112901, calling: 'mage', classId: 'mage' },
  { outfitId: 111501, calling: 'summoner', classId: 'summoner' },
  { outfitId: 113401, calling: 'spellblade', classId: 'spellblade' },
] as const
export const SLICE_LEVELS = { min: 1, max: 10 } as const

/** The five at a level (1–10), each named by her outfit id; `carry` gives each her run's HP and MP (DN12). */
export function sliceParty(level: number, carry: readonly { id: string; hp: number; mp: number }[] = []): BattleAlly[] {
  const lv = Math.min(SLICE_LEVELS.max, Math.max(SLICE_LEVELS.min, Math.round(level)))
  return SLICE_PARTY_TABLE[String(lv)]!.map((ally, i) => {
    const id = String(SLICE_PARTY[i]!.outfitId)
    const c = carry.find((x) => x.id === id)
    const base: BattleAlly = { ...(JSON.parse(JSON.stringify(ally)) as BattleAlly), id }
    if (!c) return base
    const hp = Math.min(Math.max(0, Math.round(c.hp)), base.stats.hp), mp = Math.min(Math.max(0, Math.round(c.mp)), base.stats.mp)
    return hp >= base.stats.hp ? { ...base, mp } : { ...base, hp, mp }
  })
}

const tomeOf = (half: BattleHalf): boolean => (half.skill ? isRpgTome(rpgNode(half.skill.id)?.weapon) : isRpgTome(half.weapon))

/** The other half of a pair: an Attack with one of her weapons on the other side (a tome if the first is arms). */
function otherHalf(ally: BattleAlly, first: BattleHalf): BattleHalf | undefined {
  const wantTome = !tomeOf(first)
  const weapon = ally.weapons.find((w) => isRpgTome(w) === wantTome)
  return weapon ? { weapon } : undefined
}

/** An Attack or a Skill as the engine takes it, with the pair a paired hand needs. */
export function actFor(ally: BattleAlly, targetId: string, pick: { weapon?: RpgWeapon; skill?: RpgNodeRef },
  version = BATTLE_ENGINE_VERSION): BattleAction {
  const paired = rpgHand(ally, version).pair
  if (pick.skill) {
    const pair = paired ? otherHalf(ally, { skill: pick.skill }) : undefined
    return { kind: 'skill', actorId: ally.id, targetId, skill: pick.skill, ...(pair ? { pair } : {}) }
  }
  const weapon = pick.weapon ?? (paired ? ally.weapons.find((w) => !isRpgTome(w)) ?? ally.weapons[0]! : ally.weapons[0]!)
  const pair = paired ? otherHalf(ally, { weapon }) : undefined
  return { kind: 'attack', actorId: ally.id, targetId, weapon, ...(pair ? { pair } : {}) }
}

/** Her skills a player can pick, with their MP (the loadout's, as the engine casts them). */
export function skillChoices(ally: BattleAlly, version = BATTLE_ENGINE_VERSION): { ref: RpgNodeRef; label: string; mp: number }[] {
  return ally.loadout.flatMap((ref) => {
    const s = battleSkillFor(ally, ref, version)
    return s ? [{ ref, label: s.label, mp: s.mp }] : []
  })
}
