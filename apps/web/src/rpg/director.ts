// Plays what the rules say happened, in order, on the stage, in the narrator's line and in sound. It keeps the picture of the
// fight the overlay shows, and works nothing out: every number in it comes from an event or from the rules' own state.
import { actorOf, isArm, prepare, step, type BattleEvent, type BattleOrder, type Fight, type Kind, type Move } from '@quest/domain/battle'
import type { SoundSlot } from './sound'
import { LINES } from './words'

/** What the director needs of the stage; ./stage/FightStage is one. */
export interface Stage {
  wait(ms: number): Promise<void>
  crownArrives(): Promise<void>
  approach(id: string, kind: Kind, focus: number): Promise<void>
  hit(id: string, foe: string, h: { kind: Kind; weak: boolean; broken: boolean; plank: boolean }): Promise<void>
  backHome(id: string, foe: string): Promise<void>
  breaks(foe: string): Promise<void>
  comesBack(foe: string): Promise<void>
  lifts(foe: string): Promise<void>
  holds(foe: string): Promise<void>
  shoves(foe: string, id: string): Promise<void>
  throws(foe: string, id: string): Promise<void>
  kneels(id: string): Promise<void>
  ends(won: boolean, id: string, foe: string): Promise<void>
}
export interface Sounding { play(slot: SoundSlot): void; layers(n: number): void; hush(ms: number): void; music(slot: SoundSlot | undefined): void }

export interface Pop { key: number; on: string; text: string; tone: 'plain' | 'weak' | 'big' | 'hurt' | 'word' }
export interface Shown {
  /** The fight as far as it's been played: patched event by event while `busy`. */
  fight: Fight
  busy: boolean
  line: string
  pops: readonly Pop[]
}

type Lines = typeof LINES
export class Director {
  private shown: Shown
  private real: Fight
  private readonly listeners = new Set<() => void>()
  private readonly said = new Map<string, number>()
  private readonly taught = new Set<string>()
  private pop = 0

  constructor(order: BattleOrder, private readonly stage: Stage, private readonly sound: Sounding, private readonly o: { again?: boolean; /** How long a new idea holds the screen the first time, in ms. */ lesson?: number } = {}) {
    this.real = prepare(order)
    this.shown = { fight: this.real, busy: false, line: o.again ? LINES.again : LINES.opening, pops: [] }
  }

  readonly subscribe = (listener: () => void): (() => void) => { this.listeners.add(listener); return () => this.listeners.delete(listener) }
  readonly snapshot = (): Shown => this.shown
  private set(change: Partial<Shown>): void { this.shown = { ...this.shown, ...change }; for (const l of this.listeners) l() }

  /** Makes a move and plays what comes of it. False when it's too soon or the rules refuse. */
  async act(move: Move): Promise<boolean> {
    if (this.shown.busy) return false
    const before = this.real, after = step(before, move)
    if (after === before) return false
    this.real = after
    this.set({ busy: true, fight: structuredClone(before) })
    await this.play(after)
    this.set({ busy: false, fight: after })
    if (!after.over && after.foes.some((f) => f.broken)) this.say('now')
    return true
  }

  private async play(after: Fight): Promise<void> {
    const { stage, sound } = this, events = after.events
    let out: { id: string; foe: string } | null = null
    const home = async () => { if (out) { const o = out; out = null; await stage.backHome(o.id, o.foe) } }
    for (let i = 0; i < events.length; i++) {
      const e = events[i]!
      if (e.kind !== 'hit' && e.kind !== 'break' && e.kind !== 'beaten') await home()
      switch (e.kind) {
        case 'act': {
          sound.play('effect/turn.confirm')
          if (e.do !== 'attack' || !e.with) break
          this.patch((f) => { const h = f.heroines.find((x) => x.id === e.id)!; h.focus -= e.focus })
          const next = events[i + 1]
          out = { id: e.id, foe: next?.kind === 'hit' ? next.id : after.foes[0]!.id }
          await stage.approach(e.id, e.with, e.focus)
          break
        }
        case 'hit': await this.hits(e); break
        case 'break': {
          sound.hush(330); sound.play('effect/break')
          this.patch((f) => { const x = f.foes.find((y) => y.id === e.id)!; Object.assign(x, { broken: 2, shield: 0, intent: null, raised: 0 }) })
          this.set({ pops: [] })
          this.show(e.id, 'BREAK', 'word')
          this.say(e.raised ? 'soaked' : 'broke')
          if (e.raised) void stage.wait(520).then(() => sound.play('effect/splash'))
          await stage.breaks(e.id)
          sound.layers(4)
          await this.lesson('break')
          break
        }
        case 'beaten': break
        case 'round':
          if (e.round === after.round) this.patch((f) => { f.round = after.round; f.turns = after.turns; f.upcoming = after.upcoming; f.turn = 0; for (const x of f.foes) x.intent = after.foes.find((y) => y.id === x.id)!.intent })
          break
        case 'crown':
          sound.play('effect/crown.ring'); sound.layers(2); this.say('crown')
          this.patch((f) => { f.crown = true })
          await stage.crownArrives()
          await this.lesson('crown')
          break
        case 'turn':
          this.patch((f) => { const h = f.heroines.find((x) => x.id === e.id)!; if (f.crown && e.focus > h.focus) sound.play('effect/focus.gain'); h.focus = e.focus; f.turn = Math.max(0, f.turns.indexOf(e.id)) })
          sound.play('effect/turn.hers')
          break
        case 'back':
          sound.play('effect/foe.back'); sound.layers(3); this.say('back')
          this.patch((f) => { const x = f.foes.find((y) => y.id === e.id)!; x.broken = 0; x.shield = x.maxShield })
          await stage.comesBack(e.id)
          break
        case 'skip': await stage.wait(180); break
        case 'move': await this.foeMoves(e, events[i + 1]); break
        case 'hurt': break
        case 'kneel':
          sound.play('effect/kneel')
          await stage.kneels(e.id)
          break
        case 'over': {
          sound.music(e.won ? 'music/won' : 'music/lost')
          this.say(e.won ? 'won' : 'lost')
          await stage.ends(e.won, after.heroines[0]!.id, after.foes[0]!.id)
        }
      }
    }
    await home()
  }

  private async hits(e: Extract<BattleEvent, { kind: 'hit' }>): Promise<void> {
    const { stage, sound } = this
    const before = this.shown.fight.foes.find((f) => f.id === e.id)!, plank = e.weak && e.shield < before.shield
    sound.play(`effect/${isArm(e.with) ? 'hit' : 'cast'}.${e.with}`)
    void stage.wait(isArm(e.with) ? 0 : 160).then(() => {
      sound.play(e.weak || e.broken ? 'effect/hit.weak' : 'effect/hit.dull')
      if (plank) sound.play(`effect/shield.chip.${before.maxShield - e.shield}` as SoundSlot)
      this.patch((f) => { const x = f.foes.find((y) => y.id === e.id)!; x.hp = Math.max(0, x.hp - e.amount); x.shield = e.shield; if (e.weak && !x.known.includes(e.with)) x.known.push(e.with) })
      this.show(e.id, String(e.amount), e.broken ? 'big' : e.weak ? 'weak' : 'plain')
    })
    if (e.broken) this.say('hurtHer')
    else if (plank && e.shield) this.say('plank', e.shield)
    else if (!e.weak) this.say('bounced')
    await stage.hit(e.by, e.id, { kind: e.with, weak: e.weak, broken: e.broken, plank })
    if (!e.broken) await this.lesson(e.weak ? 'plank' : 'bounced')
  }

  private async foeMoves(e: Extract<BattleEvent, { kind: 'move' }>, next: BattleEvent | undefined): Promise<void> {
    const { stage, sound } = this, { intent } = e
    if (intent.move === 'lift') {
      sound.play('effect/foe.windup'); this.say('lift')
      this.patch((f) => { f.foes.find((x) => x.id === e.id)!.raised = intent.rounds })
      await stage.lifts(e.id)
      return this.lesson('lift')
    }
    if (intent.move === 'hold') {
      sound.play('effect/foe.windup'); this.say('hold')
      this.patch((f) => { f.foes.find((x) => x.id === e.id)!.raised-- })
      await stage.holds(e.id)
      return this.lesson('hold')
    }
    this.say(intent.move === 'trough' ? 'trough' : 'shove')
    const moving = intent.move === 'trough' ? stage.throws(e.id, intent.target) : stage.shoves(e.id, intent.target)
    await stage.wait(intent.move === 'trough' ? 330 : 230)
    sound.play('effect/foe.blow'); sound.play(intent.move === 'trough' ? 'effect/splash' : 'effect/hurt')
    if (next?.kind === 'hurt') {
      this.patch((f) => { const h = f.heroines.find((x) => x.id === next.id)!; h.hp = Math.max(0, h.hp - next.amount); f.foes.find((x) => x.id === e.id)!.raised = 0 })
      this.show(next.id, String(next.amount), 'hurt')
    }
    await moving
  }

  private patch(change: (f: Fight) => void): void { const fight = structuredClone(this.shown.fight); change(fight); this.set({ fight }) }
  private show(on: string, text: string, tone: Pop['tone']): void {
    const p: Pop = { key: ++this.pop, on, text, tone }
    this.set({ pops: [...this.shown.pops.slice(-7), p] })
  }
  private say(key: keyof Lines, n?: number): void {
    const l: string | readonly string[] = LINES[key]
    if (typeof l === 'string') return this.set({ line: l })
    const i = n ?? this.said.get(key) ?? 0
    if (n === undefined) this.said.set(key, (i + 1) % l.length)
    this.set({ line: l[Math.min(i, l.length - 1)]! })
  }
  /** Holds a new idea on screen the first time it matters, at any speed. */
  private lesson(key: string): Promise<void> {
    if (this.o.again || this.taught.has(key)) return Promise.resolve()
    this.taught.add(key)
    return new Promise((done) => setTimeout(done, this.o.lesson ?? 1300))
  }
}
export const herTurn = (s: Shown) => (s.busy ? null : actorOf(s.fight))
