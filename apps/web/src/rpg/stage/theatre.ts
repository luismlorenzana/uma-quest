// What the road and the fights share: a set on uma-stage's look path, the people on it, sparks, time, and a camera that moves.
import { Group, PointLight, Vector3, type Material, type Mesh, type Texture } from 'three'
import { atlasFigure, LookStage, type CameraPreset, type LookAssets, type LookScene, type TierName } from '@luismlorenzana/uma-stage-dialogue/look'
import { CELL, FOOT, type FigureAtlas } from './figures'
import { Sparks } from './sparks'
import type { FightSet } from './street'

export type Ease = (k: number) => number
export const linear: Ease = (k) => k, out: Ease = (k) => 1 - (1 - k) ** 3, into: Ease = (k) => k * k, soft: Ease = (k) => k * k * (3 - 2 * k)
export interface Shot { target: readonly [number, number, number]; elevation: number; azimuth: number; distance: number }
export interface Actor { figure: ReturnType<typeof atlasFigure>; atlas: FigureAtlas<string>; home: Vector3; height: number; breath: number; /** She holds her pose: no breathing, and nobody puts her back to ready. */ still: boolean }
export interface TheatreOptions { canvas: HTMLCanvasElement; tier?: TierName; /** Reduced motion: no shakes, freezes or camera moves. */ still?: boolean }

/** A shorter screen stands back and looks a little to the left, so nobody's under her card or her commands. */
const SHORT = { left: 0.35, back: 1.075 } as const

export abstract class Theatre {
  /** 1 or 2: the player's choice. */
  speed = 1
  /** Called after each frame, so the overlay's marks can follow. */
  onFrame: (() => void) | null = null
  protected readonly look: LookStage
  protected readonly root = new Group()
  protected readonly actors = new Map<string, Actor>()
  protected readonly solid = new Sparks(520, 0.075, false)
  protected readonly glow = new Sparks(520, 0.09, true)
  protected readonly shot: { target: [number, number, number]; elevation: number; azimuth: number; distance: number }
  private readonly flash = new PointLight('#ffffff', 0, 9, 1.6)
  private readonly running = new Set<{ from: number; ms: number; step: (k: number) => void; ease: Ease; end: () => void }>()
  private clock = 0
  private frozen = 0
  private shaking = 0
  private slow = 0
  private frames = 0
  protected gone = false
  /** Mounting a scene draws it once, before whoever extends this is ready: nothing of theirs runs until they start. */
  private begun = false

  protected constructor(protected readonly options: TheatreOptions, protected readonly set: FightSet, wide: Shot) {
    this.shot = { ...wide, target: [...wide.target] }
    this.look = new LookStage({ canvas: options.canvas, assets: null as unknown as LookAssets })
    this.root.add(set.root, this.solid.points, this.glow.points, this.flash)
    const preset: CameraPreset = { label: 'Quest', target: wide.target, elevation: wide.elevation, azimuth: wide.azimuth, distance: wide.distance, fov: 24 }
    const scene: LookScene = { id: 'quest', title: 'Uma Quest', root: this.root, figures: [], light: set.light, cameras: { front: preset, tactics: preset, high: preset }, layers: {}, update: (t, dt) => this.update(t, dt), dispose: () => {} }
    // No ambient occlusion: it shades each flat figure as if she were a box.
    this.look.mount(scene, { camera: 'front', tier: options.tier ?? 'high', life: { sway: !options.still }, look: { ao: false } })
    this.look.onFrame = (ms) => this.pace(ms)
  }

  start(): void { this.begun = true; this.look.start() }
  stop(): void { this.look.stop() }
  resize(): void { this.look.resize() }

  /** Where a figure is on the canvas, in CSS px: her feet and the top of her head. */
  place(id: string): { x: number; foot: number; head: number } | null {
    const a = this.actors.get(id)
    if (!a) return null
    const p = a.figure.sprite.position, foot = this.on(p.x, 0, p.z), head = this.on(p.x, a.height, p.z)
    return { x: foot.x, foot: foot.y, head: head.y }
  }
  protected on(x: number, y: number, z: number): { x: number; y: number } {
    const v = new Vector3(x, y, z).project(this.look.camera), { clientWidth: w, clientHeight: h } = this.options.canvas
    return { x: ((v.x + 1) / 2) * w, y: ((1 - v.y) / 2) * h }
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
  }

  /** A pause in the fight's own time. It never waits for a frame, so a hidden page can't hang on it. */
  wait(ms: number): Promise<void> { return new Promise((done) => setTimeout(done, ms / this.speed)) }

  protected tween(ms: number, step: (k: number) => void, ease: Ease = linear): Promise<void> {
    return new Promise((done) => {
      const run = { from: this.clock, ms, step, ease, end: () => { if (!this.running.delete(run)) return; clearTimeout(late); step(ease(1)); done() } }
      const late = setTimeout(run.end, ms / this.speed + 260)
      this.running.add(run)
      step(ease(0))
    })
  }

  /** Each frame, in the scene's own time. */
  protected abstract tick(t: number, dt: number): void

  private update(t: number, dt: number): void {
    if (this.frozen > 0) { this.frozen -= dt * 1000 * this.speed; dt = 0 }
    const d = dt * this.speed
    this.clock += d * 1000
    for (const r of [...this.running]) { const k = Math.min(1, (this.clock - r.from) / r.ms); if (k >= 1) r.end(); else r.step(r.ease(k)) }
    this.solid.step(d); this.glow.step(d)
    for (const a of this.actors.values()) if (!a.still) a.figure.actor.scale.y = 1 + 0.014 * Math.sin(t * 2.4 + a.breath)
    for (const f of this.set.flags) f.rotation.y = 0.35 * Math.sin(t * 1.7 + (f.userData['sway'] as number) * 0.8)
    if (this.set.sign) this.set.sign.rotation.z = 0.05 * Math.sin(t * 1.3)
    this.set.lamps.forEach(({ light, steady }, i) => { light.intensity = steady * (1 + 0.08 * Math.sin(t * 9 + i * 3) + 0.05 * Math.sin(t * 23 + i)) })
    if (this.begun) this.tick(t, d)
    const s = this.shot, jolt = this.shaking * (this.options.still ? 0 : 1), { canvas } = this.options, short = canvas.clientWidth / Math.max(1, canvas.clientHeight) < 1.95
    this.look.target.set(s.target[0] - (short ? SHORT.left : 0) + (Math.random() - 0.5) * jolt, s.target[1] + (Math.random() - 0.5) * jolt, s.target[2])
    Object.assign(this.look.view, { elevation: s.elevation, azimuth: s.azimuth, distance: s.distance * (short ? SHORT.back : 1) })
    this.look.placeCamera()
    this.shaking = Math.max(0, this.shaking - dt * 1.6)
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

  /** The camera's last move, still going or done. */
  private shift: Promise<void> = Promise.resolve()
  /** When the camera's come to rest. */
  settles(): Promise<void> { return this.shift }

  protected camera(to: Shot, ms: number): Promise<void> {
    if (this.options.still) return Promise.resolve()
    const s = this.shot, from = { ...s, target: [...s.target] }, mix = (a: number, b: number, k: number) => a + (b - a) * k
    return this.shift = this.tween(ms, (k) => { s.target = [0, 1, 2].map((i) => mix(from.target[i]!, to.target[i]!, k)) as [number, number, number]; s.elevation = mix(from.elevation, to.elevation, k); s.azimuth = mix(from.azimuth, to.azimuth, k); s.distance = mix(from.distance, to.distance, k) }, soft)
  }
  protected freeze(ms: number): void { if (!this.options.still) this.frozen = Math.max(this.frozen, ms) }
  protected shake(much: number): void { this.shaking = Math.max(this.shaking, much) }
  protected grey(on: boolean): void { const { post } = this.set.light; Object.assign(this.look.look, on ? { saturation: 0.08, contrast: 1.5 } : { saturation: post.saturation, contrast: post.contrast }); this.look.post.set(this.look.look) }
  /** What the lens is sharp at, in metres from it. */
  protected sharpAt(metres: number): void { Object.assign(this.look.look, { focus: metres }); this.look.post.set(this.look.look) }
  protected light(at: Vector3, colour: string, strength: number): void { this.flash.color.set(colour); this.flash.position.copy(at).setZ(at.z + 0.8); void this.tween(240, (k) => { this.flash.intensity = strength * (1 - k) }) }

  protected add(id: string, atlas: FigureAtlas<string>, home: Vector3, height: number): Actor {
    const figure = atlasFigure(atlas.image, { width: CELL, height: CELL }, { width: atlas.image.width, height: CELL }, FOOT, atlas.height)
    const actor: Actor = { figure, atlas, home: home.clone(), height, breath: this.actors.size * 1.7, still: false }
    figure.sprite.position.copy(home)
    this.actors.set(id, actor)
    this.show(actor, 'ready')
    this.root.add(figure.sprite)
    return actor
  }
  protected remove(id: string): void { const a = this.actors.get(id); if (a) { a.figure.dispose(); this.actors.delete(id) } }
  protected show(a: Actor, pose: string): void { const f = a.atlas.frame[pose]; if (f) a.figure.frame(f) }
  protected move(a: Actor, to: Vector3, ms: number, ease: Ease): Promise<void> { const from = a.figure.sprite.position.clone(); return this.tween(ms, (k) => { a.figure.sprite.position.lerpVectors(from, to, k) }, ease) }
}
