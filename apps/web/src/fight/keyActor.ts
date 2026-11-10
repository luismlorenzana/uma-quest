// An adult traveler on the fight stage (Q45, D38): her key for each moment from her pack's pages, at one texel a device
// pixel with linear filtering (EN4), her weapon at the pose's grip behind or before her with her fingers drawn again over
// the handle, her face's expression and blinks on a locked head, and the code motion of keyMotion.ts: the breath, the
// lunge to her target and back, the recoil. The fight stage drives her as it drives a sprite (format.md §7.1's names).
import {
  BufferGeometry, CircleGeometry, Float32BufferAttribute, Group, LinearFilter, Mesh, MeshBasicMaterial, SRGBColorSpace, Texture,
} from 'three'
import type { SpriteSet } from '@luismlorenzana/uma-data'
import { spriteStretch, TEXELS_PER_UNIT } from '../stage/camera'
import { Blinker } from '../sprites/blink'
import type { Facing } from '../sprites/facing'
import { AtlasPlayer, type PlayOptions, type SpriteEvent } from '../sprites/player'
import type { KeyPoint, KeyPose, KeyRect, KeySet, KeyWeapons, LoadedKeys } from '../sprites/keys'
import { blinkRate, keyExpression, KEY_ACTIONS, playerActions, sampleMotion } from './keyMotion'

export type KeySource = LoadedKeys<TexImageSource>

function texture(image: TexImageSource): Texture {
  const t = new Texture(image as HTMLImageElement)
  t.magFilter = LinearFilter
  t.minFilter = LinearFilter
  t.generateMipmaps = false
  t.premultiplyAlpha = true
  t.colorSpace = SRGBColorSpace
  t.needsUpdate = true
  return t
}

function quad(): Mesh<BufferGeometry, MeshBasicMaterial> {
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(new Float32Array(12), 3))
  g.setAttribute('uv', new Float32BufferAttribute(new Float32Array(8), 2))
  g.setIndex([0, 1, 2, 0, 2, 3])
  return new Mesh(g, new MeshBasicMaterial({ transparent: true, depthWrite: false, premultipliedAlpha: true }))
}

let shadowTexture: Texture | null = null
function softShadow(): Texture {
  if (shadowTexture) return shadowTexture
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const g = c.getContext('2d')!
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32)
  grad.addColorStop(0, 'rgba(0,0,0,0.42)')
  grad.addColorStop(0.6, 'rgba(0,0,0,0.22)')
  grad.addColorStop(1, 'rgba(0,0,0,0)')
  g.fillStyle = grad
  g.fillRect(0, 0, 64, 64)
  shadowTexture = new Texture(c)
  shadowTexture.needsUpdate = true
  return shadowTexture
}

export class KeyActor {
  readonly group = new Group()
  private readonly body = quad()
  private readonly face = quad()
  private readonly hand = quad()
  private readonly weapon = quad()
  private readonly shadow: Mesh
  private readonly pages: Texture[]
  private readonly weaponPages: Texture[]
  private readonly player: AtlasPlayer
  private readonly blinker = new Blinker()
  private readonly set: KeySet
  private readonly arms: KeyWeapons | null
  private kind: string | null
  private onEvent: ((e: SpriteEvent) => void) | null = null
  private time = 0
  private approach = { x: 0, z: 0 }
  private motion = { x: 0, z: 0 }

  constructor(source: KeySource, private readonly reduced = false) {
    this.set = source.set
    this.arms = source.weapons?.set ?? null
    this.kind = source.set.weapon
    this.pages = source.pages.map(texture)
    this.weaponPages = (source.weapons?.pages ?? []).map(texture)
    this.player = new AtlasPlayer({ actions: playerActions() } as unknown as Pick<SpriteSet, 'actions'>)
    this.shadow = new Mesh(new CircleGeometry(0.5, 20), new MeshBasicMaterial({ map: softShadow(), transparent: true, depthWrite: false }))
    this.shadow.rotation.x = -Math.PI / 2
    this.shadow.renderOrder = -1
    this.face.visible = this.hand.visible = this.weapon.visible = false
    this.group.add(this.body, this.face, this.hand, this.weapon)
    this.player.play('idle')
  }

  get outfitId(): number { return this.set.outfitId }
  get shadowMesh(): Mesh { return this.shadow }
  /** Her standing height on the stage, in world units (for the numbers over her head). */
  get top(): number { return (this.set.figure / TEXELS_PER_UNIT) * spriteStretch() }
  get playing(): { action: string; done: boolean; held: boolean } { return { action: this.player.actionName, done: this.player.done, held: this.player.held } }

  /** How far before her foot her weapon reaches as she strikes, in world units: where she stops short of her target. */
  get reach(): number {
    const pose = this.set.poses.strike!
    let left = 0
    const w = pose.weapon, art = this.kind ? this.arms?.weapons[this.kind] : undefined
    if (w.state === 'shown' && art) {
      const c = Math.cos(w.angle), s = Math.sin(w.angle)
      for (const [u, v] of [[0, 0], [art.cell.w, 0], [0, art.cell.h], [art.cell.w, art.cell.h]] as const) {
        const ox = u - art.grip.x, oy = v - art.grip.y
        left = Math.min(left, w.grip.x + ox * c - oy * s - pose.foot.x)
      }
    }
    return Math.max(pose.foot.x, -left) / TEXELS_PER_UNIT
  }

  setManual(_on: boolean, _facing: Facing = 'left'): void { this.player.play('idle'); this.time = 0 }

  /** The weapon art she holds (keys.ts's kinds), or none. */
  setWeapon(kind: string | null): void { this.kind = kind }

  hasAction(name: string): boolean { return !!KEY_ACTIONS[name] }

  /** Where her next act takes her, in world units from her place (a melee lunge); zero stays home. */
  setApproach(x: number, z: number): void { this.approach = { x, z } }

  act(name: string, options: PlayOptions = {}, onEvent: ((e: SpriteEvent) => void) | null = null): boolean {
    if (!this.hasAction(name)) return false
    this.onEvent = onEvent
    const looping = name === this.player.actionName && KEY_ACTIONS[name]!.loop
    const started = this.player.play(name, options)
    if (started && !looping) this.time = 0
    if (!['swing', 'thrust', 'shoot'].includes(name)) this.approach = { x: 0, z: 0 }
    return started
  }

  releaseHold(): void { this.player.release() }

  /** Advances her act, her blinks and her motion, and draws her pose. */
  update(ms: number, _facing?: Facing, _moving?: boolean, _running?: boolean): void {
    const events = this.player.tick(ms)
    if (this.onEvent) for (const e of events) this.onEvent(e)
    this.time += ms
    const frame = this.player.frame as unknown as { pose: string } | null
    if (!frame) return
    const pose = this.set.poses[frame.pose]
    if (!pose) return
    const m = sampleMotion(this.player.actionName, this.player.frameIndex, this.player.progress, this.time, this.reduced)
    const k = 1 / TEXELS_PER_UNIT, st = spriteStretch()
    this.motion = { x: this.approach.x * m.travel + m.dx * k, z: this.approach.z * m.travel }
    this.body.position.y = this.face.position.y = this.hand.position.y = this.weapon.position.y = m.dy * k * st
    for (const mesh of [this.body, this.face, this.hand, this.weapon]) mesh.material.opacity = m.alpha
    this.draw(this.body, this.pages, this.set.pages, pose.cell, pose, { x: 0, y: 0 })
    // Her face: the moment's expression, or a blink on her default face (format.md §5's patches, D38's standard ids).
    const blink = this.blinker.tick(ms * blinkRate(this.set.archetype))
    const expression = pose.locked ? keyExpression(frame.pose, this.set.archetype) : 'default'
    const name = expression === 'default' ? blink : expression
    const patch = name && pose.faces?.cells[name]
    this.face.visible = !!patch
    if (patch && pose.faces) this.draw(this.face, this.pages, this.set.pages, patch, pose, pose.faces.at)
    this.drawWeapon(pose)
  }

  private drawWeapon(pose: KeyPose): void {
    const w = pose.weapon, art = this.kind ? this.arms?.weapons[this.kind] : undefined
    const show = w.state !== 'hidden' && !!art && !!this.arms
    this.weapon.visible = show
    this.hand.visible = show && w.state === 'shown' && pose.hold === 'before' && !!pose.hand
    if (!show || !art || !this.arms || !('grip' in w)) return
    const k = 1 / TEXELS_PER_UNIT, st = spriteStretch(), c = Math.cos(w.angle), s = Math.sin(w.angle)
    // The art's corners around its grip, turned by the pose's angle (y down, as the review draws it), at her grip.
    const at = (u: number, v: number): [number, number] => {
      const ox = u - art.grip.x, oy = v - art.grip.y
      return [(w.grip.x + ox * c - oy * s - pose.foot.x) * k, (pose.foot.y - (w.grip.y + ox * s + oy * c)) * k * st]
    }
    const corners = [at(0, art.cell.h), at(art.cell.w, art.cell.h), at(art.cell.w, 0), at(0, 0)]
    const pos = this.weapon.geometry.getAttribute('position') as Float32BufferAttribute
    pos.set(corners.flatMap(([x, y]) => [x, y, pose.hold === 'behind' ? -0.003 : 0.003]))
    pos.needsUpdate = true
    this.weapon.geometry.computeBoundingSphere()
    this.uv(this.weapon, this.weaponPages, this.arms.pages, art.cell)
    if (this.hand.visible && pose.hand) this.draw(this.hand, this.pages, this.set.pages, pose.hand.cell, pose, pose.hand.at)
  }

  private uv(mesh: Mesh<BufferGeometry, MeshBasicMaterial>, textures: Texture[], pages: { width: number; height: number }[], r: KeyRect): void {
    const page = pages[r.page]!
    const u0 = r.x / page.width, u1 = (r.x + r.w) / page.width, v1 = 1 - r.y / page.height, v0 = 1 - (r.y + r.h) / page.height
    const uv = mesh.geometry.getAttribute('uv') as Float32BufferAttribute
    uv.set([u0, v0, u1, v0, u1, v1, u0, v1])
    uv.needsUpdate = true
    const map = textures[r.page] ?? null
    if (mesh.material.map !== map) { mesh.material.map = map; mesh.material.needsUpdate = true }
  }

  /** A rectangle of her pages drawn at `at` in her body's rectangle, her foot at the group's origin. */
  private draw(mesh: Mesh<BufferGeometry, MeshBasicMaterial>, textures: Texture[], pages: { width: number; height: number }[], r: KeyRect, pose: KeyPose, at: KeyPoint): void {
    this.uv(mesh, textures, pages, r)
    const k = 1 / TEXELS_PER_UNIT, st = spriteStretch()
    const x0 = (at.x - pose.foot.x) * k, x1 = (at.x + r.w - pose.foot.x) * k
    const y1 = (pose.foot.y - at.y) * k * st, y0 = (pose.foot.y - at.y - r.h) * k * st
    const z = mesh === this.face ? 0.002 : mesh === this.hand ? 0.004 : 0
    const pos = mesh.geometry.getAttribute('position') as Float32BufferAttribute
    pos.set([x0, y0, z, x1, y0, z, x1, y1, z, x0, y1, z])
    pos.needsUpdate = true
    mesh.geometry.computeBoundingSphere()
  }

  /** Her place on the stage (her motion added), her draw order and the scene's tint. */
  stand(x: number, y: number, z: number, order: number, tint: [number, number, number]): void {
    const px = x + this.motion.x, pz = z + this.motion.z
    this.group.position.set(px, y, pz)
    const o = order + Math.round(this.motion.z * 100)
    const behind = this.set.poses[(this.player.frame as unknown as { pose: string } | null)?.pose ?? 'ready']?.hold === 'behind'
    this.body.renderOrder = o
    this.face.renderOrder = o + 0.25
    this.weapon.renderOrder = behind ? o - 0.25 : o + 0.3
    this.hand.renderOrder = o + 0.5
    for (const m of [this.body, this.face, this.hand, this.weapon]) m.material.color.setRGB(tint[0], tint[1], tint[2])
    const width = 1.5
    this.shadow.position.set(px, y + 0.01, pz)
    this.shadow.scale.set(width, width * 0.4, 1)
  }

  dispose(): void {
    for (const t of [...this.pages, ...this.weaponPages]) t.dispose()
    for (const m of [this.body, this.face, this.hand, this.weapon]) { m.geometry.dispose(); m.material.dispose() }
    this.shadow.geometry.dispose()
    ;(this.shadow.material as MeshBasicMaterial).dispose()
  }
}
