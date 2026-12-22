// Walking the Toll Road: where she is, who's behind her, and who's seen her. The map and the rules are the domain's.
import { canStand, TOLL_ROAD, type FightId, type Point, type Road, type SpotId } from '@quest/domain/battle'
import { Prowl, type Happens as Any } from './prowl'

export type Happens = Any<FightId>
/** How near is near enough to do something. */
const REACH = 1.5

export class Walk extends Prowl<FightId> {
  constructor(public road: Road, at: Point = TOLL_ROAD.start) { super(at, TOLL_ROAD.fights, road.won) }
  protected can(p: Point): boolean { return canStand(this.road, p) }

  /** What she could do from here. */
  near(): SpotId | null {
    const { road } = this, close = (id: SpotId) => Math.hypot(this.her.x - TOLL_ROAD.spots[id].x, this.her.z - TOLL_ROAD.spots[id].z) < REACH
    if (road.pie === 'there' && close('pie')) return 'pie'
    if (!road.opened.includes('chest') && close('chest')) return 'chest'
    if (road.won.includes('hands') && road.party.length < 5 && close('fire')) return 'fire'
    return null
  }
}
