// What a run pays (Q26; the spec's part 4, SP46–SP48, SP52, and part 3's SP35, SP39–SP41): gold by the foes' level, weapon
// materials from a dungeon's mini-boss, boss and half its chests, a party's first clear, and the claim and register a
// boss's first beating sets. Pure, small tables only, so it rides in the domain's main entry.
import { DUNGEONS, type DungeonInfo } from '../dungeon/dungeons'
import { mix, rng } from '../dungeon/rng'
import type { Save } from '../save/save'
import { REGION_KINDS, REGIONS } from '../world/places'

/** The gold unit at a foe level (SP47): g = 8 + 2 × the level. */
export const goldUnit = (foeLevel: number): number => 8 + 2 * foeLevel

/** A won fight's gold (SP47): a random fight g, the mini-boss 5g, the boss 10g. Fled and lost fights pay nothing. */
export function fightGold(kind: 'random' | 'miniboss' | 'boss', foeLevel: number): number {
  return goldUnit(foeLevel) * (kind === 'boss' ? 10 : kind === 'miniboss' ? 5 : 1)
}

/** A party's first clear of a dungeon (SP40): +10g at the boss's level, once. */
export const firstClearGold = (bossLevel: number): number => 10 * goldUnit(bossLevel)

/** A chest's gold (SP48): 2.5g at its floor's foe level, rounded. */
export const chestGold = (foeLevel: number): number => Math.round(2.5 * goldUnit(foeLevel))

/** A dungeon's band from its level: Lv 1–10 band 1, 11–20 band 2, … */
export const bandOf = (dungeonLevel: number): number => Math.max(1, Math.ceil(dungeonLevel / 10))

/** A material held: its id `<kind>.<grade>` and how many. */
export interface Drop { id: string; count: number }

/** The most of one material the save keeps. */
export const MATERIAL_MAX = 999

/** A material's id. */
export const materialId = (kind: string, grade: number): string => `${kind}.${grade}`

/** The ten weapon kinds, the band's materials (SP8), in the regions' order. */
export const BAND_KINDS: readonly string[] = REGIONS.flatMap((r) => REGION_KINDS[r])

/**
 * A mini-boss's or a boss's drop (SP52): 3 of its dungeon's kind, the mini-boss at the band's lower grade (2b − 1) and the
 * boss at its higher (2b); **doubled while the party hasn't cleared that dungeon yet**.
 */
export function bossDrop(kind: 'miniboss' | 'boss', dungeon: Pick<DungeonInfo, 'kind' | 'level'>, clearedBefore: boolean): Drop {
  const b = bandOf(dungeon.level)
  return { id: materialId(dungeon.kind, kind === 'miniboss' ? 2 * b - 1 : 2 * b), count: clearedBefore ? 3 : 6 }
}

/** What a chest holds (SP48, SP52): its gold, and in half the chests one material, picked by the run's seed and the chest. */
export interface ChestFind { gold: number; material: Drop | null }

/**
 * A chest's find: 2.5g at its floor's foe level (`foeLevel`), and in half of them (the same half every time, by the seed
 * and the chest's id) one material of a kind from the band's ten, grade 2b − 1 on floors 1–3 and 2b on floors 4–5.
 */
export function chestFind(seed: number, chestId: string, dungeonLevel: number, foeLevel: number): ChestFind {
  const [floor, n] = chestId.split('.').map(Number) as [number, number]
  const r = rng(mix(seed, floor, 2_000 + n))
  const has = r.next() < 0.5
  const b = bandOf(dungeonLevel)
  const kind = BAND_KINDS[r.int(BAND_KINDS.length)]!
  return { gold: chestGold(foeLevel), material: has ? { id: materialId(kind, floor <= 3 ? 2 * b - 1 : 2 * b), count: 1 } : null }
}

/** Materials with some added, each count capped at the save's bound. */
export function addMaterials(materials: Readonly<Record<string, number>>, drops: readonly Drop[]): Record<string, number> {
  const out = { ...materials }
  for (const d of drops) out[d.id] = Math.min(MATERIAL_MAX, (out[d.id] ?? 0) + d.count)
  return out
}

/** "3 greatsword G2", "1 fire tome G1". */
export function dropWords(d: Drop): string {
  const [kind, grade] = d.id.split('.') as [string, string]
  const word = kind.startsWith('tome-') ? `${kind.slice(5)} tome` : kind
  return `${d.count} ${word} G${grade}`
}

/** What beating a dungeon's boss changed (SP39, SP40). */
export interface Clear { save: Save; firstClear: boolean; claimed: boolean }

/**
 * A boss beaten on any run: the dungeon joins the party's `cleared` (its first clear reported once), it's claimed for the
 * party if nobody has, every member of the run's party joins its register once, and it joins each one's path once, in
 * order, standing or down: a clearing party clears together.
 */
export function clearDungeon(save: Save, partyId: string, dungeonId: string, members: readonly number[]): Clear {
  if (!DUNGEONS[dungeonId]) throw new RangeError(`unknown dungeon ${dungeonId}`)
  const party = save.parties.find((p) => p.id === partyId)
  if (!party) throw new RangeError(`no party ${partyId}`)
  const firstClear = !party.cleared.includes(dungeonId)
  const was = save.dungeons[dungeonId] ?? { register: [], roomsSeen: [] }
  const claimed = was.claimedBy === undefined
  const register = [...was.register, ...members.filter((m) => !was.register.includes(m))]
  const travelers = { ...save.travelers }
  for (const m of members) {
    const t = travelers[String(m)]
    if (t && !t.path.includes(dungeonId)) travelers[String(m)] = { ...t, path: [...t.path, dungeonId] }
  }
  return {
    firstClear, claimed,
    save: {
      ...save, travelers,
      parties: firstClear ? save.parties.map((p) => (p.id === partyId ? { ...p, cleared: [...p.cleared, dungeonId] } : p)) : save.parties,
      dungeons: { ...save.dungeons, [dungeonId]: { ...was, register, ...(claimed ? { claimedBy: partyId } : {}) } },
    },
  }
}
