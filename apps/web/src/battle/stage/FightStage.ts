// A fight on the HD-2D stage: figures, what the foes hide behind, sparks and the camera. It knows how things look and how long
// they take, and nothing about the rules: the director (../director.ts) tells it what happened.
import {
  AdditiveBlending, BoxGeometry, ConeGeometry, CylinderGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, PointLight, TorusGeometry, Vector3, type Object3D,
} from 'three'
import { isArm, type Fight, type Kind } from '@quest/rules/battle'
import { raisedOf, type Glow, type Landing, type Raised, type Stage } from '../director'
import { Cover, shieldOf } from './covers'
import { drawn as picture, foeRequest, herRequest, TALL, tallOf, type Drawn } from './fighters'
import { barrel, box, buildStreet, drawn, planks, TROUGH_AT, whole, type FightSet } from './street'
import { into, linear, out, soft, Theatre, type Actor, type Shot, type TheatreOptions } from './theatre'

interface Loose { mesh: Object3D; speed: Vector3; spin: Vector3; left: number }

export const COLOURS: Readonly<Record<Kind, readonly string[]>> = {
  sword: ['#ffffff', '#dfeaff'], axe: ['#ffffff', '#ffe3bd'], lance: ['#ffffff', '#ffeec2'], bow: ['#ffffff', '#d7ffd0'], fist: ['#ffffff', '#ffd6e8'],
  fire: ['#ffcf5a', '#ff8a3c', '#ff4f2e'], ice: ['#ffffff', '#9fe4ff', '#5fb4ff'], lightning: ['#ffffff', '#fff27a', '#9ad0ff'], light: ['#ffffff', '#fff0b8', '#ffd35e'], dark: ['#d9a8ff', '#8a4ddb', '#4b2a8c'],
}
const WATER = ['#d9f4ff', '#8fd3ee', '#5fb0d8', '#ffffff'], GOLD = ['#fff6cf', '#ffd35e', '#ffb03a'], SMOKE = ['#d8d0c4', '#a89c92', '#efe8dc']
const GLOWS: Readonly<Record<Glow, readonly string[]>> = {
  heal: ['#c9ffb8', '#7fe08c', '#fff6c4'], might: ['#ffb35a', '#ff6f4a', '#ffe08a'], guard: ['#bfe0ff', '#ffffff', '#8fb8ff'], haste: ['#d8fff4', '#7fe8d0', '#ffffff'], less: ['#8f86a8', '#5d5678', '#b7a8d8'],
  focus: ['#ffe9a8', '#ffcf5c', '#ff9d4a'], charm: ['#ff9db0', '#ff6f8f', '#ffe0e8'], trouble: ['#c9a0ff', '#8f6fd8', '#ffd0f0'], crown: GOLD,
}
/** Where everybody stands, by how many there are. */
const HERS: Readonly<Record<number, readonly (readonly [number, number])[]>> = {
  1: [[3.15, 0.35]], 2: [[2.7, 0.75], [4.3, -0.75]], 3: [[2.4, 0.8], [3.7, -0.4], [5, 0.7]], 4: [[2.2, 0.75], [3.3, -0.5], [4.4, 0.75], [5.5, -0.5]], 5: [[1.9, 0.7], [2.9, -0.65], [3.95, 0.7], [4.95, -0.65], [6.0, 0.6]],
}
/** Up to four in a line. More stand in two rows, each behind a gap. */
const THEIRS: Readonly<Record<number, readonly (readonly [number, number])[]>> = {
  1: [[-2.95, 0]], 2: [[-2.0, 0.45], [-4.4, -0.55]], 3: [[-1.7, 0.4], [-3.6, -0.6], [-5.3, 0.4]], 4: [[-1.15, 0.6], [-3.0, -0.75], [-4.85, 0.6], [-6.7, -0.7]],
}
const rows = (n: number): readonly (readonly [number, number])[] => THEIRS[n] ?? Array.from({ length: n }, (_, i) => [-0.95 - i * (6.6 / (n - 1)), i % 2 ? -1.5 : 0.85] as const)
/** How far up she holds the eel: over her head, and over what's written there. */
const EEL_HIGH = 2.62
const ALONE: Shot = { target: [0.1, 1.9, -0.6], elevation: 9.5, azimuth: 0, distance: 20 }
/** More people: a little higher and lower in the frame, so the cards sit under everybody's feet. */
const CROWD: Shot = { target: [0.1, 1.45, -0.6], elevation: 11.5, azimuth: 0, distance: 20.5 }
const isMelee = (kind: Kind): boolean => isArm(kind) && kind !== 'bow'
const LONG_WAY = 6.3

/** Everybody's pictures, drawn before the curtain goes up. One at a time, so the page never stops answering. */
export interface Cast { of: ReadonlyMap<string, Drawn>; crowd: readonly Drawn[] }
export async function castOf(fight: Fight, colour: (id: string) => string | undefined): Promise<Cast> {
  const of = new Map<string, Drawn>(), breath = () => new Promise<void>((r) => { setTimeout(r) })
  for (const h of [...fight.heroines, ...fight.bench]) { of.set(h.id, await picture('cast', herRequest(h, colour(h.id)))); await breath() }
  for (const f of fight.foes) {
    const her = f.guise && fight.heroines.find((h) => h.id === f.guise!.who)
    of.set(f.id, her ? await picture('cast', { ...herRequest({ id: her.id, arm: f.guise!.arm }, colour(her.id)), faces: 'right' }) : await picture('foe', foeRequest(f)))
    await breath()
  }
  // Whoever hasn't gone indoors yet.
  const crowd: Drawn[] = []
  if (fight.heroines.length === 1) for (const [who, main] of [['baker', 'b08a5a'], ['reeve', '6f7f9a'], ['tailor', '8a6a86'], ['goose-girl', '7d9a6a']] as const) crowd.push(await picture('cast', { game: 'quest', subject: `neighbour-${who}`, look: 'spring', theme: { main }, actions: ['idle', 'victory'], faces: 'left' }))
  return { of, crowd }
}

export interface FightStageOptions extends TheatreOptions { fight: Fight; cast: Cast; colour: (id: string) => string | undefined; place?: () => FightSet }

export class FightStage extends Theatre implements Stage {
  private readonly wide: Shot
  private readonly fight: Fight
  private readonly covers = new Map<string, Cover>()
  /** What somebody's holding up. */
  private readonly held = new Map<string, { what: Raised; thing: Object3D | null }>()
  private trough: Group | null = null
  private readonly crown: Group
  private readonly crownLight = new PointLight('#ffd36a', 0, 9, 1.7)
  private readonly crownAt: Vector3
  private readonly loose: Loose[] = []
  /** Whoever's dripping, and whoever's out of sight. */
  private readonly wet = new Set<string>()
  private readonly hidden = new Set<string>()
  private readonly alone: boolean

  constructor(private readonly o: FightStageOptions) {
    const { fight, cast } = o, alone = fight.heroines.length === 1, wide = alone ? ALONE : CROWD
    super(o, (o.place ?? buildStreet)(), wide)
    this.wide = wide; this.fight = fight; this.alone = alone
    const hers = HERS[fight.heroines.length]!, theirs = rows(fight.foes.length)
    fight.heroines.forEach((h, i) => { const [x, z] = hers[i]!, a = this.add(h.id, cast.of.get(h.id)!, new Vector3(x, 0, z), TALL.her); if (h.hp <= 0) { a.still = true; this.show(a, 'kneel') } })
    fight.foes.forEach((f, i) => {
      const [x, z] = theirs[i]!, a = this.add(f.id, cast.of.get(f.id)!, new Vector3(x, 0, z), tallOf(f)), kind = shieldOf(f), cover = new Cover(kind, i, !!f.boss || f.look === 'sergeant' || f.look === 'brewer')
      this.covers.set(f.id, cover); this.root.add(cover.group)
      cover.group.position.copy(this.coverAt(f.id))
      if (f.hp > 0 && !f.broken && !f.guise) cover.hang(f.shield)
      if (f.look === 'bruiser' && kind === 'door') this.trough = this.makeTrough()
      if (f.broken) { a.still = true; this.show(a, 'broken') }
      if (f.hp <= 0) { a.still = true; this.show(a, 'down'); a.figure.fade(f.fake || f.look === 'dimmed' ? 0 : 1) }
      if (f.hidden) this.hides(f.id, true)
    })
    // With five of yours there's no room on the kerb, so everybody else has gone in.
    if (alone) [[-1.0, -3.4], [0.4, -3.65], [1.6, -3.5], [4.4, -3.2]].forEach(([x, z], i) => { if (cast.crowd[i]) this.add(`neighbour-${i}`, cast.crowd[i]!, new Vector3(x, 0.16, z), 1.66) })
    if (this.trough) this.root.add(this.trough)
    this.crownAt = alone ? new Vector3(5.3, 2.15, 2.4) : new Vector3(7.4, 1.9, 1.9)
    this.crown = this.makeCrown()
    this.root.add(this.crown)
    if (fight.crown) { this.crown.visible = true; this.crown.position.copy(this.crownAt); this.shines(fight.light) }
    this.drips([...fight.heroines, ...fight.foes].filter((u) => u.soaked && u.hp > 0).map((u) => u.id))
    for (const h of fight.heroines) if (h.away) void this.takes(h.away.by, h.id)
    for (const f of fight.foes) if (f.raised && f.hp > 0) void this.raises(f.id, raisedOf(f), f.aim ?? undefined)
  }

  private actor(id: string): Actor { return this.actors.get(id)! }
  /** Ten side by side: her partner steps into her place, and she goes back to the second row, out of the picture. */
  async swaps(id: string, partner: string): Promise<void> {
    const was = this.actors.get(id), drawn = this.o.cast.of.get(partner)
    if (!was || !drawn) return
    const home = was.home.clone()
    this.remove(id)
    this.add(partner, drawn, home, TALL.her)
    await this.wait(200)
  }
  /** In front of her, on the side she's looking. The first one's door is wider, and stands further out. */
  private coverAt(foe: string): Vector3 { const { home } = this.actor(foe), far = this.covers.get(foe)?.kind === 'lid' ? 0.62 : 1.2; return new Vector3(home.x + far, 0, home.z + 0.3 + (far > 1 ? 0.25 : 0)) }

  // --- the Crown ------------------------------------------------------------------------------------------------------

  /** It rings. Nobody's drawn holding it: it's the Crown they look at. */
  async crownArrives(): Promise<void> {
    const at = this.crownAt
    this.crown.visible = true
    this.crown.position.set(at.x + 3.3, at.y + 0.45, at.z)
    void this.camera({ target: [1.4, 1.8, -0.4], elevation: 10, azimuth: 0, distance: 16.5 }, 500)
    await this.tween(650, (k) => { this.crown.position.set(at.x + 3.3 * (1 - k), at.y + 0.45 * (1 - k), at.z); this.crownLight.intensity = 5 * k }, out)
    this.glow.burst([at.x, at.y, at.z], { colours: GOLD, count: 60, speed: 3.2, gravity: 0.8, life: 1.1 })
    this.crowd('win')
    await this.wait(420)
    await this.camera(this.wide, 420)
    this.shines(1)
    this.crowd('ready')
  }
  /** How much is in it. */
  shines(light: number): void { this.crownLight.intensity = 0.9 + light * 0.9; if (light) this.glow.burst(this.crown.position, { colours: GOLD, count: 6 * light, speed: 0.9, gravity: 0.2, life: 0.7 }) }
  /** All its light, across to her. */
  async crownGives(to: string): Promise<void> {
    const a = this.actor(to), from = this.crown.position.clone(), at = new Vector3(a.home.x, 1.2, a.home.z + 0.3), p = new Vector3()
    await this.tween(420, (k) => { p.lerpVectors(from, at, k); p.y += Math.sin(k * Math.PI) * 1.1; this.glow.burst(p, { colours: GOLD, count: 5, speed: 0.4, gravity: -0.3, life: 0.45 }) }, soft)
    this.glow.burst(at, { colours: GOLD, count: 46, speed: 2.4, up: 1.6, gravity: -0.6, life: 0.9 }); this.light(at, '#ffd36a', 26)
    this.crownLight.intensity = 0.7
    await this.wait(180)
  }
  async crownTaken(by: string): Promise<void> {
    const from = this.crown.position.clone(), a = this.actor(by)
    this.glow.burst(from, { colours: GOLD, count: 40, speed: 3.4, gravity: 3, life: 0.7 }); this.shake(0.16)
    await this.tween(260, (k) => { this.crown.rotation.z = Math.sin(k * Math.PI * 3) * 0.5 * (1 - k) }, linear)
    this.glow.burst([a.figure.root.position.x, 1.4, a.figure.root.position.z + 0.3], { colours: GLOWS.might, count: 34, speed: 1.2, up: 2.4, gravity: -1, life: 0.8 })
    this.crownLight.intensity = 0.4
  }

  // --- hers ------------------------------------------------------------------------------------------------------------

  /** She gets into place for her hits. Three Focus is a moment of its own: the lens drops, and the ground lights up. */
  async approach(id: string, kind: Kind, focus: number, foe: string): Promise<void> {
    const a = this.actor(id), close = isMelee(kind), big = focus >= 3
    if (focus) {
      this.glow.burst([a.home.x, 0.4, a.home.z], { colours: GLOWS.focus, count: 16 * focus, speed: 1.1, up: 2.6, gravity: -1, life: 0.8, spread: 0.6 })
      void this.camera(big ? { target: [this.actor(foe).home.x * 0.4 + 0.6, 1.55, -0.3], elevation: 3.5, azimuth: -4, distance: 13.5 } : { target: [0.5, 1.7, -0.5], elevation: 10 - focus, azimuth: 0, distance: 18.5 - focus * 1.1 }, big ? 340 : 260)
    }
    this.show(a, close || kind === 'bow' ? 'windup' : 'cast')
    if (big) { this.light(new Vector3(a.home.x, 0.4, a.home.z), '#ffb35a', 40); this.crowd('win'); await this.wait(380) }
    if (close) { const b = this.actor(foe), far = this.covers.get(foe)!.kind === 'lid' ? 1.75 : 2.7; await this.move(a, new Vector3(b.home.x + far, 0, b.home.z + 0.35), big ? 130 : 200, out) }
    else {
      if (!isArm(kind)) this.glow.burst([a.home.x - 0.5, 1.35, a.home.z], { colours: COLOURS[kind], count: 18, speed: 0.8, gravity: -0.6, life: 0.5 })
      await this.wait(230)
    }
  }
  /** One hit landing. `pace` is under 1 when there are a lot of them. */
  async hit(id: string, foe: string, h: Landing): Promise<void> {
    const a = this.actor(id), b = this.actor(foe), cover = this.covers.get(foe)!, bare = h.broken || !cover.all.length, at = this.coverAt(foe), pace = h.pace ?? 1
    const on = bare ? new Vector3(b.home.x + 0.35, h.broken ? 0.9 : 1.3, b.home.z + 0.6) : new Vector3(at.x + 0.15, 1.2, at.z + 0.1)
    if (isMelee(h.kind)) { this.show(a, 'strike'); void this.slash(on, COLOURS[h.kind][1]!) } else await this.fly(a, on, h.kind, pace)
    const colours = COLOURS[h.kind]
    if (h.weak || h.broken) {
      this.glow.burst(on, { colours, count: Math.round((h.broken ? 46 : 30) * pace), speed: h.broken ? 5 : 3.8, up: 1.2, gravity: 5, life: 0.55 })
      this.light(on, colours[1]!, h.broken ? 34 : 20)
    }
    if (h.chipped) this.chips(foe)
    else if (!h.broken) this.solid.burst(on, { colours: ['#d8b07a', '#8a5c37', '#ffffff'], count: 7, speed: 2.2, up: 1, life: 0.4 })
    if ((h.broken || h.chipped) && !b.still) this.show(b, this.lifting(foe) ? 'lift' : 'hurt')
    void this.shove(b, h.broken ? 0.22 : h.weak ? 0.12 : 0.03)
    this.shake((h.broken ? 0.16 : h.weak ? 0.08 : 0.03) * (h.crit ? 2 : 1))
    this.freeze((h.broken ? 110 : h.weak ? 70 : 30) * pace)
    await this.wait((isMelee(h.kind) ? 170 : 130) * pace)
    if (isMelee(h.kind)) this.show(a, 'windup')
  }
  /** Back where she stands, whichever side she's on. */
  async home(id: string): Promise<void> {
    const a = this.actor(id), hers = this.fight.heroines.some((h) => h.id === id)
    if (hers) for (const f of this.fight.foes) this.rest(f.id)
    else { const { group } = this.covers.get(id)!, to = this.coverAt(id), from = group.position.clone(); void this.tween(280, (k) => { group.position.lerpVectors(from, to, k) }, soft) }
    if (a.figure.root.position.distanceTo(a.home) > 0.05) await this.move(a, a.home, hers ? 230 : 280, soft)
    if (hers) { if (!a.still) this.show(a, 'ready') } else this.rest(id)
    void this.camera(this.wide, 380)
  }
  async braces(id: string): Promise<void> {
    const a = this.actor(id)
    this.show(a, 'guard')
    this.glow.burst([a.home.x - 0.4, 1.1, a.home.z + 0.2], { colours: GLOWS.guard, count: 18, speed: 1.4, gravity: 0, life: 0.5 })
    await this.wait(260)
  }
  /** Her turn begins, so she isn't bracing any more. */
  relax(id: string): void { const a = this.actors.get(id); if (a && !a.still) this.show(a, 'ready') }
  async glows(whom: readonly string[], what: Glow, by?: string): Promise<void> {
    const from = by === undefined ? undefined : this.actors.get(by), hers = this.fight.heroines.some((h) => h.id === by), falls = what === 'less' || what === 'trouble'
    if (from && hers && !from.still) this.show(from, what === 'might' || what === 'focus' ? 'win' : 'cast')
    for (const id of whom) { const p = this.actor(id).figure.root.position; this.glow.burst([p.x, falls ? 2 : 0.4, p.z + 0.2], { colours: GLOWS[what], count: 24, speed: 0.8, up: falls ? -1.4 : 2.6, gravity: falls ? 0 : -0.9, life: 0.85, spread: 0.45 }) }
    await this.wait(whom.length > 1 || hers ? 440 : 260)
    if (from && hers && !from.still) this.show(from, 'ready')
  }
  /** Close on her face, in her own light. */
  async flourish(id: string): Promise<void> {
    const a = this.actor(id)
    void this.camera({ target: [a.home.x - 0.4, 1.35, a.home.z], elevation: 5, azimuth: 9, distance: 8.4 }, 260)
    this.show(a, 'win'); this.crowd('win')
    this.light(new Vector3(a.home.x, 1.4, a.home.z), '#ffe9a8', 34)
    for (let i = 0; i < 3; i++) { this.glow.burst([a.home.x, 0.3 + i * 0.5, a.home.z + 0.2], { colours: ['#ffffff', '#ffe08a', '#ff9db0', '#a8e0ff'], count: 26, speed: 1.6, up: 2.6, gravity: -0.6, life: 1, spread: 0.5 }); await this.wait(150) }
    await this.wait(420)
    await this.camera(this.wide, 340)
    if (!a.still) this.show(a, 'ready')
    this.crowd('ready')
  }
  /** Behind her, over your shoulder, then the sky. */
  async strike(id: string, foe: string): Promise<void> {
    const a = this.actor(id), b = this.actor(foe), from = this.crown.position.clone()
    void this.camera({ target: [a.home.x - 2, 1.7, a.home.z], elevation: 4, azimuth: 34, distance: 9 }, 620)
    this.show(a, 'windup')
    await this.tween(620, (k) => { this.crown.position.lerpVectors(from, new Vector3(a.home.x, 2.75, a.home.z), k); this.crownLight.intensity = 4 + 16 * k }, soft)
    this.glow.burst([a.home.x, 2.75, a.home.z], { colours: GOLD, count: 90, speed: 3.6, gravity: 0.4, life: 1.2 }); this.crowd('win')
    await this.wait(420)
    void this.camera({ target: [b.home.x + 0.6, 2.6, -0.4], elevation: -2, azimuth: -10, distance: 12 }, 320)
    await this.move(a, new Vector3(b.home.x + 1.4, 1.9, b.home.z + 0.35), 260, out)
    this.show(a, 'strike'); this.grey(true); this.freeze(240); await this.wait(240); this.grey(false)
    for (let i = 0; i < 4; i++) this.glow.burst([b.home.x + 0.2, 0.6 + i * 0.7, b.home.z + 0.4], { colours: ['#ffffff', ...GOLD], count: 50, speed: 5.4, up: 1.6, gravity: 3, life: 0.9 })
    this.light(new Vector3(b.home.x, 1.6, b.home.z), '#fff0b8', 70); this.shake(0.45)
    await this.move(a, new Vector3(b.home.x + 1.75, 0, b.home.z + 0.35), 200, into)
    void this.tween(700, (k) => { this.crown.position.lerpVectors(new Vector3(a.home.x, 2.75, a.home.z), from, k); this.crownLight.intensity = 20 - 17 * k }, soft)
  }
  /** All five at once. */
  async crownsAll(ids: readonly string[]): Promise<void> {
    void this.camera({ target: [3.4, 1.4, 0], elevation: 4, azimuth: 12, distance: 14 }, 380)
    for (const id of ids) { const a = this.actor(id); if (a.still) continue; this.show(a, 'win'); this.glow.burst([a.home.x, 0.4, a.home.z], { colours: GOLD, count: 26, speed: 1.4, up: 3, gravity: -1, life: 0.9 }); await this.wait(110) }
    this.crowd('win'); this.light(new Vector3(3, 1.6, 0), '#ffd36a', 50); await this.wait(260)
    for (const id of ids) { const a = this.actor(id); if (!a.still) this.show(a, 'windup') }
    await this.camera(this.wide, 240)
  }

  // --- Breaks --------------------------------------------------------------------------------------------------------------

  /** Everything stops, the colour goes, and it all comes down at once. */
  async breaks(foes: readonly string[]): Promise<void> {
    const one = foes.length === 1 ? foes[0]! : null, b = one === null ? null : this.actor(one), first = !!one && this.covers.get(one)!.kind !== 'lid'
    if (b) void this.camera({ target: [b.home.x + 0.35, 1.5, -0.2], elevation: 8, azimuth: -7, distance: first ? 12.5 : 14.5 }, 140)
    this.grey(true)
    const held = first ? 330 : one ? 210 : 260
    this.freeze(held)
    for (const foe of foes) this.shatter(foe)
    await this.wait(held)
    this.grey(false); this.shake(one ? 0.3 : 0.4)
    const caught = foes.map((foe) => { const a = this.actor(foe); this.hides(foe, false); this.show(a, 'broken'); a.still = true; return this.lets(foe) })
    await Promise.all(caught)
    await this.wait(first ? 420 : one ? 180 : 420)
    void this.camera(this.wide, 420)
    await this.wait(first ? 160 : 60)
    this.crowd('ready')
  }
  /** Whatever she was holding up comes down on her. */
  private async lets(foe: string): Promise<void> {
    const kept = this.held.get(foe), { home } = this.actor(foe)
    if (!kept) return
    this.held.delete(foe)
    const { what, thing } = kept
    if (what === 'trough' && thing) {
      this.crowd('win')
      await this.tween(190, (k) => { thing.position.set(home.x + 0.1, 2.75 - 1.5 * k, 0.1); thing.rotation.z = 2.9 * k }, into)
      this.splash(new Vector3(home.x, 1.1, 0.3))
      await this.tween(260, (k) => { thing.position.set(home.x - 0.1 - 1.5 * k, 1.25 + 0.5 * Math.sin(Math.PI * k) - 0.95 * k, -0.5); thing.rotation.z = 2.9 + 0.24 * k }, linear)
    } else if (what === 'barrel' && thing) {
      await this.tween(200, (k) => { thing.position.y = 2.5 - 1.2 * k; thing.rotation.z = 1.4 * k }, into)
      this.splinters(new Vector3(home.x, 1.1, home.z + 0.3), 70); this.shake(0.24); thing.removeFromParent()
    } else if (what === 'eel') { this.eel!.visible = false; this.glow.burst([home.x, 2.5, home.z], { colours: ['#ffffff', '#8ff4ff'], count: 40, speed: 3, up: 1.5, gravity: 4, life: 0.7 }) }
    else if (what === 'hammer' && thing) { await this.tween(240, (k) => { thing.position.y = 2.9 - 2.5 * k; thing.rotation.z = 0.5 + 1.1 * k }, into); this.shake(0.3); this.dust(home, 40); thing.removeFromParent() }
    else if (what === 'breath') { this.puff(new Vector3(home.x + 0.4, 1.8, home.z + 0.3), 50); this.actor(foe).figure.tint('#ff7a3c', 0) }
    else if (what === 'runup') await this.move(this.actor(foe), home, 260, into).then(() => { this.dust(home, 46) })
    else if (what === 'note') { this.glow.burst([home.x + 0.5, 1.9, home.z + 0.3], { colours: ['#9fe8e0', '#f2a38c', '#ffffff'], count: 60, speed: 3.4, gravity: 2, life: 0.8 }) }
  }
  /** She's up again, with something new to hide behind. */
  async back(foe: string, shield: number): Promise<void> {
    const a = this.actor(foe), cover = this.covers.get(foe)!
    a.still = false
    this.show(a, 'ready')
    if (this.trough) { this.trough.rotation.z = 0; this.trough.position.set(...TROUGH_AT) }
    cover.hang(shield); cover.group.position.copy(this.coverAt(foe))
    await this.tween(220, (k) => { cover.group.position.y = 1.4 * (1 - k) }, out)
    this.shake(0.06)
  }
  /** One of the Dimmed, beaten: she comes apart, fading where she stood, in a drift of grey motes. Nobody else ever does. */
  async comesApart(foe: string): Promise<void> {
    const b = this.actor(foe)
    this.shatter(foe)
    this.wet.delete(foe); this.hides(foe, false); await this.lets(foe)
    b.still = true
    this.glow.burst([b.home.x, 1.3, b.home.z + 0.3], { colours: ['#d8d3ea', '#8a84a6'], count: 30, speed: 1.2, up: 2, gravity: -0.5, life: 1 })
    await this.tween(520, (k) => { b.figure.fade(1 - k) }, out)
  }
  /** A foe's had enough: she sits down where she is. */
  async beaten(foe: string): Promise<void> {
    const b = this.actor(foe)
    this.shatter(foe)
    this.wet.delete(foe); this.hides(foe, false); await this.lets(foe)
    b.still = true
    this.show(b, 'down')
    this.glow.burst([b.home.x, 1.2, b.home.z + 0.3], { colours: ['#fff2c4', '#ffd35e'], count: 24, speed: 2.4, up: 1.4, gravity: 4, life: 0.7 })
    await this.wait(220)
  }

  // --- theirs --------------------------------------------------------------------------------------------------------------

  /** Over she comes, with her shield in front of her. The Crown's a long way in, behind everybody. */
  async goes(foe: string, to: string): Promise<void> {
    const b = this.actor(foe), a = to === 'crown' ? null : this.actor(to), { group, kind } = this.covers.get(foe)!, wide = kind !== 'lid'
    const near = a ? new Vector3(a.home.x - (wide ? 1.6 : 1.15), 0, a.home.z - (wide ? 0.2 : 0.12)) : new Vector3(this.crownAt.x - 1.3, 0, 1.2), from = group.position.clone(), way = near.clone().sub(b.home)
    this.show(b, 'windup')
    void this.tween(a ? 230 : 380, (k) => { group.position.set(from.x + way.x * k, 0, from.z + way.z * k) }, into)
    await this.move(b, near, a ? 230 : 380, into)
    this.show(b, 'strike')
    await this.wait(60)
  }
  /** Her hook: she leans in, and says something. */
  async beckons(foe: string, at?: string): Promise<void> {
    const b = this.actor(foe)
    this.show(b, 'cast')
    if (at !== undefined) { const p = this.actor(at).home; this.glow.burst([p.x, 1.9, p.z + 0.2], { colours: GLOWS.charm, count: 16, speed: 0.9, gravity: -0.4, life: 0.8 }) }
    await this.wait(520)
    this.rest(foe)
  }
  async raises(foe: string, what: Raised, at?: string): Promise<void> {
    const b = this.actor(foe), { home } = b
    if (what === 'claim') { this.held.set(foe, { what, thing: null }); return this.beckons(foe, at) }
    if (what === 'trough') {
      const thing = this.trough!, from = thing.position.clone()
      void this.camera({ target: [-1.7, 2.2, -0.5], elevation: 7, azimuth: -5, distance: 16 }, 360)
      this.show(b, 'cast'); await this.wait(160); this.show(b, 'lift')
      this.held.set(foe, { what, thing })
      await this.tween(430, (k) => { thing.position.set(from.x + (home.x - from.x) * k, from.y + (2.78 - from.y) * k + Math.sin(k * Math.PI) * 1.1, from.z + (0.05 - from.z) * k); thing.rotation.z = Math.sin(k * Math.PI) * 0.3 }, soft)
      this.solid.burst([home.x, 3.1, 0.2], { colours: WATER, count: 40, speed: 1.8, up: 1.6, life: 0.9, spread: 0.8 })
      this.shake(0.1)
      await this.wait(420)
      void this.camera(this.wide, 420)
      return
    }
    if (what === 'barrel' || what === 'hammer') {
      const thing = what === 'barrel' ? barrel(home.x - 1.2, home.z - 0.6) : this.makeHammer()
      this.root.add(thing); this.held.set(foe, { what, thing })
      this.show(b, 'lift')
      await this.tween(360, (k) => { thing.position.set(home.x - 1.2 * (1 - k), 0.48 + (what === 'barrel' ? 2.05 : 2.5) * k + Math.sin(k * Math.PI) * 0.7, home.z); thing.rotation.z = what === 'barrel' ? Math.sin(k * Math.PI) * 0.6 : 0.5 * k }, soft)
      this.shake(0.08)
      if (at !== undefined) { const a = this.actor(at); this.glow.burst([a.home.x, a.height + 0.35, a.home.z], { colours: ['#ff8a6a', '#ffd0b0'], count: 14, speed: 1.2, gravity: 0, life: 0.6 }) }
      await this.wait(260)
      return
    }
    if (what === 'eel') {
      const eel = this.eel ??= this.makeEel()
      this.held.set(foe, { what, thing: eel })
      eel.visible = true; this.show(b, 'lift')
      await this.tween(420, (k) => { eel.position.set(home.x, 0.9 + EEL_HIGH * k, home.z + 0.5); eel.rotation.z = Math.sin(k * 14) * 0.3 }, out)
      this.shake(0.12); this.light(new Vector3(home.x, 2.6, home.z), '#8ff4ff', 20)
      this.glow.burst([home.x, 2.7, home.z + 0.3], { colours: ['#ffffff', '#8ff4ff', '#fff27a'], count: 50, speed: 3, up: 1.4, gravity: 3, life: 0.7 })
      await this.wait(300)
      return
    }
    this.held.set(foe, { what, thing: null })
    void this.camera({ target: [-1.7, 2, -0.5], elevation: 7, azimuth: -5, distance: 16 }, 360)
    this.show(b, 'lift')
    if (what === 'breath') { for (let i = 0; i < 4; i++) { this.breathes(foe); await this.wait(150) } b.figure.tint('#ff7a3c', 0.25) }
    else if (what === 'runup') { this.show(b, 'ready'); await this.move(b, new Vector3(-LONG_WAY, 0, home.z), 520, soft); this.dust(b.figure.root.position, 24); await this.wait(240) }
    else if (what === 'vanish') { this.puff(new Vector3(home.x, 1, home.z + 0.2), 46); await this.tween(320, (k) => { b.figure.fade(1 - 0.86 * k) }, soft); await this.wait(260) }
    else if (what === 'note') for (let i = 0; i < 3; i++) { this.ringsOut(new Vector3(home.x + 0.45, 1.85, home.z + 0.2), 1.2); await this.wait(190) }
    void this.camera(this.wide, 420)
  }
  async holds(foe: string): Promise<void> {
    const kept = this.held.get(foe), b = this.actor(foe), { home } = b
    if (!kept) return
    const { what, thing } = kept
    if (what === 'breath') { b.figure.tint('#ff7a3c', 0.5); for (let i = 0; i < 4; i++) { this.breathes(foe); await this.wait(130) } return }
    if (what === 'runup') { for (let i = 0; i < 3; i++) { this.dust(b.figure.root.position, 16); await this.wait(170) } return }
    if (what === 'note') { for (let i = 0; i < 3; i++) { this.ringsOut(new Vector3(home.x + 0.45, 1.85, home.z + 0.2), 2.2); await this.wait(170) } return }
    if (what === 'vanish') { this.puff(new Vector3(home.x + 1.4, 1, home.z), 14); await this.wait(420); return }
    const from = thing?.position.y ?? 0
    await this.tween(520, (k) => { const hop = Math.abs(Math.sin(k * Math.PI * 2)); if (thing) thing.position.y = from + hop * 0.16; b.figure.root.position.y = hop * 0.07 }, linear)
    if (what === 'trough') this.solid.burst([home.x, 3.05, 0.2], { colours: WATER, count: 18, speed: 1.2, up: 1, life: 0.8, spread: 0.8 })
  }
  /** What she's been holding up lands on whoever it's for. It's over once it's hit. */
  async lands(foe: string, what: Raised, at: readonly string[]): Promise<void> {
    const b = this.actor(foe), a = at.length ? this.actor(at[0]!) : null, thing = this.held.get(foe)?.thing ?? null, { home } = b
    this.held.delete(foe)
    this.show(b, 'strike')
    if (what === 'trough' && thing && a) {
      const from = thing.position.clone()
      void this.camera({ target: [1.2, 1.7, -0.3], elevation: 8, azimuth: 5, distance: 14.5 }, 300)
      await this.tween(330, (k) => { thing.position.set(from.x + (a.home.x - from.x) * k, from.y + Math.sin(k * Math.PI) * 0.9 - 1.7 * k, 0.2); thing.rotation.z = -2.6 * k }, into)
      this.splash(new Vector3(a.home.x, 1.1, 0.5)); this.shake(0.38); this.freeze(130)
      // It rolls off her, and somebody always puts it back.
      void this.tween(330, (k) => { thing.position.set(a.home.x + 0.4 + 1.3 * k, 1.05 + 0.5 * Math.sin(Math.PI * k) - 0.75 * k, -0.4); thing.rotation.z = -2.6 - 0.54 * k }, linear).then(() => this.wait(500)).then(() => { thing.rotation.z = 0; thing.position.set(...TROUGH_AT); void this.camera(this.wide, 420) })
    } else if (what === 'barrel' && a) {
      if (thing) { const from = thing.position.clone(); await this.tween(330, (k) => { thing.position.set(from.x + (a.home.x - from.x) * k, from.y + Math.sin(k * Math.PI) * 1.2 - (from.y - 1.1) * k, from.z + (a.home.z + 0.2 - from.z) * k); thing.rotation.z = -9 * k }, linear); thing.removeFromParent() }
      this.splinters(new Vector3(a.home.x, 1.1, a.home.z + 0.3), 90); this.shake(0.36); this.freeze(110)
    } else if (what === 'hammer') {
      void this.camera({ target: [1, 1.4, -0.3], elevation: 6, azimuth: 0, distance: 17 }, 260)
      if (thing) { const from = thing.position.clone(); await this.tween(300, (k) => { thing.position.set(from.x + 3.2 * k, from.y + Math.sin(k * Math.PI) * 0.7 - (from.y - 0.4) * k, from.z + 0.4); thing.rotation.z = 0.5 - 2 * k }, into); void this.wait(500).then(() => { thing.removeFromParent() }) }
      this.shake(0.55); this.freeze(140); for (const x of [-0.5, 1.4, 3.2, 5]) this.dust(new Vector3(x, 0, 0.6), 30)
      void this.wait(500).then(() => this.camera(this.wide, 420))
    } else if (what === 'eel') {
      if (thing) { const from = thing.position.clone(); await this.tween(230, (k) => { thing.position.set(from.x + 2.4 * k, from.y + Math.sin(k * Math.PI) * 0.8 - 2.3 * k, 0.6); thing.rotation.z = -7 * k }, into); thing.visible = false }
      this.freeze(150); this.shake(0.5)
      for (const id of at) { const p = this.actor(id).home; this.glow.burst([p.x, 0.2, p.z + 0.4], { colours: ['#ffffff', '#8ff4ff', '#fff27a'], count: 34, speed: 3, up: 3.6, gravity: 5, life: 0.7, spread: 0.8 }) }
      this.light(new Vector3(home.x + 2.4, 0.8, 0.8), '#8ff4ff', 34)
    } else if (what === 'breath' && a) {
      b.figure.tint('#ff7a3c', 0)
      for (let i = 0; i < 9; i++) { const k = (i + 1) / 9; this.glow.burst([home.x + 0.6 + (a.home.x - home.x - 0.6) * k, 1.7 - 0.5 * k, a.home.z + 0.2], { colours: COLOURS.fire, count: 26, speed: 1 + k * 1.6, up: 0.8, gravity: -0.4, life: 0.7, spread: 0.2 + k * 0.6 }); await this.wait(34) }
      this.light(new Vector3(a.home.x, 1.2, a.home.z), '#ff8a3c', 40); this.shake(0.3)
    } else if (what === 'runup' && a) {
      await this.move(b, new Vector3(a.home.x - 1.1, 0, a.home.z), 330, into)
      this.dust(a.home, 60); this.shake(0.42); this.freeze(130)
    } else if (what === 'vanish' && a) {
      b.figure.root.position.set(a.home.x + 1.2, 0, a.home.z - 0.2)
      this.puff(new Vector3(a.home.x + 1.2, 1, a.home.z), 36); b.figure.fade(1); this.shake(0.26); this.freeze(110)
    } else if (what === 'note' && a) {
      for (let i = 0; i < 4; i++) { this.ringsOut(new Vector3(home.x + 0.5 + i * 1.4, 1.7, 0.4), 3.4); await this.wait(70) }
      this.shake(0.4); this.freeze(100)
    }
  }
  /** A blow that lands on her. `far` is how hard. */
  hurts(id: string, far: number): void {
    const a = this.actor(id)
    if (a.still) return
    this.show(a, 'hurt')
    this.shake(0.12 + far * 0.3)
    this.solid.burst([a.home.x - 0.2, 1.1, a.home.z + 0.3], { colours: ['#ffffff', '#ffd9c0'], count: 10, speed: 2.4, up: 1, life: 0.35 })
    void this.shove(a, far).then(() => this.wait(120)).then(() => { if (!a.still) this.show(a, 'ready') })
  }
  async kneels(id: string): Promise<void> {
    const a = this.actor(id)
    a.still = true
    if (this.alone) void this.camera({ target: [2.2, 1.3, 0], elevation: 9, azimuth: 6, distance: 12.5 }, 500)
    await this.wait(200)
    this.show(a, 'kneel')
    await this.wait(this.alone ? 700 : 300)
  }
  async stands(id: string): Promise<void> {
    const a = this.actor(id)
    a.still = false
    this.show(a, 'rise')
    this.glow.burst([a.home.x, 0.4, a.home.z], { colours: GLOWS.heal, count: 34, speed: 0.9, up: 2.6, gravity: -0.8, life: 0.9 })
    await this.wait(420)
    this.show(a, 'ready')
  }
  /** Up on somebody's shoulder, or next to her admiring a ring. */
  async takes(foe: string, id: string): Promise<void> {
    const a = this.actor(id), b = this.actor(foe), to = new Vector3(b.home.x - 0.85, 0, b.home.z - 0.5), from = a.figure.root.position.clone()
    a.still = true; this.show(a, 'kneel')
    await this.tween(460, (k) => { a.figure.root.position.lerpVectors(from, to, k); a.figure.root.position.y = Math.sin(k * Math.PI) * 1.2 }, soft)
  }
  async frees(id: string): Promise<void> {
    const a = this.actor(id), from = a.figure.root.position.clone()
    a.still = false; this.show(a, 'ready')
    await this.tween(340, (k) => { a.figure.root.position.lerpVectors(from, a.home, k); a.figure.root.position.y = Math.sin(k * Math.PI) * 0.8 }, soft)
  }
  hides(foe: string, on: boolean): void {
    if (this.hidden.has(foe) === on) { if (!on) this.actor(foe).figure.fade(1); return }
    if (on) this.hidden.add(foe); else this.hidden.delete(foe)
    const { figure, home } = this.actor(foe)
    this.puff(new Vector3(home.x, 1, home.z + 0.2), 26)
    figure.fade(on ? 0.3 : 1); this.covers.get(foe)!.group.visible = !on
  }
  /** A copy, and then only smoke. */
  async vanishes(foe: string): Promise<void> {
    const { figure, home } = this.actor(foe)
    this.puff(new Vector3(home.x, 1, home.z + 0.3), 60)
    await this.tween(260, (k) => { figure.fade(1 - k) }, out)
  }
  /** They put your five's faces on. */
  async wears(faces: readonly { id: string; who: string; arm: Fight['heroines'][number]['arm'] }[]): Promise<void> {
    for (const { id, who, arm } of faces) {
      const a = this.actor(id), look = await picture('cast', { ...herRequest({ id: who, arm }, this.o.colour(who)), faces: 'right' })
      if (this.gone) return
      a.still = false; a.figure.wears(look); a.figure.fade(1); this.show(a, 'ready')
      this.puff(new Vector3(a.home.x, 1, a.home.z + 0.3), 30)
    }
    await this.wait(300)
  }
  async eats(foe: string): Promise<void> {
    const { home } = this.actor(foe)
    this.solid.burst([home.x + 0.4, 1.1, home.z + 0.3], { colours: ['#e8b45a', '#c98a3a', '#fff0c8'], count: 12, speed: 1.2, up: 1, life: 0.5 })
    await this.wait(420)
  }

  // --- Water, and what lives in it ---------------------------------------------------------------------------------

  drips(ids: readonly string[]): void { this.wet.clear(); for (const id of ids) this.wet.add(id) }
  /** Lightning looking for somebody else who's wet. */
  async jumps(from: string, to: string): Promise<void> {
    const a = this.actor(from).home, b = this.actor(to).home
    const map = drawn(96, 24, (g) => { g.fillStyle = '#fff'; let y = 12; for (let x = 0; x < 96; x += 5) { const n = 5 + Math.random() * 14; g.fillRect(x, Math.min(y, n), 2, Math.abs(n - y) + 2); g.fillRect(x, n, 6, 3); y = n } })
    const arc = new Mesh(new PlaneGeometry(Math.max(1, a.distanceTo(b)), 0.9), new MeshBasicMaterial({ map, color: '#bfeaff', transparent: true, blending: AdditiveBlending, depthWrite: false, side: DoubleSide, fog: false }))
    arc.position.set((a.x + b.x) / 2, 0.75, Math.max(a.z, b.z) + 0.45)
    this.root.add(arc)
    this.glow.burst([b.x, 0.3, b.z + 0.3], { colours: COLOURS.lightning, count: 26, speed: 3.4, up: 2.6, gravity: 5, life: 0.5 }); this.light(new Vector3(b.x, 1, b.z), '#9ad0ff', 22); this.shake(0.1)
    void this.tween(260, (k) => { (arc.material as MeshBasicMaterial).opacity = 1 - k * k; arc.scale.y = 1 + 0.5 * Math.random() }, linear).then(() => { arc.removeFromParent(); arc.geometry.dispose(); arc.material.dispose(); map.dispose() })
    if (!this.actor(to).still) this.show(this.actor(to), 'hurt')
    await this.wait(90)
  }
  /** Somebody from town, with a towel of her own. */
  async guest(on: boolean): Promise<void> {
    if (on === this.actors.has('guest')) return
    if (!on) { const a = this.actor('guest'); await this.move(a, new Vector3(9.4, 0, 1.6), 420, into); this.remove('guest'); return }
    const look = await picture('cast', { game: 'quest', subject: 'washerwoman', look: 'spring', actions: ['idle', 'cast', 'victory'], faces: 'left' })
    if (this.gone) return
    const a = this.add('guest', look, new Vector3(8.6, 0, 1.5), 1.7)
    await this.move(a, new Vector3(6.9, 0, 1.55), 480, soft); a.home.set(6.9, 0, 1.55)
    this.show(a, 'win'); await this.wait(320); this.show(a, 'ready')
  }
  async towels(foe: string): Promise<void> {
    const a = this.actors.get('guest'), b = this.actor(foe), from = a ? new Vector3(a.home.x - 0.5, 1.5, a.home.z) : new Vector3(8.4, 1.8, 1.4)
    if (a) this.show(a, 'cast')
    const towel = new Mesh(new PlaneGeometry(1.0, 0.7), new MeshStandardMaterial({ color: '#f4efe2', side: DoubleSide, roughness: 1 }))
    this.root.add(towel)
    await this.tween(360, (k) => { towel.position.lerpVectors(from, new Vector3(b.home.x + 0.1, 1.7, b.home.z + 0.4), k); towel.position.y += Math.sin(k * Math.PI) * 1.4; towel.rotation.set(k * 5, 0, k * 9) }, linear)
    this.splash(new Vector3(b.home.x, 1.5, b.home.z + 0.4)); this.shake(0.12)
    void this.wait(240).then(() => { towel.removeFromParent(); towel.geometry.dispose(); towel.material.dispose(); if (a) this.show(a, 'ready') })
  }

  async ends(won: boolean): Promise<void> {
    const { heroines, foes } = this.fight
    if (won) {
      for (const f of foes) { const b = this.actor(f.id); b.still = true; this.show(b, 'down') }
      for (const h of heroines) { const a = this.actor(h.id); if (!a.still) this.show(a, 'win') }
      this.crowd('win')
      const x = heroines.reduce((n, h) => n + this.actor(h.id).home.x, 0) / heroines.length
      for (let i = 0; i < 3; i++) this.glow.burst([x - 1 + i, 2.3, 0.3], { colours: ['#ffe9a8', '#ffd35e', '#ff9db0', '#a8e0ff'], count: 34, speed: 3.6, up: 2.4, gravity: 3.4, life: 1.7 })
      void this.camera(this.alone ? { target: [1.4, 1.75, -0.5], elevation: 10, azimuth: 4, distance: 15 } : { target: [1.6, 1.6, -0.5], elevation: 10, azimuth: 4, distance: 17.5 }, 1200)
    } else {
      for (const f of foes) { const b = this.actor(f.id); if (!b.still) this.show(b, 'win') }
      void this.camera({ target: [-0.6, 1.8, -0.5], elevation: 9, azimuth: -4, distance: this.alone ? 16 : 18 }, 1200)
    }
    await this.wait(900)
  }

  // --- How it moves -------------------------------------------------------------------------------------------------

  private eel: Group | null = null
  private lifting(foe: string): boolean { const kept = this.held.get(foe); return !!kept && kept.what !== 'claim' && kept.what !== 'runup' }
  /** Back to how she stands when nothing's happening to her. */
  private rest(foe: string): void { const b = this.actor(foe); if (!b.still) this.show(b, this.lifting(foe) ? 'lift' : 'ready') }

  protected tick(t: number, d: number): void {
    for (const l of [...this.loose]) {
      l.speed.y -= 13 * d; l.mesh.position.addScaledVector(l.speed, d)
      l.mesh.rotation.x += l.spin.x * d; l.mesh.rotation.y += l.spin.y * d; l.mesh.rotation.z += l.spin.z * d
      if (l.mesh.position.y < 0.06 && l.speed.y < 0) { l.mesh.position.y = 0.06; l.speed.set(l.speed.x * 0.4, -l.speed.y * 0.3, l.speed.z * 0.4); l.spin.multiplyScalar(0.3); l.mesh.rotation.x *= 0.2 }
      l.left -= d
      if (l.left < 0.5) l.mesh.scale.setScalar(Math.max(0.001, l.left * 2))
      if (l.left <= 0) { l.mesh.removeFromParent(); this.loose.splice(this.loose.indexOf(l), 1) }
    }
    if (this.crown.visible) this.crownLight.position.copy(this.crown.position).add(new Vector3(-0.4, 0.3, 1))
    // Everything from here only keeps the picture alive, so it stops for whoever asked for less movement.
    if (this.options.still) return
    for (const id of this.wet) { const a = this.actors.get(id); if (a && Math.random() < d * 9) { const p = a.figure.root.position; this.solid.burst([p.x + (Math.random() - 0.5) * 0.7, 0.9 + Math.random() * (a.height - 0.9), p.z + 0.25], { colours: ['#ffe39a', '#ffc04a', '#e8932a'], count: 1, speed: 0.08, gravity: 7, life: 0.5 }) } }
    for (const [foe, { what }] of this.held) {
      const { home } = this.actor(foe)
      if (what === 'trough' && Math.random() < d * 7) this.solid.burst([home.x + (Math.random() - 0.5) * 1.5, 2.6, 0.35], { colours: WATER, count: 1, speed: 0.2, life: 0.8 })
      if (what === 'eel' && this.eel) { this.eel.position.set(home.x, 0.9 + EEL_HIGH + Math.sin(t * 9) * 0.06, home.z + 0.5); this.eel.rotation.z = Math.sin(t * 17) * 0.16 }
      if (what === 'breath' && Math.random() < d * 14) this.breathes(foe, 2)
      if (what === 'runup' && Math.random() < d * 3) this.dust(this.actor(foe).figure.root.position, 5)
      if (what === 'note' && Math.random() < d * 1.6) this.ringsOut(new Vector3(home.x + 0.45, 1.85, home.z + 0.2), 1)
    }
    if (this.crown.visible) { this.crown.rotation.y = t * 0.8; this.crown.position.y += Math.sin(t * 1.9) * 0.0016 }
    if (Math.random() < d * 2.2) this.glow.burst([(Math.random() - 0.5) * 16, 2.5 + Math.random() * 3, -2 + Math.random() * 4], { colours: ['#ffdf9e'], count: 1, speed: 0.35, gravity: 0.12, life: 3 })
  }

  /** The neighbours, when there are any. */
  private crowd(pose: 'ready' | 'win'): void {
    for (const [id, a] of this.actors) if (id.startsWith('neighbour')) { this.show(a, pose); if (pose === 'win' && !this.options.still) void this.tween(420 + a.breath * 30, (k) => { a.figure.root.position.y = a.home.y + Math.abs(Math.sin(k * Math.PI * 2)) * 0.22 }, linear) }
  }
  /** Knocked away from the other side, and back. */
  private async shove(a: Actor, far: number): Promise<void> {
    const x = a.figure.root.position.x, way = a.home.x > 0 ? 1 : -1
    await this.tween(260, (k) => { a.figure.root.position.x = x + way * far * Math.sin(k * Math.PI) }, out)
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
  private async fly(a: Actor, to: Vector3, kind: Kind, pace: number): Promise<void> {
    const colours = COLOURS[kind]
    if (!a.still) this.show(a, kind === 'bow' ? 'strike' : 'cast')
    if (kind === 'lightning' || kind === 'light') {
      const map = drawn(16, 64, (g) => { g.fillStyle = '#fff'; if (kind === 'light') { g.globalAlpha = 0.5; g.fillRect(2, 0, 12, 64); g.globalAlpha = 1; g.fillRect(5, 0, 6, 64) } else { let x = 8; for (let y = 0; y < 64; y += 4) { g.fillRect(x, y, 3, 5); x = Math.max(2, Math.min(12, x + (Math.random() > 0.5 ? 3 : -3))) } } })
      const beam = new Mesh(new PlaneGeometry(kind === 'light' ? 1.3 : 1.1, 7), new MeshBasicMaterial({ map, color: colours[1]!, transparent: true, blending: AdditiveBlending, depthWrite: false, fog: false }))
      beam.position.set(to.x, 3.5 + to.y - 0.6, to.z + 0.2)
      this.root.add(beam)
      void this.tween(kind === 'light' ? 320 : 190, (k) => { (beam.material as MeshBasicMaterial).opacity = 1 - k; beam.scale.x = 1 + (kind === 'light' ? 0.5 : -0.4) * k }, linear).then(() => { beam.removeFromParent(); beam.geometry.dispose(); beam.material.dispose(); map.dispose() })
      await this.wait(70 * pace)
      return
    }
    const from = a.figure.root.position.clone().add(new Vector3(-0.7, 1.35, 0.1))
    const bolt = new Mesh(new BoxGeometry(kind === 'bow' ? 0.9 : 0.34, kind === 'bow' ? 0.06 : 0.34, 0.06), new MeshBasicMaterial({ color: colours[1]!, fog: false }))
    this.root.add(bolt)
    await this.tween(200 * pace, (k) => { bolt.position.lerpVectors(from, to, k); bolt.position.y += Math.sin(k * Math.PI) * 0.35; if (kind !== 'bow') { bolt.rotation.z = k * 9; this.glow.burst(bolt.position, { colours, count: 2, speed: 0.5, gravity: 0, life: 0.3 }) } }, linear)
    bolt.removeFromParent(); bolt.geometry.dispose(); bolt.material.dispose()
  }
  private splash(at: Vector3): void {
    this.solid.burst(at, { colours: WATER, count: 170, speed: 4.6, up: 3.4, gravity: 11, life: 1.2, spread: 0.7 })
    this.glow.burst(at, { colours: ['#bfeaff', '#ffffff'], count: 40, speed: 3.2, up: 2.4, gravity: 9, life: 0.6 })
    this.light(at, '#bfeaff', 16)
  }
  private dust(at: Vector3, count: number): void { this.solid.burst([at.x, 0.15, at.z + 0.3], { colours: ['#cdb89e', '#a8937e', '#e6d6be'], count, speed: 2.2, up: 1.4, gravity: 5, life: 0.6, spread: 0.5 }) }
  private puff(at: Vector3, count: number): void { this.solid.burst(at, { colours: SMOKE, count, speed: 1.8, up: 0.7, gravity: -0.6, life: 0.7, spread: 0.5 }) }
  /** Embers on their way in. */
  private breathes(foe: string, count = 14): void { const { home } = this.actor(foe); this.glow.burst([home.x + 1.1, 1.7, home.z + 0.3], { colours: COLOURS.fire, count, speed: 0.7, gravity: -0.5, life: 0.5, spread: 0.7 }); this.light(new Vector3(home.x + 0.5, 1.8, home.z), '#ff8a3c', 10) }
  /** A note you can see. */
  private ringsOut(at: Vector3, to: number): void {
    const ring = new Mesh(new TorusGeometry(0.3, 0.035, 6, 26), new MeshBasicMaterial({ color: '#a8f0ea', transparent: true, blending: AdditiveBlending, depthWrite: false, fog: false }))
    ring.position.copy(at); ring.rotation.y = 1.1
    this.root.add(ring)
    void this.tween(620, (k) => { ring.scale.setScalar(1 + to * 2 * k); ring.position.x = at.x + to * k; (ring.material as MeshBasicMaterial).opacity = 1 - k }, linear).then(() => { ring.removeFromParent(); ring.geometry.dispose(); ring.material.dispose() })
  }

  // --- Things -------------------------------------------------------------------------------------------------------

  private splinters(at: Vector3, count: number): void { this.solid.burst(at, { colours: ['#c98f56', '#8a5c37', '#5b3a22', '#f0d8a8', '#57525e'], count, speed: 4.2, up: 2.6, life: 1 }) }
  /** One point off: a piece of it, or a dent. */
  chips(foe: string): void {
    const cover = this.covers.get(foe)!, piece = cover.loosens()
    if (piece) return this.fling(piece)
    const lid = cover.first, at = this.coverAt(foe)
    if (!lid) return
    void this.tween(260, (k) => { lid.rotation.z = Math.sin(k * Math.PI * 3) * 0.4 * (1 - k) }, linear)
    this.solid.burst([at.x + 0.1, 1.15, at.z + 0.2], { colours: ['#ffffff', '#cfd6e0', '#8f9aa8'], count: 14, speed: 2.8, up: 1.4, life: 0.45 })
  }
  /** All of it, at once. */
  private shatter(foe: string): void { for (const piece of this.covers.get(foe)!.all) this.fling(piece) }
  private fling(thing: Object3D): void {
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
    whole(g).position.set(...TROUGH_AT)
    return g
  }
  private makeHammer(): Group {
    const g = new Group(), iron = new MeshStandardMaterial({ color: '#6b6672', roughness: 0.45, metalness: 0.5 })
    g.add(box(1.1, 0.7, 0.7, iron, 0, 0.9, 0), box(0.14, 1.7, 0.14, new MeshStandardMaterial({ color: '#6d4a30', roughness: 0.9 }), 0, 0, 0), box(0.12, 0.76, 0.76, new MeshStandardMaterial({ color: '#d8a93a', roughness: 0.4, metalness: 0.4 }), 0, 0.9, 0))
    return g
  }
  private makeEel(): Group {
    const g = new Group(), skin = new MeshStandardMaterial({ color: '#3f8f9a', roughness: 0.3, emissive: '#5fe6ff', emissiveIntensity: 0.9 })
    for (let i = 0; i < 7; i++) { const part = new Mesh(new CylinderGeometry(0.13 - i * 0.012, 0.14 - i * 0.012, 0.34, 9), skin); part.position.set(-0.95 + i * 0.32, Math.sin(i * 1.3) * 0.13, 0); part.rotation.z = Math.PI / 2 + Math.cos(i * 1.3) * 0.4; g.add(part) }
    const eye = new MeshBasicMaterial({ color: '#ffffff' }); for (const z of [-0.09, 0.09]) g.add(box(0.07, 0.07, 0.05, eye, -1.05, 0.06, z))
    g.visible = false; g.scale.setScalar(1.45); this.root.add(g)
    return g
  }
  private makeCrown(): Group {
    const g = new Group(), gold = new MeshStandardMaterial({ color: '#f2b233', roughness: 0.45, metalness: 0.15, emissive: '#7a4208', emissiveIntensity: 0.22, side: DoubleSide })
    const rim = new MeshStandardMaterial({ color: '#f3d27a', roughness: 0.5, emissive: '#8a6a20', emissiveIntensity: 0.18, side: DoubleSide }), gem = new MeshStandardMaterial({ color: '#d8324a', roughness: 0.3, emissive: '#8a1024', emissiveIntensity: 0.4 })
    g.add(new Mesh(new CylinderGeometry(0.31, 0.27, 0.22, 20, 1, true), gold))
    for (const y of [-0.1, 0.1]) { const band = new Mesh(new CylinderGeometry(0.325, 0.325, 0.045, 20, 1, true), rim); band.position.y = y; g.add(band) }
    for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2, spike = new Mesh(new ConeGeometry(0.075, 0.26, 6), gold); spike.position.set(Math.cos(a) * 0.29, 0.24, Math.sin(a) * 0.29); const stone = new Mesh(new BoxGeometry(0.09, 0.09, 0.09), gem); stone.position.set(Math.cos(a) * 0.3, 0, Math.sin(a) * 0.3); g.add(spike, stone) }
    whole(g).scale.setScalar(1.25); g.rotation.x = 0.42; g.visible = false
    this.root.add(this.crownLight)
    return g
  }
}

