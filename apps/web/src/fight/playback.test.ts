import { applyBattleAction, autoAction, battleActionsLeft, createBattle, forestFight, sliceParty, type BattleCue, type BattleState } from '@quest/domain/fight'
import { describe, expect, it } from 'vitest'
import { applyShown, foeAction, groupCues, shownFrom, weaponAction } from './playback'

/** A fight on Auto: each action's cues, and the state after it. */
function play(kind: 'random' | 'miniboss' | 'boss', level: number, seed: number) {
  const input = forestFight(kind, level, seed, sliceParty(level))
  const start = createBattle(input)
  let s: BattleState = start.state
  const steps: { cues: BattleCue[]; after: BattleState }[] = [{ cues: start.cues, after: s }]
  for (let n = 0; n < 2_000 && s.outcome === 'active'; n++) {
    const actor = s.units.find((u) => u.side === 'ally' && u.hp > 0 && battleActionsLeft(s, u.id) > 0)!
    const step = applyBattleAction(s, autoAction(s, actor.id))
    s = step.state
    steps.push({ cues: step.cues, after: s })
  }
  return { input, start: start.state, steps, end: s }
}

describe('playing cues (Q9)', () => {
  it('maps every hit kind to its sprite action', () => {
    expect(weaponAction('greatsword')).toEqual({ action: 'swing', land: 'impact' })
    expect(weaponAction('katana').action).toBe('swing')
    expect(weaponAction('lance')).toEqual({ action: 'thrust', land: 'impact' })
    expect(weaponAction('bow')).toEqual({ action: 'shoot', land: 'release' })
    expect(weaponAction('fire')).toEqual({ action: 'cast', land: 'release' })
    expect(weaponAction(null).action).toBe('swing')
  })

  it('puts every cue in exactly one group, in order, over many fights', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const { input, steps } = play(seed % 7 === 0 ? 'boss' : seed % 5 === 0 ? 'miniboss' : 'random', 1 + (seed % 5), seed)
      for (const { cues } of steps) {
        const flat = groupCues(cues, input).flatMap((g) => (g.kind === 'act' ? g.cues : [g.cue]))
        expect(flat).toEqual(cues)
      }
    }
  })

  it("gives each act its actor's action, counting her hits", () => {
    const { input, steps } = play('random', 3, 4)
    const acts = steps.flatMap(({ cues }) => groupCues(cues, input)).filter((g) => g.kind === 'act')
    expect(acts.length).toBeGreaterThan(5)
    for (const g of acts) {
      if (g.kind !== 'act') continue
      expect(g.cues.every((c) => !('actorId' in c) || c.actorId === g.actor || g.cues[0] === c)).toBe(true)
      expect(g.hits).toBe(g.cues.filter((c) => c.kind === 'hit' && c.actorId === g.actor).length)
      expect(['swing', 'thrust', 'shoot', 'cast', 'limit', 'guard', 'attack']).toContain(g.action)
    }
    expect(acts.some((g) => g.kind === 'act' && g.side === 'enemy')).toBe(true)
  })

  it("reads a foe's move as an attack or a cast by its channel", () => {
    const { input } = play('random', 2, 9)
    const foe = input.enemies[0]!
    for (const m of foe.moves) {
      const a = foeAction(input, foe.id, m.label)
      if (m.kind === 'guard' || m.kind === 'buff') expect(a.action).toBe('guard')
      else expect(a.action).toBe(m.channel === 'magical' ? 'cast' : 'attack')
    }
  })

  it('lands the cues on the shown HP exactly as the engine ends each action', () => {
    for (let seed = 1; seed <= 15; seed++) {
      const { input, start, steps } = play(seed % 4 === 0 ? 'miniboss' : 'random', 1 + (seed % 5), seed * 3)
      const shown = shownFrom(start)
      for (const { cues, after } of steps.slice(1)) {
        for (const c of cues) applyShown(shown, c, input)
        for (const u of after.units) expect(shown.get(u.id)?.hp, `seed ${seed} ${u.id}`).toBe(u.hp)
      }
    }
  })
})

describe('every event fights.md lists (Q9)', () => {
  const KINDS = ['intent', 'move', 'hit', 'shield', 'break', 'recover', 'ko', 'phase', 'status', 'guard', 'skip', 'mp', 'summon', 'wave', 'heal',
    'cover', 'lock', 'cancel', 'limit', 'result'] as const
  it('lands in a group the stage plays, from an Uma or a foe', async () => {
    const { CUE_MS } = await import('./stage')
    const input = forestFight('random', 1, 3, sliceParty(1))
    const ally = input.allies[0]!.id, foe = input.enemies[0]!.id
    for (const kind of KINDS) {
      for (const actorId of [ally, foe]) {
        const cue = (kind === 'result' ? { kind, label: 'victory' } : kind === 'hit'
          ? { kind, actorId, targetId: actorId === ally ? foe : ally, amount: 5, channel: 'physical', element: 'greatsword', weak: false }
          : { kind, actorId, targetId: actorId === ally ? foe : ally, label: input.enemies[0]!.moves[0]!.label, amount: 1 }) as BattleCue
        const groups = groupCues([cue], input)
        expect(groups, `${kind} from ${actorId}`).toHaveLength(1)
        const g = groups[0]!
        if (g.kind === 'cue') expect(kind in CUE_MS || kind === 'move' || kind === 'hit', `${kind} has a hold time`).toBe(true)
        else expect(g.cues).toEqual([cue])
      }
    }
  })
})
