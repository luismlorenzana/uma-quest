// A dungeon run's rules (Q11, R12; Q20): pure functions over a `PartyRun`, the party's run as the field plays it. Each Uma
// stands as her own traveler (the party's builder, Q19's build on her outfit); her HP and MP carry between fights (DN12)
// and heal outside them (DN13); Springs restore and recharge per party (DN15, SP34); a wipe returns the party to its last
// waystone (DN16); chests open once (DN22, SP38); the danger meter starts random fights (DN7, DN8). No clock and no I/O:
// the caller passes `now`.
import type { RunUma } from '../save/save'
import { freshRun, partyOf, SPRING_RECHARGE_MS, type PartyRun } from '../save/party'
import type { Save } from '../save/save'
import { castInField, fieldSkills, type FieldCastError, type FieldSkill, type FightCarry } from '../rpg/battle/field'
import type { BattleAlly } from '../rpg/battle/types'
import type { RpgNodeRef } from '../rpg/rules'
import { fightSeed } from '../dungeon/rng'
import { DUNGEONS } from '../dungeon/dungeons'
import { addMaterials, chestFind, type ChestFind, type Drop } from '../economy/pay'
import type { PartyBuilder } from '../growth/build'
import { LEVEL_MAX } from '../growth/exp'

/** A dungeon's floors. */
export const RUN_FLOORS = 5
export { SPRING_RECHARGE_MS }
/** Tiles walked to fill the danger meter on Normal (D22). */
export const DANGER_TILES = 28
/** Dashing fills the meter faster for the same distance (D22). */
export const DASH_DANGER = 1.5
/** Auto-explore stops when any Uma is under this share of her HP (DN26). */
export const LOW_HP = 0.25

export type Encounters = 'normal' | 'half'
export type FightOutcome = 'victory' | 'loss' | 'fled'

/** The level a floor's foes stand at in a dungeon at `dungeonLevel` (the spec's SP32): a level below on floors 1–2, at it
 * on 3–4, a level above on floor 5, never under 1; so the mini-boss (floor 3) is at the dungeon's level and the boss
 * (floor 5) a level above. The party stands at each traveler's own level (Q20). */
export function floorLevel(dungeonLevel: number, floor: number): number {
  const offset = floor <= 2 ? -1 : floor <= 4 ? 0 : 1
  return Math.min(LEVEL_MAX + 1, Math.max(1, dungeonLevel + offset))
}

const umaOf = (a: BattleAlly): RunUma => {
  const hp = a.hp ?? a.stats.hp
  return { outfitId: Number(a.id), hp, mp: a.mp ?? a.stats.mp, down: hp === 0 }
}

/** These Umas at full HP and MP. */
export function fullParty(build: PartyBuilder, outfitIds: readonly number[]): RunUma[] {
  return outfitIds.map((id) => umaOf(build(id)))
}

/** A new run of a dungeon for a party (SP36, SP38): floor 1, its members full in their order, the dungeon's seed, and the
 * chests, rooms and Springs the save holds. */
export function newRun(save: Pick<Save, 'dungeons' | 'parties'>, partyId: string, dungeonId: string, build: PartyBuilder): PartyRun {
  const party = partyOf(save, partyId)
  if (!party) throw new RangeError(`no party ${partyId}`)
  return freshRun(save, partyId, dungeonId, fullParty(build, party.members))
}

/** What the party carries into a fight. */
export function runCarry(run: Pick<PartyRun, 'party'>): FightCarry[] {
  return run.party.map((u) => ({ id: String(u.outfitId), hp: u.hp, mp: u.mp }))
}

/** The party as a fight or a field cast takes it: each Uma as her traveler, carrying what the run says. */
export function runAllies(run: Pick<PartyRun, 'party'>, build: PartyBuilder): BattleAlly[] {
  return run.party.map((u) => build(u.outfitId, { hp: u.hp, mp: u.mp }))
}

/** Each Uma's HP and MP out of her maximum. */
export function runStatus(run: Pick<PartyRun, 'party'>, build: PartyBuilder): { outfitId: number; hp: number; maxHp: number; mp: number; maxMp: number; down: boolean }[] {
  return runAllies(run, build).map((a) => {
    const u = umaOf(a)
    return { outfitId: u.outfitId, hp: u.hp, maxHp: a.stats.hp, mp: u.mp, maxMp: a.stats.mp, down: u.down }
  })
}

/** The next fight's seed: the same run always meets the same foes, even reopened (DN7). */
export function nextFightSeed(run: PartyRun): number {
  return fightSeed(run.seed, run.floor, run.fightCount)
}

/** The run after a wipe (DN16, SP35): back at its last waystone, the party full, keeping chests opened, rooms seen and
 * foes beaten (and what the travelers earned, which is theirs). */
export function wiped(run: PartyRun, build: PartyBuilder): PartyRun {
  return { ...run, floor: run.waystone, party: fullParty(build, run.party.map((u) => u.outfitId)) }
}

/** The run after a fight: what each Uma carries out of it (DN12), or a wipe on a loss. Each fight counts. */
export function afterFight(run: PartyRun, carry: readonly FightCarry[], outcome: FightOutcome, build: PartyBuilder): PartyRun {
  const counted = { ...run, fightCount: run.fightCount + 1 }
  if (outcome === 'loss') return wiped(counted, build)
  const party = run.party.map((u) => {
    const c = carry.find((x) => x.id === String(u.outfitId))
    if (!c) return u
    const hp = Math.max(0, Math.round(c.hp))
    return { outfitId: u.outfitId, hp, mp: Math.max(0, Math.round(c.mp)), down: hp === 0 }
  })
  return party.every((u) => u.down) ? wiped(counted, build) : { ...counted, party }
}

/** How long until a floor's Spring is ready again (0: ready). */
export function springLeftMs(run: Pick<PartyRun, 'springs'>, floor: number, now: number): number {
  const used = run.springs[String(floor)]
  return used === undefined ? 0 : Math.max(0, used + SPRING_RECHARGE_MS - now)
}

export type SpringError = 'recharging' | 'full'
/** Drinks from a floor's Spring (DN15, SP34): HP and MP full and the fallen revived, then it recharges for 2 h for this
 * party. A party already full spends nothing. */
export function drinkSpring(run: PartyRun, floor: number, now: number, build: PartyBuilder): { run: PartyRun } | { error: SpringError } {
  if (springLeftMs(run, floor, now) > 0) return { error: 'recharging' }
  const status = runStatus(run, build)
  if (status.every((u) => u.hp >= u.maxHp && u.mp >= u.maxMp)) return { error: 'full' }
  return { run: { ...run, party: fullParty(build, run.party.map((u) => u.outfitId)), springs: { ...run.springs, [String(floor)]: now } } }
}

/** Touching a floor's waystone makes it the run's checkpoint (DN16). */
export function touchWaystone(run: PartyRun, floor: number): PartyRun {
  return run.waystone === floor ? run : { ...run, waystone: floor }
}

/** A chest's id: its floor and its place among the floor's chests. */
export const chestId = (floor: number, n: number): string => `${floor}.${n}`
/** A room's id. */
export const roomId = (floor: number, room: number): string => `${floor}.${room}`
/** A visible foe's id. */
export const foeId = (floor: number, kind: 'miniboss' | 'boss'): string => `${floor}.${kind}`

/** What a chest holds (Q26, SP48, SP52): 2.5g at its floor's foe level, and in half the chests one material; the same for
 * the same run, a run migrated from v3 by the same rule on its own seed. No tonics: items come from the shop. */
export type ChestReward = ChestFind
export function chestReward(run: Pick<PartyRun, 'seed' | 'dungeonId'>, id: string): ChestReward {
  const floor = Number(id.split('.')[0])
  const level = DUNGEONS[run.dungeonId]?.level ?? 1
  return chestFind(run.seed, id, level, floorLevel(level, floor))
}

/** Opens a chest once a run (DN22); null when it's already open. */
export function openChest(run: PartyRun, id: string): { run: PartyRun; reward: ChestReward } | null {
  if (run.chests.includes(id)) return null
  return { run: { ...run, chests: [...run.chests, id] }, reward: chestReward(run, id) }
}

/** Everything the run's chests have given: their gold and their materials. */
export function runFound(run: PartyRun): { gold: number; materials: Drop[] } {
  let gold = 0, materials: Record<string, number> = {}
  for (const id of run.chests) {
    const r = chestReward(run, id)
    gold += r.gold
    if (r.material) materials = addMaterials(materials, [r.material])
  }
  return { gold, materials: Object.entries(materials).map(([id, count]) => ({ id, count })) }
}

/** Marks a room seen; the same run when it already was. */
export function seeRoom(run: PartyRun, floor: number, room: number): PartyRun {
  const id = roomId(floor, room)
  return run.roomsSeen.includes(id) ? run : { ...run, roomsSeen: [...run.roomsSeen, id] }
}

/** A visible foe beaten is gone for the run (DN9). */
export function beatFoe(run: PartyRun, floor: number, kind: 'miniboss' | 'boss'): PartyRun {
  const id = foeId(floor, kind)
  return run.beaten.includes(id) ? run : { ...run, beaten: [...run.beaten, id] }
}
export const isBeaten = (run: PartyRun, floor: number, kind: 'miniboss' | 'boss'): boolean => run.beaten.includes(foeId(floor, kind))

/** The run's boss is beaten: the forest is cleared. */
export const runCleared = (run: PartyRun): boolean => isBeaten(run, RUN_FLOORS, 'boss')

/** Down the stairs to the next floor, or up them to the one before; each Uma keeps what she carries. */
export function changeFloor(run: PartyRun, floor: number): PartyRun {
  const to = Math.min(RUN_FLOORS, Math.max(1, floor))
  return to === run.floor ? run : { ...run, floor: to }
}

/** Whether any Uma is under a quarter of her HP, or down: Auto-explore stops (DN26). */
export function partyLow(run: Pick<PartyRun, 'party'>, build: PartyBuilder): boolean {
  return runStatus(run, build).some((u) => u.hp < u.maxHp * LOW_HP)
}

/** The heals and revives each Uma can cast outside a fight (DN13), with whether she can pay for them now. */
export function runFieldSkills(run: Pick<PartyRun, 'party'>, build: PartyBuilder): { outfitId: number; skills: (FieldSkill & { affordable: boolean })[] }[] {
  return runAllies(run, build).flatMap((a) => {
    const skills = fieldSkills(a)
    const u = umaOf(a)
    return skills.length ? [{ outfitId: u.outfitId, skills: skills.map((s) => ({ ...s, affordable: !u.down && u.mp >= s.mp })) }] : []
  })
}

/** Casts a heal or revive outside a fight (DN13), through the engine's own code, and returns the run with each Uma's new HP
 * and MP and what changed. */
export function castOnRun(run: PartyRun, build: PartyBuilder, casterOutfitId: number, ref: RpgNodeRef):
  { run: PartyRun; healed: { outfitId: number; hp: number; revived: boolean }[] } | { error: FieldCastError } {
  const before = runStatus(run, build)
  const cast = castInField(runAllies(run, build), String(casterOutfitId), ref)
  if (cast.error) return { error: cast.error }
  const party = cast.allies.map(umaOf)
  const healed = party.flatMap((u, i) => (u.hp > before[i]!.hp ? [{ outfitId: u.outfitId, hp: u.hp - before[i]!.hp, revived: before[i]!.down }] : []))
  return { run: { ...run, party }, healed }
}

/** The danger meter (DN7, DN8): it fills with distance walked, faster dashing and at half the rate on Half; full starts a
 * fight and empties it. */
export function fillDanger(meter: number, tiles: number, dash: boolean, encounters: Encounters): { meter: number; fight: boolean } {
  const next = meter + (tiles * (dash ? DASH_DANGER : 1) * (encounters === 'half' ? 0.5 : 1)) / DANGER_TILES
  return next >= 1 ? { meter: 0, fight: true } : { meter: next, fight: false }
}
