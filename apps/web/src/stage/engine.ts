// The stage's engine (Q4): three.js, loaded on demand with this module (N1). It draws the test room's stand-in blocks and
// a stand-in Uma, follows her with the orthographic camera, keeps her on whole device pixels, and paces its frames for
// battery saver. Q5's builder replaces the room; Q6 brings the real sprites.
import {
  CanvasTexture, Color, DirectionalLight, Fog, Group, HemisphereLight, Mesh, MeshBasicMaterial, NearestFilter, OrthographicCamera, PointLight, Scene,
  SRGBColorSpace, Vector3, WebGLRenderer,
} from 'three'
import { SpriteActor, type ActorSource } from '../sprites/actor'
import { facingOf, type Facing } from '../sprites/facing'
import { standInSet } from '../sprites/standInSet'
import { tintAt, type TintLight } from '../sprites/tint'
import { FOLLOW_GAP, Trail } from '../sprites/trail'
import { FOREST_ROOMS, generateDungeon, type Dungeon, type Floor, type Grid, type KitAtlas, type Tile } from '@quest/domain'
import { CAMERA_PITCH, cameraOffset, deviceSize, follow, frustum, snapToGrid, TEXELS_PER_UNIT } from './camera'
import { FpsRecorder, FramePacer, SAVER_FPS } from './frames'
import { STILL, type Move } from './input'
import { buildWorld } from './world/build'
import { TEST_ROOM, TEST_ROOM_LOOP, TEST_TOWN, TEST_TOWN_LOOP } from './world/designs'
import { Effects } from './world/effects'
import { roomGeometry, townGeometry, type LightSource } from './world/geometry'
import { drawStandInKit, standInKitAtlas } from './world/standInKit'
import { autoMove, DASH_SPEED, heightAt, walk, walkWorld, WALK_SPEED, type Spot, type WalkWorld } from './world/walk'

export type SceneName = 'room' | 'town' | 'dungeon'
/** The test dungeon's seed (Q10): a fixed forest dungeon to walk before Q11. */
export const TEST_DUNGEON_SEED = 2026
/** Live lights at once: the four nearest the party (Q5). */
export const LIVE_LIGHTS = 4

interface World { name: SceneName; group: Group; walk: WalkWorld; lights: LightSource[]; loop: readonly Spot[]; start: Spot }

/** A foe standing visible on a run's floor (DN9): the mini-boss or the boss, on its spot. */
export interface FieldFoe { kind: 'miniboss' | 'boss'; x: number; z: number; source: ActorSource }
/** What the leader did this frame, for the run's rules (Q11). */
export interface StepInfo { at: Spot; moved: number; dash: boolean; dt: number }

export interface EngineDebug {
  scene: SceneName
  /** The test dungeon's floor, in the dungeon scene. */
  floor: number | null
  /** The party's outfit ids, leader first (the stand-ins are 9002xx). */
  party: number[]
  action: string
  lights: number
  effects: boolean
  leader: Spot & { y: number }
  drawCalls: number
  triangles: number
  saver: boolean
  device: { width: number; height: number; ratio: number }
  fps: number
}

const RIGHT = new Vector3(1, 0, 0)
const UP = new Vector3(0, Math.cos(CAMERA_PITCH), -Math.sin(CAMERA_PITCH))
const FORWARD = new Vector3(0, -Math.sin(CAMERA_PITCH), -Math.cos(CAMERA_PITCH))

export class StageEngine {
  private readonly renderer: WebGLRenderer
  private readonly scene = new Scene()
  private readonly camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 100)
  private readonly party: SpriteActor[] = []
  private trail = new Trail({ x: 0, z: 0 })
  private spots: { x: number; z: number; facing: Facing; moving: boolean }[] = []
  private readonly pacer: FramePacer
  private recorder = new FpsRecorder()
  private device = { width: 1, height: 1, ratio: 1 }
  private world!: World
  private dungeon: Dungeon | null = null
  private floor = 1
  private readonly kits = new Map<string, { kit: KitAtlas; page: CanvasTexture }>()
  private readonly live: PointLight[] = []
  private effects: Effects | null = null
  private cssSize = { width: 1, height: 1 }
  private clock = 0
  private at: Spot = { x: 0, z: 0 }
  private look = { x: 0, y: 0, z: 0 }
  private move: Move = STILL
  private dash = false
  private auto = false
  private autoTarget = 0
  private saver: boolean
  private raf = 0
  private last = 0
  private firstFrame: (() => void) | null
  private recent: number[] = []
  private foes: { kind: FieldFoe['kind']; x: number; z: number; actor: SpriteActor }[] = []
  private floorShown: Floor | null = null
  private onStep: ((info: StepInfo) => void) | null = null
  private path: Spot[] | null = null
  private pathIndex = 0
  private onPathEnd: (() => void) | null = null

  constructor(private readonly canvas: HTMLCanvasElement, options: { saver: boolean; onFirstFrame?: () => void }) {
    this.saver = options.saver
    this.pacer = new FramePacer(options.saver ? SAVER_FPS : null)
    this.firstFrame = options.onFirstFrame ?? null
    // No antialiasing: the stage is pixel art at one texel a device pixel, and it's cheaper (DN27).
    this.renderer = new WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'default' })
    this.renderer.outputColorSpace = SRGBColorSpace
    // Count a frame's draw calls across every pass (the effects draw several).
    this.renderer.info.autoReset = false
    this.scene.add(new HemisphereLight(0xdfe8ff, 0x3a3226, 1.5))
    // The key light from the top front-left, as the sprites and kits are lit (format.md §10).
    const sun = new DirectionalLight(0xfff1d6, 1.3)
    sun.position.set(-4, 8, 6)
    this.scene.add(sun)
    for (let i = 0; i < LIVE_LIGHTS; i++) { const l = new PointLight(0xffffff, 0, 6, 2); this.live.push(l); this.scene.add(l) }
    // The party (Q6): five stand-ins until the published sets arrive (setParty).
    for (let i = 0; i < 5; i++) {
      const actor = new SpriteActor(standInSet(i))
      this.party.push(actor)
      this.scene.add(actor.group, actor.shadowMesh)
    }
    this.load('room')
  }

  /** The stand-in kit for a kind, drawn once (Q5); ChatGPT's kits replace it (Q7, Q15). */
  private kitFor(kind: 'biome' | 'town'): { kit: KitAtlas; page: CanvasTexture } {
    const cached = this.kits.get(kind)
    if (cached) return cached
    const kit = standInKitAtlas(kind)
    const page = new CanvasTexture(drawStandInKit(kit))
    page.magFilter = NearestFilter
    page.minFilter = NearestFilter
    page.generateMipmaps = false
    page.colorSpace = SRGBColorSpace
    const made = { kit, page }
    this.kits.set(kind, made)
    return made
  }

  /** Builds a scene from its design and kit, and puts the leader at its start. */
  load(name: SceneName): void {
    this.dropWorld()
    this.clearFoes()
    this.floorShown = null
    const { kit, page } = this.kitFor(name === 'town' ? 'town' : 'biome')
    if (name === 'dungeon') this.dungeon ??= generateDungeon({ id: 'test-forest', biome: 'forest', level: 1, seed: TEST_DUNGEON_SEED, designs: FOREST_ROOMS })
    const floor = this.dungeon?.floors[this.floor - 1]
    const design = name === 'room' ? TEST_ROOM : name === 'town' ? TEST_TOWN : floor!
    const geo = name === 'town' ? townGeometry(TEST_TOWN, kit) : roomGeometry(name === 'room' ? TEST_ROOM : floor!, kit)
    const group = buildWorld(geo, kit, [page])
    this.scene.add(group)
    const entrance = TEST_ROOM.spots.find((s) => s.kind === 'entrance')!, spawn = TEST_TOWN.markers.find((m) => m.kind === 'spawn')!
    const at = name === 'room' ? entrance : name === 'town' ? spawn : floor!.start
    const start = { x: at.x + 0.5, z: at.z + 0.5 }
    this.world = { name, group, walk: walkWorld(design, geo.blocked), lights: geo.lights,
      loop: name === 'room' ? TEST_ROOM_LOOP : name === 'town' ? TEST_TOWN_LOOP : [], start }
    const fog = name === 'town' ? '#232a38' : '#16241f'
    this.scene.background = new Color(fog)
    this.scene.fog = new Fog(fog, 34, 52)
    this.placeParty(start)
  }

  private dropWorld(): void {
    if (!this.world) return
    this.scene.remove(this.world.group)
    this.world.group.traverse((o) => { const m = o as Mesh; m.geometry?.dispose(); (m.material as MeshBasicMaterial | undefined)?.dispose?.() })
  }

  private placeParty(start: Spot): void {
    this.at = { ...start }
    this.look = { x: start.x, y: heightAt(this.world.walk, start.x, start.z), z: start.z }
    this.trail = new Trail(start, this.party.length - 1)
    this.spots = this.party.map((_, i) => ({ ...this.trail.at(i * FOLLOW_GAP), facing: 'back' as Facing, moving: false }))
    this.autoTarget = 0
    this.path = null
  }

  private clearFoes(): void {
    for (const f of this.foes) { this.scene.remove(f.actor.group, f.actor.shadowMesh); f.actor.dispose() }
    this.foes = []
  }

  /** A run's floor (Q11): built from the biome kit with its opened chests open and its visible foes standing, the party
   * arriving on `at`. */
  loadFloor(floor: Floor, at: Tile, opened: ReadonlySet<string>, foes: readonly FieldFoe[]): void {
    this.dropWorld()
    this.clearFoes()
    this.floorShown = floor
    this.floor = floor.floor
    this.buildFloor(floor, opened)
    for (const f of foes) {
      const actor = new SpriteActor(f.source)
      actor.setManual(true, 'right')
      this.scene.add(actor.group, actor.shadowMesh)
      this.foes.push({ kind: f.kind, x: f.x + 0.5, z: f.z + 0.5, actor })
    }
    this.placeParty({ x: at.x + 0.5, z: at.z + 0.5 })
  }

  /** Rebuilds the floor shown with these chests open, the party staying where she stands. */
  openChests(opened: ReadonlySet<string>): void {
    if (!this.floorShown) return
    this.dropWorld()
    this.buildFloor(this.floorShown, opened)
  }

  private buildFloor(floor: Floor, opened: ReadonlySet<string>): void {
    const { kit, page } = this.kitFor('biome')
    const geo = roomGeometry(floor, kit, opened)
    const group = buildWorld(geo, kit, [page])
    this.scene.add(group)
    const start = { x: floor.start.x + 0.5, z: floor.start.z + 0.5 }
    this.world = { name: 'dungeon', group, walk: walkWorld(floor, geo.blocked), lights: geo.lights, loop: [], start }
    this.scene.background = new Color('#16241f')
    this.scene.fog = new Fog('#16241f', 34, 52)
  }

  /** A visible foe beaten: gone from the floor (DN9). */
  removeFoe(kind: FieldFoe['kind']): void {
    for (const f of this.foes.filter((x) => x.kind === kind)) { this.scene.remove(f.actor.group, f.actor.shadowMesh); f.actor.dispose() }
    this.foes = this.foes.filter((x) => x.kind !== kind)
  }

  /** Called every frame with what the leader did (the run's danger meter, rooms and pieces). */
  setOnStep(fn: ((info: StepInfo) => void) | null): void { this.onStep = fn }

  /** Auto-explore's walk (DN26): tile to tile through `path`'s middles while nothing else moves her; `onEnd` when she
   * reaches its last. Null stops it. */
  setPath(path: readonly Tile[] | null, onEnd: (() => void) | null = null): void {
    this.path = path ? path.map((t) => ({ x: t.x + 0.5, z: t.z + 0.5 })) : null
    this.pathIndex = 0
    this.onPathEnd = onEnd
  }
  get walking(): boolean { return this.path !== null }

  /** Where the leader stands. */
  get leader(): Spot { return { ...this.at } }
  /** The grid she walks, with blocking pieces closed. */
  get walkGrid(): Grid { return this.world.walk.grid }

  get sceneName(): SceneName { return this.world.name }

  /** The renderer, lent to the fight stage while the field is stopped (Q9). */
  get webgl(): WebGLRenderer { return this.renderer }
  /** The party's sets in party order, for a fight (the stand-ins where a set hasn't loaded). */
  partySources(): ActorSource[] { return this.party.map((a) => a.current) }

  /** The test dungeon's floor shown (1–5), and the next one, round again after the fifth. */
  get floorNumber(): number { return this.floor }
  nextFloor(): void {
    this.floor = this.floor % 5 + 1
    if (this.world.name === 'dungeon') this.load('dungeon')
  }

  /** Puts the published sets on the party, leader first (Q6); a missing one keeps its stand-in. */
  setParty(sources: readonly (ActorSource | null)[]): void {
    sources.forEach((source, i) => { if (source && this.party[i]) this.party[i]!.setSource(source) })
  }

  resize(cssWidth: number, cssHeight: number, dpr: number): void {
    this.device = deviceSize(cssWidth, cssHeight, dpr)
    this.renderer.setPixelRatio(this.device.ratio)
    this.renderer.setSize(cssWidth, cssHeight, false)
    const f = frustum(this.device.width, this.device.height)
    Object.assign(this.camera, f)
    this.camera.updateProjectionMatrix()
    this.cssSize = { width: cssWidth, height: cssHeight }
    this.effects?.setSize(cssWidth, cssHeight, this.device.ratio)
  }

  setMove(move: Move): void { this.move = move }
  setDash(dash: boolean): void { this.dash = dash }
  setAuto(auto: boolean): void { this.auto = auto }
  /** Battery saver (DN27): 30 fps and no tilt-shift or bloom. */
  setSaver(saver: boolean): void { this.saver = saver; this.pacer.setFps(saver ? SAVER_FPS : null) }
  private effectsOn(): Effects | null {
    if (this.saver) return null
    if (!this.effects) { this.effects = new Effects(this.renderer, this.scene, this.camera); this.effects.setSize(this.cssSize.width, this.cssSize.height, this.device.ratio) }
    return this.effects
  }

  /** Starts a fresh frame record (a measured play) and returns it. */
  beginRecord(): FpsRecorder { this.recorder = new FpsRecorder(); return this.recorder }
  get record(): FpsRecorder { return this.recorder }

  start(): void {
    if (this.raf) return
    this.last = performance.now()
    const tick = (now: number) => {
      this.raf = requestAnimationFrame(tick)
      const dt = Math.min(0.1, (now - this.last) / 1000)
      this.last = now
      this.update(dt)
      if (this.pacer.shouldDraw(now)) this.draw(now)
    }
    this.raf = requestAnimationFrame(tick)
  }

  /** Runs one frame by hand, for `?debug` checks where no animation frames run (a hidden preview pane). */
  step(dt = 1 / 30): void {
    this.update(dt)
    this.draw(performance.now())
  }

  /** Stops the loop (the app hidden, or leaving); the frame record skips the gap. */
  stop(): void {
    if (this.raf) cancelAnimationFrame(this.raf)
    this.raf = 0
    this.recorder.pause()
  }

  private update(dt: number): void {
    let move = this.move
    this.clock += dt
    if (this.auto && move === STILL) {
      const step = autoMove(this.world.loop, this.at, this.autoTarget)
      this.autoTarget = step.target
      move = step.move
    }
    if (this.path && move === STILL) move = this.followPath(dt)
    const was = this.at
    this.at = walk(this.world.walk, this.at, move, dt, this.dash)
    this.trail.push(this.at)
    // Single file (DN24): each follower a gap further back along the leader's path, facing her own way.
    this.party.forEach((actor, i) => {
      const was = this.spots[i]!, now = i === 0 ? this.at : this.trail.at(i * FOLLOW_GAP)
      const dx = now.x - was.x, dz = now.z - was.z, moving = Math.hypot(dx, dz) > 1e-4
      const facing = moving ? facingOf(dx, dz, was.facing) : was.facing
      this.spots[i] = { x: now.x, z: now.z, facing, moving }
      actor.update(dt * 1000, facing, moving, this.dash && moving)
    })
    for (const f of this.foes) f.actor.update(dt * 1000, 'right', false, false)
    const moved = Math.hypot(this.at.x - was.x, this.at.z - was.z)
    this.onStep?.({ at: this.at, moved, dash: this.dash && moved > 0, dt })
    const y = heightAt(this.world.walk, this.at.x, this.at.z)
    this.look = { x: follow(this.look.x, this.at.x, dt), y: follow(this.look.y, y, dt), z: follow(this.look.z, this.at.z, dt) }
  }

  /** The move toward the path's next middle, slowing to land on it exactly; past the last, the path ends. */
  private followPath(dt: number): Move {
    const path = this.path!
    let p = path[this.pathIndex]
    while (p && Math.hypot(p.x - this.at.x, p.z - this.at.z) < 0.02) p = path[++this.pathIndex]
    if (!p) {
      const end = this.onPathEnd
      this.path = null
      this.onPathEnd = null
      end?.()
      return STILL
    }
    const dx = p.x - this.at.x, dz = p.z - this.at.z, d = Math.hypot(dx, dz)
    const reach = (this.dash ? DASH_SPEED : WALK_SPEED) * dt
    const k = Math.min(1, d / Math.max(reach, 1e-6)) / d
    return { x: dx * k, y: dz * k }
  }

  private draw(now: number): void {
    // The camera moves by whole device pixels along its own axes, so the room never shimmers.
    const o = cameraOffset()
    const eye = new Vector3(this.look.x, this.look.y + o.y, this.look.z + o.z)
    const snapped = RIGHT.clone().multiplyScalar(snapToGrid(eye.dot(RIGHT), 0)).add(UP.clone().multiplyScalar(snapToGrid(eye.dot(UP), 0)))
      .add(FORWARD.clone().multiplyScalar(eye.dot(FORWARD)))
    this.camera.position.copy(snapped)
    this.camera.quaternion.setFromAxisAngle(RIGHT, -CAMERA_PITCH)
    this.camera.updateMatrixWorld()
    // Each foot on a pixel edge: every texel then lands on one device pixel. Nearer travelers draw later.
    const f = frustum(this.device.width, this.device.height)
    const lights = this.tintLights()
    const base: [number, number, number] = this.world.name === 'room' ? [0.92, 0.94, 0.9] : [1, 1, 1]
    const stand = (actor: SpriteActor, x: number, z: number) => {
      const ground = new Vector3(x, heightAt(this.world.walk, x, z), z)
      const rel = ground.clone().sub(snapped)
      const placed = snapped.clone().add(RIGHT.clone().multiplyScalar(snapToGrid(rel.dot(RIGHT), f.left)))
        .add(UP.clone().multiplyScalar(snapToGrid(rel.dot(UP), f.bottom))).add(FORWARD.clone().multiplyScalar(rel.dot(FORWARD)))
      actor.stand(placed.x, placed.y, placed.z, Math.round(z * 100), tintAt(ground, base, lights))
    }
    this.party.forEach((actor, i) => stand(actor, this.spots[i]!.x, this.spots[i]!.z))
    for (const foe of this.foes) stand(foe.actor, foe.x, foe.z)
    const foot = new Vector3(this.at.x, heightAt(this.world.walk, this.at.x, this.at.z), this.at.z)
    this.placeLights(foot)
    this.renderer.info.reset()
    const effects = this.effectsOn()
    if (effects) effects.render()
    else this.renderer.render(this.scene, this.camera)
    this.recorder.frame(now)
    this.recent.push(now)
    while (this.recent.length > 0 && now - this.recent[0]! > 1000) this.recent.shift()
    if (this.firstFrame) { this.firstFrame(); this.firstFrame = null }
  }

  /** The live lights as the sprites' tint reads them. */
  private tintLights(): TintLight[] {
    return this.live.filter((l) => l.intensity > 0).map((l) => ({ x: l.position.x, y: l.position.y, z: l.position.z,
      color: [l.color.r, l.color.g, l.color.b], radius: l.distance, strength: l.intensity / 9 }))
  }

  /** The four live lights go to the light sources nearest the party; a torch flickers. */
  private placeLights(foot: Vector3): void {
    const near = [...this.world.lights].sort((a, b) => Math.hypot(a.at.x - foot.x, a.at.z - foot.z) - Math.hypot(b.at.x - foot.x, b.at.z - foot.z))
    this.live.forEach((l, i) => {
      const src = near[i]
      if (!src) { l.intensity = 0; return }
      l.position.set(src.at.x, src.at.y, src.at.z)
      l.color.set(src.color)
      l.distance = src.radius + 2
      const flicker = src.flicker ? 0.88 + 0.12 * Math.sin(this.clock * 13 + i * 7) * Math.sin(this.clock * 7.3 + i) : 1
      l.intensity = 9 * flicker
    })
  }

  get debug(): EngineDebug {
    const info = this.renderer.info.render
    return { scene: this.world.name, floor: this.world.name === 'dungeon' ? this.floor : null, party: this.party.map((a) => a.outfitId), action: this.party[0]?.action ?? '', lights: this.live.filter((l) => l.intensity > 0).length, effects: !this.saver,
      leader: { ...this.at, y: heightAt(this.world.walk, this.at.x, this.at.z) }, drawCalls: info.calls, triangles: info.triangles, saver: this.saver,
      device: { ...this.device }, fps: this.recent.length }
  }

  /** Texels a world unit, for the readout. */
  static readonly texelsPerUnit = TEXELS_PER_UNIT

  dispose(): void {
    this.stop()
    this.effects?.dispose()
    for (const a of this.party) a.dispose()
    this.clearFoes()
    for (const { page } of this.kits.values()) page.dispose()
    this.scene.traverse((o) => {
      const m = o as Mesh
      m.geometry?.dispose()
      const mat = m.material as MeshBasicMaterial | undefined
      mat?.map?.dispose()
      mat?.dispose?.()
    })
    this.renderer.dispose()
  }
}
