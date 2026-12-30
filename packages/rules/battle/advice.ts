// A sensible move from what the player can see, and nothing more. It's Auto, the move that glows after two losses, and what the
// balance tests play as a careful player.
import { giftOf } from './gifts'
import { collectorOf, PACK } from './hooks'
import { handsOf } from './kinds'
import { actorOf, counts, movesOf, purseOf, refusal } from './moves'
import { FOCUS } from './numbers'
import { heroineIn, teaches, toCome, up } from './run'
import { SKILLS } from './skills'
import type { Fight, Foe, Heroine, Move } from './types'

/** Who the Crown's light goes to: her, when it makes her turn a Break or a big one, or when somebody's about to take it. */
function lights(s: Fight, her: Heroine, standing: readonly Foe[], hand: number): Move | null {
  if (!s.light) return null
  const more = Math.min(FOCUS.spend, her.focus + s.light), mine = handsOf(her)
  const reach = standing.some((f) => !f.broken && mine.some((k) => counts(f, k)) && f.shield - 1 > hand && f.shield - 1 <= more)
  const burst = standing.some((f) => f.broken) && hand < FOCUS.spend, going = standing.some((f) => f.intent?.move === 'grab' && s.turns.indexOf(f.id) > s.turn) && !s.heroines.some((h) => up(h) && h.guard)
  if (reach || burst) return { do: 'crown', to: her.id }
  if (!going) return null
  const to = [...s.heroines].filter(up).sort((a, b) => a.focus - b.focus)[0]!
  return to.focus < FOCUS.max ? { do: 'crown', to: to.id } : null
}
/** The one who's got your friend wrong: she's holding an arm that isn't hers. */
const wrongArm = (s: Fight, f: Foe): boolean => !!f.guise && heroineIn(s, f.guise.who)?.arm !== f.guise.arm
/** Who's worth hitting: only whoever dared her, the real face, and nobody you can tell is a copy. */
function worth(s: Fight, her: Heroine): Foe[] {
  const all = s.foes.filter(up), dared = all.filter((f) => f.id === her.dared?.by), real = all.filter((f) => wrongArm(s, f))
  return dared.length ? dared : real.length ? real : all
}
/** The one whose hook you'd most like to be rid of. */
const pest = (f: Foe): number => (f.look === 'clerk' || f.look === 'singer' || f.look === 'notary' ? 2 : f.look === 'leader' || f.look === 'gardener' || f.look === 'darer' || (f.look === 'bride' && f.raised) || f.hoard ? 1 : 0)
/** Her answer to a hook, when it wants one now. */
function answers(s: Fight, her: Heroine, standing: readonly Foe[], hand: number): Move | null {
  const can = (move: Move) => (refusal(s, move) ? null : move), mine = handsOf(her)
  if (her.offer) {
    const more = Math.min(FOCUS.spend, her.focus + 3), useful = standing.some((f) => f.broken || (mine.some((k) => counts(f, k)) && f.shield - 1 > hand && f.shield - 1 <= more))
    if (!collectorOf(s, her.offer) || (useful && her.hp > her.maxHp * 0.7)) return can({ do: 'sign' })
  }
  const pack = s.foes.filter((f) => PACK(f) && up(f) && !f.broken && !f.eating && toCome(s, f.id))
  if (s.lunch && pack.length > 3) return can({ do: 'lunch' })
  if (s.quarry?.who === her.id && pack.length > 1) return can({ do: 'guard' })
  // Somebody's been dared who can't hurt her. A friend's art on her blade makes her the right woman.
  const stuck = s.heroines.find((h) => up(h) && h.dared && !h.edge && standing.some((f) => f.id === h.dared!.by && !handsOf(h).some((k) => counts(f, k)) && counts(f, her.art) && !f.broken))
  if (stuck && stuck !== her && toCome(s, stuck.id)) { const m = can({ do: 'skill', skill: 'lend-an-edge', target: stuck.id, focus: 0 }); if (m) return m }
  // If it's her, and nothing she has counts, she's more use with her guard up, unless the foe's down.
  const by = her.dared && standing.find((f) => f.id === her.dared!.by)
  if (by && !by.broken && !by.hidden && by.known.length >= Math.min(3, by.weak.length) && !mine.some((k) => counts(by, k)) && !(her.edge && counts(by, her.edge.kind)) && her.way !== 'healer') return can({ do: 'skill', skill: 'parade', focus: 0 }) ?? can({ do: 'guard' })
  const hidden = standing.find((f) => f.hidden)
  if (hidden) return can({ do: 'attack', kind: 'light', target: hidden.id, focus: 0 }) ?? can({ do: 'skill', skill: 'read-her-like-a-book', target: hidden.id, focus: 0 })
  return null
}
/** Her Flourish when it's any use, the strike on whoever it Breaks, and the party crown on a crowd. */
function wholly(s: Fight, her: Heroine, standing: readonly Foe[]): Move | null {
  const can = movesOf(s), low = her.hp < her.maxHp * 0.5
  const target = [...standing].sort((a, b) => b.broken - a.broken || b.maxHp - a.maxHp)[0]!
  if (her.gift && !(her.gift === 'stubborn' && !low) && !(her.gift === 'bad-idea' && low)) {
    const at = giftOf(her.gift).at, best = can.filter((m) => m.do === 'flourish')
    const move = best.find((m) => m.do === 'flourish' && (at === 'friend' || m.target === undefined || m.target === target.id)) ?? best[0]
    if (move) return move
  }
  const strike = can.find((m) => m.do === 'strike' && m.target === target.id && (target.broken || target.shield <= 3))
  return strike ?? (standing.length > 2 || target.maxShield > 4 ? can.find((m) => m.do === 'party-crown') ?? null : null)
}

/** Auto leaves the big moves, a Flourish, a Crowned Strike and the party crown, to the player. With `big` it plays them too. */
export function advise(s: Fight, { big: whole = false } = {}): Move | null {
  const her = actorOf(s)
  if (!her) return null
  // Ten side by side: worn down, with her partner fresh behind her, she tags her in.
  const partner = s.bench.find((b) => b.id === her.partner)
  if (partner && up(partner) && her.hp < her.maxHp * 0.45 && partner.hp > partner.maxHp * 0.7 && !refusal(s, { do: 'tag' })) return { do: 'tag' }
  // A castle defended: with the gate taking a beating and nobody on it, she guards it.
  const rams = s.foes.filter((f) => up(f) && f.intent?.move === 'ram').length
  if (s.gate && !s.gate.guard && rams >= 2 && s.gate.hp < s.gate.maxHp * 0.7 && !refusal(s, { do: 'guard', gate: true })) return { do: 'guard', gate: true }
  const standing = worth(s, her)
  // Only what she's been taught.
  const allows = { includes: (m: Move['do']) => teaches(s, m) }, hand = purseOf(her), mine = handsOf(her)
  const can = (move: Move) => (refusal(s, move) ? null : move)
  const light = s.crown && allows.includes('crown') && her.focus < FOCUS.max ? lights(s, her, standing, hand) : null
  if (light) return light
  const answer = answers(s, her, standing, hand)
  if (answer) return answer
  const now = whole ? wholly(s, her, standing) : null
  if (now) return now

  // What she's tried on whom: a kind that bounced isn't worth trying again.
  const tried = new Set(s.moves.flatMap((m) => (m.do === 'attack' ? [`${m.target}:${m.kind}`] : [])))
  const right = (f: Foe) => mine.find((k) => counts(f, k))
  const guess = (f: Foe) => (f.known.length < f.weak.length ? mine.find((k) => !tried.has(`${f.id}:${k}`)) : undefined)

  if (allows.includes('skill')) {
    const hurt = s.heroines.filter((h) => up(h) && h.hp < h.maxHp * 0.62), worst = [...hurt].sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0]
    if (her.way === 'healer') {
      if (hurt.length >= 3) { const m = can({ do: 'skill', skill: 'round-of-drinks', focus: Math.min(1, hand) }); if (m) return m }
      if (worst && worst.hp < worst.maxHp * 0.5) { const m = can({ do: 'skill', skill: 'mend', target: worst.id, focus: 0 }); if (m) return m }
    }
    const all = her.skills.find((id) => SKILLS[id].to === 'foes'), shielded = standing.filter((f) => !f.broken)
    // Hitting everyone would only hit her copies.
    const reaches = standing.some((f) => f.guise) ? [] : shielded.filter((f) => counts(f, her.art) || (f.known.length < f.weak.length && s.round === 1))
    if (all && reaches.length >= 2) { const m = can({ do: 'skill', skill: all, focus: 0 }); if (m) return m }
  }
  // Lightning on anyone Soaked jumps to everybody else who is.
  const wet = standing.filter((f) => f.soaked && !f.broken)
  if (mine.includes('lightning') && wet.length >= 2) { const on = [...wet].sort((a, b) => a.shield - b.shield || a.hp - b.hp)[0]!; return { do: 'attack', kind: 'lightning', target: on.id, focus: 0 } }
  // The eel's coming for everybody: brace if she's wet, unless somebody can stop it first.
  const eel = standing.find((f) => f.look === 'brewer' && f.raised)
  if (eel && her.soaked && allows.includes('guard') && !(right(eel) && eel.shield - 1 <= hand)) return { do: 'guard' }
  // A barrel with her name on it: brace, unless she can stop it.
  const coming = standing.find((f) => f.raised && f.aim === her.id)
  if (coming && allows.includes('guard') && !(right(coming) && coming.shield - 1 <= hand)) return { do: 'guard' }

  // Whoever's about to have her turn and can be Broken now: that's a blow nobody takes.
  const waiting = (f: Foe) => !f.broken && !f.eating && s.turns.indexOf(f.id) > s.turn
  // The orc with the door only matters when her trough is about to land: until then, Focus is worth more saved.
  const pressing = (f: Foe) => (f.look === 'bruiser' ? f.raised === 1 : waiting(f) || f.raised > 0)
  const kindFor = (f: Foe) => right(f) ?? guess(f)
  const stop = standing.filter((f) => pressing(f) && kindFor(f) && f.shield - 1 <= hand && (right(f) || f.look !== 'bruiser'))
    .sort((a, b) => b.raised - a.raised || pest(b) - pest(a) || Number(!right(a)) - Number(!right(b)) || a.shield - b.shield || a.hp - b.hp)[0]
  if (stop) return { do: 'attack', kind: kindFor(stop)!, target: stop.id, focus: stop.shield - 1 }

  const down = standing.filter((f) => f.broken).sort((a, b) => a.hp - b.hp)[0]
  if (down) {
    const big = allows.includes('skill') ? her.skills.find((id) => SKILLS[id].to === 'foe' && SKILLS[id].power) : undefined
    const m = big && hand && can({ do: 'skill', skill: big, target: down.id, focus: hand })
    return m || { do: 'attack', kind: right(down) ?? mine[0]!, target: down.id, focus: hand }
  }
  // Nobody to stop and nobody down: take a point off whoever's closest to Breaking, and save.
  const next = [...standing].sort((a, b) => Number(!kindFor(a)) - Number(!kindFor(b)) || pest(b) - pest(a) || a.shield - b.shield || a.hp - b.hp)[0]!
  return { do: 'attack', kind: kindFor(next) ?? mine[0]!, target: next.id, focus: 0 }
}
