// Walking the town: the same stroll as the road's, on the domain's map of the street, and who or what is near enough to matter.
import { canStandInTown, PEOPLE, PERSON_IDS, TOWN, type PersonId, type Point, type Town } from '@quest/domain/battle'
import { Stroll } from './stroll'

export type Nearby = { kind: 'person'; who: PersonId } | { kind: 'stash' } | { kind: 'cellar' }
const REACH = 1.7

export class TownWalk extends Stroll {
  constructor(public town: Town, at: Point = TOWN.start) { super(at) }
  tick(dt: number, stick: Point, dash: boolean): void { this.stroll(dt, stick, dash, canStandInTown) }

  /** What she could do from here: whoever or whatever's closest. */
  near(): Nearby | null {
    const { town, her } = this, far = (p: Point) => Math.hypot(her.x - p.x, her.z - p.z)
    const all: [number, Nearby][] = PERSON_IDS.map((who) => [far(PEOPLE[who].at), { kind: 'person', who }])
    if (town.stash === 'known') all.push([far(TOWN.stash), { kind: 'stash' }])
    if (town.key) all.push([far(TOWN.cellar), { kind: 'cellar' }])
    const [d, what] = all.sort((a, b) => a[0] - b[0])[0]!
    return d < REACH ? what : null
  }
}
