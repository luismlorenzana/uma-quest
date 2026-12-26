// Chunky square particles, one pool a look: splashes, splinters, embers and shine.
import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, NormalBlending, Points, PointsMaterial, type Vector3 } from 'three'

export interface Spray { colours: readonly string[]; count: number; /** Metres a second. */ speed: number; up?: number; gravity?: number; life?: number; spread?: number }

export class Sparks {
  readonly points: Points
  private readonly at: Float32Array
  private readonly tint: Float32Array
  private readonly speed: Float32Array
  private readonly left: Float32Array
  private readonly pull: Float32Array
  private next = 0

  constructor(private readonly n: number, size: number, glow: boolean) {
    this.at = new Float32Array(n * 3).fill(-999); this.tint = new Float32Array(n * 3); this.speed = new Float32Array(n * 3); this.left = new Float32Array(n); this.pull = new Float32Array(n)
    const geometry = new BufferGeometry()
    geometry.setAttribute('position', new BufferAttribute(this.at, 3)); geometry.setAttribute('color', new BufferAttribute(this.tint, 3))
    this.points = new Points(geometry, new PointsMaterial({ size, vertexColors: true, transparent: glow, depthWrite: !glow, blending: glow ? AdditiveBlending : NormalBlending, fog: false }))
    this.points.frustumCulled = false
  }

  burst(from: Vector3 | readonly [number, number, number], s: Spray): void {
    const [x, y, z] = 'isVector3' in from ? [from.x, from.y, from.z] : from
    const colour = new Color()
    for (let k = 0; k < s.count; k++) {
      const i = this.next, a = Math.random() * Math.PI * 2, r = Math.random() * (s.spread ?? 0.15), push = s.speed * (0.35 + Math.random() * 0.65)
      this.next = (this.next + 1) % this.n
      this.at.set([x + Math.cos(a) * r, y + (Math.random() - 0.5) * r, z + Math.sin(a) * r], i * 3)
      this.speed.set([Math.cos(a) * push, (s.up ?? 0) + (Math.random() - 0.3) * push, Math.sin(a) * push * 0.6], i * 3)
      colour.set(s.colours[Math.floor(Math.random() * s.colours.length)]!)
      this.tint.set([colour.r, colour.g, colour.b], i * 3)
      this.left[i] = (s.life ?? 0.7) * (0.6 + Math.random() * 0.4)
      this.pull[i] = s.gravity ?? 9
    }
  }

  step(dt: number): void {
    for (let i = 0; i < this.n; i++) {
      if (this.left[i]! <= 0) continue
      this.left[i]! -= dt
      const p = i * 3
      if (this.left[i]! <= 0) { this.at[p + 1] = -999; continue }
      this.speed[p + 1]! -= this.pull[i]! * dt
      for (let k = 0; k < 3; k++) this.at[p + k]! += this.speed[p + k]! * dt
      // It lands, and slides a little.
      if (this.at[p + 1]! < 0.03 && this.speed[p + 1]! < 0) { this.at[p + 1] = 0.03; this.speed[p + 1]! *= -0.25; this.speed[p]! *= 0.5; this.speed[p + 2]! *= 0.5 }
    }
    this.points.geometry.attributes.position!.needsUpdate = true
    this.points.geometry.attributes.color!.needsUpdate = true
  }

  dispose(): void { this.points.geometry.dispose(); (this.points.material as PointsMaterial).dispose() }
}
