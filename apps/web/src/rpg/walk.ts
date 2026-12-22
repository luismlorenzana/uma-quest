// Walking the Toll Road: where she is, who's behind her, and who's seen her. The map and the rules of seeing are the domain's;
// this only moves people through them, a frame at a time.
import { canStand, looking, openingOf, sees, TOLL_ROAD, type FightId, type Opening, type Point, type Road, type SpotId } from '@quest/domain/battle'
import { Stroll } from './stroll'

/** How fast the Horde comes at you. */
const CHASE = 5.4
/** How near is near enough: to be caught, and to do something. */
const TOUCH = 1.45, REACH = 1.5
export interface Crew { at: Point; facing: 1 | -1; mood: 'watching' | 'startled' | 'running'; since: number }
export type Happens = { kind: 'noticed'; fight: FightId } | { kind: 'met'; fight: FightId; opening: Opening }

export class Walk extends Stroll {
  readonly crews: Partial<Record<FightId, Crew>> = {}
  private met = false

  constructor(public road: Road, at: Point = TOLL_ROAD.start) {
    super(at)
    for (const id of ['hands', 'gate'] as const) if (!road.won.includes(id)) this.crews[id] = { at: { x: TOLL_ROAD.fights[id].x, z: TOLL_ROAD.fights[id].z }, facing: looking(id, 0), mood: 'watching', since: 0 }
  }

  /** `stick` is up to 1 long: x along the road, z towards you. */
  tick(dt: number, stick: Point, dash: boolean): Happens[] {
    if (this.met) return []
    this.stroll(dt, stick, dash, (p) => canStand(this.road, p))
    const happens: Happens[] = []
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
        if (c.mood === 'running' && far > TOUCH) { const k = Math.min(1, (CHASE * dt) / far); c.at.x += (this.her.x - c.at.x) * k; c.at.z += (this.her.z - c.at.z) * k }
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
