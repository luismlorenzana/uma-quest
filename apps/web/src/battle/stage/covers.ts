// What a foe hides behind. The first one on each kingdom's street has something she shouldn't: a door, a stack of plates, a cart
// wheel, a market umbrella or a boat, in four pieces, and a piece comes off with every hit that counts (docs/rpg/definition.md,
// "The first fight"). Everybody else has the lid of something.
import type { Foe, Power } from '@quest/rules/battle'
import { ConeGeometry, CylinderGeometry, DoubleSide, Group, Mesh, MeshStandardMaterial, TorusGeometry, type Object3D } from 'three'
import { box, flat, planks, whole } from './street'

export type Shield = 'door' | 'plates' | 'wheel' | 'umbrella' | 'boat' | 'lid'
const FIRST: Partial<Record<Power, Shield>> = { ember: 'plates', fang: 'wheel', umbral: 'umbrella', dominion: 'boat' }
export const shieldOf = (f: Pick<Foe, 'look' | 'power'>): Shield => (f.look === 'bruiser' ? (f.power && FIRST[f.power]) ?? 'door' : 'lid')

/** A little of its own colour, as the figures have, so nothing they hold goes black in the shade. */
const paint = (color: string, roughness = 0.6, metalness = 0) => new MeshStandardMaterial({ color, roughness, metalness, side: DoubleSide, emissive: color, emissiveIntensity: 0.16 })
const solid = (m: Mesh): Mesh => { m.castShadow = m.receiveShadow = true; return m }
/** Its pieces, the first to come off last, standing at nothing and facing her. */
const PIECES: Readonly<Record<Shield, (seed: number, big: boolean) => Object3D[]>> = {
  door: () => [0, 1, 2, 3].map((i) => {
    const p = new Group(), iron = paint('#4a4650', 0.5, 0.4)
    p.add(box(0.31, 2.05, 0.09, flat(planks(30 + i, 12, 78, i % 2 ? '#9a6638' : '#85552d')), 0, 0, 0), box(0.33, 0.12, 0.13, iron, 0, -0.62, 0), box(0.33, 0.12, 0.13, iron, 0, 0.62, 0))
    p.position.set((i - 1.5) * 0.32, 1.06, 0)
    return p
  }),
  // Somebody's best plates, five to a piece, and none of them quite straight.
  plates: () => [0, 1, 2, 3].map((i) => {
    const pile = new Group(), white = [paint('#dfe6ee', 0.25), paint('#f4efe4', 0.25)], edge = paint(['#3f6fb0', '#c23a46', '#e0a93a', '#3f8a63'][i]!, 0.3)
    for (let n = 0; n < 5; n++) {
      const wobble = Math.sin((i * 5 + n) * 2.3) * 0.045, dish = solid(new Mesh(new CylinderGeometry(0.52, 0.34, 0.07, 18), white[n % 2])), rim = solid(new Mesh(new CylinderGeometry(0.53, 0.53, 0.018, 18), edge))
      dish.position.set(wobble, n * 0.088, 0); rim.position.set(wobble, n * 0.088 + 0.036, 0)
      pile.add(dish, rim)
    }
    pile.position.y = 0.1 + i * 0.44
    return pile
  }),
  wheel: () => [0, 1, 2, 3].map((i) => {
    const part = new Group(), wood = paint('#8a5a33', 0.9), iron = paint('#57525e', 0.5, 0.4)
    part.add(solid(new Mesh(new TorusGeometry(0.86, 0.085, 6, 8, Math.PI / 2), wood)), solid(new Mesh(new TorusGeometry(0.95, 0.03, 5, 8, Math.PI / 2), iron)))
    for (const turn of [0.38, 1.18]) { const spoke = box(0.08, 0.8, 0.07, wood, Math.cos(turn) * 0.42, Math.sin(turn) * 0.42, 0); spoke.rotation.z = turn - Math.PI / 2; part.add(spoke) }
    if (!i) { const hub = solid(new Mesh(new CylinderGeometry(0.17, 0.17, 0.26, 12), wood)); hub.rotation.x = Math.PI / 2; part.add(hub) }
    part.rotation.z = (i * Math.PI) / 2; part.position.y = 1.02
    return part
  }),
  umbrella: () => [0, 1, 2, 3].map((i) => {
    const part = new Group()
    for (const half of [0, 1]) { const cloth = solid(new Mesh(new ConeGeometry(1.08, 0.5, 3, 1, true, (i * Math.PI) / 2 + (half * Math.PI) / 4, Math.PI / 4), paint((i * 2 + half) % 2 ? '#efe2c4' : '#b8323e', 0.95))); part.add(cloth) }
    if (!i) { const pole = solid(new Mesh(new CylinderGeometry(0.035, 0.035, 1.6, 8), paint('#6d4a30'))); pole.position.y = -0.6; part.add(pole) }
    // Held sideways, like a very large flower.
    part.rotation.set(Math.PI / 2, 0, -0.35); part.position.y = 1.15
    return part
  }),
  boat: () => [0, 1, 2, 3].map((i) => {
    const outer = i === 0 || i === 3, p = new Group()
    p.add(box(0.3, outer ? 1.75 : 2.3, 0.1, flat(planks(60 + i, 12, 80, i % 2 ? '#3f6f8f' : '#4f82a3')), 0, 0, 0), box(0.31, 0.09, 0.14, paint('#efe2c4'), 0, outer ? 0.8 : 1.08, 0), box(0.31, 0.07, 0.13, paint('#8a5a33'), 0, -0.3, -0.03))
    p.position.set((i - 1.5) * 0.29, outer ? 0.9 : 1.16, outer ? -0.1 : 0)
    return p
  }),
  lid: (seed, big) => {
    const r = big ? 0.56 : 0.42, lid = new Group()
    const disc = solid(new Mesh(new CylinderGeometry(r, r, 0.07, 22), big ? flat(planks(52, 32, 32, '#8f5a34')) : paint(['#c3cad6', '#d39a62', '#a9b4c4'][seed % 3]!, 0.55, 0.06)))
    const dark = paint('#3d3842', 0.5), knob = solid(new Mesh(new CylinderGeometry(0.1, 0.13, 0.12, 10), big ? paint('#d8a93a', 0.5) : dark))
    knob.position.y = 0.08
    lid.add(disc, solid(new Mesh(new CylinderGeometry(r + 0.05, r + 0.05, 0.05, 22, 1, true), dark)), knob)
    lid.rotation.set(Math.PI / 2, 0, 0); lid.position.y = 1.0
    return [lid]
  },
}
/** How far it's turned towards her. */
const TURN: Readonly<Record<Shield, number>> = { door: 0.5, plates: 0, wheel: 0.45, umbrella: 0.35, boat: 0.5, lid: 0.45 }

/** A shield in somebody's hands: its pieces, and what's left of them. */
export class Cover {
  readonly group = new Group()
  private readonly pieces = new Group()
  constructor(readonly kind: Shield, private readonly seed: number, private readonly big: boolean) { this.group.add(this.pieces); this.pieces.rotation.y = TURN[kind] }
  /** `left` of its points are still there. A lid's all there until it isn't. */
  hang(left: number): void {
    this.pieces.clear()
    if (left > 0) for (const p of PIECES[this.kind](this.seed, this.big).slice(0, this.kind === 'lid' ? 1 : left)) this.pieces.add(p instanceof Group ? whole(p) : p)
    this.group.position.y = 0
  }
  /** The next piece to go, or nothing when it only gets a dent. */
  loosens(): Object3D | undefined { return this.kind === 'lid' ? undefined : this.pieces.children.at(-1) }
  get all(): Object3D[] { return [...this.pieces.children] }
  get first(): Object3D | undefined { return this.pieces.children[0] }
}
