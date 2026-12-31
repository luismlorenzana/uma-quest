// Plays what the rules say happened, in order, on the stage and in words. It keeps the copy of the fight that the screen shows, and
// works nothing out: `follow` moves the copy on one event at a time, and every number on the screen is an event's.
import { actorOf, cueOf, encounterOf, follow, handsOf, isArm, SKILLS, step, type Arm, type BattleEvent, type Fight, type Foe, type Heroine, type Intent, type Kind, type Move, type Stat, type Trouble } from '@quest/rules/battle'
import type { Lines, When } from './lines'
import type { SoundSlot, Sounds } from './sound'
import type { Cue } from './words'

/** What a foe can hold up, and what it looks like. The first five are the first foes', one a kingdom. */
export type Raised = 'trough' | 'breath' | 'runup' | 'vanish' | 'note' | 'barrel' | 'eel' | 'hammer' | 'claim'
export type Glow = 'heal' | 'might' | 'guard' | 'haste' | 'less' | 'focus' | 'charm' | 'trouble' | 'crown'
export interface Landing { kind: Kind; weak: boolean; broken: boolean; chipped: boolean; crit?: boolean; pace?: number }
/** What the director needs of a stage. ./stage/FightStage is the one with everything, and ./stage/FlatStage works on any phone. */
export interface Stage {
  wait(ms: number): Promise<void>
  /** Nothing moves under your thumb: the camera's at rest. */
  settles(): Promise<void>
  crownArrives(): Promise<void>
  shines(light: number): void
  crownGives(to: string): Promise<void>
  crownTaken(by: string): Promise<void>
  approach(id: string, kind: Kind, focus: number, foe: string): Promise<void>
  hit(id: string, foe: string, h: Landing): Promise<void>
  home(id: string): Promise<void>
  braces(id: string): Promise<void>
  relax(id: string): void
  glows(whom: readonly string[], what: Glow, by?: string): Promise<void>
  flourish(id: string): Promise<void>
  strike(id: string, foe: string): Promise<void>
  crownsAll(ids: readonly string[]): Promise<void>
  breaks(foes: readonly string[]): Promise<void>
  back(foe: string, shield: number): Promise<void>
  beaten(foe: string): Promise<void>
  /** One of the Dimmed, beaten: she comes apart where she stood. Nobody else ever does (docs/foes.md, "The Dimmed"). */
  comesApart(foe: string): Promise<void>
  goes(foe: string, to: string): Promise<void>
  beckons(foe: string, at?: string): Promise<void>
  raises(foe: string, what: Raised, at?: string): Promise<void>
  holds(foe: string): Promise<void>
  lands(foe: string, what: Raised, at: readonly string[]): Promise<void>
  hurts(id: string, far: number): void
  kneels(id: string): Promise<void>
  stands(id: string): Promise<void>
  takes(foe: string, id: string): Promise<void>
  frees(id: string): Promise<void>
  hides(foe: string, on: boolean): void
  vanishes(foe: string): Promise<void>
  wears(faces: readonly { id: string; who: string; arm: Arm }[]): Promise<void>
  chips(foe: string): void
  eats(foe: string): Promise<void>
  drips(ids: readonly string[]): void
  jumps(from: string, to: string): Promise<void>
  guest(on: boolean): Promise<void>
  towels(foe: string): Promise<void>
  ends(won: boolean): Promise<void>
  /** Ten side by side: her partner comes into her place in the front row. */
  swaps(id: string, partner: string): Promise<void>
}
/** Which big move is hers. The first foe on each kingdom's street has her own. */
export function raisedOf(f: Pick<Foe, 'look' | 'power'>): Raised {
  if (f.look === 'bruiser') return f.power === 'ember' ? 'breath' : f.power === 'fang' ? 'runup' : f.power === 'umbral' ? 'vanish' : f.power === 'dominion' ? 'note' : 'trough'
  return f.look === 'sergeant' ? 'barrel' : f.look === 'brewer' ? 'eel' : f.look === 'dragon' || f.look === 'bride' ? 'claim' : 'hammer'
}

export type Tone = 'break' | 'plain' | 'weak' | 'big' | 'hurt' | 'held' | 'heal' | 'word' | 'sum'
export interface Pop { key: number; on: string; text: string; tone: Tone }
export interface Shown {
  /** The fight as far as it's been played: moved on event by event while `busy`. */
  fight: Fight
  busy: boolean
  /** The storyteller's line. */
  line: string
  pops: readonly Pop[]
  /** Somebody's saying something, on her feet or off them. */
  says: { who: string; line: string; key: number } | null
  /** One big thing, named across the screen while it happens. */
  title: { text: string; by?: string } | null
}
export interface DirectorOptions {
  lines: Lines
  sounds: Sounds
  /** Not the first try: she knows the way it goes. */
  again?: boolean
  /** What's been explained already, in any fight. */
  taught?: readonly string[]
  onTaught?: (what: string) => void
  /** Something you'd feel, on a phone that can buzz. */
  onFelt?: (what: 'break' | 'hurt') => void
  /** How long a new idea holds the screen the first time, in ms. */
  lesson?: number
}
type Of<K extends BattleEvent['kind']> = Extract<BattleEvent, { kind: K }>
const isOf = <K extends BattleEvent['kind']>(e: BattleEvent | undefined, ...kinds: K[]): e is Of<K> => !!e && (kinds as string[]).includes(e.kind)

/** What can happen while she's still over there, swinging. Anything else sends her home first. */
const BLOW: readonly BattleEvent['kind'][] = ['hit', 'chip', 'break', 'beaten', 'shares', 'spill', 'spotted', 'struck', 'gone', 'unmasked', 'answered', 'freed', 'ring', 'found', 'focus', 'shown', 'untraded', 'shrugs', 'trouble', 'shift', 'objected', 'clause', 'sends', 'moves', 'delayed']
/** And while a foe is. */
const HERS_IT_LANDS_ON: readonly BattleEvent['kind'][] = ['covers', 'kept', 'knocked', 'hurt', 'miss', 'decoyed', 'still-up', 'kneel', 'stand', 'shift', 'focus', 'ring', 'taken', 'hit', 'chip', 'break', 'beaten', 'light']
const STAT_WORDS: Readonly<Record<Stat, string>> = { might: 'Might', ward: 'Guard', haste: 'Haste' }
export const TROUBLE_WORDS: Readonly<Record<Trouble, string>> = { flustered: 'Flustered', smitten: 'Smitten', tipsy: 'Tipsy', unbuckled: 'Unbuckled', dozing: 'Dozing' }

export class Director {
  private shown: Shown
  private real: Fight
  private readonly listeners = new Set<() => void>()
  private readonly taught: Set<string>
  private readonly lesson1: boolean
  /** The Dimmed: the storyteller stops (docs/foes.md, "The Dimmed"). */
  private readonly hushed: boolean
  /** The allies who've had their say. */
  private readonly allied = new Set<string>()
  private key = 0
  /** Whoever isn't at home: she's gone over to the other side. */
  private out: string | null = null
  /** Who the lightning hit first. */
  private struck: string | null = null
  /** Which line's the biggest thing this move does, so nothing smaller talks over it. */
  private big: Cue | null = null

  constructor(fight: Fight, private readonly stage: Stage, private readonly o: DirectorOptions) {
    this.real = fight
    this.taught = new Set(o.taught)
    this.lesson1 = fight.order.encounter.startsWith('first.')
    this.hushed = isHushed(fight)
    const { opening, floor } = encounterOf(fight.order), her = fight.heroines[0]!.id
    const first: Cue = fight.moves.length ? 'resumed' : o.again ? 'again' : fight.foes.some((f) => f.eating) ? 'pie' : opening !== 'face' ? opening : floor === 'everybody' ? 'flooded' : floor === 'foes' ? 'wet' : 'opening'
    this.shown = { fight, busy: false, line: this.hushed ? '' : o.lines.tells(first, { her }) ?? '', pops: [], says: null, title: null }
  }

  readonly subscribe = (listener: () => void): (() => void) => { this.listeners.add(listener); return () => this.listeners.delete(listener) }
  readonly snapshot = (): Shown => this.shown
  private set(change: Partial<Shown>): void { this.shown = { ...this.shown, ...change }; for (const l of this.listeners) l() }

  /** Whatever the foes did before anybody could choose: when they saw you first. */
  async opens(): Promise<void> {
    const s = this.real
    if (s.moves.length || !s.events.some((e) => e.kind === 'move')) return
    const start = structuredClone(s), { vitals } = s.order
    for (const h of start.heroines) h.hp = vitals?.[h.id]?.hp ?? h.maxHp
    this.set({ busy: true, fight: start })
    // What the round began with is on the screen already.
    await this.play(s, s.events.filter((e) => !isOf(e, 'round', 'light', 'soaked', 'faces', 'clause', 'shown')))
  }

  /** Makes a move and plays what comes of it. False when it's too soon or the rules refuse. */
  async act(move: Move): Promise<boolean> {
    if (this.shown.busy) return false
    const before = this.real, after = step(before, move)
    if (after === before) return false
    this.real = after
    this.set({ busy: true, fight: structuredClone(before) })
    await this.play(after, after.events)
    if (!after.over && this.lesson1 && after.foes.some((f) => f.broken && f.hp > 0)) this.tell('now')
    return true
  }

  private async play(after: Fight, events: readonly BattleEvent[]): Promise<void> {
    this.big = cueOf({ events: [...events] })?.line ?? null
    for (let i = 0; i < events.length;) i += await this.one(events, i, after)
    await this.homeward()
    if (!after.over) await this.stage.settles()
    this.stage.drips([...after.heroines, ...after.foes].filter((u) => u.soaked && u.hp > 0).map((u) => u.id))
    this.set({ busy: false, fight: after, title: null, says: after.over ? this.shown.says : null })
  }
  private async homeward(): Promise<void> { if (this.out) { const id = this.out; this.out = null; await this.stage.home(id) } }

  /** Plays the event at `i`, and any that belong with it. Says how many that was. */
  private async one(events: readonly BattleEvent[], i: number, after: Fight): Promise<number> {
    const { stage, o: { sounds } } = this, e = events[i]!, hers = this.out !== null && this.her(this.out)
    if (this.out && !(hers ? BLOW : HERS_IT_LANDS_ON).includes(e.kind)) await this.homeward()
    /** The rest of the same thing, happening to somebody else. */
    const run = <K extends BattleEvent['kind']>(...kinds: K[]): Of<K>[] => { const all: Of<K>[] = []; for (let j = i; j < events.length && isOf(events[j], ...kinds); j++) all.push(events[j] as Of<K>); return all }
    switch (e.kind) {
      case 'act': return this.acts(events, i, e, after)
      case 'hit': case 'chip': case 'shares': case 'spill': return this.blows(events, i, after)
      case 'break': { const all = run('break'); await this.breaks(all, after); return all.length }
      case 'beaten': {
        this.follow(e, after); sounds.play('effect/foe.down'); this.tell('beaten')
        // A foe is never killed: she sits down where she is. Only the Dimmed come apart.
        if (after.foes.find((f) => f.id === e.id)?.look === 'dimmed') await stage.comesApart(e.id); else await stage.beaten(e.id)
        return 1
      }

      // --- the round ---
      case 'round': this.follow(e, after); return 1
      case 'turn': this.follow(e, after); stage.relax(e.id); sounds.play('effect/turn.hers'); return 1
      case 'crown':
        sounds.play('effect/crown.ring'); sounds.layers(2); this.tell('crown'); this.follow(e, after)
        await stage.crownArrives()
        await this.lesson('crown')
        return 1
      case 'light': {
        const was = this.shown.fight.light
        this.follow(e, after); stage.shines(e.light)
        if (e.light > was && e.light >= 2) { this.tell('bright'); await this.lesson('bright', 1400) }
        return 1
      }
      case 'back': sounds.play('effect/foe.back'); sounds.layers(3); this.tell('back'); this.follow(e, after); await stage.back(e.id, this.foe(e.id)!.shield); return 1
      case 'skip':
        this.follow(e, after)
        if (e.why === 'eating') { this.tell('eating'); await stage.eats(e.id) } else { if (e.why !== 'broken') this.pop(e.id, TROUBLE_WORDS[e.why as Trouble], 'word'); await stage.wait(e.why === 'broken' ? 160 : 420) }
        return 1

      // --- a foe's turn ---
      case 'move': return this.moves(events, i, e, after)
      case 'covers': this.tell('stepped-in', { who: e.id, whom: e.whom }); this.follow(e, after); this.pop(e.id, 'Behind me!', 'held'); await stage.glows([e.id], 'guard'); return 1
      case 'hurt': {
        const all = run('hurt')
        sounds.play('effect/foe.blow')
        for (const h of all) { this.follow(h, after); stage.hurts(h.id, h.guarded ? 0.15 : h.amount > this.hero(h.id).maxHp * 0.3 ? 0.6 : 0.35); this.pop(h.id, h.guarded ? `Held it! ${h.amount}` : String(h.amount), h.guarded ? 'held' : 'hurt') }
        sounds.play(all.some((h) => h.guarded) ? 'effect/guard.hit' : 'effect/hurt')
        this.o.onFelt?.('hurt')
        await stage.wait(180)
        return all.length
      }
      case 'still-up': this.follow(e, after); this.pop(e.id, 'Still up!', 'held'); await stage.wait(300); return 1
      case 'kneel':
        sounds.play('effect/kneel'); this.follow(e, after)
        if (after.heroines.length > 1) { this.tell('kneel', { who: e.id }); this.cry(e.id, 'fall') }
        await stage.kneels(e.id)
        return 1
      case 'stand': sounds.play('effect/stand'); this.follow(e, after); this.tell('stand', { who: e.by, whom: e.id }); this.cry(e.id, 'rise'); await stage.stands(e.id); return 1
      case 'miss': this.follow(e, after); this.tell('miss', { who: e.id, whom: e.by }); this.pop(e.id, 'Missed', 'word'); await stage.wait(320); return 1
      case 'decoyed': this.follow(e, after); this.pop(e.by, 'Wrong one!', 'word'); await stage.wait(420); return 1
      case 'kept': this.follow(e, after); this.tell('kept', { who: e.id, whom: e.from }); this.pop(e.id, 'Not today!', 'held'); await stage.braces(e.id); return 1
      case 'knocked': this.follow(e, after); this.tell('knocked', { who: e.by }); await stage.crownTaken(e.by); await this.lesson('knocked'); return 1

      // --- better, worse, and what's the matter ---
      case 'heal': {
        const all = run('heal'), whom = all.filter((h) => h.amount).map((h) => h.id)
        sounds.play('effect/heal'); this.tell('heal')
        for (const h of all) { this.follow(h, after); if (h.amount) this.pop(h.id, `+${h.amount}`, 'heal') }
        if (whom.length) await stage.glows(whom, 'heal', e.by)
        else { this.pop(e.id, 'Nothing', 'word'); await stage.wait(300) }
        return all.length
      }
      case 'shift': {
        const all = run('shift').filter((x) => x.stat === e.stat && Math.sign(x.rounds) === Math.sign(e.rounds)), { stat, rounds } = e, up = rounds > 0
        const same = all.length === run('shift').length ? all : [e]
        sounds.play(up ? 'effect/buff' : 'effect/debuff')
        if (up) this.tell('might')
        for (const x of same) { this.follow(x, after); this.pop(x.id, `${STAT_WORDS[stat]} ${up ? 'up' : rounds ? 'down' : 'back'}`, up ? 'heal' : 'word') }
        await stage.glows(same.map((x) => x.id), !up ? 'less' : stat === 'might' ? 'might' : stat === 'ward' ? 'guard' : 'haste', this.out ? undefined : e.by)
        return same.length
      }
      case 'trouble': {
        const all = run('trouble')
        for (const x of all) { this.follow(x, after); this.pop(x.id, TROUBLE_WORDS[x.is], 'word') }
        await stage.glows(all.map((x) => x.id), e.is === 'smitten' ? 'charm' : 'trouble')
        return all.length
      }
      case 'shrugs': this.follow(e, after); this.pop(e.id, 'No, thank you', 'word'); await stage.wait(220); return 1
      case 'cleared': this.follow(e, after); this.pop(e.id, 'Better', 'heal'); await stage.glows([e.id], 'heal'); return 1
      case 'cushioned': { const all = run('cushioned'); for (const x of all) this.follow(x, after); await stage.glows(all.map((x) => x.id), 'guard'); return all.length }
      case 'focus': sounds.play('effect/focus.gain'); this.follow(e, after); this.pop(e.id, `Focus ${e.focus}`, 'heal'); if (e.by !== e.id && !this.out) await stage.glows([e.id], 'focus'); return 1
      case 'ring': sounds.play('effect/flourish.ready'); this.follow(e, after); this.pop(e.id, 'Flourish!', 'heal'); await this.lesson('ring', 900); return 1
      case 'gives': sounds.play('effect/crown.give'); await stage.crownGives(e.to); this.follow(e, after); this.pop(e.to, `Focus ${e.focus}`, 'heal'); this.tell('gives', { who: e.to }); return 1
      case 'dares':
        sounds.play('effect/guard.up'); this.tell('dares'); this.follow(e, after)
        await stage.braces(e.id)
        return 1
      case 'follows': {
        this.follow(e, after); this.pop(e.id, 'Got your back!', 'held')
        const next = events[i + 1]
        if (isOf(next, 'hit')) { this.out = e.id; await stage.approach(e.id, next.with, 0, next.id) }
        return 1
      }
      case 'sends': this.follow(e, after); this.pop(e.whom, 'You next!', 'heal'); return 1
      case 'again': this.follow(e, after); this.pop(e.id, 'Again!', 'heal'); await stage.wait(200); return 1
      case 'moves': this.follow(e, after); this.pop(e.id, e.to === 'last' ? 'Last' : 'Next', 'word'); if (!this.out) await stage.wait(260); return 1
      case 'delayed': this.follow(e, after); this.pop(e.id, 'Not now, dear', 'word'); await stage.wait(300); return 1

      // --- the hooks ---
      case 'dared': this.hook('dared', e.by, e.id); this.follow(e, after); this.pop(e.id, 'Dared', 'word'); await stage.wait(260); return 1
      case 'answered': this.follow(e, after); this.pop(e.id, 'So there!', 'held'); this.say(e.by, this.o.lines.foe(this.foe(e.by)!, 'answered')); return 1
      case 'offered': this.hook('offered', e.by, e.id); this.follow(e, after); this.pop(e.id, 'Sign here…', 'word'); await stage.wait(320); return 1
      case 'signed': this.follow(e, after); this.pop(e.id, 'Signed!', 'word'); await stage.glows([e.id], 'charm'); return 1
      case 'collects': this.follow(e, after); this.hook('collects', e.by ?? undefined, e.id); this.pop(e.id, e.by ? 'Time to pay' : 'Nobody to pay', e.by ? 'word' : 'heal'); if (e.by) { this.out = e.by; await stage.goes(e.by, e.id) } else await stage.wait(420); return 1
      case 'clause': sounds.play('effect/clause'); this.follow(e, after); this.pop(e.id, 'Clause!', 'word'); await stage.wait(300); return 1
      case 'struck': this.follow(e, after); this.pop(e.id, 'Struck out!', 'weak'); if (!this.out) await stage.wait(260); return 1
      case 'taken': this.hook('taken', e.by, e.id); this.out = null; this.follow(e, after); await stage.takes(e.by, e.id); void stage.home(e.by); return 1
      case 'freed': this.follow(e, after); this.pop(e.id, 'Put me down!', 'held'); void stage.frees(e.id); return 1
      case 'objected': this.follow(e, after); this.tell('objected', { who: e.by, whom: e.id }); this.pop(e.id, 'Objection!', 'word'); return 1
      case 'traded': this.follow(e, after); this.tell('traded', { who: e.ids[0], whom: e.ids[1] }); for (const id of e.ids) this.pop(id, 'Swapped', 'word'); await stage.glows(e.ids, 'trouble'); return 1
      case 'untraded': this.follow(e, after); for (const id of e.ids) this.pop(id, 'Hers again', 'heal'); return 1
      case 'song': this.follow(e, after); if (e.song) this.hook('song', e.by); this.pop(e.by, e.song === 'slow-first' ? 'The slow go first' : e.song ? 'Nothing heals' : 'The song stops', 'word'); await stage.wait(320); return 1
      case 'tended': this.follow(e, after); if (e.amount) { this.pop(e.id, `+${e.amount}`, 'heal'); await stage.glows([e.id], 'heal') } return 1
      case 'hides': this.follow(e, after); stage.hides(e.id, true); this.pop(e.id, 'Gone!', 'word'); await stage.wait(320); return 1
      case 'spotted': this.follow(e, after); stage.hides(e.id, false); this.tell('spotted', { who: e.by, whom: e.id }); this.pop(e.id, 'There she is!', 'weak'); return 1
      case 'faces': {
        this.follow(e, after)
        await stage.wears(e.ids.flatMap((id) => { const { guise } = this.foe(id)!; return guise ? [{ id, ...guise }] : [] }))
        return 1
      }
      case 'gone': this.follow(e, after); this.tell('gone', { who: e.by }); this.pop(e.id, 'Only smoke', 'word'); await stage.vanishes(e.id); return 1
      case 'unmasked': {
        const copies = this.shown.fight.foes.filter((f) => f.guise && f.id !== e.id && f.hp > 0)
        this.follow(e, after); this.tell('unmasked', { who: e.by, whom: e.id }); this.pop(e.id, 'It’s her!', 'weak')
        await Promise.all(copies.map((f) => stage.vanishes(f.id)))
        return 1
      }
      case 'chase': this.follow(e, after); this.pop(e.id, 'They’re after her!', 'word'); await stage.wait(240); return 1
      case 'lunch': this.follow(e, after); this.tell('lunch'); await Promise.all(e.foes.map((f) => stage.eats(f))); return 1
      case 'changes': this.follow(e, after); this.tell('changes', { who: e.id }); this.say(e.id, this.o.lines.foe(this.foe(e.id)!, 'flirt')); await stage.beckons(e.id); await stage.wait(500); return 1
      case 'shown': this.follow(e, after); this.pop(e.id, 'Seen through', 'weak'); if (!this.out) await stage.wait(200); return 1
      case 'found': this.follow(e, after); this.pop(e.by, 'Ooh!', 'heal'); return 1

      // --- wet ---
      case 'soaked': this.follow(e, after); this.damp(); return 1

      // --- ten side by side, and the castle's wall ---
      case 'tag': this.follow(e, after); await stage.swaps(e.id, e.partner); this.pop(e.partner, 'Tag!', 'heal'); await stage.wait(260); return 1
      case 'rests': this.follow(e, after); return 1
      case 'rammed': this.follow(e, after); this.pop(e.by, e.guarded ? `Gate −${e.amount}, held` : `Gate −${e.amount}`, e.guarded ? 'held' : 'hurt'); await stage.wait(260); return 1
      case 'guards-gate': this.follow(e, after); this.pop(e.id, 'On the gate', 'held'); await stage.braces(e.id); return 1
      case 'zapped': this.tell('zapped'); this.follow(e, after); this.damp(); stage.chips(e.id); this.pop(e.id, 'Bzzt!', 'weak'); await stage.wait(300); return 1
      case 'guest': sounds.play('effect/crown.ring'); this.tell('guest'); this.follow(e, after); await stage.guest(true); return 1
      case 'towel':
        sounds.play('effect/splash'); this.tell('towel')
        await stage.towels(e.id)
        this.follow(e, after); this.pop(e.id, String(e.amount), 'plain')
        if (!e.left) await stage.guest(false)
        return 1
      // Act IV: an ally's help at the end of the round (docs/foes.md, "Allies").
      case 'ally': {
        const had = this.shown.fight.foes.find((f) => f.id === e.id)?.shield ?? 0
        sounds.play('effect/crown.ring'); this.follow(e, after)
        // Her own line, the first time she helps, if the story's written one.
        const line = this.hushed || this.allied.has(e.slot) ? undefined : this.o.lines.foe({ slot: e.slot }, 'ally')
        this.allied.add(e.slot)
        if (line) this.set({ line })
        if (e.shield < had) stage.chips(e.id)
        this.pop(e.id, `Ally ${e.amount}`, 'plain'); await stage.wait(300)
        return 1
      }

      case 'over':
        sounds.music(e.won ? 'music/won' : 'music/lost'); this.follow(e, after)
        this.tell(e.won ? 'won' : 'lost', { whom: after.heroines[0]!.id })
        if (e.won) this.cry(after.heroines.find((h) => h.hp > 0)!.id, 'win')
        await stage.ends(e.won)
        return 1
    }
  }

  // --- her turn ------------------------------------------------------------------------------------------------------------

  private async acts(events: readonly BattleEvent[], i: number, e: Of<'act'>, after: Fight): Promise<number> {
    const { stage, o: { sounds, lines } } = this, big = e.do === 'strike' || (e.focus >= 3 && !!e.with)
    sounds.play('effect/turn.confirm'); this.follow(e, after)
    if (e.do === 'guard') { sounds.play('effect/guard.up'); this.tell('guard', { her: e.id }); await stage.braces(e.id); return 1 }
    if (e.do === 'flourish') {
      sounds.play('effect/flourish.go'); this.tell('flourish', { who: e.id })
      this.set({ title: { text: lines.gift(this.hero(e.id).gift), by: e.id } }); this.cry(e.id, 'finisher')
      await stage.flourish(e.id)
      this.set({ title: null })
      return 1
    }
    if (e.do === 'party-crown') {
      this.tell('party-crown', { who: e.id }); this.set({ title: { text: 'All five at once' } })
      await stage.crownsAll(after.heroines.filter((h) => !h.away).map((h) => h.id))
      const n = 1 + (await this.flurry(events, i + 1, after))
      this.set({ title: null })
      return n
    }
    if (e.do === 'strike') {
      const next = events[i + 1], foe = isOf(next, 'chip', 'hit') ? next.id : this.shown.fight.foes.find((f) => f.hp > 0)!.id
      sounds.play('effect/crown.strike'); this.tell('strike', { who: e.id }); this.cry(e.id, 'together')
      this.set({ title: { text: 'The Crowned Strike', by: e.id } })
      await stage.strike(e.id, foe)
      this.out = e.id
      const n = 1 + (await this.flurry(events, i + 1, after))
      this.set({ title: null })
      return n
    }
    if (e.do === 'skill' && !e.with) { this.pop(e.id, SKILLS[e.skill!].name, 'word'); return 1 }
    const blow = events.slice(i + 1).find((x) => isOf(x, 'hit', 'gone', 'chip', 'act', 'turn', 'move')), foe = isOf(blow, 'hit', 'gone', 'chip') ? blow.id : this.shown.fight.foes.find((f) => f.hp > 0)!.id
    // Three Focus is the turn she's been saving for, so it plays as one.
    if (big) { this.set({ title: { text: e.skill ? SKILLS[e.skill].name : 'Everything she’s got', by: e.id } }); this.cry(e.id, 'finisher') }
    else if (e.skill) this.pop(e.id, SKILLS[e.skill].name, 'word')
    this.out = e.id
    await stage.approach(e.id, e.with!, e.focus, foe)
    let hits = 0, last = i
    const on = new Set<string>()
    for (let j = i + 1; j < events.length && BLOW.includes(events[j]!.kind); j++) { const x = events[j]!; if (isOf(x, 'hit') && x.by === e.id) { hits++; on.add(x.id); last = j } }
    if (!big && on.size < 2 && hits < 2) return 1
    const n = await this.flurry(events, i + 1, after, last)
    if (big) this.set({ title: null })
    return 1 + n
  }

  /** A lot of hits as one thing: quick, and one number at the end for each of whoever they landed on. */
  private async flurry(events: readonly BattleEvent[], from: number, after: Fight, to = events.length - 1): Promise<number> {
    let end = from
    while (end <= to && end < events.length && BLOW.includes(events[end]!.kind)) end++
    const all = events.slice(from, end), hits = all.filter((e) => isOf(e, 'hit')), many = new Set(hits.map((h) => h.id)).size, pace = Math.max(0.12, Math.min(1, 5 / Math.max(1, hits.length)))
    const sums = new Map<string, { n: number; total: number }>(), broke: Of<'break'>[] = []
    for (let j = from; j < end;) {
      const e = events[j]!
      if (isOf(e, 'hit', 'spill', 'shares')) { const s = sums.get(e.id) ?? { n: 0, total: 0 }; sums.set(e.id, { n: s.n + 1, total: s.total + (isOf(e, 'hit') ? e.amount : e.kind === 'spill' ? e.amount : 0) }) }
      // Across a whole line, whoever Breaks does it together, once it's gone all the way along.
      if (many > 1 && isOf(e, 'break')) { broke.push(e); j++; continue }
      if (isOf(e, 'hit')) { await this.lands(e, after, { among: many > 1, pace }); j++ } else j += await this.one(events, j, after)
    }
    if (broke.length) await this.breaks(broke, after)
    for (const [id, s] of sums) if (s.n > 1 && s.total) this.pop(id, String(s.total), 'sum')
    if (hits.length > 1) await this.stage.wait(260)
    return end - from
  }
  private async blows(events: readonly BattleEvent[], i: number, after: Fight): Promise<number> {
    const e = events[i]!
    if (isOf(e, 'hit')) { await this.lands(e, after, {}); return 1 }
    this.follow(e, after)
    if (isOf(e, 'chip')) { this.stage.chips(e.id); this.pop(e.id, '−1 shield', 'weak'); await this.stage.wait(120) } else if (isOf(e, 'shares', 'spill')) { this.pop(e.id, String(e.amount), 'plain'); await this.stage.wait(80) }
    return 1
  }

  private async lands(e: Of<'hit'>, after: Fight, { among = false, pace = 1 }: { among?: boolean; pace?: number }): Promise<void> {
    const { stage, o: { sounds } } = this, before = this.foe(e.id)!, chipped = e.shield < before.shield
    if (e.jumped && this.struck && this.struck !== e.id) { this.tell('jumped'); await stage.jumps(this.struck, e.id) } else if (!e.jumped) this.struck = e.id
    if (!among || pace > 0.5) sounds.play(`effect/${isArm(e.with) ? 'hit' : 'cast'}.${e.with}`)
    const landing = stage.wait(isArm(e.with) && e.with !== 'bow' ? 0 : 160 * pace).then(() => {
      sounds.play(e.weak || e.broken ? 'effect/hit.weak' : 'effect/hit.dull')
      if (chipped) sounds.play(`effect/shield.chip.${Math.min(4, Math.max(1, before.maxShield - e.shield))}` as SoundSlot)
      this.follow(e, after)
      if (e.soaked) this.damp()
      this.pop(e.id, `${e.amount}${e.crit ? '!' : ''}`, e.broken ? 'big' : e.weak ? 'weak' : 'plain')
    })
    if (e.jumped) { await landing; await stage.wait(150); return }
    if (e.broken) this.tell('hurtHer')
    else if (chipped && e.shield) { if (!this.tell('chip', { left: e.shield })) this.tell('found', { who: e.by, whom: e.id }) }
    else if (!e.weak) this.tell('bounced')
    await Promise.all([landing, this.her(e.by) ? stage.hit(e.by, e.id, { kind: e.with, weak: e.weak, broken: e.broken, chipped, ...(e.crit && { crit: true }), pace }) : undefined])
    if (!e.broken && !among) await this.lesson(e.weak ? 'chip' : 'bounced')
  }

  /** The fight's moment: the shield goes, and she's on her knees for a turn. */
  private async breaks(all: readonly Of<'break'>[], after: Fight): Promise<void> {
    const { stage, o: { sounds } } = this, [first] = all, stopped = all.some((e) => e.raised)
    sounds.hush(330); sounds.play('effect/break')
    for (const e of all) this.follow(e, after)
    this.set({ pops: [] })
    for (const e of all) this.pop(e.id, 'BREAK', 'break')
    this.o.onFelt?.('break')
    this.tell(stopped ? 'stopped' : all.length > 1 ? 'many' : 'break', { who: first!.by, whom: first!.id })
    if (this.her(first!.by) && !this.lesson1) this.cry(first!.by, 'break')
    await stage.breaks(all.map((e) => e.id))
    sounds.layers(4)
    await this.lesson('break')
  }

  // --- hers ----------------------------------------------------------------------------------------------------------------

  private async moves(events: readonly BattleEvent[], i: number, e: Of<'move'>, after: Fight): Promise<number> {
    const { stage, o: { sounds } } = this, { intent } = e, foe = this.foe(e.id)!, what = raisedOf(foe)
    this.follow(e, after)
    const up = async (cue: Cue, at?: string) => { sounds.play('effect/foe.windup'); this.tell(cue, { her: at }); await stage.raises(e.id, what, at); await this.lesson(cue) }
    switch (intent.move) {
      case 'lift': await up('lift'); return 1
      case 'fish': await up('fish'); return 1
      case 'raise': await up('raised'); return 1
      // The castle's wall: her blow's for the gate, and the rammed event after it says how much.
      case 'ram': sounds.play('effect/foe.windup'); await stage.wait(180); return 1
      case 'heave': await up('heave', intent.target); return 1
      case 'claim': case 'propose': this.say(e.id, this.o.lines.foe(foe, 'flirt')); await up(intent.move, intent.target); return 1
      case 'hold': sounds.play('effect/foe.windup'); this.tell('hold'); await stage.holds(e.id); await this.lesson('hold'); return 1
      case 'trough': case 'barrel': this.tell(intent.move); sounds.play('effect/splash'); await stage.lands(e.id, what, [this.target(events, i, intent.target)]); return 1
      case 'hammer': case 'eel': this.tell(intent.move); await stage.lands(e.id, what, this.shown.fight.heroines.filter((h) => h.hp > 0 && !h.away).map((h) => h.id)); return 1
      case 'shove': case 'swing': {
        if (intent.move === 'shove' || !this.big) this.tell(intent.move)
        this.out = e.id
        await stage.goes(e.id, this.target(events, i, intent.target))
        return 1
      }
      case 'grab': this.out = e.id; await stage.goes(e.id, 'crown'); return 1
      case 'carry': case 'wed': this.out = e.id; await stage.goes(e.id, intent.target); return 1
      case 'dare': case 'offer': case 'trade': this.say(e.id, this.o.lines.foe(foe, 'flirt')); await stage.beckons(e.id, intent.target); return 1
      case 'clause': case 'tend': await stage.beckons(e.id); return 1
      case 'sing': case 'hide': case 'faces': await stage.beckons(e.id); return 1
    }
  }
  /** Who a blow really lands on: a friend may be in front by the time it does. */
  private target(events: readonly BattleEvent[], i: number, meant: string): string {
    for (const e of events.slice(i + 1, i + 4)) { if (isOf(e, 'hurt', 'miss')) return e.id; if (!isOf(e, 'covers', 'focus')) break }
    return meant
  }

  // --- words and numbers ------------------------------------------------------------------------------------------------------

  private her(id: string): boolean { return this.shown.fight.heroines.some((h) => h.id === id) }
  private hero(id: string): Heroine { return this.shown.fight.heroines.find((h) => h.id === id)! }
  private foe(id: string): Foe | undefined { return this.shown.fight.foes.find((f) => f.id === id) }
  private follow(e: BattleEvent, after: Fight): void { const fight = structuredClone(this.shown.fight); follow(fight, e, after); this.set({ fight }) }
  private damp(): void { const { heroines, foes } = this.shown.fight; this.stage.drips([...heroines, ...foes].filter((u) => u.soaked && u.hp > 0).map((u) => u.id)) }
  private pop(on: string, text: string, tone: Tone): void { this.set({ pops: [...this.shown.pops.slice(-11), { key: ++this.key, on, text, tone }] }) }
  private say(who: string, line: string | undefined): void { if (line) this.set({ says: { who, line, key: ++this.key } }) }
  private cry(who: string, when: When): void { this.say(who, this.o.lines.cry(who, when)) }
  /** A hook catching somebody: the foe says her line, and the storyteller has hers. */
  private hook(cue: Cue, by: string | undefined, id: string): void
  private hook(cue: Cue, by: string): void
  private hook(cue: Cue, by: string | undefined, id?: string): void { this.tell(cue, { ...(by !== undefined && { who: by }), ...(id !== undefined && { whom: id }) }) }
  /** The storyteller's line. In a lesson she has one for everything. After that she only tells the biggest thing that happened. */
  private tell(cue: Cue, o: { her?: string | undefined; who?: string; whom?: string; left?: number } = {}): boolean {
    if (this.hushed) return false
    if (!this.lesson1 && this.big && cue !== this.big && LINES_THAT_WAIT.has(cue)) return false
    const line = this.o.lines.tells(cue, o)
    if (line) this.set({ line })
    return !!line
  }
  /** Holds a new idea on screen the first time it matters, at any speed, and never again. */
  private lesson(key: string, ms = this.lesson1 ? 1300 : 650): Promise<void> {
    if (this.o.again || this.taught.has(key) || !this.o.lines.teaches(key)) return Promise.resolve()
    this.taught.add(key)
    this.o.onTaught?.(key)
    return new Promise((done) => { setTimeout(done, this.o.lesson ?? ms) })
  }
}
/** Everything the rules might pick as the biggest thing in a move. */
/** The Dimmed's fights have no narrator, from the first line to the last, the end card's included (docs/foes.md, "The Dimmed"). */
export const isHushed = (fight: Fight): boolean => fight.foes.some((f) => f.look === 'dimmed')
const LINES_THAT_WAIT = new Set<Cue>(['break', 'stopped', 'many', 'kneel', 'stand', 'knocked', 'kept', 'stepped-in', 'flourish', 'found', 'miss', 'raised', 'lift', 'heave', 'fish', 'changes', 'taken', 'objected', 'unmasked', 'gone', 'collects', 'dared', 'offered', 'traded', 'song', 'lunch', 'spotted', 'beaten', 'heal', 'might', 'guard', 'gives', 'back'])
export const herTurn = (s: Shown): Heroine | null => (s.busy ? null : actorOf(s.fight))
/** Every kind she can hit with now. */
export const kindsNow = (her: Heroine): Kind[] => handsOf(her)
export type { Intent }
