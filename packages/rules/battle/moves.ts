// What she can do now: why a move can't be made, and every one that can.
import { costOf } from './acts'
import { giftOf } from './gifts'
import { openTo, PACK } from './hooks'
import { handsOf, type Kind } from './kinds'
import { BOND, CROWN, FOCUS, RING } from './numbers'
import { heroineIn, foeIn, teaches, toCome, up } from './run'
import { SKILLS } from './skills'
import type { Fight, Foe, Heroine, Move, UnitId } from './types'

/** The Heroine whose turn it is; null once it's over. */
export const actorOf = (s: Fight): Heroine | null => (s.over ? null : heroineIn(s, s.turns[s.turn] ?? '') ?? null)
/** Whether you can be sure this kind counts on her: it's been found, or she's Soaked and it's ice or lightning. */
export const counts = (f: Pick<Foe, 'known' | 'soaked' | 'weak' | 'hidden' | 'locked'>, kind: Kind): boolean => (f.known.includes(kind) && openTo(f).includes(kind)) || (f.soaked && (kind === 'ice' || kind === 'lightning'))
/** The most Focus she can put into one move. */
export const purseOf = (her: Heroine): number => (her.is.flustered ? 0 : Math.min(her.next.purse ? FOCUS.purse : FOCUS.spend, her.focus))

/** Why a move can't be made, in a word for the screen; null when it can. */
export type Why = 'over' | 'not-yet-taught' | 'no-target' | 'not-hers' | 'focus' | 'sp' | 'flustered' | 'smitten' | 'nobody-with-you' | 'nothing-raised' | 'no-light' | 'ring' | 'used' | 'dared' | 'nothing-to-sign' | 'no-lunch'
export function refusal(s: Fight, move: Move): Why | null {
  const her = actorOf(s)
  if (!her) return 'over'
  if (!teaches(s, move.do)) return 'not-yet-taught'
  const foe = (id: UnitId | undefined) => { const f = id === undefined ? undefined : foeIn(s, id); return f && up(f) ? f : undefined }
  const friend = (id: UnitId | undefined) => (id === undefined ? undefined : heroineIn(s, id))
  // She won't lift a hand to whoever she's Smitten with, unless there's nobody else.
  const wont = (id: UnitId) => her.dared?.by !== id && her.fancies === id && s.foes.some((f) => up(f) && f.id !== id)
  // Dared, she'll have nobody else.
  const elsewhere = (id: UnitId) => !!her.dared && her.dared.by !== id && s.foes.some((f) => up(f) && f.id === her.dared!.by)
  switch (move.do) {
    case 'guard': return move.gate && !s.gate ? 'no-target' : null
    case 'crown': {
      const to = friend(move.to)
      return !s.crown || s.light < CROWN.gathers ? 'no-light' : !to || !up(to) ? 'no-target' : to.focus >= FOCUS.max ? 'focus' : null
    }
    case 'flourish': {
      if (!her.gift) return 'not-hers'
      if (her.ring < RING.full) return 'ring'
      const { at } = giftOf(her.gift), f = foe(move.target), h = friend(move.target)
      if (at === 'friend') return h && up(h) && h !== her ? null : 'no-target'
      return !at || (f && (at === 'foe' || f.broken > 0)) ? null : 'no-target'
    }
    case 'strike':
      if (!her.perks.trueLove || !s.crown) return 'not-hers'
      if (her.had.strike) return 'used'
      return !foe(move.target) ? 'no-target' : elsewhere(move.target) ? 'dared' : wont(move.target) ? 'smitten' : her.is.flustered ? 'flustered' : her.focus < BOND.strike.focus ? 'focus' : null
    case 'party-crown': return s.partyCrown ? null : 'used'
    case 'sign': return her.offer ? null : 'nothing-to-sign'
    case 'lunch': return !s.lunch ? 'no-lunch' : s.foes.some((f) => PACK(f) && up(f) && !f.broken && !f.eating) ? null : 'no-target'
    // Ten side by side: her partner, standing, and neither of them in or out yet this round.
    case 'tag': return !s.bench.some((b) => b.id === her.partner && up(b)) ? 'no-target' : s.tagged.includes(her.id) ? 'used' : null
  }
  if (!Number.isInteger(move.focus) || move.focus < 0) return 'focus'
  if (move.focus > purseOf(her)) return her.is.flustered ? 'flustered' : 'focus'
  if (move.do === 'attack') return !handsOf(her).includes(move.kind) ? 'not-hers' : !foe(move.target) ? 'no-target' : elsewhere(move.target) ? 'dared' : wont(move.target) ? 'smitten' : null
  if (!her.skills.includes(move.skill)) return 'not-hers'
  const skill = SKILLS[move.skill], h = friend(move.target)
  if (skill.guest && (s.guest || !s.order.guest)) return 'nobody-with-you'
  if ((skill.needs === 'guest' && !s.guest) || (skill.needs === 'invited' && !s.order.invited)) return 'nobody-with-you'
  if (skill.does === 'decoy' && s.decoy) return 'used'
  if (costOf(her, move.skill) > her.sp) return 'sp'
  if (skill.to === 'foe') {
    const f = foe(move.target)
    return !f ? 'no-target' : skill.needs === 'raised' && !f.raised ? 'nothing-raised' : elsewhere(f.id) ? 'dared' : wont(f.id) ? 'smitten' : null
  }
  if (skill.to === 'friend') return h && up(h) && !(skill.does === 'pep' && h === her) ? null : 'no-target'
  if (skill.to === 'fallen') return h && h.hp <= 0 ? null : 'no-target'
  if (skill.to === 'two') return move.target !== move.other && [move.target, move.other].every((id) => { const x = friend(id); return x && up(x) && x !== her && toCome(s, x.id) }) ? null : 'no-target'
  return null
}

/** Every move the rules would take now. */
export function movesOf(s: Fight): Move[] {
  const her = actorOf(s)
  if (!her) return []
  const foes = s.foes.filter(up).map((f) => f.id), all = s.heroines.map((h) => h.id), focuses = Array.from({ length: purseOf(her) + 1 }, (_, i) => i)
  const moves: Move[] = [
    { do: 'guard' }, { do: 'party-crown' }, { do: 'flourish' }, { do: 'sign' }, { do: 'lunch' }, { do: 'tag' }, { do: 'guard', gate: true },
    ...all.map((to): Move => ({ do: 'crown', to })),
    ...[...foes, ...all].map((target): Move => ({ do: 'flourish', target })),
    ...foes.map((target): Move => ({ do: 'strike', target })),
    ...foes.flatMap((target) => handsOf(her).flatMap((kind) => focuses.map((focus): Move => ({ do: 'attack', kind, target, focus })))),
    ...her.skills.flatMap((skill) => focuses.flatMap((focus): Move[] => {
      const { to } = SKILLS[skill]
      if (to === 'foe') return foes.map((target) => ({ do: 'skill', skill, target, focus }))
      if (to === 'friend' || to === 'fallen') return all.map((target) => ({ do: 'skill', skill, target, focus }))
      if (to === 'two') return all.flatMap((target, i) => all.slice(i + 1).map((other): Move => ({ do: 'skill', skill, target, other, focus })))
      return [{ do: 'skill', skill, focus }]
    })),
  ]
  // A Flourish that needs no pointing is offered once, without a target.
  return moves.filter((m) => !refusal(s, m) && !(m.do === 'flourish' && m.target !== undefined && !giftOf(her.gift!).at))
}
