// The cellar you walk through: whoever's down there, beer that comes and goes, and a warm kettle at the end of it.
import { Vector3 } from 'three'
import type { Below, CellarFight } from '@quest/domain/battle'
import type { CellarWalk } from '../cellar-walk'
import { BEER, buildCellar, type CellarSet } from './cellar'
import { out, soft, type TheatreOptions } from './theatre'
import { Wander, type CrewPlace } from './wander'

const CREWS: Readonly<Record<CellarFight, readonly CrewPlace[]>> = {
  shift: [{ id: 'hand-1', dx: -0.9, dz: 0.7 }, { id: 'hand-2', dx: 0.3, dz: -0.7 }, { id: 'hand-3', dx: 1.2, dz: 0.5 }],
  nap: [{ id: 'cooper', dx: -0.7, dz: 0 }, { id: 'hand-2', dx: 0.8, dz: -0.3 }],
  eel: [{ id: 'hand-1', dx: -0.8, dz: 0.8 }, { id: 'brewer', dx: 0.3, dz: -0.4 }, { id: 'hand-3', dx: 1.5, dz: 0.6 }],
}
export interface CellarStageOptions extends TheatreOptions { below: Below; walk: CellarWalk }

export class CellarStage extends Wander {
  private readonly cave: CellarSet
  private steps = 0

  constructor(options: CellarStageOptions) {
    const { below, walk } = options, set = buildCellar({ floor: below.cellar.floor, from: 0, to: 36, cellar: below.cellar })
    super(options, set, walk, below.town.party)
    this.cave = set
    this.post(walk.crews, CREWS)
  }
  private get walk(): CellarWalk { return (this.options as CellarStageOptions).walk }

  protected tick(t: number, d: number): void {
    this.onTick?.(d)
    const { walk } = this, { water, flames, eel, steam, chest, stream } = this.cave, { cellar, town } = walk.below
    this.walkers(town.party)
    this.prowls(t, walk.crews, CREWS, 'nap')
    if (water) { const m = water.material as unknown as { map: { offset: { set(x: number, y: number): void } }; opacity: number }; m.map.offset.set(t * 0.012, Math.sin(t * 0.5) * 0.02); water.visible = m.opacity > 0.01 }
    flames.forEach((f, i) => f.scale.set(1 + 0.14 * Math.sin(t * 11 + i * 2), 1 + 0.18 * Math.sin(t * 9 + i), 1))
    if (eel) { const flick = Math.sin(t * 3.1) > 0.93 ? 2.6 : 1; eel.light.intensity = 9 * flick; if (Math.random() < d * (flick > 1 ? 26 : 3)) this.glow.burst([eel.at[0] + (Math.random() - 0.5) * 0.9, eel.at[1] + 0.1, eel.at[2]], { colours: ['#d8fbff', '#7fe9ff'], count: 1, speed: 0.6, up: 1.3, gravity: 1, life: 0.5 }) }
    if (steam && Math.random() < d * 7) this.glow.burst([steam[0] + 2.2, steam[1], steam[2]], { colours: ['#d9cfc6', '#a89f9a'], count: 1, speed: 0.15, up: 0.8, gravity: -0.3, life: 1.8 })
    if (stream?.visible && Math.random() < d * 22) this.solid.burst([stream.position.x, 0.1, stream.position.z + 0.1], { colours: BEER.drops, count: 1, speed: 1.1, up: 1.2, gravity: 8, life: 0.4 })
    if (chest && !cellar.chest && Math.random() < d * 5) this.glow.burst([chest.position.x + (Math.random() - 0.5), 0.6 + Math.random(), chest.position.z], { colours: ['#fff6cf', '#ffd35e'], count: 1, speed: 0.15, up: 0.5, gravity: 0, life: 0.9 })
    // The nappers, being asleep.
    const nap = walk.crews.nap
    if (nap?.mood === 'watching' && Math.random() < d * 1.6) this.glow.burst([nap.at.x - 0.4 + Math.random() * 1.4, 1.7, nap.at.z], { colours: ['#cfe0ff'], count: 1, speed: 0.1, up: 0.6, gravity: 0, life: 1.6 })
    if (walk.wading && walk.walked - this.steps > 0.5) { this.steps = walk.walked; this.solid.burst([walk.her.x, 0.1, walk.her.z + 0.1], { colours: BEER.drops, count: 7, speed: 1.3, up: 1.7, gravity: 8, life: 0.45, spread: 0.3 }) }
    if (Math.random() < d * 1.8) this.glow.burst([walk.her.x + (Math.random() - 0.5) * 16, 1 + Math.random() * 3, -2 + Math.random() * 5], { colours: ['#ffdfa0'], count: 1, speed: 0.2, gravity: 0, life: 2.4 })
    this.follow(d, walk.her.z < -3.1)
  }

  spotted(fight: CellarFight): Promise<void> { return this.spots(this.walk.crews[fight]!) }
  meets(fight: CellarFight): Promise<void> { return this.closes(this.walk.crews[fight]!) }

  private level(to: number, ms: number): Promise<void> { const m = this.cave.water?.material as { opacity: number } | undefined, from = m?.opacity ?? 0; return m ? this.tween(ms, (k) => { m.opacity = from + (to - from) * k }, soft) : Promise.resolve() }
  /** The tap runs, the gutter fills, and the camera goes to see who's standing in it. */
  async floods(): Promise<void> {
    this.held = true
    if (this.cave.stream) this.cave.stream.visible = true
    this.solid.burst([8.6, 0.3, -2.3], { colours: BEER.drops, count: 50, speed: 2.6, up: 2, life: 0.7 })
    await this.wait(420)
    void this.camera({ target: [18.2, 1.4, -0.4], elevation: 13, azimuth: 0, distance: 15 }, 1300)
    await this.level(BEER.opacity, 1700)
    await this.wait(700)
    this.held = false
  }
  async drains(): Promise<void> {
    const { chain } = this.cave
    if (chain) await this.tween(260, (k) => { chain.position.y = -0.5 * k }, out)
    this.shake(0.3)
    for (let i = 0; i < 3; i++) { this.solid.burst([7.6, 0.2, -1.4], { colours: BEER.drops, count: 40, speed: 2.4, up: 1.4, life: 0.8, spread: 0.7 }); await this.wait(220) }
    await this.level(0, 1500)
  }
  async opensChest(): Promise<void> {
    const { chest } = this.cave, lid = chest?.getObjectByName('lid')
    if (!chest || !lid) return
    await this.tween(420, (k) => { lid.rotation.x = -1.9 * k }, out)
    this.glow.burst([chest.position.x, 0.8, chest.position.z], { colours: ['#fff6cf', '#ffd35e', '#ffb03a'], count: 60, speed: 2.4, up: 2, gravity: 4, life: 1.1 })
  }
  /** Everybody looks better for that. */
  mended(): void { for (const id of this.walk.below.town.party) { const p = this.actors.get(id)!.figure.sprite.position; this.glow.burst(new Vector3(p.x, 0.5, p.z), { colours: ['#c9ffb8', '#7fe08c', '#fff6c4'], count: 16, speed: 0.6, up: 2.2, gravity: -0.8, life: 0.9, spread: 0.4 }) } }
  async sits(): Promise<void> {
    this.held = true
    await this.camera({ target: [28.4, 1.3, -0.7], elevation: 10, azimuth: 0, distance: 10.5 }, 800)
  }
  stands(): void { this.held = false }
}
