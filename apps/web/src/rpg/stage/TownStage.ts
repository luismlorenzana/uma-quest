// The town you walk through, and its little scenes: somebody steps out of line, tries it, and it works or it doesn't.
import { Vector3 } from 'three'
import { PEOPLE, PERSON_IDS, waysLeft, type HeroineId, type PersonId, type Town, type Way } from '@quest/domain/battle'
import type { TownWalk } from '../town-walk'
import { folkAtlas, folkHeight } from './figures'
import { out, soft, type TheatreOptions } from './theatre'
import { buildTown, type TownSet } from './town'
import { Wander } from './wander'

export interface TownStageOptions extends TheatreOptions { town: Town; walk: TownWalk }
const HEARTS = ['#ff8fb0', '#ff5f86', '#ffd0dc'], GOLD = ['#fff6cf', '#ffd35e', '#ffb03a'], STEAM = ['#e9e4dc', '#cfc9c4']
/** How each Way goes about it: her poses, and what comes off her. */
const MANNER: Readonly<Record<Way, { pose: string; colours: readonly string[]; shake: number }>> = {
  warrior: { pose: 'strike', colours: ['#d8b07a', '#8a5c37', '#ffffff'], shake: 0.35 },
  spellblade: { pose: 'windup', colours: ['#dfeaff', '#9ad0ff'], shake: 0 },
  mage: { pose: 'cast', colours: ['#f6ecd4', '#ffffff', '#c7a6e8'], shake: 0 },
  summoner: { pose: 'win', colours: HEARTS, shake: 0 },
  healer: { pose: 'cast', colours: ['#a6f2b0', '#ffffff', '#fff0b8'], shake: 0 },
}

export class TownStage extends Wander {
  private readonly town: TownSet
  private readonly moods = new Map<PersonId, string>()

  constructor(options: TownStageOptions) {
    const { town, walk } = options, set = buildTown({ from: 0, to: 46 })
    super(options, set, walk, town.party)
    this.town = set
    for (const id of PERSON_IDS) this.add(id, folkAtlas(id), new Vector3(PEOPLE[id].at.x, 0, PEOPLE[id].at.z), folkHeight(id) + 0.06)
    this.gossip(town.scandal)
  }
  private get walk(): TownWalk { return (this.options as TownStageOptions).walk }

  /** From Gossip up, your picture's on the notice board. */
  gossip(scandal: number): void { this.town.portrait.visible = scandal >= 2 }

  protected tick(t: number, d: number): void {
    this.onTick?.(d)
    const { walk } = this
    this.walkers(walk.town.party)
    PERSON_IDS.forEach((id, i) => {
      const a = this.actors.get(id)!, x = a.figure.sprite.position.x, near = Math.abs(walk.her.x - x) < 4.5
      const mood = this.moods.get(id)
      // Whoever still has something for you looks up when you come by.
      this.show(a, mood ?? (near && waysLeft(walk.town, id).length && Math.sin(t * 1.6 + i) > 0.86 ? 'win' : 'ready'))
      this.turn(a.figure, (near ? walk.her.x > x : i % 2 === 0) ? 1 : -1)
    })
    this.town.laundry.forEach((l, i) => { l.rotation.x = 0.1 * Math.sin(t * 1.5 + i * 0.9); l.rotation.y = 0.06 * Math.sin(t * 1.1 + i) })
    for (const [x, y, z] of this.town.smoke) if (Math.abs(x - walk.her.x) < 13 && Math.random() < d * 5) this.glow.burst([x + (Math.random() - 0.5) * 0.8, y, z], { colours: STEAM, count: 1, speed: 0.1, up: 0.7, gravity: -0.25, life: 1.6 })
    if (walk.town.stash === 'known' && Math.random() < d * 6) this.glow.burst([20.5 + (Math.random() - 0.5) * 0.7, 0.3 + Math.random() * 0.8, 1.9], { colours: GOLD, count: 1, speed: 0.12, up: 0.5, gravity: 0, life: 0.9 })
    if (Math.random() < d * 1.6) this.glow.burst([walk.her.x + (Math.random() - 0.5) * 16, 0.8 + Math.random() * 2.8, -2 + Math.random() * 5], { colours: ['#fff3d2'], count: 1, speed: 0.3, gravity: 0, life: 2.4 })
    this.follow(d)
  }

  /** She steps out of line and goes up to her. The camera comes too, and the others stand back to watch. */
  async stepsUp(her: HeroineId, who: PersonId): Promise<void> {
    const a = this.actors.get(her)!, b = this.actors.get(who)!, at = b.figure.sprite.position, from = a.figure.sprite.position, side = from.x < at.x ? -1 : 1
    this.held = true
    this.away.add(her); a.still = true
    void this.camera({ target: [at.x + side * 0.4, 1.35, at.z], elevation: 8.5, azimuth: 0, distance: 9.4 }, 700)
    this.sharpAt(9.4)
    this.walk.town.party.filter((id) => id !== her).forEach((id, i) => {
      const f = this.actors.get(id)!, to = new Vector3(at.x + side * (2.45 + i * 0.68), 0, at.z + (i % 2 ? 0.15 : 0.95))
      this.away.add(id); f.still = true
      this.show(f, 'walk-1'); this.turn(f.figure, side < 0 ? 1 : -1)
      void this.move(f, to, 620, soft).then(() => { this.show(f, 'ready') })
    })
    const to = new Vector3(at.x + side * 1.25, 0, at.z + 0.3), far = from.distanceTo(to)
    this.turn(a.figure, from.x < to.x ? 1 : -1)
    let last = -1
    await Promise.all([this.move(a, to, Math.min(1100, 160 + far * 190), soft), this.tween(Math.min(1100, 160 + far * 190), (k) => { const f = 1 + (Math.floor(k * far * 2.4) % 4); if (f !== last) { last = f; this.show(a, `walk-${f}`) } })])
    this.show(a, 'ready')
    this.turn(a.figure, side < 0 ? 1 : -1)
  }
  /** The try itself, in her own Way. */
  async tries(her: HeroineId, who: PersonId, way: Way, cheeky: boolean): Promise<void> {
    const a = this.actors.get(her)!, b = this.actors.get(who)!, m = MANNER[way], at = b.figure.sprite.position, home = a.figure.sprite.position.clone(), side = home.x < at.x ? -1 : 1
    this.show(a, cheeky ? m.pose : way === 'warrior' ? 'guard' : 'cast')
    const sparks = way === 'warrior' ? this.solid : this.glow
    if (way === 'spellblade' && cheeky) {
      // Round the back, and round again, before anybody's turned her head.
      await this.move(a, new Vector3(at.x - side * 0.9, 0, at.z - 0.55), 210, out)
      await this.wait(260)
      await this.move(a, home, 210, out)
    } else if (way === 'warrior' && cheeky) {
      await this.move(a, new Vector3(at.x + side * 0.75, 0, at.z + 0.2), 110, out)
      this.moods.set(who, 'hurt')
    }
    this.shake(cheeky ? m.shake : 0)
    sparks.burst([(home.x + at.x) / 2, 1.4, at.z + 0.4], { colours: m.colours, count: cheeky ? 26 : 12, speed: way === 'warrior' ? 3.6 : 1.1, up: 1.4, gravity: way === 'warrior' ? 9 : -0.5, life: 0.8 })
    await this.wait(260)
    if (way === 'warrior' && cheeky) await this.move(a, home, 220, soft)
  }
  /** How it went, on both their faces. */
  lands(her: HeroineId, who: PersonId, worked: boolean): void {
    const a = this.actors.get(her)!, b = this.actors.get(who)!, at = b.figure.sprite.position
    this.show(a, worked ? 'win' : 'hurt')
    this.moods.set(who, worked ? 'win' : 'guard')
    if (worked) this.glow.burst([at.x, 1.9, at.z + 0.3], { colours: [...HEARTS, ...GOLD], count: 34, speed: 1.9, up: 1.6, gravity: 1.2, life: 1.1 })
    else {
      this.shake(0.14)
      // Everybody saw.
      for (const id of this.walk.town.party) if (id !== her) this.show(this.actors.get(id)!, 'hurt')
      for (const id of PERSON_IDS) if (id !== who && Math.abs(PEOPLE[id].at.x - at.x) < 9) this.moods.set(id, 'hurt')
    }
  }
  /** They all fall back in, and the street goes on. */
  async goesBack(): Promise<void> {
    this.held = false
    this.sharpAt(20)
    await Promise.all(this.walk.town.party.map(async (id, i) => {
      const a = this.actors.get(id)!, p = this.walk.follower(i), to = new Vector3(p.x, 0, p.z), from = a.figure.sprite.position
      this.turn(a.figure, from.x < to.x ? 1 : -1); this.show(a, 'walk-1')
      await this.move(a, to, Math.min(520, 120 + from.distanceTo(to) * 130), soft)
      a.still = false
      this.away.delete(id)
    }))
    this.moods.clear()
  }
  /** Something under the bucket. */
  digs(): void { this.glow.burst([20.5, 0.5, 1.9], { colours: GOLD, count: 60, speed: 2.3, up: 2, gravity: 4, life: 1.1 }) }
  /** The Champion's mum shuts up shop. */
  async comesAlong(who: PersonId): Promise<void> { this.moods.set(who, 'win'); const at = PEOPLE[who].at; this.glow.burst([at.x, 1.9, at.z], { colours: HEARTS, count: 30, speed: 1.6, up: 1.6, gravity: 1, life: 1.1 }); await this.wait(900); this.moods.delete(who) }
}
