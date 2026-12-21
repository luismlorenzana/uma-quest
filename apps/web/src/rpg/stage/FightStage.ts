// The first fight on the HD-2D stage: figures, the orc's door and trough, sparks and the camera. It knows how things look and
// how long they take, and nothing about the rules: the director (../director.ts) tells it what happened.
import {
  AdditiveBlending, BoxGeometry, ConeGeometry, CylinderGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, PointLight, Vector3, type Camera, type Material, type Object3D, type Texture,
} from 'three'
import { atlasFigure, LookStage, type CameraPreset, type LookAssets, type LookScene, type TierName } from '@luismlorenzana/uma-stage-dialogue/look'
import { ARMS, type Kind, type Way } from '@quest/domain/battle'
import { bruiserAtlas, CELL, FOOT, heroineAtlas, neighbourAtlas, type FigureAtlas } from './figures'
import { Sparks } from './sparks'
import { box, buildStreet, drawn, EVENING, planks } from './street'

type Ease = (k: number) => number
const linear: Ease = (k) => k, out: Ease = (k) => 1 - (1 - k) ** 3, into: Ease = (k) => k * k, soft: Ease = (k) => k * k * (3 - 2 * k)

interface Actor { figure: ReturnType<typeof atlasFigure>; atlas: FigureAtlas<string>; home: Vector3; height: number; breath: number; still: boolean }
interface Loose { mesh: Object3D; speed: Vector3; spin: Vector3; left: number }

const COLOURS: Readonly<Record<Kind, readonly string[]>> = {
  sword: ['#ffffff', '#dfeaff'], axe: ['#ffffff', '#ffe3bd'], lance: ['#ffffff', '#ffeec2'], bow: ['#ffffff', '#d7ffd0'], fist: ['#ffffff', '#ffd6e8'],
  fire: ['#ffcf5a', '#ff8a3c', '#ff4f2e'], ice: ['#ffffff', '#9fe4ff', '#5fb4ff'], lightning: ['#ffffff', '#fff27a', '#9ad0ff'], light: ['#ffffff', '#fff0b8', '#ffd35e'], dark: ['#d9a8ff', '#8a4ddb', '#4b2a8c'],
}
const WATER = ['#d9f4ff', '#8fd3ee', '#5fb0d8', '#ffffff']
const HER = new Vector3(3.15, 0, 0.35), ORC = new Vector3(-2.95, 0, 0), DOOR_AT = new Vector3(-1.72, 0, 0.55)
const WIDE = { target: [0.1, 1.9, -0.6], elevation: 9.5, azimuth: 0, distance: 20 } as const
/** A shorter screen stands back and looks a little to the left, so nobody's under her card or her commands. */
const SHORT = { left: 0.35, back: 1.075 } as const

export interface Shot { target: readonly [number, number, number]; elevation: number; azimuth: number; distance: number }
export interface FightStageOptions { canvas: HTMLCanvasElement; heroine: { id: string; way: Way }; foe: string; tier?: TierName; /** Reduced motion: no shakes, freezes or camera moves. */ still?: boolean }

export class FightStage {
  /** 1 or 2: the player's choice. */
  speed = 1
  /** Called after each frame, so the overlay's marks can follow. */
  onFrame: (() => void) | null = null
  private readonly look: LookStage
  private readonly root = new Group()
  private readonly actors = new Map<string, Actor>()
  private readonly solid = new Sparks(420, 0.075, false)
  private readonly glow = new Sparks(420, 0.09, true)
  private readonly street = buildStreet()
  private readonly flash = new PointLight('#ffffff', 0, 9, 1.6)
  private readonly door = new Group()
  private readonly trough: Group
  private readonly crown: Group
  private readonly crownLight = new PointLight('#ffd36a', 0, 9, 1.7)
  private readonly loose: Loose[] = []
  private readonly running = new Set<{ from: number; ms: number; step: (k: number) => void; ease: Ease; end: () => void }>()
  private readonly shot: { target: [number, number, number]; elevation: number; azimuth: number; distance: number } = { ...WIDE, target: [...WIDE.target] }
  private readonly throwaway: { dispose(): void }[] = []
  private clock = 0
  private frozen = 0
  private shaking = 0
  private raised = false
  private slow = 0
  private frames = 0
  private gone = false

  constructor(private readonly options: FightStageOptions) {
    const { canvas, heroine, foe } = options
    this.look = new LookStage({ canvas, assets: null as unknown as LookAssets })
    this.root.add(this.street.root, this.solid.points, this.glow.points, this.flash, this.door)
    this.add(heroine.id, heroineAtlas(heroine.way), HER, 1.8)
    this.add(foe, bruiserAtlas(), ORC, 2.4)
    ;[[-1.0, -3.4], [0.4, -3.65], [1.6, -3.5], [4.4, -3.2]].forEach(([x, z], i) => this.add(`neighbour-${i}`, neighbourAtlas(i), new Vector3(x, 0.16, z), 1.7))
    this.trough = this.makeTrough()
    this.crown = this.makeCrown()
    this.root.add(this.trough, this.crown)
    this.hangDoor(4)
    const preset: CameraPreset = { label: 'Fight', target: WIDE.target, elevation: WIDE.elevation, azimuth: WIDE.azimuth, distance: WIDE.distance, fov: 24 }
    const scene: LookScene = { id: 'fight', title: 'Her own street', root: this.root, figures: [], light: EVENING, cameras: { front: preset, tactics: preset, high: preset }, layers: {}, update: (t, dt, camera) => this.update(t, dt, camera), dispose: () => {} }
    this.look.mount(scene, { camera: 'front', tier: options.tier ?? 'high', life: { sway: !options.still } })
    this.look.onFrame = (ms) => this.pace(ms)
  }

  start(): void { this.look.start() }
  stop(): void { this.look.stop() }
  resize(): void { this.look.resize() }
  get tier(): TierName { return this.look.tier }

  /** Where a figure is on the canvas, in CSS px: her feet and the top of her head. */
  place(id: string): { x: number; foot: number; head: number } | null {
    const a = this.actors.get(id)
    if (!a) return null
    const p = a.figure.sprite.position, w = this.options.canvas.clientWidth, h = this.options.canvas.clientHeight
    const on = (y: number) => { const v = new Vector3(p.x, y, p.z).project(this.look.camera); return { x: ((v.x + 1) / 2) * w, y: ((1 - v.y) / 2) * h } }
    const foot = on(0), head = on(a.height)
    return { x: foot.x, foot: foot.y, head: head.y }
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
    this.pose('neighbours', 'win')
    await this.wait(420)
    await this.camera(WIDE, 420)
    this.crownLight.intensity = 2.2
    this.pose('neighbours', 'ready')
  }

  /** She gets into place for her hits. */
  async approach(id: string, kind: Kind, focus: number): Promise<void> {
    const a = this.actors.get(id)!, close = isMelee(kind)
    if (focus) {
      this.glow.burst([a.home.x, 0.4, a.home.z], { colours: ['#ffe9a8', '#ffcf5c', '#ff9d4a'], count: 14 * focus, speed: 1.1, up: 2.6, gravity: -1, life: 0.8, spread: 0.6 })
      void this.camera({ target: [0.5, 1.7, -0.5], elevation: 10 - focus, azimuth: 0, distance: 18.5 - focus * 1.1 }, 260)
    }
    this.show(a, close || kind === 'bow' ? 'windup' : 'cast')
    if (close) await this.move(a, new Vector3(-0.15, 0, 0.55), 200, out)
    else {
      if (!ARMS.includes(kind as never)) this.glow.burst([a.home.x - 0.5, 1.35, a.home.z], { colours: COLOURS[kind], count: 18, speed: 0.8, gravity: -0.6, life: 0.5 })
      await this.wait(230)
    }
  }

  /** One hit landing. `plank`: a point comes off the shield. */
  async hit(id: string, foe: string, h: { kind: Kind; weak: boolean; broken: boolean; plank: boolean }): Promise<void> {
    const a = this.actors.get(id)!, b = this.actors.get(foe)!
    const on = h.broken || !this.door.children.length ? new Vector3(b.home.x + 0.35, h.broken ? 0.9 : 1.4, 0.6) : new Vector3(DOOR_AT.x + 0.15, 1.2, DOOR_AT.z + 0.2)
    if (isMelee(h.kind)) { this.show(a, 'strike'); void this.slash(on, COLOURS[h.kind][1]!) } else await this.fly(a, on, h.kind)
    const colours = COLOURS[h.kind]
    if (h.weak || h.broken) {
      this.glow.burst(on, { colours, count: h.broken ? 46 : 30, speed: h.broken ? 5 : 3.8, up: 1.2, gravity: 5, life: 0.55 })
      this.light(on, colours[1]!, h.broken ? 34 : 20)
    }
    if (h.plank) this.dropPlank()
    else if (!h.broken) this.solid.burst(on, { colours: ['#d8b07a', '#8a5c37', '#ffffff'], count: 7, speed: 2.2, up: 1, life: 0.4 })
    if (h.broken || h.plank) this.show(b, h.broken ? 'broken' : this.raised ? 'lift' : 'hurt')
    void this.shove(b, h.broken ? 0.22 : h.weak ? 0.12 : 0.03)
    this.shake(h.broken ? 0.16 : h.weak ? 0.08 : 0.03)
    this.freeze(h.broken ? 110 : h.weak ? 70 : 30)
    await this.wait(isMelee(h.kind) ? 170 : 130)
    if (isMelee(h.kind)) this.show(a, 'windup')
  }

  async backHome(id: string, foe: string): Promise<void> {
    const a = this.actors.get(id)!, b = this.actors.get(foe)!
    if (b.still === false) this.show(b, this.raised ? 'lift' : 'ready')
    await this.move(a, a.home, 230, soft)
    this.show(a, 'ready')
    void this.camera(WIDE, 380)
  }

  async breaks(foe: string): Promise<void> {
    const b = this.actors.get(foe)!, wet = this.raised
    while (this.door.children.length) this.dropPlank()
    void this.camera({ target: [-2.6, 1.5, -0.2], elevation: 8, azimuth: -7, distance: 12.5 }, 140)
    this.grey(true)
    this.freeze(330)
    await this.wait(330)
    this.grey(false)
    this.show(b, 'broken'); b.still = true
    this.shake(0.3)
    if (wet) {
      this.raised = false
      await this.tween(190, (k) => { this.trough.position.set(b.home.x + 0.1, 2.75 - 1.5 * k, 0.1); this.trough.rotation.z = 2.9 * k }, into)
      this.splash(new Vector3(b.home.x, 1.1, 0.3))
      this.pose('neighbours', 'win')
      await this.tween(260, (k) => { this.trough.position.set(b.home.x - 0.1 - 1.5 * k, 1.25 + 0.5 * Math.sin(Math.PI * k) - 0.95 * k, -0.5); this.trough.rotation.z = 2.9 + 0.24 * k }, linear)
    } else await this.wait(200)
    await this.wait(260)
    void this.camera(WIDE, 420)
    await this.wait(160)
    this.pose('neighbours', 'ready')
  }

  /** She's up again, with the pub's table this time. */
  async comesBack(foe: string): Promise<void> {
    const b = this.actors.get(foe)!
    b.still = false
    this.show(b, 'ready')
    this.trough.rotation.z = 0; this.trough.position.set(...this.street.troughPlace)
    this.hangDoor(4)
    await this.tween(260, (k) => { this.door.position.y = 1.4 * (1 - k); this.door.rotation.z = 0.8 * (1 - k) }, out)
    this.shake(0.06)
  }

  async lifts(foe: string): Promise<void> {
    const b = this.actors.get(foe)!, from = this.trough.position.clone()
    void this.camera({ target: [-1.7, 2.2, -0.5], elevation: 7, azimuth: -5, distance: 16 }, 360)
    this.show(b, 'shove')
    await this.wait(160)
    this.show(b, 'lift')
    await this.tween(430, (k) => { this.trough.position.set(from.x + (b.home.x - from.x) * k, from.y + (2.78 - from.y) * k + Math.sin(k * Math.PI) * 1.1, from.z + (0.05 - from.z) * k); this.trough.rotation.z = Math.sin(k * Math.PI) * 0.3 }, soft)
    this.raised = true
    this.solid.burst([b.home.x, 3.1, 0.2], { colours: WATER, count: 40, speed: 1.8, up: 1.6, life: 0.9, spread: 0.8 })
    this.shake(0.1)
    await this.wait(420)
    void this.camera(WIDE, 420)
  }

  async holds(foe: string): Promise<void> {
    const b = this.actors.get(foe)!
    await this.tween(520, (k) => { this.trough.position.y = 2.78 + Math.abs(Math.sin(k * Math.PI * 2)) * 0.16; b.figure.sprite.position.y = Math.abs(Math.sin(k * Math.PI * 2)) * 0.07 }, linear)
    this.solid.burst([b.home.x, 3.05, 0.2], { colours: WATER, count: 18, speed: 1.2, up: 1, life: 0.8, spread: 0.8 })
  }

  async shoves(foe: string, id: string): Promise<void> {
    const b = this.actors.get(foe)!, near = new Vector3(1.55, 0, 0.1)
    this.show(b, 'shove')
    void this.tween(230, (k) => { this.door.position.x = 4.35 * k }, into)
    await this.move(b, near, 230, into)
    this.hurts(id, 0.35)
    await this.wait(150)
    void this.tween(300, (k) => { this.door.position.x = 4.35 * (1 - k) }, soft)
    await this.move(b, b.home, 300, soft)
    this.show(b, this.raised ? 'lift' : 'ready')
  }

  async throws(foe: string, id: string): Promise<void> {
    const b = this.actors.get(foe)!, a = this.actors.get(id)!, from = this.trough.position.clone()
    this.raised = false
    void this.camera({ target: [1.2, 1.7, -0.3], elevation: 8, azimuth: 5, distance: 14.5 }, 300)
    this.show(b, 'shove')
    await this.tween(330, (k) => { this.trough.position.set(from.x + (a.home.x - from.x) * k, from.y + Math.sin(k * Math.PI) * 0.9 - 1.7 * k, 0.2); this.trough.rotation.z = -2.6 * k }, into)
    this.splash(new Vector3(a.home.x, 1.1, 0.5))
    this.hurts(id, 0.6)
    this.shake(0.38); this.freeze(130)
    await this.tween(330, (k) => { this.trough.position.set(a.home.x + 0.4 + 1.3 * k, 1.05 + 0.5 * Math.sin(Math.PI * k) - 0.75 * k, -0.4); this.trough.rotation.z = -2.6 - 0.54 * k }, linear)
    await this.wait(200)
    this.show(b, 'ready')
    void this.camera(WIDE, 420)
    // Somebody always puts it back.
    this.trough.rotation.z = 0; this.trough.position.set(...this.street.troughPlace)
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
    void this.camera({ target: [2.2, 1.3, 0], elevation: 9, azimuth: 6, distance: 12.5 }, 500)
    await this.wait(200)
    this.show(a, 'kneel')
    await this.wait(700)
  }

  async ends(won: boolean, id: string, foe: string): Promise<void> {
    const a = this.actors.get(id)!, b = this.actors.get(foe)!
    if (won) {
      b.still = true
      this.show(b, 'down'); this.show(a, 'win'); this.pose('neighbours', 'win')
      this.glow.burst([a.home.x, 2.3, a.home.z], { colours: ['#ffe9a8', '#ffd35e', '#ff9db0', '#a8e0ff'], count: 80, speed: 3.6, up: 2.4, gravity: 3.4, life: 1.7 })
      void this.camera({ target: [1.4, 1.75, -0.5], elevation: 10, azimuth: 4, distance: 15 }, 1200)
    } else { this.show(b, 'win'); void this.camera({ target: [-0.6, 1.8, -0.5], elevation: 9, azimuth: -4, distance: 16 }, 1200) }
    await this.wait(900)
  }

  dispose(): void {
    if (this.gone) return
    this.gone = true
    for (const r of [...this.running]) r.end()
    for (const a of this.actors.values()) a.figure.dispose()
    this.look.dispose()
    this.solid.dispose(); this.glow.dispose()
    this.root.traverse((o) => {
      const m = o as Mesh
      if (!m.geometry) return
      m.geometry.dispose()
      for (const material of (Array.isArray(m.material) ? m.material : [m.material]) as (Material & { map?: Texture | null; emissiveMap?: Texture | null })[]) { material.map?.dispose(); material.emissiveMap?.dispose(); material.dispose() }
    })
    for (const t of this.throwaway) t.dispose()
  }

  // --- How it moves -------------------------------------------------------------------------------------------------

  /** A pause in the fight's own time. It never waits for a frame, so a hidden page can't hang on it. */
  wait(ms: number): Promise<void> { return new Promise((done) => setTimeout(done, ms / this.speed)) }

  private tween(ms: number, step: (k: number) => void, ease: Ease = linear): Promise<void> {
    return new Promise((done) => {
      const run = { from: this.clock, ms, step, ease, end: () => { if (!this.running.delete(run)) return; clearTimeout(late); step(ease(1)); done() } }
      const late = setTimeout(run.end, ms / this.speed + 260)
      this.running.add(run)
      step(ease(0))
    })
  }

  private update(t: number, dt: number, camera: Camera): void {
    if (this.frozen > 0) { this.frozen -= dt * 1000 * this.speed; dt = 0 }
    const d = dt * this.speed
    this.clock += d * 1000
    for (const r of [...this.running]) { const k = Math.min(1, (this.clock - r.from) / r.ms); if (k >= 1) r.end(); else r.step(r.ease(k)) }
    this.solid.step(d); this.glow.step(d)
    for (const l of [...this.loose]) {
      l.speed.y -= 13 * d; l.mesh.position.addScaledVector(l.speed, d)
      l.mesh.rotation.x += l.spin.x * d; l.mesh.rotation.y += l.spin.y * d; l.mesh.rotation.z += l.spin.z * d
      if (l.mesh.position.y < 0.06 && l.speed.y < 0) { l.mesh.position.y = 0.06; l.speed.set(l.speed.x * 0.4, -l.speed.y * 0.3, l.speed.z * 0.4); l.spin.multiplyScalar(0.3); l.mesh.rotation.x *= 0.2 }
      l.left -= d
      if (l.left < 0.5) l.mesh.scale.setScalar(Math.max(0.001, l.left * 2))
      if (l.left <= 0) { l.mesh.removeFromParent(); this.loose.splice(this.loose.indexOf(l), 1) }
    }
    // Everybody breathes, the bunting moves, the lamps flicker, the Crown hangs in the air.
    for (const a of this.actors.values()) if (!a.still) a.figure.actor.scale.y = 1 + 0.014 * Math.sin(t * 2.4 + a.breath)
    for (const f of this.street.flags) f.rotation.y = 0.35 * Math.sin(t * 1.7 + (f.userData['sway'] as number) * 0.8)
    this.street.sign.rotation.z = 0.05 * Math.sin(t * 1.3)
    this.street.lights.forEach((l, i) => { l.intensity = (i === 2 ? 4 : 1.6) * (1 + 0.08 * Math.sin(t * 9 + i * 3) + 0.05 * Math.sin(t * 23 + i)) })
    if (this.crown.visible) { this.crown.rotation.y = t * 0.8; this.crown.position.y += Math.sin(t * 1.9) * 0.0016; this.crownLight.position.copy(this.crown.position).add(new Vector3(-0.4, 0.3, 1)) }
    if (this.raised && Math.random() < d * 7) this.solid.burst([ORC.x + (Math.random() - 0.5) * 1.5, 2.6, 0.35], { colours: WATER, count: 1, speed: 0.2, life: 0.8 })
    if (Math.random() < d * 2.2) this.glow.burst([(Math.random() - 0.5) * 16, 2.5 + Math.random() * 3, -2 + Math.random() * 4], { colours: ['#ffdf9e'], count: 1, speed: 0.35, gravity: 0.12, life: 3 })
    // The camera, then a shake over it.
    const s = this.shot, jolt = this.shaking * (this.options.still ? 0 : 1)
    const { canvas } = this.options, short = canvas.clientWidth / Math.max(1, canvas.clientHeight) < 1.95
    this.look.target.set(s.target[0] - (short ? SHORT.left : 0) + (Math.random() - 0.5) * jolt, s.target[1] + (Math.random() - 0.5) * jolt, s.target[2])
    Object.assign(this.look.view, { elevation: s.elevation, azimuth: s.azimuth, distance: s.distance * (short ? SHORT.back : 1) })
    this.look.placeCamera()
    this.shaking = Math.max(0, this.shaking - dt * 1.6)
    void camera
  }

  /** Watches the frame rate, and lets go of the costly layers on a phone that can't hold it. */
  private pace(ms: number): void {
    if (ms < 250) { this.slow += ms; this.frames++ }
    if (this.frames >= 120) {
      if (this.slow / this.frames > 36 && this.look.tier !== 'saver') { this.look.useTier(this.look.tier === 'high' ? 'medium' : 'saver'); this.look.apply() }
      this.slow = 0; this.frames = 0
    }
    this.onFrame?.()
  }

  private camera(to: Shot, ms: number): Promise<void> {
    if (this.options.still) return Promise.resolve()
    const s = this.shot, from = { ...s, target: [...s.target] }, mix = (a: number, b: number, k: number) => a + (b - a) * k
    return this.tween(ms, (k) => { s.target = [0, 1, 2].map((i) => mix(from.target[i]!, to.target[i]!, k)) as [number, number, number]; s.elevation = mix(from.elevation, to.elevation, k); s.azimuth = mix(from.azimuth, to.azimuth, k); s.distance = mix(from.distance, to.distance, k) }, soft)
  }
  private freeze(ms: number): void { if (!this.options.still) this.frozen = Math.max(this.frozen, ms) }
  private shake(much: number): void { this.shaking = Math.max(this.shaking, much) }
  private grey(on: boolean): void { Object.assign(this.look.look, on ? { saturation: 0.08, contrast: 1.5 } : { saturation: EVENING.post.saturation, contrast: EVENING.post.contrast }); this.look.post.set(this.look.look) }
  private light(at: Vector3, colour: string, strength: number): void { this.flash.color.set(colour); this.flash.position.copy(at).setZ(at.z + 0.8); void this.tween(240, (k) => { this.flash.intensity = strength * (1 - k) }, linear) }

  private add(id: string, atlas: FigureAtlas<string>, home: Vector3, height: number): void {
    const figure = atlasFigure(atlas.image, { width: CELL, height: CELL }, { width: atlas.image.width, height: CELL }, FOOT, atlas.height)
    const actor: Actor = { figure, atlas, home: home.clone(), height, breath: this.actors.size * 1.7, still: false }
    figure.sprite.position.copy(home)
    this.actors.set(id, actor)
    this.show(actor, 'ready')
    this.root.add(figure.sprite)
  }
  private show(a: Actor, pose: string): void { const f = a.atlas.frame[pose]; if (f) a.figure.frame(f) }
  private pose(_who: 'neighbours', pose: string): void {
    for (const [id, a] of this.actors) if (id.startsWith('neighbour')) { this.show(a, pose); if (pose === 'win') void this.tween(420 + a.breath * 30, (k) => { a.figure.sprite.position.y = a.home.y + Math.abs(Math.sin(k * Math.PI * 2)) * 0.22 }, linear) }
  }
  private move(a: Actor, to: Vector3, ms: number, ease: Ease): Promise<void> { const from = a.figure.sprite.position.clone(); return this.tween(ms, (k) => { a.figure.sprite.position.lerpVectors(from, to, k) }, ease) }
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

  private splash(at: Vector3): void {
    this.solid.burst(at, { colours: WATER, count: 170, speed: 4.6, up: 3.4, gravity: 11, life: 1.2, spread: 0.7 })
    this.glow.burst(at, { colours: ['#bfeaff', '#ffffff'], count: 40, speed: 3.2, up: 2.4, gravity: 9, life: 0.6 })
    this.light(at, '#bfeaff', 16)
  }

  // --- Things -------------------------------------------------------------------------------------------------------

  private hangDoor(n: number): void {
    while (this.door.children.length) this.door.remove(this.door.children[0]!)
    this.door.position.set(0, 0, 0); this.door.rotation.z = 0
    const turn = 0.5, across = new Vector3(Math.cos(turn), 0, -Math.sin(turn))
    for (let i = 0; i < n; i++) {
      const wood = new MeshStandardMaterial({ map: planks(30 + i, 12, 78, i % 2 ? '#9a6638' : '#85552d'), roughness: 0.95 })
      const p = box(0.31, 2.05, 0.09, wood, DOOR_AT.x + across.x * (i - (n - 1) / 2) * 0.32, 1.06, DOOR_AT.z + across.z * (i - (n - 1) / 2) * 0.32)
      p.rotation.y = turn
      for (const y of [-0.62, 0.62]) p.add(box(0.33, 0.12, 0.13, new MeshStandardMaterial({ color: '#4a4650', roughness: 0.5, metalness: 0.4 }), 0, y, 0))
      this.door.add(p)
    }
  }
  private dropPlank(): void {
    const p = this.door.children[this.door.children.length - 1] as Mesh | undefined
    if (!p) return
    this.root.attach(p)
    this.loose.push({ mesh: p, speed: new Vector3(1.4 + Math.random() * 2, 3.8 + Math.random() * 1.6, 1 + Math.random() * 1.6), spin: new Vector3(3 + Math.random() * 5, Math.random() * 3, -5 - Math.random() * 4), left: 3 })
    this.solid.burst(p.position, { colours: ['#d8b07a', '#8a5c37', '#5b3a22', '#fff0d0'], count: 26, speed: 3, up: 1.6, life: 0.7 })
  }
  private makeTrough(): Group {
    const g = new Group(), wood = new MeshStandardMaterial({ map: planks(70, 72, 24, '#84664a'), roughness: 0.95 }), iron = new MeshStandardMaterial({ color: '#57525e', roughness: 0.5, metalness: 0.4 })
    g.add(box(2, 0.52, 0.1, wood, 0, 0, 0.36), box(2, 0.52, 0.1, wood, 0, 0, -0.36), box(0.1, 0.52, 0.8, wood, -0.96, 0, 0), box(0.1, 0.52, 0.8, wood, 0.96, 0, 0), box(2, 0.1, 0.8, wood, 0, -0.24, 0))
    for (const x of [-0.6, 0.6]) g.add(box(0.1, 0.58, 0.86, iron, x, 0, 0))
    const water = new Mesh(new PlaneGeometry(1.82, 0.64), new MeshStandardMaterial({ color: '#7cc6e6', roughness: 0.12, metalness: 0.25, emissive: '#2b6f94', emissiveIntensity: 0.5 }))
    water.rotation.x = -Math.PI / 2; water.position.y = 0.19
    g.add(water)
    g.position.set(...this.street.troughPlace)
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
