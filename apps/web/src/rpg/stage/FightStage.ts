// A fight on the HD-2D stage: figures, what the foes hide behind, sparks and the camera. It knows how things look and how long
// they take, and nothing about the rules: the director (../director.ts) tells it what happened.
import {
  AdditiveBlending, BoxGeometry, ConeGeometry, CylinderGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, PointLight, Vector3, type Object3D,
} from 'three'
import type { Cellar, FoeLook, Kind, Road, Way } from '@quest/domain/battle'
import { ARMS } from '@quest/domain/battle'
import { BEER, buildCellar, type CellarSet } from './cellar'
import { buildCountry } from './country'
import { foeAtlas, foeHeight, folkAtlas, folkHeight, heroineAtlas, HEROINE_HEIGHT, neighbourAtlas } from './figures'
import { barrel, box, buildStreet, drawn, flat, planks, TROUGH_AT, type FightSet } from './street'
import { buildTown, YARD } from './town'
import { into, linear, out, soft, Theatre, type Actor, type Shot, type TheatreOptions } from './theatre'

interface Loose { mesh: Object3D; speed: Vector3; spin: Vector3; left: number }
/** What a foe hides behind: a point of shield is a plank of the door, or a dent in a lid. */
interface Cover { group: Group; at: Vector3 }

const COLOURS: Readonly<Record<Kind, readonly string[]>> = {
  sword: ['#ffffff', '#dfeaff'], axe: ['#ffffff', '#ffe3bd'], lance: ['#ffffff', '#ffeec2'], bow: ['#ffffff', '#d7ffd0'], fist: ['#ffffff', '#ffd6e8'],
  fire: ['#ffcf5a', '#ff8a3c', '#ff4f2e'], ice: ['#ffffff', '#9fe4ff', '#5fb4ff'], lightning: ['#ffffff', '#fff27a', '#9ad0ff'], light: ['#ffffff', '#fff0b8', '#ffd35e'], dark: ['#d9a8ff', '#8a4ddb', '#4b2a8c'],
}
const WATER = ['#d9f4ff', '#8fd3ee', '#5fb0d8', '#ffffff']
/** Where everybody stands, by how many there are. */
const HERS: Readonly<Record<number, readonly (readonly [number, number])[]>> = {
  1: [[3.15, 0.35]], 2: [[2.7, 0.75], [4.3, -0.75]], 3: [[2.4, 0.8], [3.7, -0.4], [5, 0.7]], 4: [[2.2, 0.75], [3.3, -0.5], [4.4, 0.75], [5.5, -0.5]], 5: [[1.9, 0.7], [2.9, -0.65], [3.95, 0.7], [4.95, -0.65], [6.0, 0.6]],
}
const THEIRS: Readonly<Record<number, readonly (readonly [number, number])[]>> = { 1: [[-2.95, 0]], 2: [[-2.0, 0.45], [-4.4, -0.55]], 3: [[-1.7, 0.4], [-3.6, -0.6], [-5.3, 0.4]], 4: [[-1.15, 0.6], [-3.0, -0.75], [-4.85, 0.6], [-6.7, -0.7]] }
/** How far up she holds the eel: over her head, and over what's written there. */
const EEL_HIGH = 2.62
const DOOR_AT = new Vector3(-1.72, 0, 0.55)
const ALONE: Shot = { target: [0.1, 1.9, -0.6], elevation: 9.5, azimuth: 0, distance: 20 }
/** More people: a little higher and lower in the frame, so the cards sit under everybody's feet. */
const CROWD: Shot = { target: [0.1, 1.5, -0.6], elevation: 11, azimuth: 0, distance: 20.5 }

export type Place = { kind: 'street' } | { kind: 'town' } | { kind: 'cellar'; x: number; cellar: Cellar } | { kind: 'road'; x: number; night: boolean; road: Pick<Road, 'won' | 'opened' | 'pie'> }
export interface FightStageOptions extends TheatreOptions { place: Place; heroines: readonly { id: string; way: Way }[]; foes: readonly { id: string; look: FoeLook }[] }
const setFor = (p: Place): FightSet => (p.kind === 'street' ? buildStreet() : p.kind === 'town' ? buildTown({ from: YARD - 14, to: YARD + 14, origin: YARD, fight: true })  : p.kind === 'cellar' ? buildCellar({ floor: p.cellar.floor, from: p.x - 15, to: p.x + 15, origin: p.x, fight: true, cellar: p.cellar }) : buildCountry({ from: p.x - 15, to: p.x + 15, origin: p.x, night: p.night, fight: true, road: p.road }))

export class FightStage extends Theatre {
  private readonly wide: Shot
  private readonly covers = new Map<string, Cover>()
  private readonly barrels = new Map<string, Object3D>()
  private readonly trough: Group | null = null
  private readonly crown: Group
  private readonly crownLight = new PointLight('#ffd36a', 0, 9, 1.7)
  private readonly loose: Loose[] = []
  private raised = false
  /** Whoever's dripping. */
  private readonly wet = new Set<string>()

  constructor(options: FightStageOptions) {
    const wide = options.heroines.length > 1 ? CROWD : ALONE
    super(options, setFor(options.place), wide)
    this.wide = wide
    options.heroines.forEach((h, i) => { const [x, z] = HERS[options.heroines.length]![i]!; this.add(h.id, heroineAtlas(h.way), new Vector3(x, 0, z), HEROINE_HEIGHT(h.way) + 0.05) })
    options.foes.forEach((f, i) => { const [x, z] = THEIRS[options.foes.length]![i]!; this.add(f.id, foeAtlas(f.id), new Vector3(x, 0, z), foeHeight(f.id) + 0.06) })
    if (options.place.kind === 'street' || options.place.kind === 'town') [[-1.0, -3.4], [0.4, -3.65], [1.6, -3.5], [4.4, -3.2]].forEach(([x, z], i) => this.add(`neighbour-${i}`, neighbourAtlas(i), new Vector3(x, 0.16, z), 1.7))
    for (const f of options.foes) {
      const cover: Cover = { group: new Group(), at: new Vector3() }
      this.root.add(cover.group); this.covers.set(f.id, cover)
      if (f.look === 'bruiser') this.trough = this.makeTrough()
      this.hang(f.id)
    }
    this.crown = this.makeCrown()
    if (this.trough) this.root.add(this.trough)
    this.root.add(this.crown)
    if (options.heroines.length > 1) { this.crown.visible = true; this.crown.position.set(7.4, 1.9, 1.9); this.crownLight.intensity = 2.2 }
  }

  // --- What happens -------------------------------------------------------------------------------------------------

  /** You come round the corner. Nobody's drawn holding it: it's the Crown they look at. */
  async crownArrives(): Promise<void> {
    this.crown.visible = true
    this.crown.position.set(8.6, 2.6, 2.4)
    void this.camera({ target: [1.4, 1.8, -0.4], elevation: 10, azimuth: 0, distance: 16.5 }, 500)
    await this.tween(650, (k) => { this.crown.position.set(8.6 - 3.3 * k, 2.6 - 0.45 * k, 2.4); this.crownLight.intensity = 9 * k }, out)
    const at = this.crown.position
    this.glow.burst([at.x, at.y, at.z], { colours: ['#fff6cf', '#ffd35e', '#ffb03a'], count: 60, speed: 3.2, gravity: 0.8, life: 1.1 })
    this.crowd('win')
    await this.wait(420)
    await this.camera(this.wide, 420)
    this.crownLight.intensity = 2.2
    this.crowd('ready')
  }

  /** She gets into place for her hits. */
  async approach(id: string, kind: Kind, focus: number, foe: string): Promise<void> {
    const a = this.actors.get(id)!, close = isMelee(kind)
    if (focus) {
      this.glow.burst([a.home.x, 0.4, a.home.z], { colours: ['#ffe9a8', '#ffcf5c', '#ff9d4a'], count: 14 * focus, speed: 1.1, up: 2.6, gravity: -1, life: 0.8, spread: 0.6 })
      void this.camera({ target: [0.5, 1.7, -0.5], elevation: 10 - focus, azimuth: 0, distance: 18.5 - focus * 1.1 }, 260)
    }
    this.show(a, close || kind === 'bow' ? 'windup' : 'cast')
    if (close) { const b = this.actors.get(foe)!; await this.move(a, new Vector3(b.home.x + (this.trough ? 2.8 : 1.75), 0, b.home.z + 0.35), 200, out) }
    else {
      if (!ARMS.includes(kind as never)) this.glow.burst([a.home.x - 0.5, 1.35, a.home.z], { colours: COLOURS[kind], count: 18, speed: 0.8, gravity: -0.6, life: 0.5 })
      await this.wait(230)
    }
  }

  /** One hit landing. `plank`: a point comes off the shield. */
  async hit(id: string, foe: string, h: { kind: Kind; weak: boolean; broken: boolean; plank: boolean }): Promise<void> {
    const a = this.actors.get(id)!, b = this.actors.get(foe)!
    const cover = this.covers.get(foe)!, on = h.broken || !cover.group.children.length ? new Vector3(b.home.x + 0.35, h.broken ? 0.9 : 1.4, b.home.z + 0.6) : new Vector3(cover.at.x + 0.15, 1.2, cover.at.z + 0.2)
    if (isMelee(h.kind)) { this.show(a, 'strike'); void this.slash(on, COLOURS[h.kind][1]!) } else await this.fly(a, on, h.kind)
    const colours = COLOURS[h.kind]
    if (h.weak || h.broken) {
      this.glow.burst(on, { colours, count: h.broken ? 46 : 30, speed: h.broken ? 5 : 3.8, up: 1.2, gravity: 5, life: 0.55 })
      this.light(on, colours[1]!, h.broken ? 34 : 20)
    }
    if (h.plank) this.chip(foe)
    else if (!h.broken) this.solid.burst(on, { colours: ['#d8b07a', '#8a5c37', '#ffffff'], count: 7, speed: 2.2, up: 1, life: 0.4 })
    if (h.broken || h.plank) this.show(b, h.broken ? 'broken' : this.lifting(foe) ? 'lift' : 'hurt')
    void this.shove(b, h.broken ? 0.22 : h.weak ? 0.12 : 0.03)
    this.shake(h.broken ? 0.16 : h.weak ? 0.08 : 0.03)
    this.freeze(h.broken ? 110 : h.weak ? 70 : 30)
    await this.wait(isMelee(h.kind) ? 170 : 130)
    if (isMelee(h.kind)) this.show(a, 'windup')
  }

  async backHome(id: string): Promise<void> {
    const a = this.actors.get(id)!
    for (const { id: foe } of this.fight.foes) this.rest(foe)
    await this.move(a, a.home, 230, soft)
    this.show(a, 'ready')
    void this.camera(this.wide, 380)
  }

  /** Several at once: one held breath, and every lid in the air. */
  private async breaksAll(foes: readonly string[]): Promise<void> {
    for (const foe of foes) { this.drop(foe); this.dropEel(foe) }
    this.grey(true); this.freeze(260)
    await this.wait(260)
    this.grey(false); this.shake(0.4)
    for (const foe of foes) {
      const b = this.actors.get(foe)!, keg = this.barrels.get(foe)
      this.show(b, 'broken'); b.still = true
      if (keg) { this.barrels.delete(foe); this.splinters(new Vector3(b.home.x, 1.6, b.home.z + 0.3), 60); keg.removeFromParent() }
    }
    await this.wait(420)
  }

  async breaks(foes: readonly string[]): Promise<void> {
    if (foes.length !== 1) return this.breaksAll(foes)
    const foe = foes[0]!, b = this.actors.get(foe)!, wet = this.raised && !!this.trough, keg = this.barrels.get(foe)
    this.drop(foe); this.dropEel(foe)
    void this.camera({ target: [b.home.x + 0.35, 1.5, -0.2], elevation: 8, azimuth: -7, distance: this.trough ? 12.5 : 14.5 }, 140)
    this.grey(true)
    const quick = this.trough ? 330 : 210
    this.freeze(quick)
    await this.wait(quick)
    this.grey(false)
    this.show(b, 'broken'); b.still = true
    this.shake(0.3)
    if (wet) {
      const trough = this.trough!
      this.raised = false
      await this.tween(190, (k) => { trough.position.set(b.home.x + 0.1, 2.75 - 1.5 * k, 0.1); trough.rotation.z = 2.9 * k }, into)
      this.splash(new Vector3(b.home.x, 1.1, 0.3))
      this.crowd('win')
      await this.tween(260, (k) => { trough.position.set(b.home.x - 0.1 - 1.5 * k, 1.25 + 0.5 * Math.sin(Math.PI * k) - 0.95 * k, -0.5); trough.rotation.z = 2.9 + 0.24 * k }, linear)
    } else if (keg) {
      this.barrels.delete(foe)
      await this.tween(200, (k) => { keg.position.y = 2.5 - 1.2 * k; keg.rotation.z = 1.4 * k }, into)
      this.splinters(new Vector3(b.home.x, 1.1, b.home.z + 0.3), 70); this.shake(0.24)
      keg.removeFromParent()
    } else await this.wait(this.trough ? 200 : 60)
    await this.wait(this.trough ? 260 : 120)
    void this.camera(this.wide, 420)
    await this.wait(this.trough ? 160 : 60)
    this.crowd('ready')
  }

  /** She's up again, with something new to hide behind. */
  async comesBack(foe: string): Promise<void> {
    const b = this.actors.get(foe)!, { group } = this.covers.get(foe)!
    b.still = false
    this.show(b, 'ready')
    if (this.trough) { this.trough.rotation.z = 0; this.trough.position.set(...TROUGH_AT) }
    this.hang(foe)
    await this.tween(220, (k) => { group.position.y = 1.4 * (1 - k) }, out)
    this.shake(0.06)
  }

  async lifts(foe: string): Promise<void> {
    const b = this.actors.get(foe)!, trough = this.trough!, from = trough.position.clone()
    void this.camera({ target: [-1.7, 2.2, -0.5], elevation: 7, azimuth: -5, distance: 16 }, 360)
    this.show(b, 'shove')
    await this.wait(160)
    this.show(b, 'lift')
    await this.tween(430, (k) => { trough.position.set(from.x + (b.home.x - from.x) * k, from.y + (2.78 - from.y) * k + Math.sin(k * Math.PI) * 1.1, from.z + (0.05 - from.z) * k); trough.rotation.z = Math.sin(k * Math.PI) * 0.3 }, soft)
    this.raised = true
    this.solid.burst([b.home.x, 3.1, 0.2], { colours: WATER, count: 40, speed: 1.8, up: 1.6, life: 0.9, spread: 0.8 })
    this.shake(0.1)
    await this.wait(420)
    void this.camera(this.wide, 420)
  }

  async holds(foe: string): Promise<void> {
    const b = this.actors.get(foe)!
    await this.tween(520, (k) => { this.trough!.position.y = 2.78 + Math.abs(Math.sin(k * Math.PI * 2)) * 0.16; b.figure.sprite.position.y = Math.abs(Math.sin(k * Math.PI * 2)) * 0.07 }, linear)
    this.solid.burst([b.home.x, 3.05, 0.2], { colours: WATER, count: 18, speed: 1.2, up: 1, life: 0.8, spread: 0.8 })
  }

  /** She comes over, hits, and goes back. The orc brings her door. */
  async shoves(foe: string, id: string): Promise<void> {
    const b = this.actors.get(foe)!, a = this.actors.get(id)!, { group } = this.covers.get(foe)!, reach = this.trough ? 1.6 : 1.15
    const near = new Vector3(a.home.x - reach, 0, this.trough ? 0.1 : a.home.z - 0.12), far = near.x - b.home.x, deep = near.z - b.home.z
    this.show(b, 'shove')
    void this.tween(230, (k) => { group.position.set(far * k, 0, deep * k) }, into)
    await this.move(b, near, 230, into)
    this.hurts(id, 0.35)
    await this.wait(150)
    void this.tween(300, (k) => { group.position.set(far * (1 - k), 0, deep * (1 - k)) }, soft)
    await this.move(b, b.home, 300, soft)
    this.rest(foe)
  }

  /** The sergeant picks up a barrel, and looks at somebody. */
  async heaves(foe: string, id: string): Promise<void> {
    const b = this.actors.get(foe)!, keg = barrel(b.home.x - 1.2, b.home.z - 0.6)
    this.root.add(keg); this.barrels.set(foe, keg)
    this.show(b, 'shove')
    await this.wait(120)
    this.show(b, 'lift')
    await this.tween(360, (k) => { keg.position.set(b.home.x - 1.2 * (1 - k), 0.48 + 2.05 * k + Math.sin(k * Math.PI) * 0.7, b.home.z); keg.rotation.z = Math.sin(k * Math.PI) * 0.6 }, soft)
    this.shake(0.08)
    const a = this.actors.get(id)!
    this.glow.burst([a.home.x, a.height + 0.35, a.home.z], { colours: ['#ff8a6a', '#ffd0b0'], count: 14, speed: 1.2, gravity: 0, life: 0.6 })
    await this.wait(260)
  }
  async throwsBarrel(foe: string, id: string): Promise<void> {
    const b = this.actors.get(foe)!, a = this.actors.get(id)!, keg = this.barrels.get(foe)
    this.barrels.delete(foe)
    this.show(b, 'shove')
    if (keg) {
      const from = keg.position.clone()
      await this.tween(330, (k) => { keg.position.set(from.x + (a.home.x - from.x) * k, from.y + Math.sin(k * Math.PI) * 1.2 - (from.y - 1.1) * k, from.z + (a.home.z + 0.2 - from.z) * k); keg.rotation.z = -9 * k }, linear)
      keg.removeFromParent()
    }
    this.splinters(new Vector3(a.home.x, 1.1, a.home.z + 0.3), 90)
    this.hurts(id, 0.6); this.shake(0.36); this.freeze(110)
    await this.wait(330)
    this.rest(foe)
  }

  // --- Water, and what lives in it ---------------------------------------------------------------------------------

  /** Who's Soaked, as the rules have it. The floor does it quietly, and a towel doesn't. */
  drips(ids: readonly string[]): void { this.wet.clear(); for (const id of ids) this.wet.add(id) }
  /** Lightning looking for somebody else who's wet. */
  async jumps(from: string, to: string): Promise<void> {
    const a = this.actors.get(from)!.home, b = this.actors.get(to)!.home
    const map = drawn(96, 24, (g) => { g.fillStyle = '#fff'; let y = 12; for (let x = 0; x < 96; x += 5) { const n = 5 + Math.random() * 14; g.fillRect(x, Math.min(y, n), 2, Math.abs(n - y) + 2); g.fillRect(x, n, 6, 3); y = n } })
    const arc = new Mesh(new PlaneGeometry(Math.max(1, a.distanceTo(b)), 0.9), new MeshBasicMaterial({ map, color: '#bfeaff', transparent: true, blending: AdditiveBlending, depthWrite: false, side: DoubleSide, fog: false }))
    arc.position.set((a.x + b.x) / 2, 0.75, Math.max(a.z, b.z) + 0.45)
    this.root.add(arc)
    this.glow.burst([b.x, 0.3, b.z + 0.3], { colours: COLOURS.lightning, count: 26, speed: 3.4, up: 2.6, gravity: 5, life: 0.5 }); this.light(new Vector3(b.x, 1, b.z), '#9ad0ff', 22); this.shake(0.1)
    void this.tween(260, (k) => { (arc.material as MeshBasicMaterial).opacity = 1 - k * k; arc.scale.y = 1 + 0.5 * Math.random() }, linear).then(() => { arc.removeFromParent(); arc.geometry.dispose(); arc.material.dispose(); map.dispose() })
    this.show(this.actors.get(to)!, 'hurt')
    await this.wait(90)
  }
  /** Out comes the eel, and it isn't pleased. */
  async fishes(foe: string): Promise<void> {
    const b = this.actors.get(foe)!, eel = this.eel ??= this.makeEel()
    this.show(b, 'shove'); await this.wait(180)
    eel.visible = true; this.show(b, 'lift')
    await this.tween(420, (k) => { eel.position.set(b.home.x, 0.9 + EEL_HIGH * k, b.home.z + 0.5); eel.rotation.z = Math.sin(k * 14) * 0.3 }, out)
    this.raisedEel = foe; this.shake(0.12); this.light(new Vector3(b.home.x, 2.6, b.home.z), '#8ff4ff', 20)
    this.glow.burst([b.home.x, 2.7, b.home.z + 0.3], { colours: ['#ffffff', '#8ff4ff', '#fff27a'], count: 50, speed: 3, up: 1.4, gravity: 3, life: 0.7 })
    await this.wait(300)
  }
  /** It goes in the beer. Everybody finds out who's standing in it. */
  async eels(foe: string, flooded: boolean): Promise<void> {
    const b = this.actors.get(foe)!, eel = this.eel
    this.raisedEel = null
    this.show(b, 'shove')
    if (eel) { const from = eel.position.clone(); await this.tween(230, (k) => { eel.position.set(from.x + 2.4 * k, from.y + Math.sin(k * Math.PI) * 0.8 - 2.3 * k, 0.6); eel.rotation.z = -7 * k }, into) }
    if (flooded) this.splash(new Vector3(b.home.x + 2.4, 0.3, 0.6), BEER.drops)
    this.freeze(150); this.shake(flooded ? 0.5 : 0.22)
    const reach = flooded ? [-7, -4.6, -2.4, 0, 2.2, 4.4, 6.4] : [1.4]
    for (const x of reach) { this.glow.burst([x, 0.2, 0.4 + Math.random()], { colours: ['#ffffff', '#8ff4ff', '#fff27a'], count: flooded ? 34 : 18, speed: 3, up: 3.6, gravity: 5, life: 0.7, spread: 0.8 }); this.light(new Vector3(x, 0.8, 0.8), '#8ff4ff', flooded ? 34 : 14) }
    await this.wait(260)
    if (eel) eel.visible = false
    this.rest(foe)
  }
  /** She's let go of it. It's gone back in its tub, in a temper. */
  private dropEel(foe: string): void { if (this.raisedEel !== foe || !this.eel) return; this.raisedEel = null; this.eel.visible = false; const { home } = this.actors.get(foe)!; this.glow.burst([home.x, 2.5, home.z], { colours: ['#ffffff', '#8ff4ff'], count: 40, speed: 3, up: 1.5, gravity: 4, life: 0.7 }) }
  /** One of her own got it. */
  zapped(foe: string): void {
    const b = this.actors.get(foe)!
    this.show(b, 'hurt'); this.chip(foe)
    this.glow.burst([b.home.x, 1.2, b.home.z + 0.3], { colours: ['#ffffff', '#8ff4ff'], count: 28, speed: 2.6, up: 1.4, gravity: 3, life: 0.6 })
  }
  /** The washerwoman comes down to help. She's brought her own. */
  async guestComes(): Promise<void> {
    if (this.actors.has('guest')) return
    const a = this.add('guest', folkAtlas('washerwoman'), new Vector3(8.6, 0, 1.5), folkHeight('washerwoman') + 0.05)
    await this.move(a, new Vector3(6.9, 0, 1.55), 480, soft); a.home.set(6.9, 0, 1.55)
    this.show(a, 'win'); await this.wait(320); this.show(a, 'ready')
  }
  async towels(foe: string, leaves: boolean): Promise<void> {
    const a = this.actors.get('guest'), b = this.actors.get(foe)!
    if (!a) return
    this.show(a, 'cast')
    const towel = new Mesh(new PlaneGeometry(1.0, 0.7), new MeshStandardMaterial({ color: '#f4efe2', side: DoubleSide, roughness: 1 })), from = new Vector3(a.home.x - 0.5, 1.5, a.home.z)
    this.root.add(towel)
    await this.tween(360, (k) => { towel.position.lerpVectors(from, new Vector3(b.home.x + 0.1, 1.7, b.home.z + 0.4), k); towel.position.y += Math.sin(k * Math.PI) * 1.4; towel.rotation.set(k * 5, 0, k * 9) }, linear)
    this.splash(new Vector3(b.home.x, 1.5, b.home.z + 0.4)); this.shake(0.12); this.show(b, this.lifting(foe) ? 'lift' : 'hurt')
    await this.wait(240)
    towel.removeFromParent(); towel.geometry.dispose(); towel.material.dispose()
    this.show(a, 'ready'); this.rest(foe)
    if (leaves) { await this.move(a, new Vector3(9.4, 0, 1.6), 420, into); this.remove('guest') }
  }

  /** Busy with the pie. */
  async eats(foe: string): Promise<void> {
    const b = this.actors.get(foe)!
    this.show(b, 'eat')
    this.solid.burst([b.home.x + 0.4, 1.1, b.home.z + 0.3], { colours: ['#e8b45a', '#c98a3a', '#fff0c8'], count: 12, speed: 1.2, up: 1, life: 0.5 })
    await this.wait(420)
  }
  async heals(by: string, whom: readonly string[]): Promise<void> {
    this.show(this.actors.get(by)!, 'cast')
    for (const id of whom) { const a = this.actors.get(id)!; this.glow.burst([a.home.x, 0.5, a.home.z], { colours: ['#c9ffb8', '#7fe08c', '#fff6c4'], count: 26, speed: 0.7, up: 2.2, gravity: -0.8, life: 0.9, spread: 0.45 }) }
    await this.wait(480)
    this.show(this.actors.get(by)!, 'ready')
  }
  async cheers(by: string, whom: readonly string[]): Promise<void> {
    this.show(this.actors.get(by)!, 'win')
    for (const id of whom) { const a = this.actors.get(id)!; this.glow.burst([a.home.x, 0.3, a.home.z], { colours: ['#ffb35a', '#ff6f4a', '#ffe08a'], count: 24, speed: 0.8, up: 3, gravity: -1, life: 0.8, spread: 0.45 }) }
    await this.wait(520)
    this.show(this.actors.get(by)!, 'ready')
  }
  async braces(id: string): Promise<void> {
    const a = this.actors.get(id)!
    this.show(a, 'guard')
    this.glow.burst([a.home.x - 0.4, 1.1, a.home.z + 0.2], { colours: ['#bfe0ff', '#ffffff'], count: 18, speed: 1.4, gravity: 0, life: 0.5 })
    await this.wait(260)
  }
  /** Her turn begins, so she isn't bracing any more. */
  relax(id: string): void { const a = this.actors.get(id); if (a && !a.still) this.show(a, 'ready') }

  async throws(foe: string, id: string): Promise<void> {
    const b = this.actors.get(foe)!, a = this.actors.get(id)!, trough = this.trough!, from = trough.position.clone()
    this.raised = false
    void this.camera({ target: [1.2, 1.7, -0.3], elevation: 8, azimuth: 5, distance: 14.5 }, 300)
    this.show(b, 'shove')
    await this.tween(330, (k) => { trough.position.set(from.x + (a.home.x - from.x) * k, from.y + Math.sin(k * Math.PI) * 0.9 - 1.7 * k, 0.2); trough.rotation.z = -2.6 * k }, into)
    this.splash(new Vector3(a.home.x, 1.1, 0.5))
    this.hurts(id, 0.6)
    this.shake(0.38); this.freeze(130)
    await this.tween(330, (k) => { trough.position.set(a.home.x + 0.4 + 1.3 * k, 1.05 + 0.5 * Math.sin(Math.PI * k) - 0.75 * k, -0.4); trough.rotation.z = -2.6 - 0.54 * k }, linear)
    await this.wait(200)
    this.show(b, 'ready')
    void this.camera(this.wide, 420)
    // Somebody always puts it back.
    trough.rotation.z = 0; trough.position.set(...TROUGH_AT)
  }

  hurts(id: string, far: number): void {
    const a = this.actors.get(id)!
    this.show(a, 'hurt')
    this.shake(0.12 + far * 0.3)
    this.solid.burst([a.home.x - 0.2, 1.1, a.home.z + 0.3], { colours: ['#ffffff', '#ffd9c0'], count: 10, speed: 2.4, up: 1, life: 0.35 })
    void this.shove(a, far).then(() => { if (!a.still) this.show(a, 'ready') })
  }

  async kneels(id: string): Promise<void> {
    const a = this.actors.get(id)!
    a.still = true
    if (this.fight.heroines.length === 1) void this.camera({ target: [2.2, 1.3, 0], elevation: 9, azimuth: 6, distance: 12.5 }, 500)
    await this.wait(200)
    this.show(a, 'kneel')
    await this.wait(this.fight.heroines.length === 1 ? 700 : 300)
  }

  /** A foe's had enough: she sits down where she is. */
  async beaten(foe: string): Promise<void> {
    const b = this.actors.get(foe)!
    this.drop(foe)
    this.wet.delete(foe); this.dropEel(foe)
    this.barrels.get(foe)?.removeFromParent(); this.barrels.delete(foe)
    b.still = true
    this.show(b, 'down')
    this.glow.burst([b.home.x, 1.2, b.home.z + 0.3], { colours: ['#fff2c4', '#ffd35e'], count: 24, speed: 2.4, up: 1.4, gravity: 4, life: 0.7 })
    await this.wait(220)
  }

  async ends(won: boolean): Promise<void> {
    const { heroines, foes } = this.fight, alone = heroines.length === 1
    if (won) {
      for (const f of foes) { const b = this.actors.get(f.id)!; b.still = true; this.show(b, 'down') }
      for (const h of heroines) { const a = this.actors.get(h.id)!; if (!a.still) this.show(a, 'win') }
      this.crowd('win')
      const x = heroines.reduce((n, h) => n + this.actors.get(h.id)!.home.x, 0) / heroines.length
      for (let i = 0; i < 3; i++) this.glow.burst([x - 1 + i, 2.3, 0.3], { colours: ['#ffe9a8', '#ffd35e', '#ff9db0', '#a8e0ff'], count: 34, speed: 3.6, up: 2.4, gravity: 3.4, life: 1.7 })
      void this.camera(alone ? { target: [1.4, 1.75, -0.5], elevation: 10, azimuth: 4, distance: 15 } : { target: [1.6, 1.6, -0.5], elevation: 10, azimuth: 4, distance: 17.5 }, 1200)
    } else {
      for (const f of foes) { const b = this.actors.get(f.id)!; if (!b.still) this.show(b, 'win') }
      void this.camera({ target: [-0.6, 1.8, -0.5], elevation: 9, azimuth: -4, distance: alone ? 16 : 18 }, 1200)
    }
    await this.wait(900)
  }

  // --- How it moves -------------------------------------------------------------------------------------------------

  private get fight(): FightStageOptions { return this.options as FightStageOptions }
  private eel: Group | null = null
  private raisedEel: string | null = null
  private makeEel(): Group {
    const g = new Group(), skin = new MeshStandardMaterial({ color: '#3f8f9a', roughness: 0.3, emissive: '#5fe6ff', emissiveIntensity: 0.9 })
    for (let i = 0; i < 7; i++) { const part = new Mesh(new CylinderGeometry(0.13 - i * 0.012, 0.14 - i * 0.012, 0.34, 9), skin); part.position.set(-0.95 + i * 0.32, Math.sin(i * 1.3) * 0.13, 0); part.rotation.z = Math.PI / 2 + Math.cos(i * 1.3) * 0.4; g.add(part) }
    const eye = new MeshBasicMaterial({ color: '#ffffff' }); for (const z of [-0.09, 0.09]) g.add(box(0.07, 0.07, 0.05, eye, -1.05, 0.06, z))
    g.visible = false; g.scale.setScalar(1.45); this.root.add(g)
    return g
  }
  private lifting(foe: string): boolean { return this.barrels.has(foe) || this.raisedEel === foe || (this.raised && this.fight.foes[0]!.id === foe) }
  /** Back to how she stands when nothing's happening to her. */
  private rest(foe: string): void { const b = this.actors.get(foe)!; if (!b.still) this.show(b, this.lifting(foe) ? 'lift' : 'ready') }

  protected tick(t: number, d: number): void {
    for (const l of [...this.loose]) {
      l.speed.y -= 13 * d; l.mesh.position.addScaledVector(l.speed, d)
      l.mesh.rotation.x += l.spin.x * d; l.mesh.rotation.y += l.spin.y * d; l.mesh.rotation.z += l.spin.z * d
      if (l.mesh.position.y < 0.06 && l.speed.y < 0) { l.mesh.position.y = 0.06; l.speed.set(l.speed.x * 0.4, -l.speed.y * 0.3, l.speed.z * 0.4); l.spin.multiplyScalar(0.3); l.mesh.rotation.x *= 0.2 }
      l.left -= d
      if (l.left < 0.5) l.mesh.scale.setScalar(Math.max(0.001, l.left * 2))
      if (l.left <= 0) { l.mesh.removeFromParent(); this.loose.splice(this.loose.indexOf(l), 1) }
    }
    for (const id of this.wet) { const a = this.actors.get(id); if (a && Math.random() < d * 9) { const p = a.figure.sprite.position; this.solid.burst([p.x + (Math.random() - 0.5) * 0.7, 0.9 + Math.random() * (a.height - 0.9), p.z + 0.25], { colours: BEER.drops, count: 1, speed: 0.08, gravity: 7, life: 0.5 }) } }
    if (this.raisedEel && this.eel) { const b = this.actors.get(this.raisedEel)!; this.eel.position.set(b.home.x, 0.9 + EEL_HIGH + Math.sin(t * 9) * 0.06, b.home.z + 0.5); this.eel.rotation.z = Math.sin(t * 17) * 0.16; if (Math.random() < d * 16) this.glow.burst([b.home.x + (Math.random() - 0.5) * 2.6, 0.8 + EEL_HIGH, b.home.z + 0.5], { colours: ['#8ff4ff', '#fff27a'], count: 1, speed: 1.4, up: 0.6, gravity: 2, life: 0.4 }) }
    const cave = this.set as Partial<CellarSet>
    if (cave.water) (cave.water.material as MeshStandardMaterial).map!.offset.set(t * 0.012, Math.sin(t * 0.5) * 0.02)
    if (cave.eel) cave.eel.light.intensity = this.raisedEel ? 2 : 9 * (Math.sin(t * 3.1) > 0.93 ? 2.6 : 1)
    if (this.crown.visible) { this.crown.rotation.y = t * 0.8; this.crown.position.y += Math.sin(t * 1.9) * 0.0016; this.crownLight.position.copy(this.crown.position).add(new Vector3(-0.4, 0.3, 1)) }
    if (this.raised && Math.random() < d * 7) this.solid.burst([this.actors.get(this.fight.foes[0]!.id)!.home.x + (Math.random() - 0.5) * 1.5, 2.6, 0.35], { colours: WATER, count: 1, speed: 0.2, life: 0.8 })
    if (Math.random() < d * 2.2) this.glow.burst([(Math.random() - 0.5) * 16, 2.5 + Math.random() * 3, -2 + Math.random() * 4], { colours: ['#ffdf9e'], count: 1, speed: 0.35, gravity: 0.12, life: 3 })
  }

  /** The neighbours, when there are any. */
  private crowd(pose: string): void {
    for (const [id, a] of this.actors) if (id.startsWith('neighbour')) { this.show(a, pose); if (pose === 'win') void this.tween(420 + a.breath * 30, (k) => { a.figure.sprite.position.y = a.home.y + Math.abs(Math.sin(k * Math.PI * 2)) * 0.22 }, linear) }
  }
  /** Knocked away from the other side, and back. */
  private async shove(a: Actor, far: number): Promise<void> {
    const x = a.figure.sprite.position.x, way = a.home.x > 0 ? 1 : -1
    await this.tween(260, (k) => { a.figure.sprite.position.x = x + way * far * Math.sin(k * Math.PI) }, out)
  }

  private async slash(at: Vector3, colour: string): Promise<void> {
    const map = drawn(64, 64, (g) => { g.strokeStyle = '#fff'; g.lineCap = 'round'; for (let i = 0; i < 5; i++) { g.globalAlpha = 1 - i * 0.18; g.lineWidth = 9 - i * 1.6; g.beginPath(); g.arc(8 - i, 32, 26 - i * 1.5, -1.15 + i * 0.12, 1.15 - i * 0.1); g.stroke() } })
    const mesh = new Mesh(new PlaneGeometry(2.3, 2.3), new MeshBasicMaterial({ map, color: colour, transparent: true, blending: AdditiveBlending, depthWrite: false, side: DoubleSide, fog: false }))
    mesh.position.copy(at).setZ(at.z + 0.25); mesh.rotation.z = Math.PI + (Math.random() - 0.5) * 0.9
    this.root.add(mesh)
    await this.tween(170, (k) => { mesh.scale.setScalar(0.7 + 0.6 * k); (mesh.material as MeshBasicMaterial).opacity = 1 - k * k }, out)
    mesh.removeFromParent(); mesh.geometry.dispose(); mesh.material.dispose(); map.dispose()
  }

  /** An arrow or a spell crosses the street; lightning and light come down instead. */
  private async fly(a: Actor, to: Vector3, kind: Kind): Promise<void> {
    const colours = COLOURS[kind]
    this.show(a, kind === 'bow' ? 'strike' : 'cast')
    if (kind === 'lightning' || kind === 'light') {
      const map = drawn(16, 64, (g) => { g.fillStyle = '#fff'; if (kind === 'light') { g.globalAlpha = 0.5; g.fillRect(2, 0, 12, 64); g.globalAlpha = 1; g.fillRect(5, 0, 6, 64) } else { let x = 8; for (let y = 0; y < 64; y += 4) { g.fillRect(x, y, 3, 5); x = Math.max(2, Math.min(12, x + (Math.random() > 0.5 ? 3 : -3))) } } })
      const beam = new Mesh(new PlaneGeometry(kind === 'light' ? 1.3 : 1.1, 7), new MeshBasicMaterial({ map, color: colours[1], transparent: true, blending: AdditiveBlending, depthWrite: false, fog: false }))
      beam.position.set(to.x, 3.5 + to.y - 0.6, to.z + 0.2)
      this.root.add(beam)
      void this.tween(kind === 'light' ? 320 : 190, (k) => { (beam.material as MeshBasicMaterial).opacity = 1 - k; beam.scale.x = 1 + (kind === 'light' ? 0.5 : -0.4) * k }, linear).then(() => { beam.removeFromParent(); beam.geometry.dispose(); beam.material.dispose(); map.dispose() })
      await this.wait(70)
      return
    }
    const from = new Vector3(a.home.x - 0.7, 1.35, a.home.z + 0.1)
    const bolt = new Mesh(new BoxGeometry(kind === 'bow' ? 0.9 : 0.34, kind === 'bow' ? 0.06 : 0.34, 0.06), new MeshBasicMaterial({ color: colours[1], fog: false }))
    this.root.add(bolt)
    await this.tween(200, (k) => { bolt.position.lerpVectors(from, to, k); bolt.position.y += Math.sin(k * Math.PI) * 0.35; if (kind !== 'bow') { bolt.rotation.z = k * 9; this.glow.burst(bolt.position, { colours, count: 2, speed: 0.5, gravity: 0, life: 0.3 }) } }, linear)
    bolt.removeFromParent(); bolt.geometry.dispose(); bolt.material.dispose()
  }

  private splash(at: Vector3, colours: readonly string[] = WATER): void {
    this.solid.burst(at, { colours, count: 170, speed: 4.6, up: 3.4, gravity: 11, life: 1.2, spread: 0.7 })
    this.glow.burst(at, { colours: ['#bfeaff', '#ffffff'], count: 40, speed: 3.2, up: 2.4, gravity: 9, life: 0.6 })
    this.light(at, '#bfeaff', 16)
  }

  // --- Things -------------------------------------------------------------------------------------------------------

  private splinters(at: Vector3, count: number): void { this.solid.burst(at, { colours: ['#c98f56', '#8a5c37', '#5b3a22', '#f0d8a8', '#57525e'], count, speed: 4.2, up: 2.6, life: 1 }) }

  /** The orc has the pub's door, a plank a point. Everybody else has the lid of something. */
  private hang(foe: string): void {
    const cover = this.covers.get(foe)!, { group } = cover, { home } = this.actors.get(foe)!
    while (group.children.length) group.remove(group.children[0]!)
    group.position.set(0, 0, 0); group.rotation.z = 0
    if (this.trough) {
      cover.at.copy(DOOR_AT)
      const turn = 0.5, across = new Vector3(Math.cos(turn), 0, -Math.sin(turn))
      for (let i = 0; i < 4; i++) {
        const wood = new MeshStandardMaterial({ map: planks(30 + i, 12, 78, i % 2 ? '#9a6638' : '#85552d'), roughness: 0.95 })
        const p = box(0.31, 2.05, 0.09, wood, DOOR_AT.x + across.x * (i - 1.5) * 0.32, 1.06, DOOR_AT.z + across.z * (i - 1.5) * 0.32)
        p.rotation.y = turn
        for (const y of [-0.62, 0.62]) p.add(box(0.33, 0.12, 0.13, new MeshStandardMaterial({ color: '#4a4650', roughness: 0.5, metalness: 0.4 }), 0, y, 0))
        group.add(p)
      }
      return
    }
    cover.at.set(home.x + 0.62, 0, home.z + 0.28)
    const boss = foe === 'sergeant' || foe === 'cooper' || foe === 'brewer', r = boss ? 0.62 : 0.47, lid = new Group()
    const face = boss ? flat(planks(52, 32, 32, '#8f5a34')) : new MeshStandardMaterial({ color: ['#a9b2bf', '#c98f56', '#8f9aa8'][foe.charCodeAt(foe.length - 1) % 3], roughness: 0.4, metalness: boss ? 0 : 0.35 })
    const disc = new Mesh(new CylinderGeometry(r, r, 0.07, 22), face), rim = new Mesh(new CylinderGeometry(r + 0.05, r + 0.05, 0.05, 22, 1, true), new MeshStandardMaterial({ color: '#3d3842', roughness: 0.5, side: DoubleSide })), knob = new Mesh(new CylinderGeometry(0.1, 0.13, 0.12, 10), new MeshStandardMaterial({ color: boss ? '#d8a93a' : '#4a3a34', roughness: 0.5 }))
    knob.position.y = 0.08; disc.castShadow = rim.castShadow = true
    lid.add(disc, rim, knob); lid.rotation.set(Math.PI / 2, 0, -0.55); lid.position.set(cover.at.x, 1.12, cover.at.z)
    group.add(lid)
  }
  /** One point off: a plank, or a dent. */
  private chip(foe: string): void {
    const { group, at } = this.covers.get(foe)!
    if (this.trough) return this.fling(group.children[group.children.length - 1])
    const lid = group.children[0]
    if (!lid) return
    const tilt = lid.rotation.y
    void this.tween(260, (k) => { lid.rotation.y = tilt + Math.sin(k * Math.PI * 3) * 0.4 * (1 - k) }, linear)
    this.solid.burst([at.x + 0.1, 1.15, at.z + 0.2], { colours: ['#ffffff', '#cfd6e0', '#8f9aa8'], count: 14, speed: 2.8, up: 1.4, life: 0.45 })
  }
  /** All of it, at once. */
  private drop(foe: string): void { const { group } = this.covers.get(foe)!; while (group.children.length) this.fling(group.children[group.children.length - 1]) }
  private fling(thing: Object3D | undefined): void {
    if (!thing) return
    this.root.attach(thing)
    this.loose.push({ mesh: thing, speed: new Vector3(1.4 + Math.random() * 2, 3.8 + Math.random() * 1.6, 1 + Math.random() * 1.6), spin: new Vector3(3 + Math.random() * 5, Math.random() * 3, -5 - Math.random() * 4), left: 3 })
    this.solid.burst(thing.position, { colours: ['#d8b07a', '#8a5c37', '#5b3a22', '#fff0d0'], count: 26, speed: 3, up: 1.6, life: 0.7 })
  }
  private makeTrough(): Group {
    const g = new Group(), wood = new MeshStandardMaterial({ map: planks(70, 72, 24, '#84664a'), roughness: 0.95 }), iron = new MeshStandardMaterial({ color: '#57525e', roughness: 0.5, metalness: 0.4 })
    g.add(box(2, 0.52, 0.1, wood, 0, 0, 0.36), box(2, 0.52, 0.1, wood, 0, 0, -0.36), box(0.1, 0.52, 0.8, wood, -0.96, 0, 0), box(0.1, 0.52, 0.8, wood, 0.96, 0, 0), box(2, 0.1, 0.8, wood, 0, -0.24, 0))
    for (const x of [-0.6, 0.6]) g.add(box(0.1, 0.58, 0.86, iron, x, 0, 0))
    const water = new Mesh(new PlaneGeometry(1.82, 0.64), new MeshStandardMaterial({ color: '#7cc6e6', roughness: 0.12, metalness: 0.25, emissive: '#2b6f94', emissiveIntensity: 0.5 }))
    water.rotation.x = -Math.PI / 2; water.position.y = 0.19
    g.add(water)
    g.position.set(...TROUGH_AT)
    return g
  }
  private makeCrown(): Group {
    const g = new Group(), gold = new MeshStandardMaterial({ color: '#f2b233', roughness: 0.45, metalness: 0.15, emissive: '#7a4208', emissiveIntensity: 0.5 })
    const rim = new MeshStandardMaterial({ color: '#fff0b0', roughness: 0.5, emissive: '#8a6a20', emissiveIntensity: 0.5 }), gem = new MeshStandardMaterial({ color: '#d8324a', roughness: 0.3, emissive: '#8a1024', emissiveIntensity: 0.7 })
    g.add(new Mesh(new CylinderGeometry(0.31, 0.27, 0.22, 20, 1, true), gold))
    for (const y of [-0.1, 0.1]) g.add(new Mesh(new CylinderGeometry(0.325, 0.325, 0.045, 20, 1, true), rim))
    ;gold.side = rim.side = DoubleSide
    for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2, spike = new Mesh(new ConeGeometry(0.075, 0.26, 6), gold); spike.position.set(Math.cos(a) * 0.29, 0.24, Math.sin(a) * 0.29); const stone = new Mesh(new BoxGeometry(0.09, 0.09, 0.09), gem); stone.position.set(Math.cos(a) * 0.3, 0, Math.sin(a) * 0.3); g.add(spike, stone) }
    g.scale.setScalar(1.45); g.rotation.x = 0.42; g.visible = false
    this.root.add(this.crownLight)
    return g
  }
}
const isMelee = (kind: Kind): boolean => kind === 'sword' || kind === 'axe' || kind === 'lance' || kind === 'fist'
