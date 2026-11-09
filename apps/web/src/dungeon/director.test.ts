import { FOREST_ROOMS, generateDungeon, newSave, type Floor, type PartyRun, type Tile } from '@quest/domain'
import { AVERAGE_OUTFIT, fullParty, newRun, nextFightSeed, partyBuilder, runAllies, runCarry, runStatus } from '@quest/domain/fight'
import { describe, expect, it } from 'vitest'
import type { ActorSource } from '../sprites/actor'
import type { FieldFoe } from '../stage/engine'
import { walkWorld } from '../stage/world/walk'
import { FOREST, RunDirector, waitWords, type DirectorUi, type FieldEngine, type FightRequest, type FloorStat } from './director'

const T0 = Date.parse('2026-11-08T12:00:00.000Z')
const SAVE = newSave('u', '2026-11-08T12:00:00.000Z')
const BUILD = partyBuilder(SAVE.travelers, () => AVERAGE_OUTFIT)
const IDS = SAVE.parties[0]!.members

/** A stand-in field: the leader stands on tile middles and walks a path tile by tile when told. */
class FakeField implements FieldEngine {
  floor!: Floor
  leader = { x: 0, z: 0 }
  foes: FieldFoe[] = []
  opened = new Set<string>()
  path: Tile[] | null = null
  onEnd: (() => void) | null = null
  walkGrid = walkWorld({ cells: ['.'], heights: ['0'] }, new Set()).grid
  loadFloor(floor: Floor, at: Tile, opened: ReadonlySet<string>, foes: readonly FieldFoe[]): void {
    this.floor = floor
    this.leader = { x: at.x + 0.5, z: at.z + 0.5 }
    this.opened = new Set(opened)
    this.foes = [...foes]
    const blocked = new Set(floor.spots.filter((s) => s.kind === 'spring' || s.kind === 'waystone' || s.kind === 'chest').map((s) => `${s.x},${s.z}`))
    this.walkGrid = walkWorld(floor, blocked).grid
    this.path = null
  }
  openChests(opened: ReadonlySet<string>): void { this.opened = new Set(opened) }
  removeFoe(kind: 'miniboss' | 'boss'): void { this.foes = this.foes.filter((f) => f.kind !== kind) }
  setPath(path: readonly Tile[] | null, onEnd: (() => void) | null = null): void { this.path = path ? [...path] : null; this.onEnd = onEnd }
}

function setup(run: PartyRun, encounters: 'normal' | 'half' = 'normal', won?: DirectorUi['won']) {
  const field = new FakeField()
  const said: string[] = []
  const fights: FightRequest[] = []
  const stats: FloorStat[] = []
  let now = T0
  const flags = { cleared: false, left: false, exploring: false }
  const ui: DirectorUi = {
    say: (t) => said.push(t), changed: () => undefined, fight: (f) => fights.push(f), exploring: (on) => { flags.exploring = on },
    cleared: () => { flags.cleared = true }, leave: () => { flags.left = true }, floorDone: (s) => stats.push(s), ...(won ? { won } : {}),
  }
  const dungeon = generateDungeon({ id: FOREST.id, biome: FOREST.biome, level: FOREST.level, seed: run.seed, designs: FOREST_ROOMS })
  const d = new RunDirector(field, dungeon, run, ui, () => ({}) as ActorSource, { encounters, clock: () => now, iso: () => new Date(now).toISOString(), build: () => BUILD })
  /** Walks the field's path one tile a step; a fight met on the way is won with everyone as they were. */
  const walk = (limit = 10_000) => {
    for (let i = 0; i < limit && field.path; i++) {
      const next = field.path.shift()
      if (!next) { const end = field.onEnd; field.path = null; end?.(); continue }
      const moved = Math.hypot(next.x + 0.5 - field.leader.x, next.z + 0.5 - field.leader.z)
      field.leader = { x: next.x + 0.5, z: next.z + 0.5 }
      now += 300
      d.step({ at: field.leader, moved, dash: false, dt: 0.3 })
      if (d.fighting) { now += 30_000; d.fightDone({ outcome: 'victory', carry: d.fighting.carry }) }
    }
  }
  const standBy = (kind: string) => {
    const p = d.pieces.find((x) => x.kind === kind)!
    field.leader = { x: p.x + 0.5, z: p.z + 1.5 }
    d.step({ at: field.leader, moved: 0, dash: false, dt: 0.016 })
  }
  return { d, field, said, fights, stats, flags, walk, standBy, tick: (ms: number) => { now += ms } }
}

const run0 = () => newRun(SAVE, 'p1', FOREST.id, BUILD)
const fight = (kind: FightRequest['kind'], run: PartyRun): FightRequest => ({ kind, level: 2, seed: 1, carry: runCarry(run), allies: runAllies(run, BUILD) })

describe('a run on the field', () => {
  it('opens beside the waystone with the start room seen and the meter empty', () => {
    const t = setup(run0())
    t.d.show(1, 'waystone')
    t.d.step({ at: t.field.leader, moved: 0, dash: false, dt: 0.016 })
    expect(t.d.run.roomsSeen).toEqual(['1.0'])
    expect(t.d.danger).toBe(0)
    expect(t.d.prompt(T0)).toBe('Waystone')
  })

  it('explores a whole floor, fighting on the way, and stops beside the stairs down (DN26)', () => {
    const t = setup(run0())
    t.d.show(1, 'waystone')
    t.d.setExplore(true)
    t.walk()
    expect(t.said.at(-1)).toBe('Floor explored')
    expect(t.flags.exploring).toBe(false)
    expect(t.d.run.roomsSeen).toHaveLength(t.d.floor.rooms.length)
    expect(t.fights.length).toBeGreaterThan(0)
    expect(t.d.run.fightCount).toBe(t.fights.length)
    expect(t.fights[1]!.seed).toBe(nextFightSeed({ ...run0(), fightCount: 1 }))
    expect(t.d.prompt(T0)).toBe('Go down')
  })

  it('meets half as many fights on Half (DN8)', () => {
    const normal = setup(run0()), half = setup(run0(), 'half')
    for (const t of [normal, half]) { t.d.show(1, 'waystone'); t.d.setExplore(true); t.walk() }
    expect(half.fights.length).toBeLessThan(normal.fights.length)
  })

  it('goes down the stairs to the next floor, touching its waystone, and records the floor (R17)', () => {
    const t = setup(run0())
    t.d.show(1, 'waystone')
    t.d.setExplore(true)
    t.walk()
    t.d.interact()
    expect(t.d.run).toMatchObject({ floor: 2, waystone: 2 })
    expect(t.stats).toHaveLength(1)
    expect(t.stats[0]).toMatchObject({ floor: 1, fights: t.fights.length })
    expect(t.stats[0]!.ms).toBeGreaterThan(t.fights.length * 30_000)
    expect(t.d.prompt(T0)).toBe('Go up')
  })

  it('wipes back to the waystone, restored, keeping what it found (DN16)', () => {
    const t = setup({ ...run0(), floor: 2, waystone: 1, chests: ['1.0'], roomsSeen: ['1.0', '2.0'] })
    t.d.show(2, 'entrance')
    t.d.fighting = fight('random', t.d.run)
    t.d.fightDone({ outcome: 'loss', carry: [] })
    expect(t.d.run).toMatchObject({ floor: 1, waystone: 1, chests: ['1.0'], roomsSeen: ['1.0', '2.0'], fightCount: 1 })
    expect(t.d.run.party).toEqual(fullParty(BUILD, IDS))
    expect(t.d.floor.floor).toBe(1)
    expect(t.said.at(-1)).toMatch(/fell/)
  })

  it('restores at the Spring, then waits 2 h (DN15)', () => {
    const run = run0()
    const t = setup({ ...run, party: run.party.map((u) => ({ ...u, hp: 1 })) })
    t.d.show(1, 'waystone')
    t.standBy('spring')
    expect(t.d.prompt(T0)).toBe('Spring')
    t.d.interact()
    expect(t.said.at(-1)).toBe('The Spring restores everyone')
    expect(runStatus(t.d.run, BUILD).every((u) => u.hp === u.maxHp)).toBe(true)
    t.d.interact()
    expect(t.said.at(-1)).toBe('The Spring recharges in 2 h')
    t.d.run = { ...t.d.run, party: t.d.run.party.map((u) => ({ ...u, hp: 1 })) }
    t.tick(60 * 60_000)
    t.d.interact()
    expect(t.said.at(-1)).toBe('The Spring recharges in 1 h')
  })

  it('spends nothing on a party already well', () => {
    const t = setup(run0())
    t.d.show(1, 'waystone')
    t.standBy('spring')
    t.d.interact()
    expect(t.said.at(-1)).toBe('Everyone is already well')
    expect(t.d.run.springs).toEqual({})
  })

  it('opens a chest once, showing it open (DN22)', () => {
    const t = setup(run0())
    t.d.show(1, 'waystone')
    t.standBy('chest')
    expect(t.d.prompt(T0)).toBe('Open')
    t.d.interact()
    expect(t.said.at(-1)).toMatch(/^Found \d+ gold/)
    expect(t.d.run.chests).toEqual(['1.0'])
    expect(t.field.opened.size).toBe(1)
    expect(t.d.prompt(T0)).not.toBe('Open')
  })

  it('stops Auto-explore before the mini-boss, fights it on contact, and it stays beaten (DN9)', () => {
    const t = setup({ ...run0(), floor: 3, waystone: 3 })
    t.d.show(3, 'waystone')
    expect(t.field.foes.map((f) => f.kind)).toEqual(['miniboss'])
    t.d.setExplore(true)
    t.walk()
    expect(t.said).toContain('The mini-boss is ahead')
    const boss = t.d.pieces.find((p) => p.kind === 'miniboss')!
    t.field.leader = { x: boss.x + 0.5, z: boss.z + 1.4 }
    t.d.step({ at: t.field.leader, moved: 0.1, dash: false, dt: 0.016 })
    expect(t.d.fighting?.kind).toBe('miniboss')
    t.d.fightDone({ outcome: 'victory', carry: t.d.fighting!.carry })
    expect(t.d.run.beaten).toEqual(['3.miniboss'])
    expect(t.field.foes).toEqual([])
    t.d.show(3, 'waystone')
    expect(t.field.foes).toEqual([])
  })

  it('clears the forest when the boss falls', () => {
    const t = setup({ ...run0(), floor: 5, waystone: 5 })
    t.d.show(5, 'waystone')
    t.d.fighting = fight('boss', t.d.run)
    t.d.fightDone({ outcome: 'victory', carry: runCarry(t.d.run) })
    expect(t.flags.cleared).toBe(true)
    expect(t.d.run.beaten).toEqual(['5.boss'])
  })

  it('pays a win’s growth through the screen, keeping the run it returns, and pays nothing for a flight or a loss (Q20)', () => {
    const paid: FightRequest['kind'][] = []
    const t = setup(run0(), 'normal', (f, run) => { paid.push(f.kind); return { ...run, party: run.party.map((u) => ({ ...u, mp: u.mp + 1 })) } })
    t.d.show(1, 'waystone')
    const mp = t.d.run.party[0]!.mp
    t.d.fighting = fight('random', t.d.run)
    t.d.fightDone({ outcome: 'victory', carry: runCarry(t.d.run) })
    expect(paid).toEqual(['random'])
    expect(t.d.run.party[0]!.mp).toBe(mp + 1)
    t.d.fighting = fight('random', t.d.run)
    t.d.fightDone({ outcome: 'fled', carry: runCarry(t.d.run) })
    t.d.fighting = fight('random', t.d.run)
    t.d.fightDone({ outcome: 'loss', carry: [] })
    expect(paid).toEqual(['random'])
  })

  it('leaves the forest by floor 1’s entrance', () => {
    const t = setup(run0())
    t.d.show(1, 'entrance')
    expect(t.d.prompt(T0)).toBe('Leave the forest')
    t.d.interact()
    expect(t.flags.left).toBe(true)
  })

  it('words a wait', () => {
    expect(waitWords(30_000)).toBe('under a minute')
    expect(waitWords(12 * 60_000)).toBe('12 min')
    expect(waitWords(80 * 60_000)).toBe('1 h 20 min')
    expect(waitWords(120 * 60_000)).toBe('2 h')
  })
})
