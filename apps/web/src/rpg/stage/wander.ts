// A place you walk through: whoever's walking, and a camera that keeps up. The road and the town are both one of these.
import { Vector3 } from 'three'
import { STAND_INS, type Way } from '@quest/domain/battle'
import type { Stroll } from '../stroll'
import { heroineAtlas, HEROINE_HEIGHT } from './figures'
import type { FightSet } from './street'
import { Theatre, type Shot, type TheatreOptions } from './theatre'

export const VIEW: Shot = { target: [0, 1.5, -0.4], elevation: 12, azimuth: 0, distance: 16.5 }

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
