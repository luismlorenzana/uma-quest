// Everybody in a fight, from a sprite set in uma-stage's format. Stand-in Art draws the sets for now; a published one goes through
// the same door. A fighter is lit and casts a shadow, so she belongs to the street she's standing in.
import type { Foe, Heroine, Power } from '@quest/rules/battle'
import type { SpriteRequest, StandInSet } from '@luismlorenzana/uma-stand-in-art/sprites'
import { BufferAttribute, BufferGeometry, CircleGeometry, Color, DataTexture, DoubleSide, Group, Mesh, MeshBasicMaterial, MeshDepthMaterial, MeshStandardMaterial, NearestFilter, RGBADepthPacking, SRGBColorSpace, Texture } from 'three'

/** A set and its pages: what uma-stage's loader gives for a real one. */
export interface Drawn { set: StandInSet; pages: readonly HTMLCanvasElement[] }
/** What somebody can be doing. Each is one of the format's actions, and whoever hasn't got it stands ready. */
export const POSES = {
  ready: ['idle', 'loop'], walk: ['walk', 'loop'], windup: ['windup', 'loop'], strike: ['attack', 'once'], cast: ['cast', 'once'], guard: ['guard', 'once'], hurt: ['hurt', 'once'],
  kneel: ['kneel', 'loop'], rise: ['rise', 'once'], win: ['victory', 'once'], broken: ['broken', 'loop'], down: ['down', 'once'], lift: ['windup-cast', 'loop'],
} as const satisfies Record<string, readonly [action: string, how: 'loop' | 'once']>
export type Pose = keyof typeof POSES
const HERS = ['idle', 'attack', 'windup', 'cast', 'guard', 'hurt', 'kneel', 'rise', 'victory'], THEIRS = ['idle', 'attack', 'windup', 'windup-cast', 'cast', 'hurt', 'broken', 'down', 'victory']
/** Metres from the soles to the top of her head. The first foe on the street is seven feet tall. */
export const TALL = { her: 1.75, foe: 1.85, bruiser: 2.15, boss: 2.2 } as const
export const tallOf = (f: Pick<Foe, 'look' | 'boss'>): number => (f.look === 'bruiser' ? TALL.bruiser : f.boss ? TALL.boss : TALL.foe)

/** Which court each power's people are drawn as: the canon's slots are written that way round. */
const COURT: Readonly<Record<Power, string>> = {
  horde: 'arclight.outer', covenant: 'arclight.inner', dominion: 'nacre.outer', tails: 'nacre.inner', ember: 'cindervale.outer', velvet: 'cindervale.inner', umbral: 'far-meridian.outer', rime: 'far-meridian.inner', fang: 'virelai.outer', thorn: 'virelai.inner',
}
/** Whoever leads is dressed as an officer, and the rest in what they were given. */
const LEADS: readonly Foe['look'][] = ['bruiser', 'sergeant', 'brewer', 'champion', 'darer', 'clerk', 'dragon', 'leader', 'gardener', 'bride', 'singer', 'dancer', 'toll']
const WEAPON: Readonly<Record<Heroine['arm'], SpriteRequest['weapon']>> = { sword: 'sword', axe: 'axe', lance: 'lance', bow: 'bow', fist: undefined }

export const herRequest = (h: Pick<Heroine, 'id' | 'arm'>, colour?: string): SpriteRequest => {
  const weapon = WEAPON[h.arm]
  return { game: 'quest', subject: h.id, look: 'combat', actions: HERS, ...(weapon && { weapon }), ...(colour && { theme: { main: colour.replace('#', '') } }) }
}
export function foeRequest(f: Pick<Foe, 'id' | 'look' | 'power' | 'slot'>): SpriteRequest {
  const court = COURT[f.power ?? 'horde'], n = 1 + ([...f.id].reduce((sum, c) => sum + c.charCodeAt(0), 0) % 5)
  // The Dimmed have no power and no slot: they're drawn as themselves.
  const subject = f.slot ?? (f.look === 'dimmed' ? `dimmed-${n}` : LEADS.includes(f.look) ? `${court}.lieutenant-${n}` : `soldier-${n}.${court}`)
  // The first one has her hands full already: a door in front of her, and a trough to pick up.
  return { game: 'quest', subject, actions: THEIRS, ...(f.look === 'bruiser' && { arms: { left: null, right: null } }) }
}
/** Draws somebody. It's quick, about a twentieth of a second, and it's loaded with the fight. */
export async function drawn(kind: 'cast' | 'foe', request: SpriteRequest): Promise<Drawn> {
  const { loadStandInSet } = await import('@luismlorenzana/uma-stand-in-art/sprites')
  return loadStandInSet(kind, request)
}

/** Frame by frame, without knowing how it's shown. */
export class Playing {
  pose: Pose = 'ready'
  private at = 0
  private clock = 0
  constructor(readonly set: StandInSet, private readonly head = 0) { this.clock = head }
  private get action() { return this.set.actions[POSES[this.pose][0]] ?? this.set.actions['idle'] ?? Object.values(this.set.actions)[0]! }
  get frame() { return this.action.frames[Math.min(this.at, this.action.frames.length - 1)]! }
  play(pose: Pose): void { if (pose === this.pose && POSES[pose][1] === 'loop') return; this.pose = pose; this.at = 0; this.clock = pose === 'ready' ? this.head : 0 }
  /** Says whether the picture changed. */
  step(ms: number): boolean {
    const { frames } = this.action, was = this.at
    this.clock += ms
    for (let long = frames[this.at]?.ms || 180; this.clock >= long; long = frames[this.at]?.ms || 180) {
      if (this.at < frames.length - 1) this.at++
      else if (POSES[this.pose][1] === 'loop') this.at = 0
      else { this.clock = 0; break }
      this.clock -= long
    }
    return this.at !== was
  }
}

const CHARACTER = 210, ALPHA = 0.42
const texture = (image: HTMLCanvasElement): Texture => {
  const t = new Texture(image)
  t.colorSpace = SRGBColorSpace; t.minFilter = t.magFilter = NearestFilter; t.generateMipmaps = false; t.needsUpdate = true
  return t
}
/** The soft dark under somebody's feet, one for everybody. */
let ground: { map: DataTexture; users: number } | null = null
function shade(): DataTexture {
  if (!ground) {
    const n = 24, data = new Uint8Array(n * n * 4)
    for (let i = 0; i < n * n; i++) data[i * 4 + 3] = Math.round(255 * Math.max(0, 1 - Math.hypot(((i % n) + 0.5) / n * 2 - 1, (Math.floor(i / n) + 0.5) / n * 2 - 1)) ** 2)
    ground = { map: new DataTexture(data, n, n), users: 0 }
    ground.map.needsUpdate = true
  }
  ground.users++
  return ground.map
}

export class Fighter {
  readonly root = new Group()
  readonly body: Mesh<BufferGeometry, MeshStandardMaterial>
  /** Metres to the top of her head. */
  readonly tall: number
  private playing: Playing
  private maps: Texture[]
  private readonly depth: MeshDepthMaterial
  private readonly shadow: Mesh<CircleGeometry, MeshBasicMaterial>
  private readonly at = new BufferAttribute(new Float32Array(12), 3)
  private readonly uv = new BufferAttribute(new Float32Array(8), 2)

  constructor(private who: Drawn, { tall, head = 0 }: { tall: number; head?: number }) {
    this.tall = tall
    this.playing = new Playing(who.set, head)
    this.maps = who.pages.map(texture)
    const shape = new BufferGeometry(), map = this.maps[0]!
    shape.setAttribute('position', this.at); shape.setAttribute('uv', this.uv)
    shape.setAttribute('normal', new BufferAttribute(new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1]), 3))
    shape.setIndex([0, 1, 2, 0, 2, 3])
    this.depth = new MeshDepthMaterial({ depthPacking: RGBADepthPacking, map, alphaTest: ALPHA, side: DoubleSide })
    this.depth.allowOverride = false
    // Some of her own colour whatever the light, so nobody's a shadow in the shade.
    this.body = new Mesh(shape, new MeshStandardMaterial({ map, alphaTest: ALPHA, roughness: 1, side: DoubleSide, color: '#fff6ed', emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.2 }))
    this.body.customDepthMaterial = this.depth
    this.body.userData['lookAlphaDepth'] = true
    this.body.castShadow = true
    this.body.frustumCulled = false
    const round = new CircleGeometry(tall * 0.36, 20)
    round.rotateX(-Math.PI / 2); round.scale(1, 1, 0.55)
    this.shadow = new Mesh(round, new MeshBasicMaterial({ map: shade(), transparent: true, opacity: 0.6, depthWrite: false, toneMapped: false }))
    this.shadow.position.y = 0.012
    this.root.add(this.body, this.shadow)
    this.lay()
  }
  get pose(): Pose { return this.playing.pose }
  play(pose: Pose): void { this.playing.play(pose); this.lay() }
  step(ms: number): void { if (this.playing.step(ms)) this.lay() }
  /** Somebody else's face, on the same feet. */
  wears(who: Drawn): void {
    for (const t of this.maps) t.dispose()
    this.who = who; this.maps = who.pages.map(texture)
    const { pose } = this.playing
    this.playing = new Playing(who.set); this.playing.play(pose); this.lay()
  }
  /** 1 is there, and 0 isn't. Between the two she's see-through, in the same dithered way her edges are. */
  fade(how: number): void {
    const { material } = this.body
    this.root.visible = how > 0.02
    if (material.transparent !== how < 0.98) { material.transparent = how < 0.98; material.needsUpdate = true }
    material.opacity = how; material.alphaTest = ALPHA * how
    this.shadow.material.opacity = 0.6 * how
    this.body.castShadow = how > 0.6
  }
  tint(colour: string, much: number): void { this.body.material.color.set('#fff6ed').lerp(new Color(colour), much) }

  private lay(): void {
    const { set } = this.who, f = this.playing.frame, page = this.maps[f.page] ?? this.maps[0]!, k = this.tall / CHARACTER, { material } = this.body, size = page.image as { width: number; height: number }
    const left = (f.dx - set.foot.x) * k, right = left + f.w * k, top = (set.foot.y - f.dy) * k, foot = top - f.h * k
    this.at.set([left, foot, 0, right, foot, 0, right, top, 0, left, top, 0]); this.at.needsUpdate = true
    const u = f.x / size.width, u2 = (f.x + f.w) / size.width, v = 1 - f.y / size.height, v2 = 1 - (f.y + f.h) / size.height
    this.uv.set([u, v2, u2, v2, u2, v, u, v]); this.uv.needsUpdate = true
    if (material.map !== page) { material.map = material.emissiveMap = this.depth.map = page }
  }
  dispose(): void {
    this.root.removeFromParent()
    for (const t of this.maps) t.dispose()
    this.body.geometry.dispose(); this.body.material.dispose(); this.depth.dispose(); this.shadow.geometry.dispose(); this.shadow.material.dispose()
    if (ground && --ground.users === 0) { ground.map.dispose(); ground = null }
  }
}

/** Her face, cut out of how she stands, for the ribbon and the cards. */
export function faceOf({ set, pages }: Drawn, size = 96): string {
  const f = (set.actions['idle'] ?? Object.values(set.actions)[0]!).frames[0]!, page = pages[f.page]!, c = document.createElement('canvas'), g = c.getContext('2d')
  if (!g) return ''
  // Her head's the top quarter of her. The rest is boots.
  const side = CHARACTER * 0.34, from = { x: f.x + (set.foot.x - f.dx) - side / 2, y: f.y + Math.max(0, set.foot.y - f.dy - CHARACTER * 1.02) }
  c.width = c.height = size
  g.imageSmoothingEnabled = false
  g.drawImage(page, from.x, from.y, side, side, 0, 0, size, size)
  return c.toDataURL()
}
