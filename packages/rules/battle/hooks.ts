// The ten hooks (docs/foes.md): how each one catches somebody, and how it lets go. A Break always ends it.
import { aims, finish, gains, hurt, rings, troubles } from './blows'
import { ARMS, type Kind } from './kinds'
import { HOOK, RING } from './numbers'
import { foeIn, heroineIn, roll, say, up } from './run'
import type { Fight, Foe, Heroine, Intent, Song, UnitId } from './types'

const standing = (s: Fight): Heroine[] => s.heroines.filter(up)
/** Both rows, when ten fight side by side: whoever a foe has hold of is hers wherever she is. */
export const bothRows = (s: Fight): Heroine[] => [...s.heroines, ...s.bench]
/** A foe never takes the last one who can act. */
export const several = (s: Fight): boolean => standing(s).length > 1

/** What she's weak to just now: nothing while she's hidden, and not what a clause has locked. */
export const openTo = (f: Pick<Foe, 'weak' | 'hidden' | 'locked'>): Kind[] => (f.hidden ? [] : f.weak.filter((k) => !f.locked.some((c) => c.kind === k)))
/** What the player can see she's about to do. */
export const seenIntents = (f: Pick<Foe, 'hidden' | 'intent' | 'then'>): Intent[] => (f.hidden ? [] : [f.intent, f.then].filter((i) => i !== null))

/** Somebody's flirting with her: her ring fills a bit. */
const flirts = (s: Fight, her: Heroine): void => rings(s, her, RING.flirt)
/** It's you she's flirting with. The one who loves you isn't jealous. She'd just like that noted. */
export function flirtsWithYou(s: Fight, f: Foe): void {
  const love = ['true-love', 'dating'].flatMap((tier) => s.order.bonds.filter((b) => b.tier === tier).map((b) => heroineIn(s, b.heroine))).find((h) => h && up(h))
  if (love) gains(s, love, 1, f.id)
}

// --- the dance, the chase and the faces: true all the time ---------------------------------------------------------------

/** Half of every hit on her lands on her partner, unless somebody's guarding: she's cut in. */
export function danceOf(s: Fight, f: Foe): Foe | undefined {
  const partner = f.partner === null ? undefined : foeIn(s, f.partner)
  return partner && up(partner) && !partner.broken && !f.broken && !s.heroines.some((h) => up(h) && h.guard) ? partner : undefined
}
/** How much harder her blow is for her tails, her temper, or the rest of the pack. */
export function fiercer(s: Fight, f: Foe, her: Heroine): number {
  const chased = f.power === 'fang' && s.quarry?.who === her.id
  return (1 + (f.power === 'tails' ? HOOK.tail : HOOK.temper) * f.stacks) * (f.fake ? HOOK.copy : 1) * (chased ? 1 + HOOK.chase * s.quarry!.hits : 1)
}
/** Everybody puts on a face of yours. The real one's holding the wrong arm. */
export function masks(s: Fight, faces: readonly Foe[]): void {
  const real = Math.floor(roll(s) * faces.length), from = Math.floor(roll(s) * s.heroines.length)
  // Whoever was real stays real. She changes places with the copies, so where she's standing never gives her away.
  const she = faces.find((f) => !f.fake)!, order = faces.filter((f) => f !== she)
  order.splice(real, 0, she)
  s.foes = [...s.foes.filter((f) => !faces.includes(f)), ...order]
  order.forEach((f, i) => {
    const who = s.heroines[(from + i) % s.heroines.length]!, wrong = ARMS.filter((a) => a !== who.arm)
    f.fake = f !== she
    f.guise = { who: who.id, arm: f.fake ? who.arm : wrong[Math.floor(roll(s) * wrong.length)]! }
    if (f.fake) f.hp = f.maxHp
  })
  she.seen = 0
  say(s, { kind: 'faces', ids: faces.filter(up).map((f) => f.id) })
}
/** She hit one of them. Says whether it was only a copy. */
export function unmasks(s: Fight, her: Heroine, f: Foe): boolean {
  if (!f.guise) return false
  if (f.fake) {
    f.hp = 0
    f.guise = null
    say(s, { kind: 'gone', id: f.id, by: her.id })
    const real = s.foes.find((x) => x.power === 'tails' && !x.fake && up(x))
    if (real) real.stacks++
    return true
  }
  f.guise = null
  for (const copy of s.foes) if (copy.fake) Object.assign(copy, { hp: 0, guise: null })
  say(s, { kind: 'unmasked', id: f.id, by: her.id })
  return false
}
export function spots(s: Fight, her: Heroine, f: Foe): void {
  if (!f.hidden) return
  Object.assign(f, { hidden: false, seen: 0 })
  say(s, { kind: 'spotted', id: f.id, by: her.id })
}

// --- a foe's turn, when it's her hook --------------------------------------------------------------------------------------

/** Plays a hook's move. Says whether it was one. */
export function hooks(s: Fight, f: Foe, now: Intent): boolean {
  const her = 'target' in now ? heroineIn(s, now.target) : undefined, at = her && up(her) ? her : undefined
  switch (now.move) {
    case 'dare':
      for (const id of [now.target, now.other]) {
        const dared = id === undefined ? undefined : heroineIn(s, id)
        if (!dared || !up(dared)) continue
        dared.dared = { by: f.id, rounds: HOOK.dare.rounds }
        say(s, { kind: 'dared', id: dared.id, by: f.id, rounds: HOOK.dare.rounds })
        gains(s, dared, HOOK.dare.focus, f.id)
        flirts(s, dared)
        s.moments.push({ kind: 'took-the-dare', by: dared.id, foe: f.id })
      }
      return true
    case 'clause': locks(s, f, foeIn(s, now.on)); return true
    case 'offer':
      if (at) { at.offer = f.id; say(s, { kind: 'offered', id: at.id, by: f.id }); flirts(s, at) }
      return true
    case 'claim': case 'propose':
      if (at) { f.raised = now.move === 'claim' ? 1 : HOOK.propose; f.aim = at.id; flirts(s, at) }
      return true
    case 'carry': case 'wed':
      f.raised = 0
      f.aim = null
      if (at && several(s)) takes(s, f, at, now.move === 'carry' ? 'treasure' : 'ring')
      return true
    case 'trade': {
      const other = heroineIn(s, now.other)
      if (!at || !other || !up(other) || at.own || other.own) return true
      // Who swapped them: it lasts until she's Broken.
      const [a, b] = [at.skills, other.skills]
      Object.assign(at, { own: a, skills: b, swappedBy: f.id })
      Object.assign(other, { own: b, skills: a, swappedBy: f.id })
      say(s, { kind: 'traded', ids: [at.id, other.id] })
      flirts(s, at)
      return true
    }
    case 'sing': tune(s, f, now.song); return true
    case 'tend': {
      const friend = foeIn(s, now.on)
      if (!friend || !up(friend) || s.song?.id === 'nothing-heals') return true
      const amount = Math.min(friend.maxHp - friend.hp, Math.round(friend.maxHp * HOOK.tend))
      friend.hp += amount
      say(s, { kind: 'tended', id: friend.id, by: f.id, amount, hp: friend.hp })
      return true
    }
    case 'hide': f.hidden = true; say(s, { kind: 'hides', id: f.id }); return true
    case 'faces': masks(s, s.foes.filter((x) => x.power === 'tails')); return true
    default: return false
  }
}
/** A clause on one of a friend's weaknesses. There's always one left. */
export function locks(s: Fight, clerk: Foe, friend: Foe | undefined): void {
  const open = friend && up(friend) ? openTo(friend) : []
  if (!friend || open.length < 2) return
  const weak = open[Math.floor(roll(s) * open.length)]!
  friend.locked.push({ kind: weak, by: clerk.id })
  say(s, { kind: 'clause', id: friend.id, by: clerk.id, weak })
}
/** Strikes clauses out: all of one clerk's, or the first on one foe. */
export function strikes(s: Fight, on: Foe, clerk?: UnitId): void {
  const gone = clerk === undefined ? on.locked.slice(0, 1) : on.locked.filter((c) => c.by === clerk)
  if (!gone.length) return
  on.locked = on.locked.filter((c) => !gone.includes(c))
  say(s, { kind: 'struck', id: on.id, weak: gone.map((c) => c.kind) })
}
function takes(s: Fight, f: Foe, her: Heroine, why: 'treasure' | 'ring'): void {
  Object.assign(her, { away: { by: f.id, why }, ready: false, guard: false, dared: null, offer: null })
  if (why === 'treasure') f.hoard = HOOK.treasure
  say(s, { kind: 'taken', id: her.id, by: f.id, why })
  for (const other of s.foes) aims(s, other, her.id, undefined, her.id)
}
function tune(s: Fight, f: Foe, song: Song): void {
  const was = s.song?.id
  s.song = { id: song, by: f.id, rounds: HOOK.song }
  say(s, { kind: 'song', song, by: f.id })
  // The next round's on the ribbon already, so the ribbon turns round.
  if ((was === 'slow-first') !== (song === 'slow-first')) s.upcoming.reverse()
}
export function hushes(s: Fight): void {
  if (!s.song) return
  const { id, by } = s.song
  s.song = null
  if (id === 'slow-first') s.upcoming.reverse()
  say(s, { kind: 'song', song: null, by })
}

// --- letting go ----------------------------------------------------------------------------------------------------------------

/** She's Broken or beaten, so whatever she had hold of, she hasn't. `answered` is a Break: whoever she dared has had the last word. */
export function letsGo(s: Fight, f: Foe, answered: boolean): void {
  for (const h of s.heroines) {
    if (h.dared?.by === f.id) { h.dared = null; if (answered) { say(s, { kind: 'answered', id: h.id, by: f.id }); rings(s, h, RING.full) } }
    if (h.offer === f.id) h.offer = null
  }
  // Whoever she has hold of is let go wherever she is.
  for (const h of bothRows(s)) if (h.away?.by === f.id) { h.away = null; say(s, { kind: 'freed', id: h.id, from: f.id }) }
  for (const friend of s.foes) strikes(s, friend, f.id)
  if (s.song?.by === f.id) hushes(s)
  // A swap lasts until whoever made it is Broken. One from before swaps were signed was the gardener's.
  const back = bothRows(s).filter((h) => h.own && (h.swappedBy === f.id || (!h.swappedBy && f.look === 'gardener')))
  for (const h of back) { Object.assign(h, { skills: h.own!, own: null }); delete h.swappedBy }
  if (back.length) say(s, { kind: 'untraded', ids: back.map((h) => h.id) })
  if (f.leader) Object.assign(s, { quarry: null, calm: 1 })
  if (f.power === 'tails' && !f.fake) { f.guise = null; for (const copy of s.foes) if (copy.fake) Object.assign(copy, { hp: 0, guise: null }) }
  Object.assign(f, { hidden: false, seen: 0, hoard: 0 })
  if (f.look === 'horde-herald') f.stacks = 0
}
/** Points came off her shield: she's got her hands full. */
export function slips(s: Fight, f: Foe, points: number): void {
  if (!f.hoard || points <= 0) return
  f.hoard = Math.max(0, f.hoard - points)
  if (f.hoard) return
  for (const h of bothRows(s)) if (h.away?.by === f.id) { h.away = null; say(s, { kind: 'freed', id: h.id, from: f.id }) }
}
/** A hit that counts, while she's proposing: the bride, or a maid her Queen's given the question to. A maid raises nothing else. */
export function objects(s: Fight, her: Heroine, f: Foe): void {
  if ((f.look !== 'bride' && f.look !== 'maid') || !f.raised) return
  Object.assign(f, { raised: 0, aim: null, intent: null })
  say(s, { kind: 'objected', id: f.id, by: her.id })
  s.moments.push({ kind: 'objected-at-a-wedding', by: her.id, foe: f.id })
}

// --- what you can do about it -----------------------------------------------------------------------------------------------------

export function signs(s: Fight, her: Heroine): void {
  const by = her.offer!
  Object.assign(her, { offer: null, signed: by })
  say(s, { kind: 'signed', id: her.id, by })
  gains(s, her, HOOK.offer.focus, by)
  s.moments.push({ kind: 'signed-it', by: her.id, foe: by })
}
/** Who'd collect on a clerk's contract: her strongest friend who's on her feet. */
export const collectorOf = (s: Fight, clerk: UnitId): Foe | undefined => s.foes.filter((f) => f.id !== clerk && up(f) && !f.broken && !f.eating).sort((a, b) => b.atk - a.atk)[0]
export const PACK = (f: Foe): boolean => f.power === 'fang'
export function feeds(s: Fight): void {
  s.lunch--
  const pack = s.foes.filter((f) => PACK(f) && up(f) && !f.broken)
  for (const f of pack) f.eating = 1
  say(s, { kind: 'lunch', foes: pack.map((f) => f.id) })
}

// --- round by round -----------------------------------------------------------------------------------------------------------------

/** At the end of a round, contracts are paid. */
export function collects(s: Fight): void {
  for (const her of s.heroines) {
    if (!her.signed) continue
    const clerk = foeIn(s, her.signed), by = up(her) ? collectorOf(s, her.signed) : undefined
    her.signed = null
    say(s, { kind: 'collects', id: her.id, by: by?.id ?? null })
    if (!by || s.over) continue
    if (clerk?.boss?.phase === 2) troubles(s, clerk, her, 'unbuckled', 2)
    hurt(s, by, her, { power: HOOK.offer.collects, unguarded: true })
    if (!s.foes.some(up)) finish(s, true)
  }
}
/** At the start of one, before anybody makes up her mind. */
export function turnsOver(s: Fight): void {
  for (const h of s.heroines) if (h.dared && --h.dared.rounds <= 0) h.dared = null
  for (const h of bothRows(s)) if (h.away?.why === 'treasure') gains(s, h, 1, h.away.by)
  if (s.song && --s.song.rounds <= 0) hushes(s)
  for (const f of s.foes) f.seen++
}
/** The pack picks somebody: the one its leader has a thread with, or anyone. */
export function chases(s: Fight, pick: (f: Foe) => Heroine): void {
  s.quarry = null
  const leader = s.foes.find((f) => f.leader && up(f) && !f.broken && !f.eating)
  if (s.calm) { s.calm--; return }
  if (!leader || !standing(s).length) return
  s.quarry = { who: pick(leader).id, hits: 0 }
  say(s, { kind: 'chase', id: s.quarry.who })
}
