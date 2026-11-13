// A run's director (Q11, R12): the rules between the field and the screen. Every frame it hears where the leader walked
// and marks rooms seen, touches waystones, fills the danger meter and meets the visible foes; it answers Interact (stairs,
// the Spring, chests, waystones), runs Auto-explore and takes each fight's result. The run changes only through the
// domain's rules, and the screen saves each change. From Q20 it plays the active party's run, each Uma as her own traveler
// (the screen's builder), and a win pays growth through the screen. No three.js and no React: tested with a stand-in field.
import { dropWords, exploreGoal, FOREST_DUNGEON, placeName, roomAt, type Dungeon, type Floor, type Grid, type PartyRun, type Tile } from '@quest/domain'
import {
  afterFight, beatFoe, castOnRun, changeFloor, drinkSpring, fillDanger, floorLevel, isBeaten, nextFightSeed, openChest, partyLow, roomId, runAllies,
  runCarry, runCleared, seeRoom, springLeftMs, touchWaystone, type BattleAlly, type ChestReward, type Encounters, type FightCarry, type FightKind,
  type FightOutcome, type PartyBuilder, type RpgNodeRef,
} from '@quest/domain/fight'
import { type ActorSource, type FieldFoe, type StepInfo } from '@luismlorenzana/uma-stage'
import { besideTile, floorPieces, pieceNear, reachOf, type Piece } from './pieces'

/** The forest dungeon of the slice: the Warrior zone's easier one, Lv 1, on its one seed (SL4, CM25, SP38). */
export const FOREST = FOREST_DUNGEON

/** A dungeon's name in a sentence: "the meadow" (Q24). */
export const dungeonWords = (id: string): string => placeName(id).replace(/^The /, 'the ')
/** The way out from floor 1: "Leave the meadow". */
export const leaveWords = (id: string): string => `Leave ${dungeonWords(id)}`
/** How near a piece the leader must stand for Interact, in tiles. */
export const REACH = 1.5
/** Walking this near a waystone touches it (DN16). */
export const WAYSTONE_TOUCH = 1.6
/** Walking this near a visible foe starts its fight (DN9). */
export const FOE_TOUCH = 1.1
/** Auto-explore stops this near a visible foe (DN26). */
export const FOE_SEEN = 5

/** What the director needs of the field (the stage engine). */
export interface FieldEngine {
  loadFloor(floor: Floor, at: Tile, opened: ReadonlySet<string>, foes: readonly FieldFoe[]): void
  openChests(opened: ReadonlySet<string>): void
  removeFoe(kind: 'miniboss' | 'boss'): void
  setPath(path: readonly Tile[] | null, onEnd?: (() => void) | null): void
  readonly leader: { x: number; z: number }
  readonly walkGrid: Grid
}

/** A fight to open: its kind, its foes' level and seed, and the party as it enters (each her own traveler, carrying her HP
 * and MP). */
export interface FightRequest { kind: FightKind; level: number; seed: number; carry: FightCarry[]; allies: BattleAlly[] }
/** One floor of the run as it was played, for the measurements (R17). */
export interface FloorStat { floor: number; startedAt: string; ms: number; fights: number }

/** What the director tells the screen. */
export interface DirectorUi {
  say(text: string): void
  changed(run: PartyRun): void
  fight(request: FightRequest): void
  exploring(on: boolean): void
  cleared(): void
  leave(): void
  floorDone(stat: FloorStat): void
  /** A chest's reward, for the save's gold and materials (Q12, Q26). */
  found?(reward: ChestReward): void
  /** A visible foe beaten: the chapter's boss sets its flag (Q12, CM26). */
  beaten?(kind: 'miniboss' | 'boss'): void
  /** A won fight's growth (Q20): the screen pays EXP and JP into the travelers and returns the run with any level-up's HP
   * and MP raised (SP19). */
  won?(fight: FightRequest, run: PartyRun): PartyRun
}

const visible = (p: Piece): p is Piece & { kind: 'miniboss' | 'boss' } => p.kind === 'miniboss' || p.kind === 'boss'
const tileOf = (at: { x: number; z: number }): Tile => ({ x: Math.floor(at.x), z: Math.floor(at.z) })

/** "1 h 20 min", "12 min", "under a minute". */
export function waitWords(ms: number): string {
  const min = Math.ceil(ms / 60_000)
  if (ms < 60_000) return 'under a minute'
  return min >= 60 ? `${Math.floor(min / 60)} h${min % 60 ? ` ${min % 60} min` : ''}` : `${min} min`
}

export class RunDirector {
  run: PartyRun
  floor!: Floor
  pieces: Piece[] = []
  danger = 0
  encounters: Encounters
  exploring = false
  fighting: FightRequest | null = null
  private fightAt = 0
  private stat: FloorStat | null = null

  constructor(
    private readonly engine: FieldEngine,
    private readonly dungeon: Dungeon,
    run: PartyRun,
    private readonly ui: DirectorUi,
    private readonly foeSource: (kind: 'miniboss' | 'boss') => ActorSource,
    options: { encounters: Encounters; clock: () => number; iso: () => string; build: () => PartyBuilder },
  ) {
    this.run = run
    this.encounters = options.encounters
    this.clock = options.clock
    this.iso = options.iso
    this.builder = options.build
  }
  private readonly clock: () => number
  private readonly iso: () => string
  private readonly builder: () => PartyBuilder

  /** The party's builder now: each Uma as her traveler is, levels included. */
  get build(): PartyBuilder { return this.builder() }

  /** The level of the floor's foes (SP32). */
  get level(): number { return floorLevel(this.dungeon.level, this.run.floor) }

  private commit(next: PartyRun): void {
    if (next === this.run) return
    this.run = next
    this.ui.changed(next)
  }

  private piece(kind: Piece['kind']): Piece | undefined { return this.pieces.find((p) => p.kind === kind) }
  private foesStanding(): (Piece & { kind: 'miniboss' | 'boss' })[] {
    return this.pieces.filter(visible).filter((p) => !isBeaten(this.run, this.floor.floor, p.kind))
  }

  /** Shows a floor, the party arriving beside its waystone (a reopened run, a wipe), its entrance (down the stairs) or
   * its stairs down (back up). */
  show(n: number, arrive: 'waystone' | 'entrance' | 'exit'): void {
    const floor = this.dungeon.floors[n - 1]!
    this.floor = floor
    this.pieces = floorPieces(floor)
    const by = this.piece(arrive === 'exit' ? 'exit-down' : arrive) ?? this.piece('entrance')!
    const opened = new Set(this.pieces.filter((p) => p.kind === 'chest' && this.run.chests.includes(p.id)).map((p) => `${p.x},${p.z}`))
    const foes = this.foesStanding().map((p) => ({ kind: p.kind, x: p.x, z: p.z, source: this.foeSource(p.kind) }))
    this.engine.loadFloor(floor, besideTile(floor, by), opened, foes)
    this.danger = 0
    this.stat = { floor: n, startedAt: this.iso(), ms: 0, fights: 0 }
  }

  /** The floor's record so far, handed to the screen (leaving the floor or the run). */
  endFloor(): void {
    if (this.stat && this.stat.ms >= 1_000) this.ui.floorDone(this.stat)
    this.stat = null
  }

  /** Every frame: rooms, waystones, visible foes, the danger meter and Auto-explore's stops. */
  step(info: StepInfo): void {
    if (this.fighting || !this.stat) return
    this.stat.ms += info.dt * 1000
    const here = tileOf(info.at)
    const room = roomAt(this.floor.rooms, here.x, here.z)
    if (room >= 0) this.commit(seeRoom(this.run, this.floor.floor, room))
    const ws = this.piece('waystone')
    if (ws && reachOf(ws, info.at) <= WAYSTONE_TOUCH) this.touchWaystone(false)
    const foe = this.foesStanding().find((p) => reachOf(p, info.at) <= FOE_TOUCH)
    if (foe) { this.startFight(foe.kind); return }
    // The start room is safe: the meter doesn't fill there (D22).
    if (info.moved > 0 && room !== 0) {
      const d = fillDanger(this.danger, info.moved, info.dash, this.encounters)
      this.danger = d.meter
      if (d.fight) { this.startFight('random'); return }
    }
    if (this.exploring) {
      const stop = this.exploreStop()
      if (stop) this.stopExplore(stop)
    }
  }

  private touchWaystone(say: boolean): void {
    const was = this.run.waystone
    this.commit(touchWaystone(this.run, this.floor.floor))
    if (say || was !== this.run.waystone) this.ui.say('Waystone touched: the party returns here if it falls')
  }

  private startFight(kind: FightKind): void {
    this.fighting = { kind, level: this.level, seed: nextFightSeed(this.run), carry: runCarry(this.run), allies: runAllies(this.run, this.build) }
    this.fightAt = this.clock()
    this.engine.setPath(null)
    this.ui.fight(this.fighting)
  }

  /** A fight's result: what the party carries out, a visible foe beaten, a wipe, or the forest cleared. */
  fightDone(result: { outcome: FightOutcome; carry: readonly FightCarry[] }): void {
    const fight = this.fighting
    if (!fight) return
    this.fighting = null
    if (this.stat) { this.stat.ms += this.clock() - this.fightAt; this.stat.fights += 1 }
    const wipe = result.outcome === 'loss' || (result.carry.length > 0 && result.carry.every((c) => c.hp <= 0))
    let next = afterFight(this.run, result.carry, result.outcome, this.build)
    if (!wipe && result.outcome === 'victory') {
      // Growth first, so a level gained mid-run raises what she carries out (SP19).
      next = this.ui.won?.(fight, next) ?? next
      if (fight.kind !== 'random') {
        next = beatFoe(next, this.floor.floor, fight.kind)
        this.engine.removeFoe(fight.kind)
        this.ui.beaten?.(fight.kind)
      }
    }
    this.danger = 0
    this.commit(next)
    if (wipe) {
      this.stopExplore(null)
      this.endFloor()
      this.show(next.floor, 'waystone')
      this.ui.say(`The party fell: back at the floor ${next.floor} waystone, restored`)
      return
    }
    if (runCleared(next)) { this.stopExplore(null); this.ui.cleared(); return }
    if (this.exploring) this.exploreNext()
  }

  /** The piece Interact would use: the nearest in reach, but not an open chest or a foe (walking into one starts it). */
  near(): Piece | null {
    return pieceNear(this.pieces, this.engine.leader, REACH, (p) => !visible(p) && !(p.kind === 'chest' && this.run.chests.includes(p.id)))
  }

  /** What Interact would do here, for the button's label; null with nothing in reach. */
  prompt(now: number): string | null {
    const p = this.near()
    if (!p) return null
    if (p.kind === 'entrance') return this.floor.floor === 1 ? leaveWords(this.dungeon.id) : 'Go up'
    if (p.kind === 'exit-down') return 'Go down'
    if (p.kind === 'chest') return 'Open'
    if (p.kind === 'waystone') return 'Waystone'
    const left = springLeftMs(this.run, this.floor.floor, now)
    return left > 0 ? `Spring · ${waitWords(left)}` : 'Spring'
  }

  /** Interact (DN26): the stairs, the Spring, a chest or the waystone in reach. */
  interact(): void {
    const p = this.near()
    if (!p) { this.ui.say('Nothing here'); return }
    const n = this.floor.floor
    if (p.kind === 'entrance') { if (n === 1) { this.endFloor(); this.ui.leave() } else this.goFloor(n - 1, 'exit'); return }
    if (p.kind === 'exit-down') { this.goFloor(n + 1, 'entrance'); return }
    if (p.kind === 'waystone') { this.touchWaystone(true); return }
    if (p.kind === 'chest') {
      const opened = openChest(this.run, p.id)
      if (!opened) return
      this.commit(opened.run)
      this.engine.openChests(new Set(this.pieces.filter((c) => c.kind === 'chest' && this.run.chests.includes(c.id)).map((c) => `${c.x},${c.z}`)))
      this.ui.found?.(opened.reward)
      this.ui.say(`Found ${opened.reward.gold} gold${opened.reward.material ? ` and ${dropWords(opened.reward.material)}` : ''}`)
      return
    }
    const drunk = drinkSpring(this.run, n, this.clock(), this.build)
    if ('error' in drunk) {
      this.ui.say(drunk.error === 'full' ? 'Everyone is already well' : `The Spring recharges in ${waitWords(springLeftMs(this.run, n, this.clock()))}`)
      return
    }
    this.commit(drunk.run)
    this.ui.say('The Spring restores everyone')
  }

  /** Takes the stairs: down to the next floor's entrance (touching its waystone beside it, D22) or up to the stairs down
   * of the floor before. */
  goFloor(n: number, arrive: 'entrance' | 'exit'): void {
    this.stopExplore(null)
    this.endFloor()
    this.commit(changeFloor(this.run, n))
    this.show(n, arrive)
    if (arrive === 'entrance') this.touchWaystone(false)
  }

  /** The run changed outside the field (an item used from the Party sheet, Q12). */
  replaceRun(run: PartyRun): void { this.commit(run) }

  /** A heal or revive cast from the Party sheet (DN13). */
  cast(outfitId: number, ref: RpgNodeRef): void {
    const done = castOnRun(this.run, this.build, outfitId, ref)
    if ('error' in done) {
      this.ui.say(done.error === 'insufficient-mp' ? 'Not enough MP' : done.error === 'nothing-to-heal' ? 'Nobody needs it' : 'She can’t cast that now')
      return
    }
    this.commit(done.run)
    this.ui.say(done.healed.some((h) => h.revived) ? 'Revived' : `Healed ${done.healed.reduce((s, h) => s + h.hp, 0)} HP`)
  }

  // --- Auto-explore (DN26) ----------------------------------------------------------------------------------------

  setExplore(on: boolean): void {
    if (!on) { this.stopExplore(null); return }
    if (this.exploring) return
    const stop = this.exploreStop()
    if (stop) { this.ui.say(stop); return }
    this.exploring = true
    this.ui.exploring(true)
    this.exploreNext()
  }

  private stopExplore(reason: string | null): void {
    if (!this.exploring) return
    this.exploring = false
    this.engine.setPath(null)
    this.ui.exploring(false)
    if (reason) this.ui.say(reason)
  }

  /** Why Auto-explore can't go on: someone hurt, or a visible foe ahead. */
  private exploreStop(): string | null {
    if (partyLow(this.run, this.build)) return 'Someone is hurt: Auto-explore stopped'
    const foe = this.foesStanding().find((p) => reachOf(p, this.engine.leader) <= FOE_SEEN)
    if (foe) return foe.kind === 'boss' ? 'The boss is ahead' : 'The mini-boss is ahead'
    return null
  }

  private exploreNext(): void {
    if (!this.exploring || this.fighting) return
    const stop = this.exploreStop()
    if (stop) { this.stopExplore(stop); return }
    const goal = exploreGoal(this.engine.walkGrid, this.floor, (r) => this.run.roomsSeen.includes(roomId(this.floor.floor, r)), tileOf(this.engine.leader))
    if (goal.kind === 'done') { this.stopExplore('Floor explored'); return }
    this.engine.setPath(goal.path, () => this.exploreNext())
  }
}
