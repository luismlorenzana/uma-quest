// Walking the cellar: the road's prowl, on the domain's map of each floor.
import { canStandBelow, CELLAR_MAPS, flooded, type Below, type CellarFight, type CellarSpot, type Point } from '@quest/domain/battle'
import { Prowl } from './prowl'

const REACH = 1.6

export class CellarWalk extends Prowl<CellarFight> {
  constructor(public below: Below, at: Point = CELLAR_MAPS[below.cellar.floor].start) { super(at, CELLAR_MAPS[below.cellar.floor].posts, below.cellar.won) }
  protected can(p: Point): boolean { return canStandBelow(this.below.cellar, p) }
  /** Whether she's up to her ankles. */
  get wading(): boolean { const { cellar } = this.below, [from, to] = CELLAR_MAPS[cellar.floor].water; return flooded(cellar) && this.her.x > from && this.her.x < to && this.her.z > -3.2 }

  /** What she could do from here. */
  near(): CellarSpot | null {
    const { cellar } = this.below, spots = CELLAR_MAPS[cellar.floor].spots
    const open: Readonly<Record<CellarSpot, boolean>> = { ladder: true, steps: cellar.floor === 2 || cellar.won.includes('shift'), tap: !cellar.tap && !cellar.won.includes('shift'), chest: !cellar.chest && cellar.won.includes('nap'), plug: cellar.plug !== 'pulled' && !cellar.won.includes('eel'), kettle: cellar.won.includes('eel'), door: cellar.won.includes('eel') }
    return (Object.entries(spots) as [CellarSpot, Point][]).filter(([id, p]) => open[id] && Math.hypot(this.her.x - p.x, this.her.z - p.z) < REACH).sort((a, b) => Math.hypot(this.her.x - a[1].x, this.her.z - a[1].z) - Math.hypot(this.her.x - b[1].x, this.her.z - b[1].z))[0]?.[0] ?? null
  }
}
