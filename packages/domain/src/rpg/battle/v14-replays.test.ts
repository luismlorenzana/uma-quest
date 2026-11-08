// v6–v14 fights replay exactly, whatever classes v2 builds (H53, D179): the frozen fixture's v14 fights, generated on the
// engine before classes v2, replayed under the live engine. Since H61 (D188) every class rule's default reads classes v2,
// since H72 (D210) the Tier rework's fight (engine v16) and since H82 (D218) its economy (engine v17): a rules call in the
// engine that leaned on its default instead of the fight's version would move them; since H134 (engine v19) Classes v3.
// (Until H61, H72, H82 and H134 twin files replayed them with `caps.ts` mocked to 15, 16, 17 and 19; this is now that
// case, live.)
import { describe, expect, it } from 'vitest'
import { HERO_LIMIT_IDS } from '../hero-id'
import { RPG_CLASSES, rpgClasses, rpgHand } from '../rules'
import { BATTLE_ENGINE_VERSION, replayBattle, rpgV2 } from './engine'
import { loadV14Replays, replayV14 } from './v14-replays.fixture'

const replays = loadV14Replays()

describe('the frozen v14 replays (H53)', () => {
  it('runs with classes v2, the Tier rework’s fight and economy and Classes v3 live (H61, H72, H82, H134)', () => {
    expect(BATTLE_ENGINE_VERSION).toBe(21)
    expect(rpgV2()).toBe(true)
    expect(RPG_CLASSES).toEqual(rpgClasses(19))
    expect(HERO_LIMIT_IDS).toHaveLength(16)
    expect(rpgHand({ classId: 'spellblade' })).toMatchObject({ arms: 0.72, tome: 0.44 })
  })

  it.each(replays.map((r) => [r.name, r] as const))('%s replays byte for byte under the live engine', (_, r) => {
    expect(r.input.version).toBe(14)
    expect(replayV14(r.input, r.actions)).toEqual({ outcome: r.outcome, rounds: r.rounds, hash: r.hash, cues: r.cues, cueDigest: r.cueDigest })
  })

  it('pins only v14 fights, and covers what classes v2 must not move', () => {
    expect(replays).toHaveLength(7)
    expect(replays.every((r) => r.input.version === 14)).toBe(true)
    const allies = replays.flatMap((r) => r.input.allies)
    const foes = replays.flatMap((r) => [...r.input.enemies, ...(r.input.waves ?? []).flat()])
    const acts = replays.flatMap((r) => r.actions)
    // Every class of classes v1, Learners, and the accessories' Orb kinds.
    expect(new Set(allies.map((a) => a.classId))).toEqual(new Set(['brawler', 'mage', 'spellblade', 'cleric', 'summoner']))
    expect(allies.some((a) => a.inherits?.length)).toBe(true)
    expect(allies.some((a) => a.orbs?.length)).toBe(true)
    // Spell Blade pairs and inherited Limit Breaks on Auto.
    expect(acts.some((a) => a.kind !== 'limit' && a.kind !== 'guard' && a.pair)).toBe(true)
    expect(acts.some((a) => a.kind === 'limit' && a.hero)).toBe(true)
    // The Rift's traits: the ward, a third act and mixed locks.
    expect(foes.some((e) => e.ward)).toBe(true)
    expect(foes.some((e) => e.thrice)).toBe(true)
    expect(foes.some((e) => e.mixedLocks)).toBe(true)
    // Wins and multi-wave stages.
    expect(replays.some((r) => r.outcome === 'victory')).toBe(true)
    expect(replays.some((r) => r.input.waves?.length)).toBe(true)
    // Mends and Barriers (Clerics and Summoners), lingering summons, Limit Breaks, locks broken and warded hits.
    const cues = replays.flatMap((r) => replayBattle(r.input, r.actions).cues)
    for (const kind of ['heal', 'cover', 'summon', 'limit', 'lock', 'break'] as const) expect(cues.some((c) => c.kind === kind), kind).toBe(true)
    expect(cues.some((c) => c.kind === 'hit' && c.label === 'Warded')).toBe(true)
  })
})
