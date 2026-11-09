// A dungeon run's rules (Q11, R12): pure functions over save v2's `run`. The party's HP and MP carry between fights (DN12)
// and heal outside them (DN13); Springs restore and recharge per party (DN15); a wipe returns the party to its last
// waystone (DN16); chests open once (DN22); the danger meter starts random fights (DN7, DN8). No clock and no I/O: the
// caller passes `now`.
import type { Run, RunUma } from '../save/save'
import { castInField, fieldSkills, type FieldCastError, type FieldSkill, type FightCarry } from '../rpg/battle/field'
import type { BattleAlly } from '../rpg/battle/types'
import type { RpgNodeRef } from '../rpg/rules'
import { fightSeed, mix, rng } from '../dungeon/rng'
import { sliceParty } from './party'
import { LEVEL_MAX } from '../growth/exp'

/** A dungeon's floors. */
export const RUN_FLOORS = 5
/** A Spring recharges 2 h after use, for the party that used it (DN15). */
export const SPRING_RECHARGE_MS = 2 * 60 * 60_000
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
 * (floor 5) a level above. The slice's party stands at the same level until save v4 (Q20) gives each traveler her own. */
export function floorLevel(dungeonLevel: number, floor: number): number {
  const offset = floor <= 2 ? -1 : floor <= 4 ? 0 : 1
  return Math.min(LEVEL_MAX + 1, Math.max(1, dungeonLevel + offset))
}

const umaOf = (a: BattleAlly): RunUma => {
  const hp = a.hp ?? a.stats.hp
  return { outfitId: Number(a.id), hp, mp: a.mp ?? a.stats.mp, down: hp === 0 }
}

/** The five at full HP and MP at a level. */
export function fullParty(level: number): RunUma[] {
  return sliceParty(level).map(umaOf)
}

/** A new run on floor 1, its waystone the checkpoint, the party full. */
export function newRun(input: { dungeonId: string; seed: number; level: number }): Run {
  return { dungeonId: input.dungeonId, seed: input.seed >>> 0, floor: 1, waystone: 1, party: fullParty(floorLevel(input.level, 1)),
    chests: [], roomsSeen: [], fightCount: 0, beaten: [], springs: {} }
}

/** What the party carries into a fight. */
export function runCarry(run: Run): FightCarry[] {
  return run.party.map((u) => ({ id: String(u.outfitId), hp: u.hp, mp: u.mp }))
}

/** The party as a fight or a field cast takes it, at a level. */
export function runAllies(run: Run, level: number): BattleAlly[] {
  return sliceParty(level, runCarry(run))
}

/** Each Uma's HP and MP out of her maximum at a level (a level down clamps what she carries). */
export function runStatus(run: Run, level: number): { outfitId: number; hp: number; maxHp: number; mp: number; maxMp: number; down: boolean }[] {
  return runAllies(run, level).map((a) => {
    const u = umaOf(a)
    return { outfitId: u.outfitId, hp: u.hp, maxHp: a.stats.hp, mp: u.mp, maxMp: a.stats.mp, down: u.down }
  })
}

/** The next fight's seed: the same run always meets the same foes, even reopened (DN7). */
export function nextFightSeed(run: Run): number {
  return fightSeed(run.seed, run.floor, run.fightCount)
}

/** The run after a wipe (DN16): back at its last waystone, the party full at that floor's level, keeping chests opened,
 * rooms seen and foes beaten. */
export function wiped(run: Run, dungeonLevel: number): Run {
  return { ...run, floor: run.waystone, party: fullParty(floorLevel(dungeonLevel, run.waystone)) }
}

/** The run after a fight: what each Uma carries out of it (DN12), or a wipe on a loss. Each fight counts. */
export function afterFight(run: Run, carry: readonly FightCarry[], outcome: FightOutcome, dungeonLevel: number): Run {
  const counted = { ...run, fightCount: run.fightCount + 1 }
  if (outcome === 'loss') return wiped(counted, dungeonLevel)
  const party = run.party.map((u) => {
    const c = carry.find((x) => x.id === String(u.outfitId))
    if (!c) return u
    const hp = Math.max(0, Math.round(c.hp))
    return { outfitId: u.outfitId, hp, mp: Math.max(0, Math.round(c.mp)), down: hp === 0 }
  })
  return party.every((u) => u.down) ? wiped(counted, dungeonLevel) : { ...counted, party }
}

/** How long until a floor's Spring is ready again (0: ready). */
export function springLeftMs(run: Run, floor: number, now: number): number {
  const used = run.springs[String(floor)]
  return used === undefined ? 0 : Math.max(0, Date.parse(used) + SPRING_RECHARGE_MS - now)
}

export type SpringError = 'recharging' | 'full'
/** Drinks from a floor's Spring (DN15): HP and MP full and the fallen revived, then it recharges for 2 h. A party already
 * full spends nothing. */
export function drinkSpring(run: Run, floor: number, now: string, level: number): { run: Run } | { error: SpringError } {
  if (springLeftMs(run, floor, Date.parse(now)) > 0) return { error: 'recharging' }
  const full = fullParty(level)
  const status = runStatus(run, level)
  if (status.every((u, i) => u.hp >= full[i]!.hp && u.mp >= full[i]!.mp)) return { error: 'full' }
  return { run: { ...run, party: full, springs: { ...run.springs, [String(floor)]: now } } }
}

/** Touching a floor's waystone makes it the run's checkpoint (DN16). */
export function touchWaystone(run: Run, floor: number): Run {
  return run.waystone === floor ? run : { ...run, waystone: floor }
}

/** A chest's id: its floor and its place among the floor's chests. */
export const chestId = (floor: number, n: number): string => `${floor}.${n}`
/** A room's id. */
export const roomId = (floor: number, room: number): string => `${floor}.${room}`
/** A visible foe's id. */
export const foeId = (floor: number, kind: 'miniboss' | 'boss'): string => `${floor}.${kind}`

/** What a chest holds: a stand-in reward until the design spec's economy (Q17), the same for the same run. */
export interface ChestReward { gold: number; tonics: number }
export function chestReward(run: Pick<Run, 'seed'>, id: string): ChestReward {
  const [floor, n] = id.split('.').map(Number) as [number, number]
  const r = rng(mix(run.seed, floor, 1_000 + n))
  return { gold: (20 + r.int(41)) * floor, tonics: r.next() < 0.4 ? 1 : 0 }
}

/** Opens a chest once a run (DN22); null when it's already open. */
export function openChest(run: Run, id: string): { run: Run; reward: ChestReward } | null {
  if (run.chests.includes(id)) return null
  return { run: { ...run, chests: [...run.chests, id] }, reward: chestReward(run, id) }
}

/** Everything the run's chests have given. */
export function runFound(run: Run): ChestReward {
  return run.chests.reduce((sum, id) => { const r = chestReward(run, id); return { gold: sum.gold + r.gold, tonics: sum.tonics + r.tonics } }, { gold: 0, tonics: 0 })
}

/** Marks a room seen; the same run when it already was. */
export function seeRoom(run: Run, floor: number, room: number): Run {
  const id = roomId(floor, room)
  return run.roomsSeen.includes(id) ? run : { ...run, roomsSeen: [...run.roomsSeen, id] }
}

/** A visible foe beaten is gone for the run (DN9). */
export function beatFoe(run: Run, floor: number, kind: 'miniboss' | 'boss'): Run {
  const id = foeId(floor, kind)
  return run.beaten.includes(id) ? run : { ...run, beaten: [...run.beaten, id] }
}
export const isBeaten = (run: Run, floor: number, kind: 'miniboss' | 'boss'): boolean => run.beaten.includes(foeId(floor, kind))

/** The run's boss is beaten: the forest is cleared. */
export const runCleared = (run: Run): boolean => isBeaten(run, RUN_FLOORS, 'boss')

/** Down the stairs to the next floor, or up them to the one before; each Uma keeps what she carries, clamped to the new
 * floor's level. */
export function changeFloor(run: Run, floor: number, dungeonLevel: number): Run {
  const to = Math.min(RUN_FLOORS, Math.max(1, floor))
  if (to === run.floor) return run
  const level = floorLevel(dungeonLevel, to)
  return { ...run, floor: to, party: runStatus(run, level).map((u) => ({ outfitId: u.outfitId, hp: u.hp, mp: u.mp, down: u.down })) }
}

/** Whether any Uma is under a quarter of her HP, or down: Auto-explore stops (DN26). */
export function partyLow(run: Run, level: number): boolean {
  return runStatus(run, level).some((u) => u.hp < u.maxHp * LOW_HP)
}

/** The heals and revives each Uma can cast outside a fight (DN13), with whether she can pay for them now. */
export function runFieldSkills(run: Run, level: number): { outfitId: number; skills: (FieldSkill & { affordable: boolean })[] }[] {
  return runAllies(run, level).flatMap((a) => {
    const skills = fieldSkills(a)
    const u = umaOf(a)
    return skills.length ? [{ outfitId: u.outfitId, skills: skills.map((s) => ({ ...s, affordable: !u.down && u.mp >= s.mp })) }] : []
  })
}

/** Casts a heal or revive outside a fight (DN13), through the engine's own code, and returns the run with each Uma's new HP
 * and MP and what changed. */
export function castOnRun(run: Run, level: number, casterOutfitId: number, ref: RpgNodeRef):
  { run: Run; healed: { outfitId: number; hp: number; revived: boolean }[] } | { error: FieldCastError } {
  const before = runStatus(run, level)
  const cast = castInField(runAllies(run, level), String(casterOutfitId), ref)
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
