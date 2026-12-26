// How each foe thinks: what she means to do this round, shown before she does it.
import { CELLAR, DOOR, ROAD, YARD } from './encounters'
import { roll, up } from './run'
import type { Fight, Foe, Heroine, Intent } from './types'

/** Whoever's daring them all, or somebody at random. She won't aim at whoever she's Smitten with, and somebody Loud is hard to
 * miss. */
function pick(s: Fight, f: Foe): Heroine {
  const all = s.heroines.filter(up), may = all.filter((h) => h.id !== f.fancies), standing = may.length ? may : all
  const heard = standing.flatMap((h) => (h.gift === 'loud' ? [h, h] : [h]))
  return standing.find((h) => h.dares) ?? heard[Math.floor(roll(s) * heard.length)]!
}

const THINK: Readonly<Record<Foe['look'], (s: Fight, f: Foe) => Intent>> = {
  bruiser: (s, f) => {
    const target = s.heroines.filter(up)[0]!.id
    if (f.raised === 1) return { move: 'trough', target, share: DOOR.trough }
    if (s.round % 4 === 2) return { move: 'lift', rounds: DOOR.warning }
    return { move: 'shove', target, share: DOOR.shove }
  },
  hand: (s, f) => ({ move: 'swing', target: pick(s, f).id, power: 1 }),
  sergeant: (s, f) => {
    if (f.raised) return { move: 'barrel', target: s.heroines.find((h) => h.id === f.aim && up(h))?.id ?? pick(s, f).id, power: ROAD.five.sergeant.barrel }
    return s.round % 3 === 1 ? { move: 'heave', target: pick(s, f).id } : { move: 'swing', target: pick(s, f).id, power: 1 }
  },
  brewer: (s, f) => (f.raised ? { move: 'eel', power: CELLAR.eel.power } : s.round % 3 === 1 ? { move: 'fish' } : { move: 'swing', target: pick(s, f).id, power: 1 }),
  champion: (s, f) => (f.raised ? { move: 'hammer', power: YARD.champion.hammer } : s.round % 3 === 2 ? { move: 'raise' } : { move: 'swing', target: pick(s, f).id, power: 1 }),
}
/** With a big move still rounds away, she only holds it. */
export const think = (s: Fight, f: Foe): Intent => (f.raised > 1 ? { move: 'hold', rounds: f.raised - 1 } : THINK[f.look](s, f))
