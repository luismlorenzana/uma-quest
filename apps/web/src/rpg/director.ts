// Plays what the rules say happened, in order, on the stage, in the narrator's line and in sound. It keeps the picture of the
// fight the overlay shows, and works nothing out: every number in it comes from an event or from the rules' own state.
import { actorOf, encounterOf, isArm, prepare, SKILLS, step, type BattleEvent, type Fight, type Kind, type Move, type QuestOrder } from '@quest/domain/battle'
import type { SoundSlot } from './sound'
import { SCRIPTS, type Cue, type Script, type ScriptId } from './words'

/** What the director needs of the stage; ./stage/FightStage is one. */
export interface Stage {
  wait(ms: number): Promise<void>
  crownArrives(): Promise<void>
  approach(id: string, kind: Kind, focus: number, foe: string): Promise<void>
  hit(id: string, foe: string, h: { kind: Kind; weak: boolean; broken: boolean; plank: boolean }): Promise<void>
  backHome(id: string): Promise<void>
  breaks(foes: readonly string[]): Promise<void>
  beaten(foe: string): Promise<void>
  comesBack(foe: string): Promise<void>
  lifts(foe: string): Promise<void>
  holds(foe: string): Promise<void>
  shoves(foe: string, id: string): Promise<void>
  throws(foe: string, id: string): Promise<void>
  heaves(foe: string, id: string): Promise<void>
  throwsBarrel(foe: string, id: string): Promise<void>
  eats(foe: string): Promise<void>
  heals(by: string, whom: readonly string[]): Promise<void>
  cheers(by: string, whom: readonly string[]): Promise<void>
  braces(id: string): Promise<void>
  /** Who's Soaked now. */
  drips(ids: readonly string[]): void
  jumps(from: string, to: string): Promise<void>
  fishes(foe: string): Promise<void>
  eels(foe: string, flooded: boolean): Promise<void>
  zapped(foe: string): void
  guestComes(): Promise<void>
  towels(foe: string, leaves: boolean): Promise<void>
  relax(id: string): void
  kneels(id: string): Promise<void>
  /** A blow that lands on her without anybody crossing the room. */
  hurts(id: string, far: number): void
  /** Nothing moves under your thumb: the camera's at rest. */
  settles(): Promise<void>
  ends(won: boolean): Promise<void>
}
export interface Sounding { play(slot: SoundSlot): void; layers(n: number): void; hush(ms: number): void; music(slot: SoundSlot | undefined): void }

export interface Pop { key: number; on: string; text: string; tone: 'plain' | 'weak' | 'big' | 'hurt' | 'held' | 'heal' | 'word' }
export interface Shown {
  /** The fight as far as it's been played: patched event by event while `busy`. */
  fight: Fight
  busy: boolean
  line: string
  pops: readonly Pop[]
}
export interface DirectorOptions {
  script: ScriptId
  again?: boolean
  /** Her name, for the narrator. */
  name?: (id: string) => string
  /** How long a new idea holds the screen the first time, in ms. */
  lesson?: number
}
type Of<K extends BattleEvent['kind']> = Extract<BattleEvent, { kind: K }>

export class Director {
  private shown: Shown
  private real: Fight
  private readonly script: Script
  private readonly listeners = new Set<() => void>()
  private readonly said = new Map<Cue, number>()
  private readonly taught = new Set<string>()
  private pop = 0
  /** Who the lightning hit first. */
  private struck: string | null = null

  constructor(order: QuestOrder, private readonly stage: Stage, private readonly sound: Sounding, private readonly o: DirectorOptions) {
    this.real = prepare(order)
    this.script = SCRIPTS[o.script]
    const { opening, floor } = encounterOf(order), pie = this.real.foes.some((f) => f.eating)
    const first: Cue = o.again ? 'again' : pie ? 'pie' : opening !== 'face' ? opening : floor === 'everybody' ? 'flooded' : floor === 'foes' ? 'wet' : 'opening'
    this.shown = { fight: this.real, busy: false, line: this.line(first, this.real.heroines[0]!.id) ?? '', pops: [] }
  }

  readonly subscribe = (listener: () => void): (() => void) => { this.listeners.add(listener); return () => this.listeners.delete(listener) }
  readonly snapshot = (): Shown => this.shown
  private set(change: Partial<Shown>): void { this.shown = { ...this.shown, ...change }; for (const l of this.listeners) l() }

  /** Whatever the foes did before anybody could choose: when they saw you first. */
  async opens(): Promise<void> {
    this.damp(this.real)
    if (!this.real.events.some((e) => e.kind === 'move')) return
    const start = structuredClone(this.real), { vitals } = this.real.order
    for (const h of start.heroines) h.hp = vitals?.[h.id]?.hp ?? h.maxHp
    this.set({ busy: true, fight: start })
    await this.play(this.real)
    this.set({ busy: false, fight: this.real })
  }

  /** Makes a move and plays what comes of it. False when it's too soon or the rules refuse. */
  async act(move: Move): Promise<boolean> {
    if (this.shown.busy) return false
    const before = this.real, after = step(before, move)
    if (after === before) return false
    this.real = after
    this.set({ busy: true, fight: structuredClone(before) })
    await this.play(after)
    this.set({ busy: false, fight: after })
    if (!after.over && after.foes.some((f) => f.broken && f.hp > 0)) this.say('now')
    return true
  }

  private async play(after: Fight): Promise<void> {
    const { stage, sound } = this, events = after.events
    let out: string | null = null
    const home = async () => { if (out) { const her = out; out = null; await stage.backHome(her) } }
    /** Every event of one kind from here on, in a row. */
    const run = <K extends BattleEvent['kind']>(from: number, ...kinds: K[]): Of<K>[] => { const all: Of<K>[] = []; for (let j = from; j < events.length && (kinds as string[]).includes(events[j]!.kind); j++) all.push(events[j] as Of<K>); return all }
    for (let i = 0; i < events.length; i++) {
      const e = events[i]!
      if (e.kind !== 'hit' && e.kind !== 'break' && e.kind !== 'beaten') await home()
      switch (e.kind) {
        case 'act': {
          sound.play('effect/turn.confirm')
          this.patch((f) => { const h = f.heroines.find((x) => x.id === e.id)!; h.focus -= e.focus; h.sp -= e.sp ?? 0; if (e.do === 'guard') h.guard = true })
          if (e.do === 'guard') { sound.play('effect/guard.up'); this.say('guard', { her: e.id }); await stage.braces(e.id); break }
          if (!e.with) break
          const next = events[i + 1], foe = next?.kind === 'hit' ? next.id : after.foes[0]!.id, everyone = e.skill && SKILLS[e.skill].to === 'foes'
          out = e.id
          await stage.approach(e.id, e.with, e.focus, foe)
          const chain = run(i + 1, 'hit', 'break', 'beaten')
          if (everyone || chain.some((x) => x.kind === 'hit' && x.jumped)) { await this.sweep(chain); i += chain.length }
          break
        }
        case 'hit': await this.hits(e); break
        case 'break': await this.breaks([e]); break
        case 'beaten': this.say('beaten'); sound.play('effect/foe.down'); await stage.beaten(e.id); break
        case 'round':
          if (e.round === after.round) this.patch((f) => { Object.assign(f, { round: after.round, turns: after.turns, upcoming: after.upcoming, turn: 0 }); for (const x of f.foes) x.intent = after.foes.find((y) => y.id === x.id)!.intent; for (const h of f.heroines) { h.might = Math.max(0, h.might - 1); h.dares = Math.max(0, h.dares - 1) } })
          break
        case 'crown':
          sound.play('effect/crown.ring'); sound.layers(2); this.say('crown')
          this.patch((f) => { f.crown = true })
          await stage.crownArrives()
          await this.lesson('crown')
          break
        case 'turn':
          this.patch((f) => { const h = f.heroines.find((x) => x.id === e.id)!; if (f.crown && e.focus > h.focus) sound.play('effect/focus.gain'); h.focus = e.focus; h.guard = false; f.turn = Math.max(0, f.turns.indexOf(e.id)) })
          stage.relax(e.id)
          sound.play('effect/turn.hers')
          break
        case 'back':
          sound.play('effect/foe.back'); sound.layers(3); this.say('back')
          this.patch((f) => { const x = f.foes.find((y) => y.id === e.id)!; x.broken = 0; x.shield = x.maxShield })
          await stage.comesBack(e.id)
          break
        case 'skip':
          this.turnOf(e.id)
          if (e.why === 'eating') { this.say('eating'); this.patch((f) => { f.foes.find((x) => x.id === e.id)!.eating-- }); await stage.eats(e.id) } else await stage.wait(160)
          break
        case 'move': this.turnOf(e.id); if (e.intent.move === 'eel') await this.eel(e, run(i + 1, 'hurt', 'kneel').filter((x) => x.kind === 'hurt')); else await this.foeMoves(e, events[i + 1]); break
        case 'hurt': break
        case 'heal': {
          const all = run(i, 'heal'); i += all.length - 1
          sound.play('effect/heal'); this.say('heal')
          void stage.wait(180).then(() => { this.patch((f) => { for (const h of all) f.heroines.find((x) => x.id === h.id)!.hp += h.amount }); for (const h of all) this.show(h.id, `+${h.amount}`, 'heal') })
          await stage.heals(e.by, all.map((h) => h.id))
          break
        }
        case 'might': {
          const all = run(i, 'might'); i += all.length - 1
          sound.play('effect/buff'); this.say('might')
          this.patch((f) => { for (const h of all) f.heroines.find((x) => x.id === h.id)!.might = h.rounds })
          await stage.cheers(e.by, all.map((h) => h.id))
          break
        }
        case 'dares':
          sound.play('effect/guard.up'); this.say('dares')
          this.patch((f) => { f.heroines.find((x) => x.id === e.id)!.dares = e.rounds; for (const x of f.foes) if (e.foes.includes(x.id) && x.intent && 'target' in x.intent) x.intent = { ...x.intent, target: e.id } })
          await stage.braces(e.id)
          break
        case 'soaked': this.wets(e.ids, true); break
        case 'guest':
          sound.play('effect/crown.ring'); this.say('guest')
          this.patch((f) => { f.guest = e.rounds })
          await stage.guestComes()
          break
        case 'towel':
          sound.play('effect/splash'); this.say('towel')
          void stage.wait(330).then(() => { this.patch((f) => { f.foes.find((x) => x.id === e.id)!.hp -= e.amount; f.guest = e.left }); this.show(e.id, String(e.amount), 'plain') })
          await stage.towels(e.id, !e.left)
          break
        case 'zapped':
          this.say('zapped'); stage.zapped(e.id)
          this.patch((f) => { const x = f.foes.find((y) => y.id === e.id)!; x.shield = e.shield; x.soaked = false }); this.damp(this.shown.fight)
          this.show(e.id, 'Bzzt!', 'weak')
          await stage.wait(300)
          break
        case 'kneel':
          sound.play('effect/kneel')
          if (after.heroines.length > 1) this.say('kneel', { her: e.id })
          await stage.kneels(e.id)
          break
        case 'over':
          sound.music(e.won ? 'music/won' : 'music/lost')
          this.say(e.won ? 'won' : 'lost')
          await stage.ends(e.won)
      }
    }
    await home()
    if (!after.over) await stage.settles()
  }

  /** One skill, every foe: the hits run along the line, and whoever Breaks does it together. */
  private async sweep(all: readonly Of<'hit' | 'break' | 'beaten'>[]): Promise<void> {
    const { stage } = this, landing: Promise<void>[] = []
    for (const e of all) if (e.kind === 'hit') { landing.push(this.hits(e, true)); await stage.wait(110) }
    await Promise.all(landing)
    // The first time lightning goes looking, there's time to see where it went.
    if (all.some((e) => e.kind === 'hit' && e.jumped)) { this.say('jumped'); await this.lesson('jumped', 1500) }
    const broken = all.filter((e) => e.kind === 'break')
    if (broken.length) await this.breaks(broken)
    for (const e of all) if (e.kind === 'beaten') { this.sound.play('effect/foe.down'); this.say('beaten'); await stage.beaten(e.id) }
  }

  private async breaks(all: readonly Of<'break'>[]): Promise<void> {
    const { stage, sound } = this, wet = all.some((e) => e.raised) && this.o.script === 'street'
    sound.hush(330); sound.play('effect/break')
    this.patch((f) => { for (const e of all) Object.assign(f.foes.find((y) => y.id === e.id)!, { broken: 2, shield: 0, intent: null, raised: 0, aim: null, eating: 0 }) })
    this.set({ pops: [] })
    for (const e of all) this.show(e.id, 'BREAK', 'word')
    this.say(all.length > 1 ? 'many' : wet ? 'soaked' : 'broke')
    if (wet) void stage.wait(520).then(() => sound.play('effect/splash'))
    await stage.breaks(all.map((e) => e.id))
    sound.layers(4)
    await this.lesson('break')
  }

  private async hits(e: Of<'hit'>, among = false): Promise<void> {
    const { stage, sound } = this
    if (e.jumped && this.struck && this.struck !== e.id) await stage.jumps(this.struck, e.id); else if (!e.jumped) this.struck = e.id
    const before = this.shown.fight.foes.find((f) => f.id === e.id)!, plank = e.weak && e.shield < before.shield
    if (!among || before.id === this.shown.fight.foes.find((f) => f.hp > 0)?.id) sound.play(`effect/${isArm(e.with) ? 'hit' : 'cast'}.${e.with}`)
    void stage.wait(isArm(e.with) ? 0 : 160).then(() => {
      sound.play(e.weak || e.broken ? 'effect/hit.weak' : 'effect/hit.dull')
      if (plank) sound.play(`effect/shield.chip.${Math.min(4, 4 - e.shield)}` as SoundSlot)
      this.patch((f) => { const x = f.foes.find((y) => y.id === e.id)!; x.hp = Math.max(0, x.hp - e.amount); x.shield = e.shield; if (e.soaked) x.soaked = false; if (e.weak && x.weak.includes(e.with) && !x.known.includes(e.with)) x.known.push(e.with) })
      if (e.soaked) this.damp(this.shown.fight)
      this.show(e.id, String(e.amount), e.broken ? 'big' : e.weak ? 'weak' : 'plain')
    })
    if (e.jumped) { await stage.wait(150); return }
    if (e.broken) this.say('hurtHer')
    else if (plank && e.shield) this.say('chip', { left: e.shield })
    else if (!e.weak) this.say('bounced')
    await stage.hit(e.by, e.id, { kind: e.with, weak: e.weak, broken: e.broken, plank })
    if (!e.broken && !among) await this.lesson(e.weak ? 'chip' : 'bounced')
  }

  /** Gerald, and everybody who was standing in it. */
  private async eel(e: Of<'move'>, hurts: readonly Of<'hurt'>[]): Promise<void> {
    const { stage, sound } = this, wet = this.shown.fight.heroines.some((h) => h.soaked)
    this.say('eel')
    const moving = stage.eels(e.id, wet)
    await stage.wait(380)
    sound.play('effect/foe.blow')
    this.patch((f) => { Object.assign(f.foes.find((x) => x.id === e.id)!, { raised: 0 }); for (const x of hurts) { const h = f.heroines.find((y) => y.id === x.id)!; h.hp = Math.max(0, h.hp - x.amount); h.soaked = false } })
    this.damp(this.shown.fight)
    for (const x of hurts) { stage.hurts(x.id, 0.3); this.show(x.id, x.guarded ? `Held it! ${x.amount}` : String(x.amount), x.guarded ? 'held' : 'hurt') }
    await moving
  }

  private async foeMoves(e: Of<'move'>, next: BattleEvent | undefined): Promise<void> {
    const { stage, sound } = this, { intent } = e, mine = (f: Fight) => f.foes.find((x) => x.id === e.id)!
    switch (intent.move) {
      case 'lift':
        sound.play('effect/foe.windup'); this.say('lift')
        this.patch((f) => { mine(f).raised = intent.rounds })
        await stage.lifts(e.id)
        return this.lesson('lift')
      case 'hold':
        sound.play('effect/foe.windup'); this.say('hold')
        this.patch((f) => { mine(f).raised-- })
        await stage.holds(e.id)
        return this.lesson('hold')
      case 'heave':
        sound.play('effect/foe.windup'); this.say('heave', { her: intent.target })
        this.patch((f) => { Object.assign(mine(f), { raised: 1, aim: intent.target }) })
        await stage.heaves(e.id, intent.target)
        return this.lesson('heave')
    }
    if (intent.move === 'fish') {
      sound.play('effect/foe.windup'); this.say('fish')
      this.patch((f) => { mine(f).raised = 1 })
      await stage.fishes(e.id)
      return this.lesson('fish')
    }
    if (intent.move === 'eel') return
    const heavy = intent.move === 'trough' || intent.move === 'barrel'
    this.say(intent.move)
    const moving = intent.move === 'trough' ? stage.throws(e.id, intent.target) : intent.move === 'barrel' ? stage.throwsBarrel(e.id, intent.target) : stage.shoves(e.id, intent.target)
    await stage.wait(heavy ? 330 : 230)
    const guarded = next?.kind === 'hurt' && next.guarded
    sound.play('effect/foe.blow'); sound.play(intent.move === 'trough' ? 'effect/splash' : guarded ? 'effect/guard.hit' : 'effect/hurt')
    if (next?.kind === 'hurt') {
      this.patch((f) => { const h = f.heroines.find((x) => x.id === next.id)!; h.hp = Math.max(0, h.hp - next.amount); if (heavy) Object.assign(mine(f), { raised: 0, aim: null }) })
      this.show(next.id, guarded ? `Held it! ${next.amount}` : String(next.amount), guarded ? 'held' : 'hurt')
    }
    await moving
  }

  private damp(f: Fight): void { this.stage.drips([...f.heroines, ...f.foes].filter((u) => u.soaked && u.hp > 0).map((u) => u.id)) }
  /** Who's wet changes, on the cards and on the stage. */
  private wets(ids: readonly string[], soaked: boolean): void { this.patch((f) => { for (const u of [...f.heroines, ...f.foes]) if (ids.includes(u.id)) u.soaked = soaked }); this.damp(this.shown.fight) }
  private turnOf(id: string): void { this.patch((f) => { f.turn = Math.max(0, f.turns.indexOf(id)) }) }
  private patch(change: (f: Fight) => void): void { const fight = structuredClone(this.shown.fight); change(fight); this.set({ fight }) }
  private show(on: string, text: string, tone: Pop['tone']): void {
    const p: Pop = { key: ++this.pop, on, text, tone }
    this.set({ pops: [...this.shown.pops.slice(-9), p] })
  }
  private line(cue: Cue, her?: string, left?: number): string | undefined {
    const l = this.script[cue]
    if (l === undefined) return undefined
    let text: string
    if (typeof l === 'string') text = l
    else { const i = left ?? this.said.get(cue) ?? 0; if (left === undefined) this.said.set(cue, (i + 1) % l.length); text = l[Math.min(i, l.length - 1)]! }
    return text.replaceAll('{her}', (her && this.o.name?.(her)) || 'She')
  }
  private say(cue: Cue, o: { her?: string; left?: number } = {}): void { const line = this.line(cue, o.her, o.left); if (line) this.set({ line }) }
  /** Holds a new idea on screen the first time it matters, at any speed. */
  private lesson(key: string, ms = this.o.script === 'street' ? 1300 : 650): Promise<void> {
    if (this.o.again || this.taught.has(key)) return Promise.resolve()
    this.taught.add(key)
    // The first fight takes its time. By the road she's met most of it.
    return new Promise((done) => setTimeout(done, this.o.lesson ?? ms))
  }
}
export const herTurn = (s: Shown) => (s.busy ? null : actorOf(s.fight))
