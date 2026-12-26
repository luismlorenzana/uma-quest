// Encounters as data: who's there, what may be done, and how it's paid. An id may carry tags for how it began and what you
// brought: `road.five+behind+pie`.
import type { BattleOrder } from './contracts'
import { isArm, leadKind, otherKind, type Kind } from './kinds'
import { VOW_COST } from './numbers'
import type { Foe, Heroine, Move } from './types'

/** You touched them first, they caught you, or neither. */
export type Opening = 'face' | 'behind' | 'caught'
export interface Encounter {
  /** What the player's been taught so far: moves not listed aren't on screen, and the rules refuse them. */
  allows: readonly Move['do'][]
  /** The round the Crown arrives; 1 is from the start. */
  crownAt: number
  weight: keyof typeof VOW_COST
  opening: Opening
  /** There's beer all over it: everybody standing in it is Soaked again each round. `foes` is only their end of the room. */
  floor: 'dry' | 'foes' | 'everybody'
  foes(party: readonly Heroine[]): Foe[]
}

/** The orc with the pub's door. She's sized to the Heroine in front of her, whoever that is: `toughness` counts that
 * Heroine's own weak hits, her blows take a share of that Heroine's HP, and she's weak to the kind her Way doesn't lead with. */
export const DOOR = { planks: 4, toughness: 13, shove: 0.18, trough: 0.9, /** Rounds from the lift to the landing. */ warning: 2 } as const
/** The Horde's toll hands and their sergeant, sized to the party: `toughness` counts its average hits. */
export const ROAD = {
  two: { toughness: 6.5, shield: 2, atk: 190 },
  five: { toughness: 10, shield: 2, atk: 222, sergeant: { toughness: 15, shield: 3, atk: 234, barrel: 3 } },
  /** The porter's fair bout, one against one. She throws barrels for a living. */
  bout: { toughness: 11, shield: 3, atk: 150 },
  /** Rounds a hand spends on the pie. */
  pie: 2,
} as const

/** The brewery under the bridge. Nobody down here is weak to an art, so what the water does is easy to see. */
export const CELLAR = {
  shift: { toughness: 11, shield: 3, atk: 255 },
  nap: { toughness: 19, shield: 4, atk: 280 },
  eel: { toughness: 21, shield: 5, atk: 225, /** The eel, on anyone Soaked. */ power: 1.1, mates: { toughness: 13, shield: 3 } },
} as const

/** The training yard: plain foes and every rule there is, to test the numbers on. It's never on a road. */
export const YARD = {
  three: { toughness: 9.5, shield: 2, atk: 215 },
  eight: { toughness: 5.5, shield: 2, atk: 124 },
  champion: { toughness: 215, shield: 9, atk: 470, /** Her hammer, on everybody. */ hammer: 1.2 },
} as const

const plain = { sp: 0, mag: 0, might: 0, ward: 0, haste: 0, broken: 0, back: false, raised: 0, aim: null, eating: 0, soaked: false, intent: null, fancies: null, planned: null, bare: false }
function hitOf(her: Heroine, kind: Kind, def: number, res: number): number {
  return isArm(kind) ? her.atk * (100 / (100 + def)) : her.mag * (100 / (100 + res))
}

function bruiser(her: Heroine): Foe {
  const kind = otherKind(her), def = 40, res = 40, hp = Math.round(DOOR.toughness * hitOf(her, kind, def, res))
  return { ...plain, known: [], is: {}, id: 'bruiser', look: 'bruiser', hp, maxHp: hp, atk: 0, def, res, spd: 20, shield: DOOR.planks, maxShield: DOOR.planks, weak: [kind] }
}
function tollHand(id: string, look: Exclude<Foe['look'], 'bruiser'>, party: readonly Heroine[], o: { toughness: number; shield: number; atk: number }, weak: readonly Kind[], spd: number): Foe {
  const def = 30, res = 30
  const mean = party.reduce((n, h) => n + (hitOf(h, h.arm, def, res) + hitOf(h, h.art, def, res)) / 2, 0) / party.length
  const hp = Math.round(o.toughness * mean)
  return { ...plain, known: [], is: {}, id, look, hp, maxHp: hp, atk: o.atk, def, res, spd, shield: o.shield, maxShield: o.shield, weak: [...new Set(weak)] }
}

/** Two against two. Each foe has one weakness for each of your two, so together they Break her in a round, and apart they
 * Break nobody. */
function two(party: readonly Heroine[]): Foe[] {
  const [a, b = a] = party as [Heroine, Heroine?]
  return [
    tollHand('hand-1', 'hand', party, ROAD.two, [otherKind(a), leadKind(b)], 47),
    tollHand('hand-2', 'hand', party, ROAD.two, [leadKind(a), otherKind(b)], 44),
  ]
}
/** Five against four. All four are weak to one art that somebody in the party can throw at everyone. */
function five(party: readonly Heroine[]): Foe[] {
  const caster = party.find((h) => h.way === 'mage') ?? party.find((h) => h.way === 'spellblade') ?? party[0]!
  const rest = party.filter((h) => h !== caster), arm = (i: number) => rest[i % rest.length]?.arm ?? caster.arm
  return [
    tollHand('hand-1', 'hand', party, ROAD.five, [caster.art, arm(0)], 46),
    tollHand('sergeant', 'sergeant', party, ROAD.five.sergeant, [caster.art, arm(1), arm(2)], 42),
    tollHand('hand-2', 'hand', party, ROAD.five, [caster.art, arm(2)], 50),
    tollHand('hand-3', 'hand', party, ROAD.five, [caster.art, arm(3)], 44),
  ]
}
const armsOf = (party: readonly Heroine[]) => (i: number): Kind => party[i % party.length]!.arm
/** The day shift: three of them, standing in the gutter if somebody's turned the tap. */
const shift = (party: readonly Heroine[]): Foe[] => {
  const arm = armsOf(party)
  return [tollHand('hand-1', 'hand', party, CELLAR.shift, [arm(0), arm(1)], 47), tollHand('hand-2', 'hand', party, CELLAR.shift, [arm(2), arm(3)], 43), tollHand('hand-3', 'hand', party, CELLAR.shift, [arm(4), arm(0)], 50)]
}
/** Two of them, asleep on a chest. */
const nap = (party: readonly Heroine[]): Foe[] => { const arm = armsOf(party); return [tollHand('cooper', 'sergeant', party, CELLAR.nap, [arm(1), arm(3)], 38), tollHand('hand-2', 'hand', party, CELLAR.nap, [arm(2), arm(4)], 42)] }
/** The brewer, her eel, and two who've learned to stand well back. */
const eel = (party: readonly Heroine[]): Foe[] => {
  const arm = armsOf(party), mates = { ...CELLAR.eel, ...CELLAR.eel.mates }
  return [tollHand('hand-1', 'hand', party, mates, [arm(0), arm(3)], 46), tollHand('brewer', 'brewer', party, CELLAR.eel, [arm(1), arm(2), arm(4)], 41), tollHand('hand-3', 'hand', party, mates, [arm(2), arm(1)], 49)]
}
/** One against one, in the inn's yard. */
const bout = (party: readonly Heroine[]): Foe[] => [tollHand('porter', 'sergeant', party, ROAD.bout, [party[0]!.arm, party[0]!.art], 40)]

/** In the yard, a foe's weak to two arms and an art that the party has between them. */
const yard = (n: number, o: { toughness: number; shield: number; atk: number }) => (party: readonly Heroine[]): Foe[] =>
  Array.from({ length: n }, (_, i) => tollHand(`hand-${i + 1}`, 'hand', party, o, [party[i % party.length]!.arm, party[(i + 2) % party.length]!.arm, party[(i + 1) % party.length]!.art], 40 + ((i * 7) % 16)))
const champion = (party: readonly Heroine[]): Foe[] => [tollHand('champion', 'champion', party, YARD.champion, [...party.map((h, i) => (i % 2 ? h.art : h.arm))], 45)]

const LESSONS: Encounter['allows'] = ['attack', 'skill', 'guard']
/** The brewery is where the Crown's own light is taught: you give it, and foes go for it. */
const WITH_CROWN: Encounter['allows'] = [...LESSONS, 'crown']
const EVERYTHING: Encounter['allows'] = [...WITH_CROWN, 'flourish', 'strike', 'party-crown']

const ENCOUNTERS: Readonly<Record<string, Omit<Encounter, 'opening' | 'floor'>>> = {
  // Her own street, in Aldenmark. `.again` is another try, with the Crown there from the start.
  'first.aldenmark': { allows: ['attack'], crownAt: 2, weight: 'fight', foes: (p) => [bruiser(p[0]!)] },
  'first.aldenmark.again': { allows: ['attack'], crownAt: 1, weight: 'fight', foes: (p) => [bruiser(p[0]!)] },
  'road.two': { allows: ['attack'], crownAt: 1, weight: 'fight', foes: two },
  'road.five': { allows: LESSONS, crownAt: 1, weight: 'fight', foes: five },
  'town.bout': { allows: LESSONS, crownAt: 1, weight: 'fight', foes: bout },
  'cellar.shift': { allows: WITH_CROWN, crownAt: 1, weight: 'fight', foes: shift },
  'cellar.nap': { allows: WITH_CROWN, crownAt: 1, weight: 'fight', foes: nap },
  'cellar.eel': { allows: WITH_CROWN, crownAt: 1, weight: 'hard', foes: eel },
  'yard.three': { allows: EVERYTHING, crownAt: 1, weight: 'fight', foes: yard(3, YARD.three) },
  'yard.eight': { allows: EVERYTHING, crownAt: 1, weight: 'fight', foes: yard(8, YARD.eight) },
  'yard.champion': { allows: EVERYTHING, crownAt: 1, weight: 'boss', foes: champion },
}
export function encounterOf(order: Pick<BattleOrder, 'encounter'>): Encounter {
  const [id = '', ...tags] = order.encounter.split('+')
  const found = Object.hasOwn(ENCOUNTERS, id) ? ENCOUNTERS[id] : undefined
  if (!found) throw new RangeError(`No encounter ${order.encounter}`)
  const opening = tags.includes('behind') ? 'behind' : tags.includes('caught') ? 'caught' : 'face'
  return {
    ...found, opening, floor: tags.includes('flooded') ? 'everybody' : tags.includes('wet') ? 'foes' : 'dry',
    foes: (party) => found.foes(party).map((f) => ({
      ...f,
      // From behind, each has a point less for the first round.
      shield: opening === 'behind' ? Math.max(1, f.shield - 1) : f.shield,
      eating: tags.includes('pie') && f.id === 'hand-2' ? ROAD.pie : 0,
    })),
  }
}
