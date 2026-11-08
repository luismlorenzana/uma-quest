// How a fight's cues play (Q9, fights.md's event table): the cues of one action grouped into acts, each an actor's sprite
// action whose hits land on its `impact` or `release` frames, with the reactions that follow them; and the numbers the
// screen shows as they land. Pure; the fight stage plays the groups.
import type { BattleCue, BattleInput, BattleState } from '@quest/domain/fight'

export type Land = 'impact' | 'release' | null
export type Group =
  /** An actor's act: her action, the cues it carries, and how many of them are her hits (the action repeats for extras). */
  | { kind: 'act'; actor: string; side: 'ally' | 'enemy'; action: string; land: Land; hits: number; cues: BattleCue[] }
  /** A cue shown on its own (an intent, a wave, a phase, the result). */
  | { kind: 'cue'; cue: BattleCue }

/** The sprite action a hit's kind plays (format.md §7.1, §9): blades swing, the lance thrusts, the bow shoots, tomes cast. */
export function weaponAction(kind: string | null | undefined): { action: string; land: Land } {
  if (kind === 'lance') return { action: 'thrust', land: 'impact' }
  if (kind === 'bow') return { action: 'shoot', land: 'release' }
  if (kind === 'greatsword' || kind === 'axe' || kind === 'katana' || !kind) return { action: 'swing', land: 'impact' }
  return { action: 'cast', land: 'release' }
}

/** A foe's move by its label: a physical move attacks, a magical one casts, a guard or a ward guards (Q16's actions). */
export function foeAction(input: Pick<BattleInput, 'enemies' | 'waves'>, foeId: string, label: string): { action: string; land: Land } {
  const foe = [...input.enemies, ...(input.waves ?? []).flat()].find((e) => e.id === foeId)
  const move = [...(foe?.moves ?? []), ...(foe?.phaseTwo?.moves ?? [])].find((m) => m.label === label)
  if (!move) return { action: 'attack', land: 'impact' }
  if (move.kind === 'guard' || move.kind === 'buff') return { action: 'guard', land: null }
  return move.channel === 'magical' ? { action: 'cast', land: 'release' } : { action: 'attack', land: 'impact' }
}

const STANDALONE = new Set<BattleCue['kind']>(['intent', 'wave', 'phase', 'skip', 'recover', 'result'])
const STARTS_ALLY_ACT = new Set<BattleCue['kind']>(['hit', 'heal', 'cover', 'summon', 'status', 'mp', 'guard'])

/** One action's cues as groups, in order: every cue in exactly one group. */
export function groupCues(cues: readonly BattleCue[], input: Pick<BattleInput, 'allies' | 'enemies' | 'waves'>): Group[] {
  const allies = new Set(input.allies.map((a) => a.id))
  const groups: Group[] = []
  let current: Extract<Group, { kind: 'act' }> | null = null
  const open = (actor: string, action: string, land: Land, cue: BattleCue) => {
    current = { kind: 'act', actor, side: allies.has(actor) ? 'ally' : 'enemy', action, land, hits: cue.kind === 'hit' ? 1 : 0, cues: [cue] }
    groups.push(current)
  }
  for (const cue of cues) {
    if (cue.kind === 'result' || STANDALONE.has(cue.kind)) { current = null; groups.push({ kind: 'cue', cue }); continue }
    if (cue.kind === 'limit') { open(cue.actorId, 'limit', 'release', cue); continue }
    if (cue.kind === 'move') { const a = foeAction(input, cue.actorId, cue.label); open(cue.actorId, a.action, a.land, cue); continue }
    if (cue.kind === 'guard' && allies.has(cue.actorId)) { open(cue.actorId, 'guard', null, cue); current = null; continue }
    const c = current as Extract<Group, { kind: 'act' }> | null
    if (c && cue.actorId === c.actor) {
      c.cues.push(cue)
      if (cue.kind === 'hit') c.hits++
      continue
    }
    if (STARTS_ALLY_ACT.has(cue.kind) && allies.has(cue.actorId)) {
      const a = cue.kind === 'hit' ? weaponAction(cue.element) : { action: 'cast', land: 'release' as Land }
      open(cue.actorId, a.action, a.land, cue)
      continue
    }
    current = null
    groups.push({ kind: 'cue', cue })
  }
  return groups
}

// --- What the screen shows --------------------------------------------------------------------------------------------

export interface Shown { hp: number; maxHp: number; mp: number; shield: number; broken: boolean; down: boolean; present: boolean }

/** The numbers as a state has them (every foe of every wave listed; those not yet on the field not `present`). */
export function shownFrom(state: Pick<BattleState, 'input' | 'units'>): Map<string, Shown> {
  const out = new Map<string, Shown>()
  const max = new Map<string, number>([...state.input.allies.map((a) => [a.id, a.stats.hp] as const),
    ...[...state.input.enemies, ...(state.input.waves ?? []).flat()].map((e) => [e.id, e.stats.hp] as const)])
  for (const e of [...state.input.enemies, ...(state.input.waves ?? []).flat()]) out.set(e.id, { hp: e.stats.hp, maxHp: e.stats.hp, mp: 0, shield: e.shield, broken: false, down: false, present: false })
  for (const u of state.units) out.set(u.id, { hp: u.hp, maxHp: max.get(u.id) ?? u.hp, mp: u.mp, shield: u.shield, broken: u.brokenAt > 0, down: u.hp <= 0, present: true })
  return out
}

/** One cue landing on the shown numbers. */
export function applyShown(shown: Map<string, Shown>, cue: BattleCue, input: Pick<BattleInput, 'waves'>): void {
  const t = 'targetId' in cue ? shown.get(cue.targetId) : undefined
  switch (cue.kind) {
    case 'hit': if (t) { t.hp = Math.max(0, t.hp - cue.amount); t.down = t.hp === 0 } break
    case 'heal': if (t) { t.hp = cue.label === 'Revived' ? cue.amount ?? t.hp : Math.min(t.maxHp, t.hp + (cue.amount ?? 0)); t.down = t.hp === 0 } break
    case 'ko': if (t) { t.hp = 0; t.down = true } break
    case 'mp': if (t) t.mp += cue.amount ?? 0; break
    case 'shield': if (t) t.shield = cue.amount ?? t.shield; break
    case 'break': if (t) { t.shield = 0; t.broken = true } break
    case 'recover': if (t) { t.shield = cue.amount ?? t.shield; t.broken = false } break
    case 'wave': {
      const foes = (input.waves ?? [])[(cue.amount ?? 2) - 2] ?? []
      for (const f of foes) { const s = shown.get(f.id); if (s) s.present = true }
      break
    }
    default: break
  }
}
