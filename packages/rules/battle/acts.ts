// What each move does: her attacks, the forty skills, the 25 Flourishes, and the three big things the Crown brings.
import { aimOf, aims, chips, clears, gains, heals, hit, rings, shifts, troubles, type How } from './blows'
import { feeds, signs, spots, strikes as strikesOut } from './hooks'
import { ARMS, ARTS, handsOf, leadKind, type Kind } from './kinds'
import { BOND, FOCUS, HIT, PARTY_CROWN, RING, STAT, TROUBLE } from './numbers'
import { foeIn, heroineIn, roll, say, spread, toCome, unitIn, up } from './run'
import { BOOST, HEAL_BOOST, SKILLS, type Skill, type SkillId } from './skills'
import type { Fight, Foe, Heroine, Move, Stat, Trouble, UnitId } from './types'

const pays = (her: Heroine, focus: number): void => { if (focus) { her.focus -= focus; her.spent = true } }
/** Tipsy, she hits whoever's there. */
const aimed = (s: Fight, her: Heroine, target: UnitId): Foe => {
  const foes = s.foes.filter(up)
  return her.is.tipsy ? foes[Math.floor(roll(s) * foes.length)]! : foeIn(s, target)!
}

export function attacks(s: Fight, her: Heroine, move: Extract<Move, { do: 'attack' }>): void {
  const held = her.focus, { arms, wide } = her.next
  pays(her, move.focus)
  say(s, { kind: 'act', id: her.id, do: 'attack', with: move.kind, focus: move.focus })
  for (const k of ['arms', 'wide', 'purse'] as const) delete her.next[k]
  // One more hit for each Focus. With every arm borrowed, the first is one of each.
  const kinds: Kind[] = [...(arms ? ARMS : [move.kind]), ...Array<Kind>(move.focus).fill(move.kind)]
  for (const foe of wide ? s.foes.filter(up) : [aimed(s, her, move.target)]) for (const kind of kinds) hit(s, her, foe, kind, 1, { held })
  her.last = move.kind
}

/** The kinds a skill hits with, in her hands. */
export const kindsOf = (id: SkillId, her: Pick<Heroine, 'arm' | 'art'>): Kind[] => {
  const w = SKILLS[id].with
  return !w ? [] : w === 'both' ? [her.arm, her.art] : w === 'arts' ? [...ARTS] : [her[w]]
}
const isSpell = (skill: Skill): boolean => skill.with === 'art' || skill.with === 'arts'
/** What it'd cost her now. */
export function costOf(her: Heroine, id: SkillId): number {
  const skill = SKILLS[id]
  return Math.round(skill.sp * (her.heat && isSpell(skill) ? 2 : 1) * (her.habits.includes('small-print') ? 0.8 : 1))
}

export function uses(s: Fight, her: Heroine, move: Extract<Move, { do: 'skill' }>): void {
  const skill = SKILLS[move.skill], kinds = kindsOf(move.skill, her), held = her.focus, n = move.focus, hot = her.heat && isSpell(skill)
  const sp = her.gift === 'lucky-coin' && roll(s) < 0.25 ? 0 : costOf(her, move.skill)
  pays(her, n)
  her.sp -= sp
  if (hot) her.heat = false
  if (!skill.free) delete her.next.purse
  say(s, { kind: 'act', id: her.id, do: 'skill', skill: move.skill, sp, focus: n, ...(kinds[0] && { with: kinds[0] }) })
  const how: How = { focus: n, held }

  const foes = skill.to === 'foes' ? s.foes.filter(up) : skill.to === 'foe' ? [aimed(s, her, move.target!)] : []
  if (skill.power) {
    const power = (skill.power + (skill.perBlow ?? 0) * Math.min(8, her.blows)) * BOOST[n]! * (hot ? 1.8 : 1)
    const times = skill.perGuest ? Math.max(1, s.order.invited ?? 0) : skill.hits ?? 1
    // A guest's hit is one kind, turn about. Anything else is every kind it has, each time.
    for (const foe of foes) for (let i = 0; i < times; i++) for (const kind of skill.perGuest ? [kinds[i % kinds.length]!] : kinds) hit(s, her, foe, kind, power, how)
    her.last = kinds.at(-1)!
  }
  for (const foe of foes) {
    if (!up(foe)) continue
    for (const [is, rounds] of Object.entries(skill.leaves ?? {}) as [Trouble, number][]) troubles(s, her, foe, is, rounds + n)
    for (const [stat, rounds] of Object.entries(skill.shifts ?? {}) as [Stat, number][]) shifts(s, her.id, foe, stat, rounds - n)
    if (skill.does) TO_FOE[skill.does]?.(s, her, foe, n)
  }

  const all = skill.to === 'friends' || (skill.to === 'friend' && skill.heals && her.next.heals)
  const friends = all ? s.heroines.filter(up) : skill.to === 'friend' || skill.to === 'fallen' ? [heroineIn(s, move.target!)!] : skill.to === 'herself' ? [her] : []
  if (all && skill.to === 'friend') delete her.next.heals
  for (const friend of friends) {
    if (skill.to === 'fallen') { friend.hp = 1; say(s, { kind: 'stand', id: friend.id, by: her.id, hp: 1 }) }
    if (skill.heals) heals(s, her, friend, skill.heals * (1 + HEAL_BOOST * n))
    for (const [stat, rounds] of Object.entries(skill.shifts ?? {}) as [Stat, number][]) shifts(s, her.id, friend, stat, rounds + n)
    if (skill.does) TO_FRIEND[skill.does]?.(s, her, friend, n)
  }
  if (skill.does) FOR_ALL[skill.does]?.(s, her, move, n)
  if (skill.guest) { s.guest = skill.guest + n + (her.habits.includes('good-company') ? 1 : 0); say(s, { kind: 'guest', by: her.id, rounds: s.guest }) }
  if (skill.dares) dares(s, her, skill.dares + n)
}
function dares(s: Fight, her: Heroine, rounds: number): void {
  her.dares = rounds
  const foes = s.foes.filter((f) => f.fancies !== her.id && ((aimOf(f) && aimOf(f) !== her.id) || f.intent?.move === 'grab'))
  for (const f of foes) aims(s, f, undefined, her.id)
  say(s, { kind: 'dares', id: her.id, rounds, foes: foes.map((f) => f.id) })
  if (foes.length) s.moments.push({ kind: 'stood-in-front', by: her.id })
}

function cushions(s: Fight, her: Heroine, friend: Heroine, part: number): void {
  friend.cushion = Math.max(friend.cushion, Math.round(friend.maxHp * part))
  say(s, { kind: 'cushioned', id: friend.id, by: her.id, cushion: friend.cushion })
}

type Does = NonNullable<Skill['does']>
const TO_FOE: Partial<Record<Does, (s: Fight, her: Heroine, foe: Foe, focus: number) => void>> = {
  'cut-in': (s, _, foe) => {
    // She goes last: this round if she's still to come, or the next.
    if (toCome(s, foe.id)) { s.turns.splice(s.turns.indexOf(foe.id, s.turn + 1), 1); s.turns.push(foe.id) } else s.late.push(foe.id)
    say(s, { kind: 'moves', id: foe.id, to: 'last' })
  },
  // It strikes out a clause, too, and there's no hiding from it.
  read: (s, her, foe) => { spots(s, her, foe); strikesOut(s, foe); shows(s, foe, foe.weak) },
  name: (s, her, foe) => { if (!foe.weak.includes(her.art)) foe.weak.push(her.art); shows(s, foe, [her.art]) },
  delay: (s, her, foe, focus) => { foe.raised += 1 + focus; foe.intent = { move: 'hold', rounds: foe.raised - 1 }; foe.planned = null; say(s, { kind: 'delayed', id: foe.id, by: her.id, rounds: foe.raised }) },
}
const TO_FRIEND: Partial<Record<Does, (s: Fight, her: Heroine, friend: Heroine, focus: number) => void>> = {
  edge: (_, her, friend, focus) => { friend.edge = { kind: her.art, rounds: 3 + focus } },
  pep: (s, her, friend, focus) => gains(s, friend, 2 + focus, her.id),
  bath: (s, her, friend, focus) => { clears(s, her, friend); friend.mends = 3 + focus },
  cushion: (s, her, friend, focus) => cushions(s, her, friend, 0.2 + 0.08 * focus),
  hold: (_, her, __, focus) => { her.holds = 2 + focus },
  first: (s, her) => { s.first.push(her.id); say(s, { kind: 'moves', id: her.id, to: 'next' }) },
  riposte: (_, her) => { her.riposte = true },
  showing: (_, her, __, focus) => { her.showing = 3 + focus },
  extra: (s, her) => { her.extra = 2; say(s, { kind: 'again', id: her.id, left: 2 }) },
  heat: (_, her) => { her.heat = true },
}
const FOR_ALL: Partial<Record<Does, (s: Fight, her: Heroine, move: Extract<Move, { do: 'skill' }>, focus: number) => void>> = {
  nobody: (s, _, __, focus) => { s.nobody = 2 + focus },
  encore: (s) => helps(s),
  decoy: (s) => { s.decoy = true },
  swap: (s, _, { target, other }) => {
    const a = s.turns.indexOf(target!, s.turn + 1), b = s.turns.indexOf(other!, s.turn + 1)
    ;[s.turns[a], s.turns[b]] = [s.turns[b]!, s.turns[a]!]
    say(s, { kind: 'moves', id: s.turns[Math.min(a, b)]!, to: 'next' })
  },
}
export function shows(s: Fight, foe: Foe, weak: readonly Kind[]): void {
  const found = weak.filter((k) => foe.weak.includes(k) && !foe.known.includes(k))
  foe.known.push(...found)
  if (found.length) say(s, { kind: 'shown', id: foe.id, weak: found })
}

/** Your guest throws a wet towel at whoever's driest. She never has the last blow. */
export function helps(s: Fight): void {
  const standing = s.foes.filter(up), foe = standing.find((f) => !f.soaked) ?? standing[0]
  if (!foe) return
  const amount = Math.min(foe.hp - 1, Math.round(HIT.towel * spread(s)))
  foe.hp -= amount
  foe.soaked = true
  say(s, { kind: 'towel', id: foe.id, amount, hp: foe.hp, left: s.guest })
  say(s, { kind: 'soaked', ids: [foe.id], by: 'towel' })
}

// --- the Crown ------------------------------------------------------------------------------------------------------------------

/** All of its light, to one woman. */
export function gives(s: Fight, to: Heroine): void {
  to.focus = Math.min(FOCUS.max, to.focus + s.light)
  s.light = 0
  say(s, { kind: 'gives', to: to.id, focus: to.focus })
}
/** The Crowned Strike: the shield first, then both her kinds, and each always counts. */
export function strikes(s: Fight, her: Heroine, target: UnitId): void {
  const foe = foeIn(s, target)!, held = her.focus
  pays(her, BOND.strike.focus)
  her.had.strike = true
  delete her.next.purse
  say(s, { kind: 'act', id: her.id, do: 'strike', focus: BOND.strike.focus })
  chips(s, her, foe, BOND.strike.shields)
  for (const kind of [her.arm, her.art] as const) hit(s, her, foe, kind, BOND.strike.power, { sure: true, focus: BOND.strike.focus, held })
  her.last = her.art
}
/** All five at once: one hit of every kind each of them has, on every foe. */
export function crownsAll(s: Fight, her: Heroine): void {
  s.partyCrown = false
  say(s, { kind: 'act', id: her.id, do: 'party-crown', focus: 0 })
  for (const h of s.heroines) for (const kind of handsOf(h)) for (const foe of s.foes) if (up(h)) hit(s, h, foe, kind, PARTY_CROWN)
}

// --- her Flourish -----------------------------------------------------------------------------------------------------------------

export function flourishes(s: Fight, her: Heroine, target?: UnitId): void {
  her.ring = 0
  say(s, { kind: 'act', id: her.id, do: 'flourish', focus: 0 })
  const foes = s.foes.filter(up), friends = s.heroines.filter(up), at = target === undefined ? undefined : unitIn(s, target), foe = at as Foe, friend = at as Heroine
  switch (her.gift!) {
    case 'early-riser': s.turns.push(her.id); say(s, { kind: 'moves', id: her.id, to: 'last' }); break
    case 'packed-lunch': gains(s, her, 3, her.id); break
    case 'sharp-eye': for (const f of foes) shows(s, f, f.weak); her.next.sure = true; break
    case 'borrowed-blade': her.next.arms = true; break
    case 'good-boots': s.first.push(...friends.map((h) => h.id)); break
    case 'heavy-hand': her.next.heavy = true; break
    case 'domino': for (const f of foes) chips(s, her, f, 1); break
    case 'kick-her': foe.broken++; break
    case 'door-kicker': foe.bare = true; break
    case 'follow-through': her.next.wide = true; break
    case 'thick-skin': her.covers = true; break
    case 'stubborn': clears(s, her, her); heals(s, her, her, 1); break
    case 'warm-hands': her.next.heals = true; break
    case 'mother-hen': for (const h of friends) cushions(s, her, h, 0.15); break
    case 'clean-living': s.clean = 3; for (const h of friends) { delete h.is.tipsy; delete h.is.flustered } break
    case 'all-in': her.next.purse = true; break
    case 'lucky-coin': for (let i = 1 + Math.floor(roll(s) * 6); i > 0; i--) hit(s, her, foe, leadKind(her), 0.7); break
    case 'bad-idea': her.hp = Math.max(1, Math.round(her.hp / 2)); gains(s, her, 3, her.id); break
    case 'show-off': her.next.crits = 3; break
    case 'double-dare': her.dodges = true; for (const f of foes) if (f.fancies !== her.id) aims(s, f, undefined, her.id); break
    case 'heartbreaker': for (const f of foes) troubles(s, her, f, 'flustered', TROUBLE.rounds.flustered); break
    case 'light-fingers': {
      const worn = (['might', 'ward', 'haste'] as const).filter((k) => foe[k] > 0)
      for (const k of worn) { shifts(s, her.id, her, k, foe[k]); shifts(s, her.id, foe, k, -foe[k]) }
      if (!worn.length) { shifts(s, her.id, her, 'might', STAT.rounds); shifts(s, her.id, foe, 'might', -STAT.rounds) }
      break
    }
    case 'muse': rings(s, friend, RING.full); break
    case 'loud': for (const f of foes) if (aimOf(f) === her.id) shifts(s, her.id, f, 'might', -STAT.rounds); break
    case 'bad-influence': for (const u of [...foes, ...friends]) troubles(s, her, u, 'tipsy', TROUBLE.rounds.tipsy); break
  }
}

export { feeds, signs }
