// How each foe thinks: what she means to do this round, shown before she does it.
import type { HeroineId } from './contracts'
import { BOSS, CELLAR, DOOR, ROAD, YARD } from './encounters'
import { openTo, several } from './hooks'
import { handsOf } from './kinds'
import { hooksTaught } from './lessons'
import { HOOK } from './numbers'
import { roll, up } from './run'
import type { Fight, Foe, Heroine, Intent } from './types'

/** Whoever's daring them all, or somebody at random. She won't aim at whoever she's Smitten with, and somebody Loud is hard to
 * miss. */
export function pick(s: Fight, f: Foe): Heroine {
  const tied = s.heroines.find((h) => h.id === f.thread && up(h))
  if (tied && f.thread !== f.fancies && roll(s) < 0.5) return tied
  const all = s.heroines.filter(up), may = all.filter((h) => h.id !== f.fancies), standing = may.length ? may : all
  const heard = standing.flatMap((h) => (h.gift === 'loud' ? [h, h] : [h]))
  return standing.find((h) => h.dares) ?? heard[Math.floor(roll(s) * heard.length)]!
}

const swings = (s: Fight, f: Foe, power = 1): Intent => ({ move: 'swing', target: pick(s, f).id, power })
const holds = (s: Fight, f: Foe) => s.heroines.some((h) => h.away?.by === f.id), busy = (s: Fight, f: Foe) => s.heroines.some((h) => h.dared?.by === f.id)
/** Whoever has nothing that counts on her, or anybody if they all do. */
function harmless(s: Fight, f: Foe, not?: HeroineId): Heroine | undefined {
  const open = openTo(f), may = s.heroines.filter((h) => up(h) && h.id !== not)
  return may.filter((h) => !handsOf(h).some((k) => open.includes(k))).sort((a, b) => Number(b.id === f.thread) - Number(a.id === f.thread))[0] ?? may[Math.floor(roll(s) * may.length)]
}
const THINK: Readonly<Record<Foe['look'], (s: Fight, f: Foe) => Intent>> = {
  bruiser: (s, f) => {
    const target = s.heroines.find(up)!.id
    if (f.raised === 1) return { move: 'trough', target, share: DOOR.trough }
    if (s.round % 4 === 2) return { move: 'lift', rounds: DOOR.warning }
    return { move: 'shove', target, share: DOOR.shove }
  },
  hand: (s, f) => ({ move: 'swing', target: pick(s, f).id, power: 1 }),
  sergeant: (s, f) => {
    if (f.raised) return { move: 'barrel', target: s.heroines.find((h) => h.id === f.aim && up(h))?.id ?? pick(s, f).id, power: ROAD.five.sergeant.barrel }
    return s.round % 3 === 1 ? { move: 'heave', target: pick(s, f).id } : { move: 'swing', target: pick(s, f).id, power: 1 }
  },
  // The dungeon's boss: at half her health she goes fishing every other round.
  brewer: (s, f) => (f.raised ? { move: 'eel', power: CELLAR.eel.power } : s.round % (f.boss?.phase === 2 ? 2 : 3) === 1 ? { move: 'fish' } : { move: 'swing', target: pick(s, f).id, power: 1 }),
  champion: (s, f) => (f.raised ? { move: 'hammer', power: YARD.champion.hammer } : s.round % 3 === 2 ? { move: 'raise' } : swings(s, f)),

  // --- the ten powers ---
  darer: (s, f) => (s.round % 3 === 1 && !busy(s, f) ? { move: 'dare', target: pick(s, f).id } : swings(s, f)),
  bailiff: (s, f) => swings(s, f, 1.2),
  clerk: (s, f) => {
    const friend = s.foes.filter((x) => x !== f && up(x) && !x.broken).sort((a, b) => b.atk - a.atk)[0]
    if (friend && s.round % 3 === 1 && openTo(friend).length > 1) return { move: 'clause', on: friend.id }
    return friend && s.round % 3 === 2 ? { move: 'offer', target: pick(s, f).id } : swings(s, f, 0.7)
  },
  dragon: (s, f) => (f.raised ? { move: 'carry', target: s.heroines.find((h) => h.id === f.aim && up(h))?.id ?? pick(s, f).id } : s.round % 4 === 1 && several(s) && !holds(s, f) ? { move: 'claim', target: pick(s, f).id } : swings(s, f, holds(s, f) ? 0.8 : 1)),
  servant: (s, f) => swings(s, f), dancer: (s, f) => swings(s, f), chorus: (s, f) => swings(s, f), maid: (s, f) => swings(s, f), face: (s, f) => (!f.fake && !f.guise && f.seen >= HOOK.hides ? { move: 'faces' } : swings(s, f)),
  leader: (s, f) => ({ move: 'swing', target: s.quarry?.who ?? pick(s, f).id, power: 1 }),
  pack: (s, f) => ({ move: 'swing', target: s.quarry?.who ?? pick(s, f).id, power: 1 }),
  gardener: (s, f) => {
    const may = s.heroines.filter((h) => up(h) && !h.own), a = may[Math.floor(roll(s) * may.length)], others = may.filter((h) => h.way !== a?.way), b = others[Math.floor(roll(s) * others.length)]
    return s.round % 3 === 1 && a && b && !s.heroines.some((h) => h.own) ? { move: 'trade', target: a.id, other: b.id } : swings(s, f)
  },
  flower: (s, f) => {
    const worst = s.foes.filter((x) => x !== f && up(x) && x.hp < x.maxHp).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0]
    return worst ? { move: 'tend', on: worst.id } : swings(s, f, 0.4)
  },
  shade: (s, f) => (!f.hidden && f.seen >= HOOK.hides ? { move: 'hide' } : swings(s, f)),
  bride: (s, f) => (f.raised ? { move: 'wed', target: s.heroines.find((h) => h.id === f.aim && up(h))?.id ?? pick(s, f).id } : !holds(s, f) && several(s) && s.round % 5 === 1 ? { move: 'propose', target: pick(s, f).id } : swings(s, f)),
  singer: (s, f) => (s.song ? swings(s, f, 0.8) : { move: 'sing', song: Math.floor(s.round / HOOK.song) % 2 ? 'nothing-heals' : 'slow-first' }),

  // --- the first release's bosses: what each does first. `second` has the rest of her round. ---
  toll: (s, f) => (f.boss?.phase === 2 && !f.boss.tame ? hammers(s, f, BOSS.bridge.hammer) : s.round % 3 === 1 && !busy(s, f) ? { move: 'dare', target: pick(s, f).id } : swings(s, f)),
  'horde-lieutenant': (s, f) => {
    if (busy(s, f)) return swings(s, f)
    const a = harmless(s, f), b = f.boss?.phase === 2 && s.heroines.filter(up).length > 2 ? harmless(s, f, a?.id) : undefined
    return a ? { move: 'dare', target: a.id, ...(b && { other: b.id }) } : swings(s, f)
  },
  'covenant-lieutenant': (s, f) => ({ move: 'offer', target: pick(s, f).id }),
  notary: (s, f) => {
    const her = s.foes.find((x) => x.boss && up(x))
    return her && s.round % 2 === 0 && openTo(her).length > 1 ? { move: 'clause', on: her.id } : swings(s, f)
  },
  'horde-herald': (s, f) => {
    if (f.boss?.phase === 2 && !f.boss.tame && (f.raised || s.round % everyOf(f) === 0)) return hammers(s, f, BOSS.herald.hammer)
    if (busy(s, f)) return swings(s, f)
    const a = harmless(s, f), b = s.heroines.filter(up).length > 2 ? harmless(s, f, a?.id) : undefined
    return a ? { move: 'dare', target: a.id, ...(b && { other: b.id }) } : swings(s, f)
  },
}
/** A round's warning, and then everybody. */
const hammers = (s: Fight, f: Foe, power: number, every = everyOf(f)): Intent => (f.raised ? { move: 'hammer', power } : s.round % every === 0 ? { move: 'raise' } : swings(s, f))
/** How often a boss raises her big move: every third round, or every second once she's past half health on the hardest telling. */
const everyOf = (f: Foe): number => (f.boss?.late ? 2 : 3)
/** A boss's second turn: a plain blow. */
export const second = (s: Fight, f: Foe): Intent => swings(s, f, BOSS.second)
/** What a power does by its hook. Before a hook's been taught (QR33), whoever would do one just swings instead. */
const HOOK_MOVES: ReadonlySet<Intent['move']> = new Set(['dare', 'clause', 'offer', 'claim', 'carry', 'propose', 'wed', 'sing', 'trade', 'hide', 'faces'])
/** The bosses whose question changes in its own way at half health. */
const OWN_CHANGE: ReadonlySet<Foe['look']> = new Set(['toll', 'horde-lieutenant', 'covenant-lieutenant', 'horde-herald', 'brewer', 'champion'])
/** Of those, the ones with nothing big to raise of their own. */
const RAISES_LATE: ReadonlySet<Foe['look']> = new Set(['horde-lieutenant', 'covenant-lieutenant'])
/** With a big move still rounds away, she only holds it. */
export function think(s: Fight, f: Foe): Intent {
  if (f.raised > 1) return { move: 'hold', rounds: f.raised - 1 }
  // A castle defended: the ones with the ram mean every blow for the gate.
  if (f.rams && s.gate) return { move: 'ram', power: 1 }
  // Every other power's boss keeps her hook, and at half health raises something big every third round, unless a crack took it.
  if (f.boss?.phase === 2 && !f.boss.tame && !OWN_CHANGE.has(f.look) && (f.raised || s.round % everyOf(f) === 0)) return hammers(s, f, BOSS.raised)
  // How she tells it: a boss whose question changes its own way raises something big as well, past half health, every third round.
  if (f.boss?.late && !f.boss.tame && RAISES_LATE.has(f.look) && (f.raised || s.round % 3 === 0)) return hammers(s, f, BOSS.raised, 3)
  const intent = THINK[f.look](s, f)
  return HOOK_MOVES.has(intent.move) && !hooksTaught(s.order.taught) ? swings(s, f) : intent
}
