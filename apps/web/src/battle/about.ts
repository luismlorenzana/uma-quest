// What a finger held on somebody says about her, what a foe's about to do in a few words, and why a move can't be made just now.
import { GIFTS, HOOKS, isArm, openTo, type Fight, type Foe, type Heroine, type Intent, type Kind, type Power, type Why } from '@quest/rules/battle'
import { raisedOf, TROUBLE_WORDS } from './director'
import { ABOUT, KIND_WORDS, TROUBLE_ABOUT } from './words'

export interface About { title: string; text: string }
type Names = (id: string) => string
const list = (all: readonly string[]): string => (all.length < 2 ? all.join('') : `${all.slice(0, -1).join(', ')} and ${all.at(-1)!}`)

// --- what she's about to do ------------------------------------------------------------------------------------------------

const BIG = {
  trough: { starts: 'Going for the water trough', lands: 'The water trough!' }, breath: { starts: 'Breathing in', lands: 'Fire!' }, runup: { starts: 'Off for a run-up', lands: 'Here she comes!' },
  vanish: { starts: 'About to vanish', lands: 'Boo, any moment' }, note: { starts: 'Finding a note', lands: 'The big note!' },
} as const
/** Who's holding an actual hammer when she raises something. Every other boss raises something big of her own. */
const HAMMERS: ReadonlySet<Foe['look']> = new Set(['toll', 'horde-herald', 'champion'])
/** A few words for over her head. A blow is only a swing; anything longer is worth reading. */
export function intentWords(foe: Pick<Foe, 'look' | 'power' | 'raised'>, i: Intent): string {
  const kind = raisedOf(foe), big = kind in BIG ? BIG[kind as keyof typeof BIG] : BIG.trough
  switch (i.move) {
    case 'shove': return 'A shove'
    case 'swing': return 'A swing'
    case 'lift': return big.starts
    case 'hold': return foe.raised > 2 ? `Lands in ${foe.raised - 1} rounds` : kind === 'claim' && foe.look === 'bride' ? 'Waiting for a yes' : 'Lands next round'
    case 'trough': return big.lands
    case 'heave': return 'Barrel, next round'
    case 'barrel': return 'Barrel!'
    case 'fish': return 'The eel, next round'
    case 'eel': return 'The eel: everybody'
    case 'raise': return HAMMERS.has(foe.look) ? 'The hammer, next round' : 'Something big, next round'
    case 'ram': return 'At the gate'
    case 'hammer': return HAMMERS.has(foe.look) ? 'The hammer: everybody' : 'Something big: everybody'
    case 'grab': return 'After the Crown'
    case 'dare': return 'A dare for'
    case 'clause': return 'Writing a clause'
    case 'offer': return 'A contract for'
    case 'claim': return 'She wants'
    case 'carry': return 'Carrying off'
    case 'propose': return 'A ring for'
    case 'wed': return 'Marrying'
    case 'trade': return 'Swapping'
    case 'sing': return 'A song'
    case 'tend': return 'Seeing to a friend'
    case 'hide': return 'Slipping away'
    case 'faces': return 'Changing faces'
  }
}

// --- who she is --------------------------------------------------------------------------------------------------------------

const HOOK_ABOUT: Readonly<Record<Power, string>> = {
  horde: 'She dares people. Whoever’s dared can only hit her back, for two rounds, and gets a Focus for it.',
  covenant: 'She writes clauses, and locks what her friends are weak to. Break her, and every one of them’s struck out.',
  dominion: 'She sings, and it’s a rule for both sides while it lasts. Break her to stop it.',
  tails: 'One of these is real. She’s got your friend’s face right, and the wrong thing in her hand.',
  ember: 'She says who she wants, and then she takes her. Three points off her shield, or a Break, and she lets go.',
  velvet: 'They dance in pairs, and share what hits them. If one of you guards, there’s no dance.',
  umbral: 'She hides, and nothing counts till she’s found. Light finds her.',
  rime: 'She proposes. One hit that counts, inside three rounds, stops the wedding.',
  fang: 'They all chase one of you. Guard her, or Break their leader.',
  thorn: 'She swaps two friends’ skills, until she’s Broken.',
}
const signs = (u: Heroine | Foe): string[] => [
  ...(['might', 'ward', 'haste'] as const).flatMap((k) => (u[k] ? [`${k === 'might' ? 'Might' : k === 'ward' ? 'Guard' : 'Haste'} ${u[k] > 0 ? 'up' : 'down'} for ${Math.abs(u[k])}`] : [])),
  ...(Object.keys(u.is) as (keyof typeof u.is)[]).map((k) => `${TROUBLE_WORDS[k]}: ${TROUBLE_ABOUT[k]}`),
  ...(u.soaked ? [`Soaked: ${TROUBLE_ABOUT.soaked}`] : []),
]
const sentences = (all: readonly (string | false | null | undefined)[]): string => all.filter((s): s is string => !!s).map((s) => (/[.!?”]$/.test(s) ? s : `${s}.`)).join(' ')

export function foeAbout(fight: Fight, f: Foe, name: Names): About {
  const open = openTo(f), known = f.known.filter((k) => open.includes(k)).map((k) => KIND_WORDS[k]), left = f.weak.length - f.known.length, locked = f.locked.filter((c) => f.known.includes(c.kind)).map((c) => KIND_WORDS[c.kind])
  if (f.hidden) return { title: name(f.id), text: sentences(['You can’t see what she’s up to, and nothing counts until she’s found', f.power && HOOK_ABOUT[f.power]]) }
  const holding = fight.heroines.filter((h) => h.away?.by === f.id).map((h) => name(h.id))
  return { title: name(f.id), text: sentences([
    f.broken ? 'Broken: she misses her turns, and takes double' : `Shield ${f.shield} of ${f.maxShield}`,
    known.length ? `Weak to ${list(known)}${left ? `, and ${left} you haven’t found` : ''}` : `${left} ${left === 1 ? 'weakness' : 'weaknesses'} to find`,
    locked.length > 0 && `A clause has locked ${list(locked)}`,
    f.guise && `She’s wearing ${name(f.guise.who)}’s face, and carrying ${isArm(f.guise.arm) ? KIND_WORDS[f.guise.arm].toLowerCase() : ''}`,
    holding.length > 0 && `She’s got ${list(holding)}${f.hoard ? `. ${f.hoard} more off her shield, and she lets go` : ''}`,
    ...signs(f),
    f.power && f.look !== 'bruiser' && HOOKS[f.power] && HOOK_ABOUT[f.power],
  ]) }
}
export function heroineAbout(fight: Fight, h: Heroine, name: Names): About {
  const perks = [h.perks.friend && 'Got Your Back', h.perks.trusted && 'Shared Break', h.perks.dating && 'Head Over Heels', h.perks.trueLove && 'the Crowned Strike'].filter((p): p is string => !!p)
  return { title: name(h.id), text: sentences([
    `${h.hp} of ${h.maxHp} health`,
    fight.crown && `${h.focus} Focus`,
    h.hp <= 0 && 'She’s sitting this bit out. She gets up when it’s over',
    h.away && (h.away.why === 'ring' ? `She’s admiring a ring from ${name(h.away.by)}` : `${name(h.away.by)} has her, safe and cross`),
    h.dared && `Dared by ${name(h.dared.by)}, so it’s her or nobody`,
    h.offer && `There’s a contract in front of her: three Focus now, and a bill at the end of the round`,
    h.gift && `${GIFTS[h.gift].name}: ${GIFTS[h.gift].always}. ${ABOUT.ring}`,
    ...signs(h),
    perks.length > 0 && `With you: ${list(perks)}`,
  ]) }
}

/** Why not, and what to do about it. */
export const WHY: Readonly<Record<Why, (fight: Fight, name: Names) => string>> = {
  over: () => 'It’s over.',
  'not-yet-taught': () => 'That’s for another day.',
  'no-target': () => 'There’s nobody to do that to just now.',
  'not-hers': () => 'That isn’t one of hers.',
  focus: () => 'She hasn’t the Focus. She gains one each turn she doesn’t spend any, five at most.',
  sp: () => 'She’s short of SP. A turn on Guard gets a little back.',
  flustered: () => 'She’s too Flustered to spend Focus this turn. A plain hit will do.',
  smitten: () => 'She won’t lay a hand on her. Aim at somebody else.',
  'nobody-with-you': () => 'There’s nobody from town with you.',
  'nothing-raised': () => 'That’s for when she’s holding something up.',
  'no-light': () => 'The Crown’s dark. It gathers a little every round.',
  ring: () => 'Her ring isn’t full yet.',
  used: () => 'She’s done that already.',
  dared: (fight, name) => { const by = fight.heroines.find((h) => h.id === fight.turns[fight.turn])?.dared?.by; return `She’s been dared. It’s ${by ? name(by) : 'whoever dared her'} or nobody, unless it’s all of them at once.` },
  'nothing-to-sign': () => 'Nobody’s offered her anything.',
  'no-lunch': () => 'The sandwiches are gone.',
}
export type { Kind }
