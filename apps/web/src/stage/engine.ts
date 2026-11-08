// The stage's engine (Q4): three.js, loaded on demand with this module (N1). It draws the test room's stand-in blocks and
// a stand-in Uma, follows her with the orthographic camera, keeps her on whole device pixels, and paces its frames for
// battery saver. Q5's builder replaces the room; Q6 brings the real sprites.
import {
  BoxGeometry, CanvasTexture, CircleGeometry, Color, DirectionalLight, HemisphereLight, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial,
  MeshLambertMaterial, NearestFilter, OrthographicCamera, PlaneGeometry, Scene, SRGBColorSpace, Vector3, WebGLRenderer,
} from 'three'
import { CAMERA_PITCH, cameraOffset, deviceSize, follow, frustum, snapToGrid, SPRITE_QUAD, spriteStretch, TEXELS_PER_UNIT } from './camera'
import { FpsRecorder, FramePacer, SAVER_FPS } from './frames'
import { STILL, type Move } from './input'
import { autoMove, heightAt, roomCells, START, walk, type Spot } from './room'
import { standInCanvas } from './standIn'

export interface EngineDebug {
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
  private readonly leader: Mesh
  private readonly shadow: Mesh
  private readonly pacer: FramePacer
  private recorder = new FpsRecorder()
  private device = { width: 1, height: 1, ratio: 1 }
  private at: Spot = { ...START }
  private look = { x: START.x, y: 0, z: START.z }
  private move: Move = STILL
  private dash = false
  private auto = false
  private autoTarget = 0
  private saver: boolean
  private raf = 0
  private last = 0
  private firstFrame: (() => void) | null
  private recent: number[] = []

  constructor(private readonly canvas: HTMLCanvasElement, options: { saver: boolean; onFirstFrame?: () => void }) {
    this.saver = options.saver
    this.pacer = new FramePacer(options.saver ? SAVER_FPS : null)
    this.firstFrame = options.onFirstFrame ?? null
    // No antialiasing: the stage is pixel art at one texel a device pixel, and it's cheaper (DN27).
    this.renderer = new WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'default' })
    this.renderer.outputColorSpace = SRGBColorSpace
    this.scene.background = new Color('#141b26')
    this.buildRoom()
    const quad = new PlaneGeometry(SPRITE_QUAD.width, SPRITE_QUAD.height)
    quad.translate(0, SPRITE_QUAD.height / 2 - SPRITE_QUAD.footFromBottom, 0)
    const texture = new CanvasTexture(standInCanvas())
    texture.magFilter = NearestFilter
    texture.minFilter = NearestFilter
    texture.generateMipmaps = false
    texture.colorSpace = SRGBColorSpace
    this.leader = new Mesh(quad, new MeshBasicMaterial({ map: texture, alphaTest: 0.5 }))
    this.leader.scale.y = spriteStretch()
    this.shadow = new Mesh(new CircleGeometry(0.42, 24), new MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.28, depthWrite: false }))
    this.shadow.rotation.x = -Math.PI / 2
    this.shadow.scale.y = 0.55
    this.scene.add(this.leader, this.shadow)
  }

  /** Stand-in blocks: two floor shades, walls a storey (two tiles) tall, the dais and its steps. One draw call a kind. */
  private buildRoom(): void {
    const cells = roomCells()
    const box = new BoxGeometry(1, 1, 1)
    const kinds: Record<string, { color: string; list: Matrix4[] }> = {
      floorA: { color: '#3d5a4a', list: [] }, floorB: { color: '#365142', list: [] }, wall: { color: '#6b6f80', list: [] },
      dais: { color: '#8a6d4b', list: [] }, steps: { color: '#9a7d5a', list: [] },
    }
    const put = (kind: string, x: number, y0: number, y1: number, z: number, depth = 1, zOffset = 0) =>
      kinds[kind]!.list.push(new Matrix4().makeScale(1, y1 - y0, depth).setPosition(x + 0.5, (y0 + y1) / 2, z + 0.5 + zOffset))
    for (const { x, z, cell } of cells) {
      if (cell === 'wall') put('wall', x, -0.2, 2, z)
      else if (cell === 'dais') put('dais', x, -0.2, 0.5, z)
      else if (cell === 'steps') { put('steps', x, -0.2, 0.25, z, 0.5, 0.25); put('steps', x, -0.2, 0.5, z, 0.5, -0.25) }
      else put((x + z) % 2 ? 'floorA' : 'floorB', x, -0.2, 0, z)
    }
    for (const { color, list } of Object.values(kinds)) {
      const mesh = new InstancedMesh(box, new MeshLambertMaterial({ color }), list.length)
      list.forEach((m, i) => mesh.setMatrixAt(i, m))
      this.scene.add(mesh)
    }
    this.scene.add(new HemisphereLight(0xdfe8ff, 0x3a3226, 1.6))
    // The key light from the top front-left, as the sprites and kits are lit (format.md §10).
    const sun = new DirectionalLight(0xfff1d6, 1.4)
    sun.position.set(-4, 8, 6)
    this.scene.add(sun)
  }

  resize(cssWidth: number, cssHeight: number, dpr: number): void {
    this.device = deviceSize(cssWidth, cssHeight, dpr)
    this.renderer.setPixelRatio(this.device.ratio)
    this.renderer.setSize(cssWidth, cssHeight, false)
    const f = frustum(this.device.width, this.device.height)
    Object.assign(this.camera, f)
    this.camera.updateProjectionMatrix()
  }

  setMove(move: Move): void { this.move = move }
  setDash(dash: boolean): void { this.dash = dash }
  setAuto(auto: boolean): void { this.auto = auto }
  setSaver(saver: boolean): void { this.saver = saver; this.pacer.setFps(saver ? SAVER_FPS : null) }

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

  /** Stops the loop (the app hidden, or leaving); the frame record skips the gap. */
  stop(): void {
    if (this.raf) cancelAnimationFrame(this.raf)
    this.raf = 0
    this.recorder.pause()
  }

  private update(dt: number): void {
    let move = this.move
    if (this.auto && move === STILL) {
      const step = autoMove(this.at, this.autoTarget)
      this.autoTarget = step.target
      move = step.move
    }
    this.at = walk(this.at, move, dt, this.dash)
    const y = heightAt(this.at.x, this.at.z)
    this.look = { x: follow(this.look.x, this.at.x, dt), y: follow(this.look.y, y, dt), z: follow(this.look.z, this.at.z, dt) }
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
    // Her foot on a pixel edge: every texel then lands on one device pixel.
    const foot = new Vector3(this.at.x, heightAt(this.at.x, this.at.z), this.at.z)
    const rel = foot.clone().sub(snapped)
    const f = frustum(this.device.width, this.device.height)
    const placed = snapped.clone().add(RIGHT.clone().multiplyScalar(snapToGrid(rel.dot(RIGHT), f.left)))
      .add(UP.clone().multiplyScalar(snapToGrid(rel.dot(UP), f.bottom))).add(FORWARD.clone().multiplyScalar(rel.dot(FORWARD)))
    this.leader.position.copy(placed)
    this.shadow.position.set(foot.x, foot.y + 0.01, foot.z)
    this.renderer.render(this.scene, this.camera)
    this.recorder.frame(now)
    this.recent.push(now)
    while (this.recent.length > 0 && now - this.recent[0]! > 1000) this.recent.shift()
    if (this.firstFrame) { this.firstFrame(); this.firstFrame = null }
  }

  get debug(): EngineDebug {
    const info = this.renderer.info.render
    return { leader: { ...this.at, y: heightAt(this.at.x, this.at.z) }, drawCalls: info.calls, triangles: info.triangles, saver: this.saver,
      device: { ...this.device }, fps: this.recent.length }
  }

  /** Texels a world unit, for the readout. */
  static readonly texelsPerUnit = TEXELS_PER_UNIT

  dispose(): void {
    this.stop()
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
