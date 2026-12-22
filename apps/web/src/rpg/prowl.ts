// A place with people in it who'd rather you weren't: they stand about, look one way and then the other, and come at you when
// they notice. The road and the cellar are both one of these; the rules of seeing are the domain's.
import { lookingFrom, openingOf, seesFrom, type Opening, type Point, type Post } from '@quest/domain/battle'
import { Stroll } from './stroll'

/** How fast they come at you. */
const CHASE = 5.4
/** How near is near enough to be caught. */
const TOUCH = 1.45
export interface Crew { at: Point; facing: 1 | -1; mood: 'watching' | 'startled' | 'running'; since: number }
export type Happens<Id extends string> = { kind: 'noticed'; fight: Id } | { kind: 'met'; fight: Id; opening: Opening }

export abstract class Prowl<Id extends string> extends Stroll {
  readonly crews: Partial<Record<Id, Crew>> = {}
  private met = false

  protected constructor(at: Point, private readonly posts: Readonly<Partial<Record<Id, Post>>>, settled: readonly Id[]) {
    super(at)
    for (const [id, post] of Object.entries(posts) as [Id, Post][]) if (!settled.includes(id)) this.crews[id] = { at: { x: post.x, z: post.z }, facing: lookingFrom(post, 0), mood: 'watching', since: 0 }
  }
  protected abstract can(p: Point): boolean

  /** `stick` is up to 1 long: x along the way, z towards you. */
  tick(dt: number, stick: Point, dash: boolean): Happens<Id>[] {
    if (this.met) return []
    this.stroll(dt, stick, dash, (p) => this.can(p))
    const happens: Happens<Id>[] = []
    for (const [id, c] of Object.entries(this.crews) as [Id, Crew][]) {
      const post = this.posts[id]!, far = Math.hypot(this.her.x - c.at.x, this.her.z - c.at.z)
      if (c.mood === 'watching') {
        c.facing = lookingFrom(post, this.time)
        if (seesFrom(post, this.time, this.her)) { c.mood = 'startled'; c.since = 0; happens.push({ kind: 'noticed', fight: id }) }
      } else {
        c.since += dt
        c.facing = this.her.x > c.at.x ? 1 : -1
        if (c.mood === 'startled' && c.since > 0.55) c.mood = 'running'
        if (c.mood === 'running' && far > TOUCH) { const k = Math.min(1, (CHASE * dt) / far); c.at.x += (this.her.x - c.at.x) * k; c.at.z += (this.her.z - c.at.z) * k }
      }
      if (far < TOUCH) { this.met = true; happens.push({ kind: 'met', fight: id, opening: openingOf({ seen: c.mood !== 'watching', foe: c.at, her: this.her, facing: this.facing }) }); break }
    }
    return happens
  }
}
