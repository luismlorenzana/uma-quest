// What a blow does, either way, and everything that answers one: Breaks, friends who step in, and getting back up.
import { UPKEEP } from './upkeep'
import { fiercer, danceOf, flirtsWithYou, letsGo, objects, openTo, slips, spots, unmasks } from './hooks'
import { isArm, leadKind, type Kind } from './kinds'
import { BOND, BREAK_ROUNDS, CROWN, FOCUS, HIT, RING, STAT, TELLINGS, TROUBLE } from './numbers'
import { armour, roll, say, share, spread, teaches, toCome, up } from './run'
import { armoured, hitsHarder } from './smith'
import type { Fight, Foe, Heroine, Stat, Trouble, UnitId } from './types'

export function finish(s: Fight, won: boolean): void {
  if (s.over) return
  s.over = won ? 'won' : 'lost'
  say(s, { kind: 'over', won })
}
const standingFoes = (s: Fight): Foe[] => s.foes.filter(up)

// --- her ring, her Focus, and what's the matter with anybody ---------------------------------------------------------

export function rings(s: Fight, her: Heroine, by: number): void {
  if (!her.gift || !up(her) || her.ring >= RING.full) return
  her.ring = Math.min(RING.full, her.ring + by)
  if (her.ring >= RING.full) say(s, { kind: 'ring', id: her.id })
}
export function gains(s: Fight, her: Heroine, focus: number, by: UnitId): void {
  const next = Math.min(FOCUS.max, her.focus + focus)
  if (next === her.focus) return
  her.focus = next
  say(s, { kind: 'focus', id: her.id, by, focus: next })
}
/** Using it again adds time, never size. The other way takes time off. */
export function shifts(s: Fight, by: UnitId, u: Heroine | Foe, stat: Stat, rounds: number): void {
  u[stat] = Math.max(-STAT.most, Math.min(STAT.most, u[stat] + rounds))
  say(s, { kind: 'shift', id: u.id, by, stat, rounds: u[stat] })
}
export function troubles(s: Fight, by: Heroine | Foe, u: Heroine | Foe, is: Trouble, rounds: number): void {
  if (!up(u)) return
  if ((is === 'tipsy' || is === 'flustered') && 'gift' in u && (u.gift === 'clean-living' || s.clean)) return say(s, { kind: 'shrugs', id: u.id, is })
  u.is[is] = Math.max(u.is[is] ?? 0, rounds + ('gift' in by && by.gift === 'bad-influence' ? 1 : 0))
  if (is === 'smitten') { u.fancies = by.id; if (!('gift' in u) && aimOf(u) === by.id) aims(s, u, by.id) }
  say(s, { kind: 'trouble', id: u.id, by: by.id, is, rounds: u.is[is]! })
}
export function clears(s: Fight, by: Heroine, her: Heroine, all = true): void {
  const has = Object.keys(her.is) as Trouble[], less = (['might', 'ward', 'haste'] as const).filter((k) => her[k] < 0)
  if (!has.length && !less.length && !her.soaked) return
  if (all) { her.is = {}; her.fancies = null; her.soaked = false; for (const k of less) her[k] = 0 }
  else if (has.length) { delete her.is[has[0]!]; if (has[0] === 'smitten') her.fancies = null }
  else if (less.length) her[less[0]!] = 0
  else her.soaked = false
  say(s, { kind: 'cleared', id: her.id, by: by.id })
}
export function heals(s: Fight, by: Heroine, her: Heroine, part: number): void {
  if (!up(her)) return
  const amount = s.song?.id === 'nothing-heals' ? 0 : Math.min(her.maxHp - her.hp, Math.round(her.maxHp * part * (1 + by.love) * (by.habits.includes('clean-hands') ? 1.15 : 1)))
  her.hp += amount
  say(s, { kind: 'heal', id: her.id, by: by.id, amount, hp: her.hp })
  if (by.gift === 'warm-hands') clears(s, by, her, false)
}

// --- who a foe is after ------------------------------------------------------------------------------------------------

export const aimOf = (f: Pick<Foe, 'intent' | 'aim'>): UnitId | null => (f.intent && 'target' in f.intent ? f.intent.target : f.aim)
/** She looks for somebody else: whoever dares her, or whoever's first and isn't who she's after now. */
export function aims(s: Fight, f: Foe, not?: UnitId, at?: UnitId, /** Only if she was after this one. */ was?: UnitId): void {
  const after = (i: Foe['intent']) => !!i && 'target' in i && (was === undefined || i.target === was)
  const may = s.heroines.filter((h) => up(h) && h.id !== not && h.id !== f.fancies)
  const next = at ?? (may.find((h) => h.dares) ?? may[0] ?? s.heroines.find((h) => up(h) && h.id !== not))?.id
  if (!next) return
  for (const turn of ['intent', 'then'] as const) {
    const i = f[turn]
    if (i && 'target' in i && after(i)) f[turn] = { ...i, target: next }
    if (i?.move === 'grab' && at) f[turn] = { move: 'swing', target: at, power: 1 }
  }
  if (f.aim && (was === undefined || f.aim === was)) f.aim = next
}

// --- a foe's blow --------------------------------------------------------------------------------------------------------

/** A share of her HP, or the foe's own strength. `everyone` is a blow that nobody can take for anybody else. */
export interface Strike { share?: number; power?: number; art?: true; everyone?: true; /** A contract's collected whether she's guarding or not. */ unguarded?: true }
function lands(s: Fight, f: Foe, her: Heroine, b: Strike): number {
  const friends = s.heroines.filter((h) => h !== her && up(h)), low = her.hp < her.maxHp / 3
  const raw = b.share ? her.maxHp * b.share : f.atk * (b.power ?? 1) * armour(b.art ? her.res : her.def)
  return Math.round(raw * spread(s) * fiercer(s, f, her) * (her.guard && !b.unguarded ? HIT.guard : 1) * (her.dares ? HIT.dares : 1)
    * share(f, 'might') * share(her, 'ward') * (f.is.tipsy ? TROUBLE.tipsy : 1) * (f.is.flustered ? TROUBLE.flustered : 1) * (her.is.unbuckled ? TROUBLE.unbuckled : 1)
    * (her.riposte ? HIT.guard : 1) * (her.gift === 'thick-skin' ? 0.8 : 1) * (low && friends.some((h) => h.gift === 'mother-hen') ? 0.75 : 1)
    * (friends.some((h) => h.habits.includes('front-of-the-queue')) ? 0.9 : 1) * TELLINGS[s.order.telling ?? 'as-it-happened'] * armoured(s.order.armoury) * (s.order.worn ? 1 + UPKEEP.worn : 1))
}
/** Whether her Got Your Back steps in front, or follows up: it goes by her own Way. */
export const stepsIn = (h: Pick<Heroine, 'way'>): boolean => h.way === 'warrior' || h.way === 'healer'

export function hurt(s: Fight, f: Foe, meant: Heroine, b: Strike): void {
  let her = meant
  if (!b.everyone) {
    if (s.decoy) { s.decoy = false; return say(s, { kind: 'decoyed', by: f.id }) }
    const front = s.heroines.find((h) => h !== meant && up(h) && (h.holds || h.covers))
    if (front) { her = front; say(s, { kind: 'covers', id: her.id, whom: meant.id }); s.moments.push({ kind: 'stood-in-front', by: her.id, whom: meant.id }) }
  }
  if (her.dodges && roll(s) < 0.5) { say(s, { kind: 'miss', id: her.id, by: f.id }); return gains(s, her, 1, her.id) }
  let amount = lands(s, f, her, b)
  if (f.power === 'fang' && s.quarry?.who === her.id) s.quarry.hits++
  // Got Your Back: a Warrior or a Healer gets in front of a friend who's about to kneel.
  if (amount >= her.hp + her.cushion && !s.nobody) {
    const friend = s.heroines.find((h) => h !== her && up(h) && h.perks.friend && !h.had.back && stepsIn(h))
    if (friend) {
      friend.had.back = true
      say(s, { kind: 'covers', id: friend.id, whom: her.id })
      s.moments.push({ kind: 'stepped-in', by: friend.id, whom: her.id })
      her = friend
      amount = Math.round(lands(s, f, her, b) * BOND.stepIn)
    }
  }
  const soft = Math.min(her.cushion, amount), after = her.hp - (amount - soft)
  her.cushion -= soft
  her.blows++
  her.grudge = f.id
  delete her.is.dozing
  // Stubborn, or a spare plaster in her pocket: the first time she'd kneel, she doesn't.
  const stubborn = her.gift === 'stubborn' && !her.had.stubborn, plaster = her.charms.includes('spare-plaster') && !her.had.plaster, stays = after <= 0 && (s.nobody > 0 || stubborn || plaster)
  if (stays && !s.nobody) { if (stubborn) her.had.stubborn = true; else her.had.plaster = true }
  rings(s, her, RING.hurt + Math.round((RING.share * Math.min(her.hp, amount - soft)) / her.maxHp))
  her.hp = stays ? 1 : Math.max(0, after)
  say(s, { kind: 'hurt', id: her.id, by: f.id, amount, hp: her.hp, guarded: her.guard, ...(soft && { soft }) })
  if (stays) say(s, { kind: 'still-up', id: her.id })
  if (!up(her)) return kneels(s, f, her)
  if (her.riposte) { her.riposte = false; hit(s, her, f, her.arm, 1.6) }
}

function kneels(s: Fight, f: Foe, her: Heroine): void {
  Object.assign(her, { focus: 0, ready: false, guard: false, might: 0, ward: 0, haste: 0, dares: 0, is: {}, fancies: null, dared: null, offer: null, signed: null, cushion: 0, mends: 0, holds: 0, showing: 0, edge: null, riposte: false, heat: false, covers: false, dodges: false, extra: 0, next: {} })
  say(s, { kind: 'kneel', id: her.id })
  const spare = !s.spare ? undefined : s.heroines.find((h) => up(h) && h.habits.includes('keeps-a-spare'))
  if (spare) { s.spare = false; her.hp = Math.round(her.maxHp * 0.1); return say(s, { kind: 'stand', id: her.id, by: spare.id, hp: her.hp }) }
  // Whoever was after her looks for somebody else.
  for (const other of s.foes) if (other !== f || other.then) aims(s, other, her.id, undefined, her.id)
  // With ten side by side, it isn't over while anybody in the second row can step in.
  if (!s.heroines.some(up) && !s.bench.some(up)) finish(s, false)
}

/** She goes for the Crown. Whoever's guarding gets in the way, and takes the blow. If nobody is, she shoulders somebody aside and
 * keeps its light, as Might. */
export function grabs(s: Fight, f: Foe): void {
  // Given away before she came, the Crown has no light: she has nothing to take, and her turn's spent (docs/rpg/definition.md).
  if (!s.light) return
  // The Dimmed don't flirt (docs/foes.md, "The Dimmed").
  if (f.look !== 'dimmed') flirtsWithYou(s, f)
  const guard = s.heroines.find((h) => up(h) && (h.guard || h.holds || h.covers))
  if (guard) {
    say(s, { kind: 'kept', id: guard.id, from: f.id })
    s.moments.push({ kind: 'kept-the-crown', by: guard.id, foe: f.id })
    return hurt(s, f, guard, { power: 1 })
  }
  const lost = s.light, standing = s.heroines.filter(up)
  Object.assign(s, { light: 0, out: CROWN.knocked })
  say(s, { kind: 'knocked', by: f.id, lost })
  if (lost) shifts(s, f.id, f, 'might', lost + 1)
  hurt(s, f, standing[Math.floor(roll(s) * standing.length)]!, { power: CROWN.shoulder })
}

// --- her blow ---------------------------------------------------------------------------------------------------------------

export interface How { jumped?: true; /** It counts, whatever she's weak to. */ sure?: true; /** Points it takes off a shield. */ chip?: number; /** Focus behind a skill. */ focus?: number; /** The All In she's holding, before she spent any. */ held?: number }

export function hit(s: Fight, her: Heroine, foe: Foe, kind: Kind, power: number, how: How = {}): void {
  if (!up(foe) || unmasks(s, her, foe)) return
  if (kind === 'light') spots(s, her, foe)
  const open = openTo(foe)
  const arm = isArm(kind), broken = foe.broken > 0, wet = foe.soaked && (kind === 'ice' || kind === 'lightning')
  // A friend's art on her blade counts too.
  const found = open.includes(kind) ? kind : her.edge && open.includes(her.edge.kind) ? her.edge.kind : null
  const sure = !!(how.sure || her.next.sure), heavy = !!her.next.heavy, weak = !!found || wet || sure
  delete her.next.sure
  delete her.next.heavy
  if (wet) foe.soaked = false
  if (found && !foe.known.includes(found)) foe.known.push(found)
  const lucky = !!her.next.crits
  if (lucky && !--her.next.crits!) delete her.next.crits
  const crit = lucky || (teaches(s, 'flourish') && roll(s) < HIT.crit.chance)
  const amount = Math.round((arm ? her.atk : her.mag) * power * armour(arm ? foe.def : foe.res) * spread(s) * (weak ? HIT.weak : 1) * (broken ? HIT.broken : 1) * (crit ? HIT.crit.more : 1) * better(s, her, foe, kind, how))
  // In a dance, half of it's her partner's.
  const partner = danceOf(s, foe), shared = partner ? Math.floor(amount / 2) : 0, spill = amount - shared - foe.hp
  foe.hp = Math.max(0, foe.hp - (amount - shared))
  delete foe.is.dozing
  const had = foe.shield, first = weak && had > 0 && her.gift === 'heavy-hand' && !her.had.heavy
  if (first) her.had.heavy = true
  foe.shield = Math.max(0, had - (heavy ? 3 : how.chip ?? (weak ? (first ? 2 : 1) : 0)))
  say(s, { kind: 'hit', id: foe.id, by: her.id, amount, hp: foe.hp, with: kind, weak, broken, shield: foe.shield, ...(wet && { soaked: true as const }), ...(how.jumped && { jumped: true as const }), ...(crit && { crit: true as const }) })
  if (partner) { partner.hp = Math.max(0, partner.hp - shared); say(s, { kind: 'shares', id: partner.id, with: foe.id, amount: shared, hp: partner.hp }) }
  if (crit && her.gift === 'show-off') rings(s, her, RING.crit)
  slips(s, foe, had - foe.shield)
  if (weak) objects(s, her, foe)
  else if (foe.look === 'horde-herald' && !broken) foe.stacks++
  if (had && !foe.shield && up(foe)) broke(s, her, foe)
  if (!up(foe)) {
    beaten(s, her, foe)
    const next = her.gift === 'follow-through' && spill > 0 && standingFoes(s)[0]
    if (next) { next.hp = Math.max(0, next.hp - spill); say(s, { kind: 'spill', id: next.id, by: her.id, amount: spill, hp: next.hp }); if (!up(next)) beaten(s, her, next) }
  }
  if (partner && !up(partner)) beaten(s, her, partner)
  // Lightning goes looking for everybody else who's wet.
  if (wet && kind === 'lightning' && !how.jumped) for (const other of s.foes) if (other !== foe && other.soaked) hit(s, her, other, kind, power * HIT.jump, { ...how, jumped: true })
}
function beaten(s: Fight, her: Heroine, foe: Foe): void {
  say(s, { kind: 'beaten', id: foe.id, by: her.id })
  letsGo(s, foe, true)
  if (her.habits.includes('last-orders')) gains(s, her, 1, her.id)
}

/** Everything about her, the moment and the foe that makes a blow better or worse. */
function better(s: Fight, her: Heroine, foe: Foe, kind: Kind, how: How): number {
  const g = her.gift, wears = (id: Heroine['habits'][number]) => her.habits.includes(id)
  return share(her, 'might') * share(foe, 'ward') * (foe.is.unbuckled ? TROUBLE.unbuckled : 1) * (her.is.tipsy ? TROUBLE.tipsy : 1) * (1 + her.love) * (s.inspired ? 1.15 : 1)
    * hitsHarder(s.order.armoury, kind) * (s.order.worn ? 1 - UPKEEP.worn : 1)
    * (g === 'kick-her' && foe.broken ? 1.25 : 1) * (g === 'door-kicker' && foe.shield && foe.shield === foe.maxShield ? 1.33 : 1) * (g === 'all-in' ? 1 + 0.08 * (how.held ?? her.focus) : 1)
    * (g === 'bad-idea' && her.hp < her.maxHp / 2 ? 1.33 : 1) * (g === 'double-dare' && standingFoes(s).length > s.heroines.filter(up).length ? 1.2 : 1)
    * (wears('holds-a-grudge') && her.grudge === foe.id ? 1.25 : 1) * (wears('both-hands') && her.last && her.last !== kind ? 1.15 : 1) * (wears('big-finish') && (how.focus ?? 0) >= 3 ? 1.15 : 1)
}

/** Down she sits. Says whether she was in the middle of something. */
export function breaks(s: Fight, foe: Foe, by: UnitId): boolean {
  const raised = foe.raised > 0
  Object.assign(foe, { broken: BREAK_ROUNDS, raised: 0, aim: null, eating: 0, intent: null, then: null, planned: null })
  say(s, { kind: 'break', id: foe.id, by, raised })
  letsGo(s, foe, true)
  return raised
}
/** A Break that's hers, and everything her friends and her Gift make of it. */
function broke(s: Fight, her: Heroine, foe: Foe): void {
  if (breaks(s, foe, her.id)) s.moments.push({ kind: 'stopped-it-in-time', by: her.id, foe: foe.id })
  rings(s, her, her.showing ? RING.full : RING.breaks)
  if (her.gift === 'light-fingers') steals(s, her)
  if (her.gift === 'domino') { const row = standingFoes(s), at = row.indexOf(foe); for (const beside of [row[at - 1], row[at + 1]]) if (beside) chips(s, her, beside, 1) }
  if (her.perks.trusted) sends(s, her)
  for (const friend of s.heroines) {
    if (friend === her || !up(friend) || !up(foe) || !friend.perks.friend || friend.had.back || stepsIn(friend)) continue
    friend.had.back = true
    say(s, { kind: 'follows', id: friend.id, whom: her.id })
    s.moments.push({ kind: 'followed-up', by: friend.id, whom: her.id })
    hit(s, friend, foe, leadKind(friend), BOND.followUp)
  }
}
/** Points off a shield without a hit. */
export function chips(s: Fight, her: Heroine, foe: Foe, points: number): void {
  if (!up(foe) || foe.broken || !foe.shield || unmasks(s, her, foe)) return
  const had = foe.shield
  foe.shield = Math.max(0, had - points)
  say(s, { kind: 'chip', id: foe.id, by: her.id, shield: foe.shield })
  slips(s, foe, had - foe.shield)
  if (!foe.shield) broke(s, her, foe)
}
function steals(s: Fight, her: Heroine): void {
  const had = s.found.find((f) => f.id === 'pocket')
  if (had) had.count++; else s.found.push({ id: 'pocket', count: 1 })
  say(s, { kind: 'found', by: her.id, id: 'pocket' })
}
/** Shared Break: a friend goes next, with 1 more Focus. Somebody close to her if she can, and whoever's saved the most. */
function sends(s: Fight, her: Heroine): void {
  const ties = s.order.bonds.find((b) => b.heroine === her.id)?.ties ?? []
  const friends = s.heroines.filter((h) => h !== her && up(h)), waiting = friends.filter((h) => toCome(s, h.id))
  const friend = [...(waiting.length ? waiting : friends)].sort((a, b) => Number(ties.includes(b.id)) - Number(ties.includes(a.id)) || b.focus - a.focus)[0]
  if (!friend) return
  if (waiting.length) { s.turns.splice(s.turns.indexOf(friend.id, s.turn + 1), 1); s.turns.splice(s.turn + 1, 0, friend.id) } else s.first.push(friend.id)
  say(s, { kind: 'sends', id: her.id, whom: friend.id })
  s.moments.push({ kind: 'sent-her-on', by: her.id, whom: friend.id })
  gains(s, friend, BOND.sent, her.id)
}
