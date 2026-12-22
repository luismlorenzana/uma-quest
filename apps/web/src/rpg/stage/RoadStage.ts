// The road you walk, on the HD-2D stage: the country, whoever's walking, whoever's watching, and a camera that keeps up.
import { Vector3 } from 'three'
import { STAND_INS, TOLL_ROAD, type FightId, type Road, type Way } from '@quest/domain/battle'
import type { Walk } from '../walk'
import { buildCountry, type Country } from './country'
import { foeAtlas, foeHeight, heroineAtlas, HEROINE_HEIGHT } from './figures'
import { out, soft, Theatre, type Shot, type TheatreOptions } from './theatre'

const CREWS: Readonly<Record<FightId, readonly { id: string; dx: number; dz: number }[]>> = {
  hands: [{ id: 'hand-1', dx: -0.55, dz: 0.25 }, { id: 'hand-2', dx: 0.6, dz: -0.35 }],
  gate: [{ id: 'hand-3', dx: -0.4, dz: 1.5 }, { id: 'sergeant', dx: 0.1, dz: 0.1 }, { id: 'hand-1', dx: -0.2, dz: -1.35 }, { id: 'hand-2', dx: 1.3, dz: 0.9 }],
}
/** Round the fire, for whoever's waiting there. */
const SEATS = [[53.5, -1.1], [56.4, -1.0], [55.7, -2.1]] as const
const VIEW: Shot = { target: [0, 1.5, -0.4], elevation: 12, azimuth: 0, distance: 16.5 }

export interface RoadStageOptions extends TheatreOptions { road: Road; walk: Walk }

export class RoadStage extends Theatre {
  /** Called each frame before anybody's drawn, with the seconds since the last. */
  onTick: ((dt: number) => void) | null = null
  private readonly country: Country
  private readonly wayOf = new Map<string, Way>(STAND_INS.map((s) => [s.id, s.way]))
  private readonly waiting: string[] = []
  /** Someone else has the camera. */
  private held = false

  constructor(options: RoadStageOptions) {
    const { road, walk } = options, country = buildCountry({ from: 0, to: TOLL_ROAD.end + 8, night: road.party.length === 5, road })
    super(options, country, { ...VIEW, target: [walk.her.x + 1, VIEW.target[1], VIEW.target[2]] })
    this.country = country
    road.party.forEach((id, i) => { const p = walk.follower(i); this.add(id, heroineAtlas(this.wayOf.get(id)!), new Vector3(p.x, 0, p.z), HEROINE_HEIGHT(this.wayOf.get(id)!) + 0.05) })
    for (const fight of ['hands', 'gate'] as const) if (walk.crews[fight]) for (const m of CREWS[fight]) this.add(`${fight}/${m.id}`, foeAtlas(m.id), new Vector3(TOLL_ROAD.fights[fight].x + m.dx, 0, TOLL_ROAD.fights[fight].z + m.dz), foeHeight(m.id) + 0.06)
    if (road.party.length < 5) STAND_INS.filter((s) => !road.party.includes(s.id)).forEach((s, i) => { const [x, z] = SEATS[i]!; this.waiting.push(s.id); this.turn(this.add(s.id, heroineAtlas(s.way), new Vector3(x, 0, z), HEROINE_HEIGHT(s.way) + 0.05).figure, x < 55 ? 1 : -1, false) })
  }
  private get walk(): Walk { return (this.options as RoadStageOptions).walk }

  /** Heroines are drawn facing left, and the Horde facing right. */
  private turn(figure: { actor: { scale: { x: number } } }, facing: 1 | -1, horde: boolean): void { figure.actor.scale.x = (facing === 1) === horde ? 1 : -1 }

  protected tick(t: number, d: number): void {
    this.onTick?.(d)
    const { walk } = this, { road } = walk, step = 1 + (Math.floor(walk.walked / 0.42) % 4)
    road.party.forEach((id, i) => {
      const a = this.actors.get(id)
      if (!a) return
      const p = walk.follower(i), at = a.figure.sprite.position, before = at.x
      at.set(p.x, 0, p.z)
      const moved = walk.moving && (i === 0 || Math.abs(p.x - walk.her.x) + Math.abs(p.z - walk.her.z) > 0.3)
      if (!a.still) this.show(a, moved ? `walk-${((step + i) % 4) + 1}` : 'ready')
      this.turn(a.figure, i === 0 ? walk.facing : Math.abs(p.x - before) > 0.002 ? (p.x > before ? 1 : -1) : walk.her.x >= p.x ? 1 : -1, false)
    })
    for (const fight of ['hands', 'gate'] as const) {
      const c = walk.crews[fight]
      if (!c) continue
      CREWS[fight].forEach((m, i) => {
        const a = this.actors.get(`${fight}/${m.id}`)!, running = c.mood === 'running'
        a.figure.sprite.position.set(c.at.x + m.dx, c.mood === 'startled' ? Math.max(0, Math.sin(Math.min(1, c.since / 0.4) * Math.PI)) * 0.45 : 0, c.at.z + m.dz)
        // While they watch, one of them always has something to say about it.
        this.show(a, running ? `walk-${(Math.floor(t * 7 + i) % 2) + 1}` : c.mood === 'startled' ? 'hurt' : Math.sin(t * 1.4 + i * 2.2) > 0.75 ? 'win' : 'ready')
        this.turn(a.figure, c.facing, true)
      })
    }
    const { fire, chest, pie } = this.country
    fire?.flames.forEach((f, i) => { f.scale.set(1 + 0.12 * Math.sin(t * 11 + i * 2), 1 + 0.16 * Math.sin(t * 9 + i), 1) })
    if (fire && Math.random() < d * 9) this.glow.burst(fire.at, { colours: ['#ffb35a', '#ff7a3a', '#ffe08a'], count: 1, speed: 0.4, up: 1.6, gravity: -0.6, life: 1.4, spread: 0.3 })
    if (chest && !road.opened.includes('chest') && Math.random() < d * 5) this.glow.burst([chest.position.x + (Math.random() - 0.5), 0.6 + Math.random() * 1.2, chest.position.z], { colours: ['#fff6cf', '#ffd35e'], count: 1, speed: 0.15, up: 0.5, gravity: 0, life: 0.9 })
    if (pie?.visible && Math.random() < d * 4) this.glow.burst([pie.position.x, 1.3, pie.position.z], { colours: ['#b9b2a4'], count: 1, speed: 0.08, up: 0.6, gravity: -0.2, life: 1.3 })
    if (Math.random() < d * 2.5) this.glow.burst([walk.her.x + (Math.random() - 0.5) * 16, 0.6 + Math.random() * 2.6, -2 + Math.random() * 5], { colours: [road.party.length === 5 ? '#c8f27a' : '#ffe9b0'], count: 1, speed: 0.4, gravity: 0, life: 2.2 })
    if (this.held) return
    // The camera leads her a little, and looks over the hedge when she's behind it.
    const s = this.shot, back = walk.her.z < -3.1, k = Math.min(1, d * 3.2)
    s.target[0] += (walk.her.x + walk.facing * 1.1 - s.target[0]) * k
    s.target[2] += ((back ? -3.6 : VIEW.target[2]) - s.target[2]) * k
    s.elevation += ((back ? 27 : VIEW.elevation) - s.elevation) * k
    s.distance += ((back ? 15 : VIEW.distance) - s.distance) * k
  }

  /** Where something that isn't a person is on the screen. */
  spot(x: number, y: number, z: number): { x: number; y: number } { return this.on(x, y, z) }

  async spotted(fight: FightId): Promise<void> { const at = this.walk.crews[fight]!.at; this.shake(0.1); this.glow.burst([at.x, 2.7, at.z], { colours: ['#ffdf7a', '#ff9a5a'], count: 18, speed: 1.8, gravity: 0, life: 0.5 }); await this.wait(300) }
  /** They meet: the camera goes in, and the curtain does the rest. */
  async meets(fight: FightId): Promise<void> {
    this.held = true
    const at = this.walk.crews[fight]!.at, x = (at.x + this.walk.her.x) / 2
    this.shake(0.2)
    await this.camera({ target: [x, 1.5, at.z], elevation: 9, azimuth: 0, distance: 8.5 }, 380)
  }
  async opensChest(): Promise<void> {
    const lid = this.country.chest?.getObjectByName('lid'), at = this.country.chest?.position
    if (!lid || !at) return
    await this.tween(420, (k) => { lid.rotation.x = -1.9 * k }, out)
    this.glow.burst([at.x, 0.8, at.z], { colours: ['#fff6cf', '#ffd35e', '#ffb03a'], count: 60, speed: 2.4, up: 2, gravity: 4, life: 1.1 })
  }
  takesPie(): void { const { pie } = this.country; if (pie) pie.visible = false }
  async sits(): Promise<void> {
    this.held = true
    for (const id of this.waiting) { const a = this.actors.get(id)!; a.still = true; this.show(a, 'win') }
    await this.camera({ target: [55, 1.2, -0.7], elevation: 10, azimuth: 0, distance: 10 }, 900)
    for (const id of this.waiting) this.show(this.actors.get(id)!, 'ready')
  }
  async gateRises(): Promise<void> {
    const { beam } = this.country
    if (!beam) return
    beam.rotation.x = 0
    await this.wait(500)
    await this.tween(1100, (k) => { beam.rotation.x = -1.15 * k }, soft)
  }
}
