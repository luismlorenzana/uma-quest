// A place you walk through: whoever's walking, and a camera that keeps up. The road and the town are both one of these.
import { Vector3 } from 'three'
import { STAND_INS, type Way } from '@quest/domain/battle'
import type { Stroll } from '../stroll'
import type { Crew } from '../prowl'
import { foeAtlas, foeHeight, heroineAtlas, HEROINE_HEIGHT } from './figures'
import type { FightSet } from './street'
import { Theatre, type Shot, type TheatreOptions } from './theatre'

export const VIEW: Shot = { target: [0, 1.5, -0.4], elevation: 12, azimuth: 0, distance: 16.5 }

/** Where each of a crew stands, from the middle of it. */
export interface CrewPlace { id: string; dx: number; dz: number }

export abstract class Wander extends Theatre {
  /** Called each frame before anybody's drawn, with the seconds since the last. */
  onTick: ((dt: number) => void) | null = null
  protected readonly wayOf = new Map<string, Way>(STAND_INS.map((s) => [s.id, s.way]))
  /** Someone else has the camera. */
  protected held = false
  /** Whoever's stepped out of line, and isn't following. */
  protected readonly away = new Set<string>()

  protected constructor(options: TheatreOptions, set: FightSet, protected readonly stroll: Stroll, party: readonly string[]) {
    super(options, set, { ...VIEW, target: [stroll.her.x + 1, VIEW.target[1], VIEW.target[2]] })
    party.forEach((id, i) => { const p = stroll.follower(i), way = this.wayOf.get(id)!; this.add(id, heroineAtlas(way), new Vector3(p.x, 0, p.z), HEROINE_HEIGHT(way) + 0.05) })
  }

  /** Everybody but the Horde is drawn facing left. */
  protected turn(figure: { actor: { scale: { x: number } } }, facing: 1 | -1, right = false): void { figure.actor.scale.x = (facing === 1) === right ? 1 : -1 }

  protected walkers(party: readonly string[]): void {
    const { stroll } = this, step = 1 + (Math.floor(stroll.walked / 0.42) % 4)
    party.forEach((id, i) => {
      const a = this.actors.get(id)
      if (!a || this.away.has(id)) return
      const p = stroll.follower(i), at = a.figure.sprite.position, before = at.x
      at.set(p.x, 0, p.z)
      const moved = stroll.moving && (i === 0 || Math.abs(p.x - stroll.her.x) + Math.abs(p.z - stroll.her.z) > 0.3)
      if (!a.still) this.show(a, moved ? `walk-${((step + i) % 4) + 1}` : 'ready')
      this.turn(a.figure, i === 0 ? stroll.facing : Math.abs(p.x - before) > 0.002 ? (p.x > before ? 1 : -1) : stroll.her.x >= p.x ? 1 : -1)
    })
  }

  /** A crew standing about, startled, or running at you. While they watch, one of them always has something to say about it. */
  protected prowls<Id extends string>(t: number, crews: Partial<Record<Id, Crew>>, layout: Readonly<Record<Id, readonly CrewPlace[]>>, asleep?: Id): void {
    for (const [fight, c] of Object.entries(crews) as [Id, Crew][]) layout[fight].forEach((m, i) => {
      const a = this.actors.get(`${fight}/${m.id}`)
      if (!a) return
      a.figure.sprite.position.set(c.at.x + m.dx, c.mood === 'startled' ? Math.max(0, Math.sin(Math.min(1, c.since / 0.4) * Math.PI)) * 0.45 : 0, c.at.z + m.dz)
      this.show(a, c.mood === 'running' ? `walk-${(Math.floor(t * 7 + i) % 2) + 1}` : c.mood === 'startled' ? 'hurt' : fight === asleep ? 'broken' : Math.sin(t * 1.4 + i * 2.2) > 0.75 ? 'win' : 'ready')
      this.turn(a.figure, c.facing, true)
    })
  }
  protected post<Id extends string>(crews: Partial<Record<Id, Crew>>, layout: Readonly<Record<Id, readonly CrewPlace[]>>): void {
    for (const [fight, c] of Object.entries(crews) as [Id, Crew][]) for (const m of layout[fight]) this.add(`${fight}/${m.id}`, foeAtlas(m.id), new Vector3(c.at.x + m.dx, 0, c.at.z + m.dz), foeHeight(m.id) + 0.06)
  }
  protected async spots(c: Crew): Promise<void> { this.shake(0.1); this.glow.burst([c.at.x, 2.7, c.at.z], { colours: ['#ffdf7a', '#ff9a5a'], count: 18, speed: 1.8, gravity: 0, life: 0.5 }); await this.wait(300) }
  /** They meet: the camera goes in, and the curtain does the rest. */
  protected async closes(c: Crew): Promise<void> {
    this.held = true
    this.shake(0.2)
    await this.camera({ target: [(c.at.x + this.stroll.her.x) / 2, 1.5, c.at.z], elevation: 9, azimuth: 0, distance: 8.5 }, 380)
  }

  /** The camera leads her a little, and looks over the hedge when she's behind it. */
  protected follow(d: number, back = false): void {
    if (this.held) return
    const s = this.shot, { her, facing } = this.stroll, k = Math.min(1, d * 3.2)
    s.target[0] += (her.x + facing * 1.1 - s.target[0]) * k
    s.target[1] += (VIEW.target[1] - s.target[1]) * k
    s.target[2] += ((back ? -3.6 : VIEW.target[2]) - s.target[2]) * k
    s.elevation += ((back ? 27 : VIEW.elevation) - s.elevation) * k
    s.distance += ((back ? 15 : VIEW.distance) - s.distance) * k
  }
}
