// Somebody leads and the rest follow where she's been: the walking the road and the town share.
import type { Point } from '@quest/domain/battle'

export const PACE = { walk: 3.5, dash: 6.2 } as const
/** Between her and whoever's behind her. */
const APART = 0.95

export class Stroll {
  readonly her: Point
  facing: 1 | -1 = 1
  moving = false
  /** How far she's come: her steps, and everybody's. */
  walked = 0
  time = 0
  private readonly trail: Point[] = []

  constructor(at: Point) {
    this.her = { ...at }
    for (let i = 0; i < 60; i++) this.trail.push({ x: at.x - i * 0.1, z: at.z })
  }

  /** Where the nth of them walks: 0 is the leader. */
  follower(n: number): Point {
    return n ? this.trail[Math.min(this.trail.length - 1, Math.round((n * APART) / 0.1))]! : this.her
  }

  /** `stick` is up to 1 long: x along the street, z towards you. `can` says where she may stand. */
  protected stroll(dt: number, stick: Point, dash: boolean, can: (p: Point) => boolean): void {
    this.time += dt
    const long = Math.hypot(stick.x, stick.z), pace = (dash ? PACE.dash : PACE.walk) * Math.min(1, long)
    this.moving = false
    if (long > 0.12) {
      if (Math.abs(stick.x) > 0.15) this.facing = stick.x > 0 ? 1 : -1
      const dx = (stick.x / long) * pace * dt, dz = (stick.z / long) * pace * dt
      // She slides along whatever's in her way.
      for (const [x, z] of [[dx, dz], [dx, 0], [0, dz]] as const) {
        if ((!x && !z) || !can({ x: this.her.x + x, z: this.her.z + z })) continue
        this.her.x += x; this.her.z += z; this.moving = true; this.walked += Math.hypot(x, z)
        break
      }
      const last = this.trail[0]!
      if (Math.hypot(this.her.x - last.x, this.her.z - last.z) >= 0.1) { this.trail.unshift({ ...this.her }); if (this.trail.length > 80) this.trail.pop() }
    }
  }
}
