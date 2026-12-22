// How each foe thinks: what she means to do this round, shown before she does it.
import { CELLAR, DOOR, ROAD } from './encounters'
import { roll, up } from './run'
import type { Fight, Foe, Heroine, Intent } from './types'

/** Whoever's daring them all, or somebody at random. */
function pick(s: Fight): Heroine {
  const standing = s.heroines.filter(up)
  return standing.find((h) => h.dares) ?? standing[Math.floor(roll(s) * standing.length)]!
}

const THINK: Readonly<Record<Foe['look'], (s: Fight, f: Foe) => Intent>> = {
  bruiser: (s, f) => {
    const target = s.heroines.filter(up)[0]!.id
    if (f.raised === 1) return { move: 'trough', target, share: DOOR.trough }
    if (f.raised > 1) return { move: 'hold', rounds: f.raised - 1 }
    if (s.round % 4 === 2) return { move: 'lift', rounds: DOOR.warning }
    return { move: 'shove', target, share: DOOR.shove }
  },
  hand: (s) => ({ move: 'swing', target: pick(s).id, power: 1 }),
  sergeant: (s, f) => {
    if (f.raised) return { move: 'barrel', target: s.heroines.find((h) => h.id === f.aim && up(h))?.id ?? pick(s).id, power: ROAD.five.sergeant.barrel }
    return s.round % 3 === 1 ? { move: 'heave', target: pick(s).id } : { move: 'swing', target: pick(s).id, power: 1 }
  },
  brewer: (s, f) => (f.raised ? { move: 'eel', power: CELLAR.eel.power } : s.round % 3 === 1 ? { move: 'fish' } : { move: 'swing', target: pick(s).id, power: 1 }),
}
export const think = (s: Fight, f: Foe): Intent => THINK[f.look](s, f)
