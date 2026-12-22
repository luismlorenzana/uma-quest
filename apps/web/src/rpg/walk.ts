// Walking the Toll Road: where she is, who's behind her, and who's seen her. The map and the rules of seeing are the domain's;
// this only moves people through them, a frame at a time.
import { canStand, looking, openingOf, sees, TOLL_ROAD, type FightId, type Opening, type Point, type Road, type SpotId } from '@quest/domain/battle'

export const PACE = { walk: 3.5, dash: 6.2, chase: 5.4 } as const
/** How near is near enough: to be caught, and to do something. */
const TOUCH = 1.45, REACH = 1.5
/** Between her and whoever's behind her. */
const APART = 0.95
export interface Crew { at: Point; facing: 1 | -1; mood: 'watching' | 'startled' | 'running'; since: number }
export type Happens = { kind: 'noticed'; fight: FightId } | { kind: 'met'; fight: FightId; opening: Opening }

export class Walk {
  readonly her: Point
  facing: 1 | -1 = 1
  moving = false
  /** How far she's come: her steps, and everybody's. */
  walked = 0
  time = 0
  readonly crews: Partial<Record<FightId, Crew>> = {}
  private readonly trail: Point[] = []
  private met = false

  constructor(public road: Road, at: Point = TOLL_ROAD.start) {
    this.her = { ...at }
    for (let i = 0; i < 60; i++) this.trail.push({ x: at.x - i * 0.1, z: at.z })
    for (const id of ['hands', 'gate'] as const) if (!road.won.includes(id)) this.crews[id] = { at: { x: TOLL_ROAD.fights[id].x, z: TOLL_ROAD.fights[id].z }, facing: looking(id, 0), mood: 'watching', since: 0 }
  }

  /** Where the nth of them walks: 0 is the leader. */
  follower(n: number): Point {
    return n ? this.trail[Math.min(this.trail.length - 1, Math.round((n * APART) / 0.1))]! : this.her
  }

  /** `stick` is up to 1 long: x along the road, z towards you. */
  tick(dt: number, stick: Point, dash: boolean): Happens[] {
    if (this.met) return []
    this.time += dt
    const happens: Happens[] = [], long = Math.hypot(stick.x, stick.z), pace = (dash ? PACE.dash : PACE.walk) * Math.min(1, long)
    this.moving = false
    if (long > 0.12) {
      if (Math.abs(stick.x) > 0.15) this.facing = stick.x > 0 ? 1 : -1
      const dx = (stick.x / long) * pace * dt, dz = (stick.z / long) * pace * dt
      // She slides along whatever's in her way.
      for (const [x, z] of [[dx, dz], [dx, 0], [0, dz]] as const) {
        if ((!x && !z) || !canStand(this.road, { x: this.her.x + x, z: this.her.z + z })) continue
        this.her.x += x; this.her.z += z; this.moving = true; this.walked += Math.hypot(x, z)
        break
      }
      const last = this.trail[0]!
      if (Math.hypot(this.her.x - last.x, this.her.z - last.z) >= 0.1) { this.trail.unshift({ ...this.her }); if (this.trail.length > 80) this.trail.pop() }
    }
    for (const id of ['hands', 'gate'] as const) {
      const c = this.crews[id]
      if (!c) continue
      const far = Math.hypot(this.her.x - c.at.x, this.her.z - c.at.z)
      if (c.mood === 'watching') {
        c.facing = looking(id, this.time)
        if (sees(id, this.time, this.her)) { c.mood = 'startled'; c.since = 0; happens.push({ kind: 'noticed', fight: id }) }
      } else {
        c.since += dt
        c.facing = this.her.x > c.at.x ? 1 : -1
        if (c.mood === 'startled' && c.since > 0.55) c.mood = 'running'
        if (c.mood === 'running' && far > TOUCH) { const k = Math.min(1, (PACE.chase * dt) / far); c.at.x += (this.her.x - c.at.x) * k; c.at.z += (this.her.z - c.at.z) * k }
      }
      if (far < TOUCH) { this.met = true; happens.push({ kind: 'met', fight: id, opening: openingOf({ seen: c.mood !== 'watching', foe: c.at, her: this.her, facing: this.facing }) }); break }
    }
    return happens
  }

  /** What she could do from here. */
  near(): SpotId | null {
    const { road } = this, close = (id: SpotId) => Math.hypot(this.her.x - TOLL_ROAD.spots[id].x, this.her.z - TOLL_ROAD.spots[id].z) < REACH
    if (road.pie === 'there' && close('pie')) return 'pie'
    if (!road.opened.includes('chest') && close('chest')) return 'chest'
    if (road.won.includes('hands') && road.party.length < 5 && close('fire')) return 'fire'
    return null
  }
}
