// The fight stage (Q9, R10): the forest's battle set, the five on the right in two staggered columns facing left, the foes
// on the left facing right (hd2d.md §3.2), on the same camera and pixel grid as the field (Q4). It plays an action's cue
// groups one after another: each act's sprite action, its hits landing on its `impact` or `release` frames, the targets'
// reactions, at 1×, 2× or 4×, or all at once when skipped. Lazy with the stage chunk (N1).
import {
  BufferGeometry, CanvasTexture, Float32BufferAttribute, Mesh, MeshBasicMaterial, NearestFilter, OrthographicCamera, Scene, SRGBColorSpace,
  Vector3, WebGLRenderer, type Texture,
} from 'three'
import type { BattleCue, BattleInput } from '@quest/domain/fight'
import { SpriteActor, type ActorSource } from '../sprites/actor'
import { keyWeaponKind } from '../sprites/keys'
import { CAMERA_PITCH, cameraOffset, deviceSize, frustum, snapToGrid, spriteStretch, TEXELS_PER_UNIT } from '../stage/camera'
import { loadedKit, standInKit } from '../stage/world/kits'
import { standInFoe } from './foeSets'
import { heldArt } from './held'
import { KeyActor, type KeySource } from './keyActor'
import type { Group } from './playback'

/** A unit on the stage: a sprite (the foes, and a traveler whose keys haven't arrived) or an adult traveler's keys (Q45). */
type FightActor = SpriteActor | KeyActor

/** Where the five stand: the front pair (the Warrior and the Spell Blade) and the back three (hd2d.md §3.2). */
const ALLY_SLOTS: readonly [number, number][] = [[3.6, -0.6], [6.0, -1.5], [6.4, 0], [6.0, 1.5], [3.8, 0.9]]
/** Where foes stand, a big one first in the middle of their side. */
const FOE_SLOTS: readonly [number, number][] = [[-4.2, -0.8], [-4.4, 0.9], [-6.6, -1.6], [-6.8, 0.2], [-6.6, 1.8], [-8.8, -0.8], [-8.8, 1.0], [-10.2, 0]]
const BIG_SLOT: [number, number] = [-6.0, -0.2]
/** Where adult travelers stand (Q45, D42): the same order and sides at a Key's size, the front pair and the back three
 * each on a diagonal one body apart, so every figure reads (Q44's layout findings, D41), heads clear of the speed buttons
 * and feet clear of the command strip on the 844 × 390 stage. */
const ADULT_SLOTS: readonly [number, number][] = [[2.2, 0.0], [4.6, -0.6], [5.8, 1.0], [7.0, 2.6], [3.4, 2.4]]

/** How long a cue shown on its own holds the screen at 1×, in ms. */
export const CUE_MS: Partial<Record<BattleCue['kind'], number>> = {
  intent: 0, wave: 900, phase: 700, skip: 350, recover: 300, result: 600, ko: 380, heal: 260, cover: 220, status: 200, shield: 120,
  break: 420, lock: 160, cancel: 300, mp: 120, summon: 400, guard: 260,
}

interface Timer { left: number; done: () => void }

export interface FightStageOptions {
  renderer: WebGLRenderer
  input: BattleInput
  /** Each ally's sprite set, by her id; a missing one draws as a stand-in. */
  party: ReadonlyMap<string, ActorSource>
  /** Each ally's adult keys, by her id (Q45): she fights in them when present, else in her sprite set. */
  keys?: ReadonlyMap<string, KeySource>
  reducedMotion: boolean
}

export class FightStage {
  private readonly scene = new Scene()
  private readonly camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 100)
  private readonly actors = new Map<string, FightActor>()
  private readonly spots = new Map<string, Vector3>()
  private readonly renderer: WebGLRenderer
  private device = { width: 1, height: 1, ratio: 1 }
  private css = { width: 1, height: 1 }
  private timers: Timer[] = []
  private readonly weary = new Set<string>()
  private raf = 0
  private last = 0
  private speed = 1
  private skipping = false
  private kit: Texture

  constructor(private readonly options: FightStageOptions) {
    this.renderer = options.renderer
    // The biome kit's battle set: the forest's art once the field has loaded it (Q37), else the stand-in.
    const { kit: atlas, page } = loadedKit('biome') ?? standInKit('biome')
    this.kit = page
    this.buildSet(atlas.frames, atlas.pages[0]!)
    const { input } = options
    const adults = input.allies.some((a) => options.keys?.has(a.id))
    input.allies.forEach((a, i) => {
      const keys = options.keys?.get(a.id)
      let actor: FightActor
      if (keys) {
        const k = new KeyActor(keys, options.reducedMotion)
        k.setWeapon(keyWeaponKind(a.weapons[0]))
        actor = k
      } else {
        const sprite = new SpriteActor(options.party.get(a.id) ?? standInFoe('forest-sprout', 'regular'))
        sprite.setHeld(heldArt(a.weapons[0] ?? ''))
        actor = sprite
      }
      actor.setManual(true, 'left')
      this.add(a.id, actor, (adults ? ADULT_SLOTS : ALLY_SLOTS)[i] ?? [6, 0])
      if (a.hp === 0) actor.act('down', {}, null)
    })
    const waves = [input.enemies, ...(input.waves ?? [])]
    for (const wave of waves) {
      let slot = 0
      for (const e of wave) {
        const actor = new SpriteActor(standInFoe(e.castId, e.rank))
        actor.setManual(true, 'right')
        const at = e.rank !== 'regular' ? BIG_SLOT : FOE_SLOTS[slot++] ?? [-8, 0]
        this.add(e.id, actor, at)
        if (wave !== input.enemies) actor.group.visible = actor.shadowMesh.visible = false
      }
    }
  }

  private add(id: string, actor: FightActor, [x, z]: readonly [number, number]): void {
    this.actors.set(id, actor)
    this.spots.set(id, new Vector3(x, 0, z))
    this.scene.add(actor.group, actor.shadowMesh)
  }

  /** The battle set from the biome kit: the far layer, the ground strip, and a few mid props (kits.md §3). */
  private buildSet(frames: Record<string, { x: number; y: number; w: number; h: number }>, page: { width: number; height: number }): void {
    const quad = (f: { x: number; y: number; w: number; h: number }, corners: number[]) => {
      const g = new BufferGeometry()
      g.setAttribute('position', new Float32BufferAttribute(corners, 3))
      const u0 = f.x / page.width, u1 = (f.x + f.w) / page.width, v1 = 1 - f.y / page.height, v0 = 1 - (f.y + f.h) / page.height
      g.setAttribute('uv', new Float32BufferAttribute([u0, v0, u1, v0, u1, v1, u0, v1], 2))
      g.setIndex([0, 1, 2, 0, 2, 3])
      const m = new Mesh(g, new MeshBasicMaterial({ map: this.kit, alphaTest: 0.5 }))
      this.scene.add(m)
    }
    const back = frames['battle-back']!, ground = frames['battle-ground']!, mid = frames['battle-mid-1']
    const k = 1 / TEXELS_PER_UNIT, st = spriteStretch()
    const bw = back.w * k, bh = back.h * k * st
    for (let i = -1; i <= 1; i++) quad(back, [i * bw - bw / 2, -1.2, -6, i * bw + bw / 2, -1.2, -6, i * bw + bw / 2, bh - 1.2, -6, i * bw - bw / 2, bh - 1.2, -6])
    const gw = ground.w * k, gd = ground.h * k
    for (let i = -2; i <= 2; i++) for (let j = 0; j < 5; j++) {
      const x0 = i * gw - gw / 2, z0 = -6 + j * gd
      quad(ground, [x0, 0, z0 + gd, x0 + gw, 0, z0 + gd, x0 + gw, 0, z0, x0, 0, z0])
    }
    if (mid) for (const [x, z] of [[-9.5, -4], [1.2, -4.6], [9.4, -3.8]] as const) {
      const w = mid.w * k, h = mid.h * k * st
      quad(mid, [x - w / 2, 0, z, x + w / 2, 0, z, x + w / 2, h, z, x - w / 2, h, z])
    }
  }

  resize(cssWidth: number, cssHeight: number, dpr: number): void {
    this.device = deviceSize(cssWidth, cssHeight, dpr)
    this.css = { width: cssWidth, height: cssHeight }
    this.renderer.setPixelRatio(this.device.ratio)
    this.renderer.setSize(cssWidth, cssHeight, false)
    Object.assign(this.camera, frustum(this.device.width, this.device.height))
    this.camera.updateProjectionMatrix()
  }

  setSpeed(speed: number): void { this.speed = speed }

  /** An Uma at low HP stands `weary` between acts (format.md §7.3). */
  setWeary(id: string, weary: boolean): void {
    if (weary === this.weary.has(id)) return
    if (weary) this.weary.add(id)
    else this.weary.delete(id)
    const a = this.actors.get(id)
    if (a && (a.playing.action === 'idle' || a.playing.action === 'weary')) this.rest(id)
  }

  /** Back to standing: `weary` at low HP if her set has it, else `idle`. */
  private rest(id: string): void {
    const a = this.actors.get(id)
    if (!a) return
    a.act(this.weary.has(id) && a.hasAction('weary') ? 'weary' : 'idle')
  }

  private static readonly ONCE = new Set(['hurt', 'phase', 'attack', 'cast', 'swing', 'thrust', 'shoot', 'limit', 'hop'])

  start(): void {
    if (this.raf) return
    this.last = performance.now()
    const tick = (now: number) => {
      this.raf = requestAnimationFrame(tick)
      const ms = Math.min(100, now - this.last)
      this.last = now
      this.step(ms)
    }
    this.raf = requestAnimationFrame(tick)
  }

  stop(): void { if (this.raf) cancelAnimationFrame(this.raf); this.raf = 0 }

  /** One frame by hand (`?debug` checks where no animation frames run). */
  step(ms = 1000 / 30): void {
    const scaled = ms * this.speed
    for (const [id, a] of this.actors) {
      a.update(scaled, 'left', false, false)
      // A finished once-action (a hurt, an attack) settles back to standing.
      if (a.playing.done && FightStage.ONCE.has(a.playing.action)) this.rest(id)
    }
    const due = this.timers.filter((t) => (t.left -= scaled) <= 0)
    this.timers = this.timers.filter((t) => t.left > 0)
    for (const t of due) t.done()
    this.draw()
  }

  private draw(): void {
    const o = cameraOffset()
    this.camera.position.set(snapToGrid(0, 0), snapToGrid(0.9 + o.y, 0), o.z)
    this.camera.quaternion.setFromAxisAngle(new Vector3(1, 0, 0), -CAMERA_PITCH)
    this.camera.updateMatrixWorld()
    const f = frustum(this.device.width, this.device.height)
    for (const [id, actor] of this.actors) {
      const p = this.spots.get(id)!
      actor.stand(snapToGrid(p.x - this.camera.position.x, f.left) + this.camera.position.x, p.y, p.z, Math.round(p.z * 100), [1, 1, 1])
    }
    this.renderer.render(this.scene, this.camera)
  }

  /** A unit's hit point (just above its head) on the stage, in CSS px, for numbers and labels. */
  project(id: string): { x: number; y: number } | null {
    const p = this.spots.get(id)
    if (!p) return null
    const a = this.actors.get(id)
    const v = new Vector3(p.x, p.y + (a instanceof KeyActor ? a.top + 0.1 : 2.1), p.z).project(this.camera)
    return { x: ((v.x + 1) / 2) * this.css.width, y: ((1 - v.y) / 2) * this.css.height }
  }

  private wait(ms: number): Promise<void> {
    if (this.skipping || ms <= 0) return Promise.resolve()
    return new Promise((done) => this.timers.push({ left: ms, done }))
  }

  /** Ends whatever is playing now: every wait resolves at once and the rest plays instantly. */
  skip(): void {
    this.skipping = true
    const due = this.timers
    this.timers = []
    for (const t of due) t.done()
  }

  /** A cue's effect on the actors (the numbers are the screen's: `onCue`). */
  private react(cue: BattleCue): void {
    if (!('targetId' in cue)) {
      if (cue.kind === 'result' && cue.label === 'victory') for (const a of this.options.input.allies) this.actors.get(a.id)?.act('victory')
      return
    }
    const target = this.actors.get(cue.targetId)
    if (cue.kind === 'hit' && target) target.act('hurt', { speed: 1 })
    if (cue.kind === 'ko' && target) target.act('down')
    if (cue.kind === 'heal' && cue.label === 'Revived' && target) target.act('down', { reverse: true })
    if (cue.kind === 'break' && target) target.act('break')
    if (cue.kind === 'recover' && target) target.act('idle')
    if (cue.kind === 'phase' && target) target.act('phase')
    if (cue.kind === 'wave') {
      const foes = (this.options.input.waves ?? [])[(cue.amount ?? 2) - 2] ?? []
      const leaving = [...this.options.input.enemies, ...(this.options.input.waves ?? []).flat()].filter((e) => !foes.includes(e))
      for (const e of leaving) { const a = this.actors.get(e.id); if (a) a.group.visible = a.shadowMesh.visible = false }
      for (const e of foes) { const a = this.actors.get(e.id); if (a) a.group.visible = a.shadowMesh.visible = true }
    }
  }

  /** Puts every actor in the pose a state calls for, after a skip: the fallen down, the rest standing, this wave's foes shown. */
  settle(state: { units: { id: string; hp: number }[]; outcome: string }): void {
    const present = new Set(state.units.map((u) => u.id))
    for (const [id, a] of this.actors) {
      const isAlly = this.options.input.allies.some((x) => x.id === id)
      if (!isAlly) a.group.visible = a.shadowMesh.visible = present.has(id)
      const u = state.units.find((x) => x.id === id)
      if (!u) continue
      if (u.hp <= 0) { if (a.playing.action !== 'down') a.act('down') }
      else if (state.outcome === 'victory' && isAlly) a.act('victory')
      else this.rest(id)
    }
  }

  /** Plays an action's cue groups in order; each cue reaches `onCue` as it lands. Resolves when all have played. */
  async play(groups: readonly Group[], onCue: (cue: BattleCue) => void): Promise<void> {
    this.skipping = false
    for (const g of groups) {
      if (g.kind === 'cue') {
        onCue(g.cue)
        this.react(g.cue)
        await this.wait(CUE_MS[g.cue.kind] ?? 200)
        continue
      }
      const actor = this.actors.get(g.actor)
      const queue = [...g.cues]
      const flushTo = (stopAtHit: boolean) => {
        // Everything up to and including her next hit, then the reactions after it, until the hit after that.
        let sawHit = false
        while (queue.length) {
          const c = queue[0]!
          if (c.kind === 'hit' && 'actorId' in c && c.actorId === g.actor) { if (sawHit && stopAtHit) break; sawHit = true }
          queue.shift()
          onCue(c)
          this.react(c)
        }
      }
      // An opening cue (a move named, a Limit Break) shows as she starts.
      if (queue[0] && (queue[0].kind === 'move' || queue[0].kind === 'limit')) { const c = queue.shift()!; onCue(c); this.react(c) }
      if (actor instanceof KeyActor) actor.setApproach(...this.approach(g, actor))
      const playable = actor?.hasAction(g.action) && g.land !== null && !this.skipping
      if (!playable || !actor) {
        if (actor && g.action === 'guard') actor.act('guard')
        while (queue.length) { flushTo(true); await this.wait(180) }
        await this.wait(120)
        continue
      }
      await new Promise<void>((done) => {
        let finished = false
        const finish = () => { if (finished) return; finished = true; flushTo(false); done() }
        const started = actor.act(g.action, { speed: 1, repeats: Math.max(0, g.hits - 1) }, (e) => {
          if (e.kind === g.land) flushTo(true)
          if (e.kind === 'hold') actor.releaseHold()
          if (e.kind === 'end') finish()
        })
        if (!started || this.skipping) finish()
        // A safety net: an action that never reaches its end (a missing event) still lets the fight go on.
        void this.wait(4000).then(finish)
      })
      if (actor.playing.action !== 'down') this.rest(g.actor)
      await this.wait(160)
    }
  }

  /** A melee act's lunge (Q45, D41): to just short of her target by her weapon's reach, part of the way across in depth,
   * and back; a spell, a heal or a guard stays home. */
  private approach(g: Extract<Group, { kind: 'act' }>, actor: KeyActor): [number, number] {
    if (!['swing', 'thrust', 'shoot'].includes(g.action) || g.side !== 'ally') return [0, 0]
    const hit = g.cues.find((c) => c.kind === 'hit' && 'targetId' in c)
    const from = this.spots.get(g.actor), to = hit && 'targetId' in hit ? this.spots.get(hit.targetId) : undefined
    if (!from || !to || to.x > from.x) return [0, 0]
    return [Math.min(0, to.x + actor.reach * 0.8 + 0.3 - from.x), (to.z - from.z) * 0.6]
  }

  dispose(): void {
    this.stop()
    for (const a of this.actors.values()) a.dispose()
    this.scene.traverse((o) => { const m = o as Mesh; if (m.isMesh) { m.geometry.dispose(); (m.material as MeshBasicMaterial).dispose() } })
    this.kit.dispose()
  }
}
