// Encounters as data: who's there, what may be done, and how it's paid. An id may carry tags for how it began and what you
// brought: `road.five+behind+pie`.
import type { BattleOrder } from './contracts'
import { isArm, leadKind, otherKind, type Kind } from './kinds'
import { hooksTaught, type Lesson } from './lessons'
import type { Trick } from './roads'
import { VOW_COST } from './numbers'
import { foeSheetOf, slotOf, SLOTS, type Power } from './powers'
import type { Foe, Heroine, Move, QuestOrder } from './types'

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
  /** What's on the floor, in this dungeon (docs/road.md, "The dungeon"): beer, rum, heat, the dark or spores. */
  trick: Trick
  /** Clauses a clerk has ready before you get there. */
  clauses: number
  /** The one new idea it teaches (QR33), if it's one of the lessons. A road puts it where it belongs in the order. */
  lesson?: Lesson
  foes(party: readonly Heroine[], order: Pick<QuestOrder, 'foes' | 'taught'>): Foe[]
  /** A castle defended: hold for this many rounds, with a gate of this many of the foes' average blows. */
  hold?: { rounds: number; gate: number }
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
  /** The cellarmen on the second floor, up to their knees in it. */
  wade: { toughness: 15, shield: 3, atk: 270 },
  eel: { toughness: 22, shield: 5, atk: 180, /** The eel, on anyone Soaked. */ power: 1.1, mates: { toughness: 13, shield: 3 } },
} as const

/** The training yard: plain foes and every rule there is, to test the numbers on. It's never on a road. */
export const YARD = {
  three: { toughness: 9.5, shield: 2, atk: 215 },
  eight: { toughness: 5.5, shield: 2, atk: 124 },
  champion: { toughness: 215, shield: 9, atk: 470, /** Her hammer, on everybody. */ hammer: 1.2 },
} as const

/** One road fight for each power (docs/foes.md, "Who lines up"): `lead` is whoever has the hook. */
export const LINES = {
  horde: { lead: { toughness: 17, shield: 3, atk: 250 }, rest: { toughness: 15, shield: 3, atk: 235 } },
  covenant: { lead: { toughness: 14, shield: 3, atk: 175 }, rest: { toughness: 42, shield: 4, atk: 320 } },
  ember: { lead: { toughness: 34, shield: 6, atk: 330 }, rest: { toughness: 8, shield: 2, atk: 160 } },
  velvet: { lead: { toughness: 14, shield: 3, atk: 205 }, rest: { toughness: 14, shield: 3, atk: 205 } },
  fang: { lead: { toughness: 12, shield: 2, atk: 135 }, rest: { toughness: 7, shield: 1, atk: 105 } },
  thorn: { lead: { toughness: 28, shield: 4, atk: 340 }, rest: { toughness: 9, shield: 2, atk: 130 } },
  umbral: { lead: { toughness: 11, shield: 2, atk: 250 }, rest: { toughness: 11, shield: 2, atk: 250 } },
  rime: { lead: { toughness: 24, shield: 4, atk: 270 }, rest: { toughness: 12, shield: 3, atk: 210 } },
  dominion: { lead: { toughness: 13, shield: 3, atk: 180 }, rest: { toughness: 11, shield: 2, atk: 195 } },
  tails: { lead: { toughness: 92, shield: 6, atk: 300 }, rest: { toughness: 92, shield: 6, atk: 300 } },
} as const satisfies Record<Power, Record<'lead' | 'rest', { toughness: number; shield: number; atk: number }>>
/** The first release's bosses. */
export const BOSS = {
  /** Every boss's second blow of a round. */
  second: 0.8,
  bridge: { her: { toughness: 140, shield: 6, atk: 485 }, clerk: { toughness: 34, shield: 4, atk: 180 }, hammer: 1.2, clauses: 2 },
  horde: { her: { toughness: 218, shield: 8, atk: 470 } },
  covenant: { her: { toughness: 142, shield: 6, atk: 482 }, notary: { toughness: 28, shield: 3, atk: 300 }, clauses: 1 },
  herald: { her: { toughness: 172, shield: 9, atk: 402 }, hammer: 1.1 },
  /** Every other kingdom's champion on her bridge, by her power. */
  bridges: {
    dominion: { toughness: 132, shield: 6, atk: 444 }, ember: { toughness: 138, shield: 6, atk: 464 }, umbral: { toughness: 112, shield: 6, atk: 376 }, fang: { toughness: 126, shield: 6, atk: 424 },
  },
  /** Every other power's Lieutenant. */
  lieutenants: {
    dominion: { toughness: 144, shield: 7, atk: 381 }, tails: { toughness: 125, shield: 7, atk: 332 }, ember: { toughness: 131, shield: 7, atk: 346 }, velvet: { toughness: 112, shield: 7, atk: 297 },
    umbral: { toughness: 112, shield: 7, atk: 297 }, rime: { toughness: 157, shield: 7, atk: 416 }, fang: { toughness: 140, shield: 7, atk: 371 }, thorn: { toughness: 129, shield: 7, atk: 342 },
  },
  /** A ten-fight's bosses: tougher, for ten of you, and three of them at once, so each hits a little softer. */
  ten: { toughness: 0.7, atk: 0.6, /** The Lieutenants beside her. */ beside: 0.45 },
  /** What a boss raises at half health, when her own question has nothing bigger: a round's warning, then everybody. */
  raised: 1.1,
} as const

const plain = { sp: 0, mag: 0, might: 0, ward: 0, haste: 0, broken: 0, back: false, raised: 0, aim: null, eating: 0, soaked: false, intent: null, fancies: null, planned: null, bare: false,
  power: null, slot: null, rank: null, thread: null, boss: null, then: null, partner: null, leader: false, hidden: false, seen: 0, guise: null, fake: false, hoard: 0, stacks: 0 }
function hitOf(her: Heroine, kind: Kind, def: number, res: number): number {
  return isArm(kind) ? her.atk * (100 / (100 + def)) : her.mag * (100 / (100 + res))
}

function bruiser(her: Heroine): Foe {
  const kind = otherKind(her), def = 40, res = 40, hp = Math.round(DOOR.toughness * hitOf(her, kind, def, res))
  return { ...plain, known: [], is: {}, locked: [], id: 'bruiser', look: 'bruiser', hp, maxHp: hp, atk: 0, def, res, spd: 20, shield: DOOR.planks, maxShield: DOOR.planks, weak: [kind] }
}
function tollHand(id: string, look: Exclude<Foe['look'], 'bruiser'>, party: readonly Heroine[], o: { toughness: number; shield: number; atk: number }, weak: readonly Kind[], spd: number): Foe {
  const def = 30, res = 30
  const mean = party.reduce((n, h) => n + (hitOf(h, h.arm, def, res) + hitOf(h, h.art, def, res)) / 2, 0) / party.length
  const hp = Math.round(o.toughness * mean)
  return { ...plain, known: [], is: {}, locked: [], id, look, hp, maxHp: hp, atk: o.atk, def, res, spd, shield: o.shield, maxShield: o.shield, weak: [...new Set(weak)] }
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
/** Two cellarmen in the flood, and a junior clerk from the brewery's office with one clause: the first power's hook, small. Whoever
 * wades in after them is standing in it too. */
const wade = (party: readonly Heroine[]): Foe[] => {
  const arm = armsOf(party)
  return [tollHand('hand-1', 'hand', party, CELLAR.wade, [arm(1), arm(3)], 45), tollHand('cooper', 'sergeant', party, CELLAR.wade, [arm(0), arm(2), arm(4)], 41), { ...tollHand('clerk', 'clerk', party, CELLAR.wade, [arm(4), arm(1)], 48), power: 'covenant' }]
}
/** The brewer, her eel, and two who've learned to stand well back. */
const eel = (party: readonly Heroine[]): Foe[] => {
  const arm = armsOf(party), mates = { ...CELLAR.eel, ...CELLAR.eel.mates }
  return [tollHand('hand-1', 'hand', party, mates, [arm(0), arm(3)], 46), { ...tollHand('brewer', 'brewer', party, CELLAR.eel, [arm(1), arm(2), arm(4)], 41), boss: { phase: 1 } }, tollHand('hand-3', 'hand', party, mates, [arm(2), arm(1)], 49)]
}
/** One against one, in the inn's yard. */
const bout = (party: readonly Heroine[]): Foe[] => [tollHand('porter', 'sergeant', party, ROAD.bout, [party[0]!.arm, party[0]!.art], 40)]

/** In the yard, a foe's weak to two arms and an art that the party has between them. */
const yard = (n: number, o: { toughness: number; shield: number; atk: number }) => (party: readonly Heroine[]): Foe[] =>
  Array.from({ length: n }, (_, i) => tollHand(`hand-${i + 1}`, 'hand', party, o, [party[i % party.length]!.arm, party[(i + 2) % party.length]!.arm, party[(i + 1) % party.length]!.art], 40 + ((i * 7) % 16)))
const champion = (party: readonly Heroine[]): Foe[] => [tollHand('champion', 'champion', party, YARD.champion, [...party.map((h, i) => (i % 2 ? h.art : h.arm))], 45)]

/** What each of a power's foes is weak to: two arms and an art that the five have between them, a different few for each. */
const kindsFor = (party: readonly Heroine[], i: number): Kind[] => [party[i % party.length]!.arm, party[(i + 2) % party.length]!.arm, party[(i + 1) % party.length]!.art, party[(i + 3) % party.length]!.art]
type Line = readonly [id: string, look: Exclude<Foe['look'], 'bruiser'>, more?: Partial<Foe>]
/** Who's in each power's road fight. The first has the hook. */
const LINE_UPS: Readonly<Record<Power, (n: number) => readonly Line[]>> = {
  horde: () => [['darer', 'darer'], ['bruiser-1', 'hand'], ['bruiser-2', 'hand']],
  covenant: () => [['clerk', 'clerk'], ['bailiff', 'bailiff']],
  ember: () => [['dragon', 'dragon'], ['servant-1', 'servant'], ['servant-2', 'servant']],
  velvet: () => [['dancer-1', 'dancer', { partner: 'dancer-2' }], ['dancer-2', 'dancer', { partner: 'dancer-1' }], ['dancer-3', 'dancer', { partner: 'dancer-4' }], ['dancer-4', 'dancer', { partner: 'dancer-3' }]],
  fang: () => [['leader', 'leader', { leader: true }], ...[1, 2, 3, 4, 5].map((i): Line => [`pack-${i}`, 'pack'])],
  thorn: () => [['gardener', 'gardener'], ['flower-1', 'flower'], ['flower-2', 'flower']],
  umbral: () => [1, 2, 3].map((i): Line => [`shade-${i}`, 'shade', { hidden: true }]),
  rime: () => [['bride', 'bride'], ['maid-1', 'maid'], ['maid-2', 'maid']],
  dominion: () => [['singer', 'singer'], ...[1, 2, 3].map((i): Line => [`chorus-${i}`, 'chorus'])],
  // As many faces as there are of you. Which is real is dealt when the fight begins.
  tails: (n) => Array.from({ length: n }, (_, i): Line => [`face-${i + 1}`, 'face', { fake: i > 0 }]),
}
const lineUp = (power: Power) => (party: readonly Heroine[]): Foe[] => LINE_UPS[power](party.length).map(([id, look, more], i) => {
  // Every face has the same shield and the same weaknesses, so only the arm gives her away.
  const same = power === 'tails'
  return { ...tollHand(id, look, party, i ? LINES[power].rest : LINES[power].lead, kindsFor(party, same ? 0 : i), power === 'umbral' ? 62 + i : 46 + ((i * 5) % 12)), power, ...more }
})

/** A lead foe, by her slot: what she's weak to is the pack's, and so is whoever she has a thread with. */
function lead(slot: string, look: Exclude<Foe['look'], 'bruiser'>, party: readonly Heroine[], order: Pick<QuestOrder, 'foes'>, o: { toughness: number; shield: number; atk: number }, id = 'boss'): Foe {
  const who = slotOf(slot)
  if (!who) throw new RangeError(`No slot ${slot}`)
  const { weak, threads } = foeSheetOf(slot, order.foes)
  return { ...tollHand(id, look, party, o, weak, id === 'boss' ? 48 : 44 + (id.length % 7)), power: who.power, slot, rank: who.rank, boss: { phase: 1 }, thread: threads.find((t) => party.some((h) => h.id === t.heroine))?.heroine ?? null }
}
const notary = (i: number, party: readonly Heroine[]): Foe => ({ ...tollHand(`notary-${i}`, 'notary', party, BOSS.covenant.notary, kindsFor(party, i), 50 + i), power: 'covenant' })
/** The champion on her bridge, and the clerk who does her paperwork. */
const bridge = (party: readonly Heroine[]): Foe[] => [
  { ...tollHand('boss', 'toll', party, BOSS.bridge.her, kindsFor(party, 0), 46), power: 'horde', boss: { phase: 1 } },
  { ...tollHand('clerk', 'clerk', party, BOSS.bridge.clerk, kindsFor(party, 1).slice(1), 57), power: 'covenant' },
]

/** Every other power's boss (docs/foes.md, "Every road's bridge, every five's Lieutenant"): her road fight's lead, who has the hook,
 * with a boss's two turns, and whatever that lead needs to go with her. At half health she raises something big. */
function bossLine(power: Power, party: readonly Heroine[], her: Foe, guards: number, o: { toughness: number; shield: number; atk: number }): Foe[] {
  const [first, ...rest] = LINE_UPS[power](guards + 1), lead = first![0], same = power === 'tails'
  const boss: Foe = { ...her, ...first![2], power, boss: { phase: 1 }, partner: null }
  const ids = rest.slice(0, guards).map(([id]) => id)
  // Whoever's paired with her lead is paired with her, and a pair of her guards dances as it does on the road.
  const kept = rest.slice(0, guards).map(([id, look, more], i): Foe => ({
    ...tollHand(id, look, party, same ? { ...o, shield: her.shield } : o, same ? her.weak : kindsFor(party, i + 1), 50 + ((i * 5) % 12)), power, ...more,
    partner: more?.partner === lead ? 'boss' : more?.partner && ids.includes(more.partner) ? more.partner : null,
  }))
  return [{ ...boss, partner: kept.find((f) => f.partner === 'boss')?.id ?? null }, ...kept]
}
/** Each kingdom's bridge, but the first town's: its outer power's champion, and somebody of its inner power doing her paperwork. */
const BRIDGES = { corvenna: ['dominion', 'tails'], sunreach: ['ember', 'velvet'], northmarch: ['umbral', 'rime'], sylvane: ['fang', 'thorn'] } as const satisfies Record<string, readonly [keyof typeof BOSS.bridges, Power]>
function bridgeOf(outer: keyof typeof BOSS.bridges, inner: Power): Entry['foes'] {
  return (party) => {
    const champ = bossLine(outer, party, tollHand('boss', LINE_UPS[outer](1)[0]![1], party, BOSS.bridges[outer], kindsFor(party, 0), 46), 0, LINES[outer].rest)
    const [id, look, more] = LINE_UPS[inner](1)[0]!
    const second: Foe = { ...tollHand(id, look, party, BOSS.bridge.clerk, kindsFor(party, 1).slice(1), 57), power: inner, ...more, partner: more?.partner ? 'boss' : null, fake: false }
    return [...champ, second]
  }
}
/** A five's own Lieutenant, by her slot. The Horde's and the Covenant's are the first release's; every other power's is its shape. */
function lieutenant(slot: string): Entry['foes'] {
  const power = slotOf(slot)!.power
  if (power === 'horde') return (p, o) => [lead(slot, 'horde-lieutenant', p, o, BOSS.horde.her)]
  if (power === 'covenant') return (p, o) => [lead(slot, 'covenant-lieutenant', p, o, BOSS.covenant.her), notary(1, p), notary(2, p)]
  const look = LINE_UPS[power](1)[0]![1], stats = BOSS.lieutenants[power as keyof typeof BOSS.lieutenants]
  return (p, o) => bossLine(power, p, lead(slot, look, p, o, stats), 2, LINES[power].rest)
}
/** A castle defended (QR18; docs/rpg/definition.md, "Defended"): the kingdom's outer power comes back for it, eight of them, the
 * second four a couple of rounds behind the first. Two in three mean their blows for the gate. Hold it six rounds. */
export const DEFEND = { foe: { toughness: 14, shield: 5, atk: 200 }, rounds: 6, gate: 9, behind: 2, back: { toughness: 9, shield: 3, atk: 220 } } as const
const OUTER = { aldenmark: 'horde', corvenna: 'dominion', sunreach: 'ember', northmarch: 'umbral', sylvane: 'fang' } as const satisfies Record<string, Power>
/** A power's plain foe, as she's drawn in its road fight, with no hook of her own. */
const plainOf = (power: Power, id: string, party: readonly Heroine[], o: { toughness: number; shield: number; atk: number }, i: number): Foe => {
  const [, look] = LINE_UPS[power](3)[1] ?? LINE_UPS[power](3)[0]!
  return { ...tollHand(id, look, party, o, kindsFor(party, i), 40 + ((i * 7) % 16)), power }
}
const defence = (power: Power): Entry['foes'] => (party) => Array.from({ length: 8 }, (_, i): Foe => ({
  ...plainOf(power, `raider-${i + 1}`, party, DEFEND.foe, i), rams: i % 3 !== 2, eating: i >= 4 ? DEFEND.behind : 0,
}))
/** Let the gate go, and it's won back in a short fight: three of them, holding it. */
const winBack = (power: Power): Entry['foes'] => (party) => [0, 1, 2].map((i) => plainOf(power, `holder-${i + 1}`, party, DEFEND.back, i))
/** One of a ten-fight's bosses, alone, by her slot and under her own id. */
function oneBoss(slot: string, id: string, party: readonly Heroine[], order: Pick<QuestOrder, 'foes'>): Foe {
  const { power, rank } = slotOf(slot)!, ten = (o: { toughness: number; shield: number; atk: number }) => ({ ...o, toughness: o.toughness * BOSS.ten.toughness * (rank === 'herald' ? 1 : BOSS.ten.beside), atk: o.atk * BOSS.ten.atk })
  if (power === 'horde') return lead(slot, rank === 'herald' ? 'horde-herald' : 'horde-lieutenant', party, order, ten(rank === 'herald' ? BOSS.herald.her : BOSS.horde.her), id)
  if (power === 'covenant') return lead(slot, 'covenant-lieutenant', party, order, ten(BOSS.covenant.her), id)
  const [, look, more] = LINE_UPS[power](1)[0]!
  return { ...lead(slot, look, party, order, ten(BOSS.lieutenants[power as keyof typeof BOSS.lieutenants]), id), ...more, partner: null, fake: false }
}
/** The ten Queens (docs/foes.md, "The Queens"): each at her stronghold, against her kingdom's ten, with all of her road fight around
 * her for a court. `her` is her own, by power, and `court` what her court has of its road numbers. Tuned by bots. */
export const QUEEN = {
  her: {
    horde: { toughness: 210, shield: 8, atk: 570 }, covenant: { toughness: 110, shield: 7, atk: 390 }, dominion: { toughness: 216, shield: 7, atk: 700 }, tails: { toughness: 280, shield: 7, atk: 1300 },
    ember: { toughness: 161, shield: 7, atk: 650 }, velvet: { toughness: 95, shield: 7, atk: 455 }, umbral: { toughness: 171, shield: 7, atk: 494 }, rime: { toughness: 225, shield: 7, atk: 725 },
    fang: { toughness: 115, shield: 7, atk: 448 }, thorn: { toughness: 198, shield: 7, atk: 616 },
  },
  court: { toughness: 1.3, atk: 1 },
} as const satisfies { her: Record<Power, { toughness: number; shield: number; atk: number }>; court: { toughness: number; atk: number } }
/** The Covenant's Queen has her notaries too, writing clauses on her: clerks behind somebody dangerous. */
const NOTARIES = 2
function queen(slot: string): Entry['foes'] {
  const power = slotOf(slot)!.power, look = LINE_UPS[power](1)[0]![1], court = { ...LINES[power].rest, toughness: LINES[power].rest.toughness * QUEEN.court.toughness, atk: LINES[power].rest.atk * QUEEN.court.atk }
  return (p, o) => {
    const all = bossLine(power, p, lead(slot, look, p, o, QUEEN.her[power]), LINE_UPS[power](p.length).length - 1, court)
    return power === 'covenant' ? [...all, ...Array.from({ length: NOTARIES }, (_, i) => notary(i + 1, p))] : all
  }
}
/** The Dimmed (docs/foes.md, "The Dimmed"): no hook, no flirt and no thread, so no power and no slot. Each line-up is `[how many,
 * their numbers]`, and the last of them has one at its head, with a boss's two turns. Tuned by bots. */
export const DIMMED = {
  1: { many: 3, foe: { toughness: 11, shield: 3, atk: 230 } },
  2: { many: 5, foe: { toughness: 7, shield: 2, atk: 170 } },
  3: { many: 2, foe: { toughness: 22, shield: 5, atk: 300 } },
  4: { many: 2, foe: { toughness: 12, shield: 3, atk: 220 }, head: { toughness: 135, shield: 7, atk: 350 } },
} as const satisfies Record<number, { many: number; foe: { toughness: number; shield: number; atk: number }; head?: { toughness: number; shield: number; atk: number } }>
const dimmed = (n: keyof typeof DIMMED): Entry['foes'] => (party) => {
  const line = DIMMED[n] as (typeof DIMMED)[keyof typeof DIMMED] & { head?: { toughness: number; shield: number; atk: number } }
  const head = line.head ? [{ ...tollHand('head', 'dimmed', party, line.head, kindsFor(party, 0), 47), boss: { phase: 1 as const } }] : []
  return [...head, ...Array.from({ length: line.many }, (_, i) => tollHand(`dimmed-${i + 1}`, 'dimmed', party, line.foe, kindsFor(party, i + 1), 44 + ((i * 7) % 14)))]
}
/** Act IV's fights, where an ally can be called on (docs/foes.md, "Allies"). */
export const isActFour = (encounter: string): boolean => /^(boss\.[a-z-]+\.(outer|inner)\.queen|dimmed\.\d+|queens\.[^+]+)(\+|$)/.test(encounter)

/** Every Herald alone against a five, by her slot (docs/foes.md, "The Heralds"): the capital's, fought at graduation. The Horde's
 * has the pair's Herald's two twists, the Covenant's her notaries, and every other power's is its Lieutenant's shape with a Herald's
 * numbers. `her` is tuned by bots. */
export const HERALD = {
  her: {
    horde: { toughness: 172, shield: 9, atk: 523 }, covenant: { toughness: 195, shield: 7, atk: 410 }, dominion: { toughness: 248, shield: 8, atk: 280 }, tails: { toughness: 135, shield: 8, atk: 402 },
    ember: { toughness: 224, shield: 8, atk: 365 }, velvet: { toughness: 192, shield: 8, atk: 268 }, umbral: { toughness: 120, shield: 8, atk: 221 }, rime: { toughness: 115, shield: 8, atk: 435 },
    fang: { toughness: 105, shield: 8, atk: 332 }, thorn: { toughness: 140, shield: 8, atk: 360 },
  },
} as const satisfies { her: Record<Power, { toughness: number; shield: number; atk: number }> }
function heraldAlone(slot: string): Entry['foes'] {
  const power = slotOf(slot)!.power
  if (power === 'horde') return (p, o) => [lead(slot, 'horde-herald', p, o, HERALD.her.horde)]
  if (power === 'covenant') return (p, o) => [lead(slot, 'covenant-lieutenant', p, o, HERALD.her.covenant), notary(1, p), notary(2, p)]
  const look = LINE_UPS[power](1)[0]![1]
  return (p, o) => bossLine(power, p, lead(slot, look, p, o, HERALD.her[power]), 2, LINES[power].rest)
}
/** A home's two Queens together at their strongholds, against ten (docs/foes.md, "Two Queens"): each her own question every round,
 * and no court but each other. `together` is what each keeps of her own numbers, by the home's outer power. Tuned by bots. */
export const QUEENS = {
  together: { horde: 0.88, dominion: 0.41, ember: 0.7, umbral: 0.7, fang: 0.68 },
} as const satisfies { together: Partial<Record<Power, number>> }
function queensOf(id: string): Entry | undefined {
  const slots = /^queens\.([a-z.-]+),([a-z.-]+)$/.exec(id)?.slice(1) ?? []
  const both = slots.map((s) => slotOf(s))
  if (both.length !== 2 || both.some((q) => q?.rank !== 'queen') || both[0]!.id === both[1]!.id) return undefined
  const k = (QUEENS.together as Partial<Record<Power, number>>)[both[0]!.power] ?? (QUEENS.together as Partial<Record<Power, number>>)[both[1]!.power] ?? 0.6
  return {
    allows: [...HOOKED, 'tag'], crownAt: 1, weight: 'boss',
    foes: (p, o) => both.map((q, i): Foe => {
      const [, look, more] = LINE_UPS[q!.power](1)[0]!, own = QUEEN.her[q!.power]
      return { ...lead(q!.id, look, p, o, { ...own, toughness: own.toughness * k, atk: own.atk * k }, `queen-${i + 1}`), ...more, partner: null, fake: false }
    }),
  }
}

/** Ten side by side (QR23): a pair's Herald with both its fives' Lieutenants, `ten.<herald>,<lieutenant>,<lieutenant>` by slot, or
 * `ten.<court>` for a court's first pair. They're sized for ten, and the second row's tags are allowed. */
function tenOf(id: string): Entry | undefined {
  const m = /^ten\.([a-z-]+)$/.exec(id), slots = m ? [`${m[1]}.outer.herald-1`, `${m[1]}.outer.lieutenant-1`, `${m[1]}.inner.lieutenant-1`] : /^ten\.(.+)$/.exec(id)?.[1]?.split(',') ?? []
  const [herald, ...lieutenants] = slots.map((s) => slotOf(s))
  if (herald?.rank !== 'herald' || lieutenants.length !== 2 || lieutenants.some((l) => l?.rank !== 'lieutenant')) return undefined
  return {
    allows: [...HOOKED, 'tag'], crownAt: 1, weight: 'boss',
    foes: (p, o) => [oneBoss(slots[0]!, 'herald', p, o), oneBoss(slots[1]!, 'lieutenant-1', p, o), oneBoss(slots[2]!, 'lieutenant-2', p, o)],
  }
}

const LESSONS: Encounter['allows'] = ['attack', 'skill', 'guard']
/** The brewery is where the Crown's own light is taught: you give it, and foes go for it. */
const WITH_CROWN: Encounter['allows'] = [...LESSONS, 'crown']
const EVERYTHING: Encounter['allows'] = [...WITH_CROWN, 'flourish', 'strike', 'party-crown']

const HOOKED: Encounter['allows'] = [...EVERYTHING, 'sign', 'lunch']
type Entry = Omit<Encounter, 'opening' | 'floor' | 'trick' | 'clauses'> & { clauses?: number }
/** The other four streets: the outer power's own, with her own silly shield, on the orc's rules. */
const street = (id: string, power: Power): [string, Entry][] => [[id, 2], [`${id}.again`, 1]].map(([at, crownAt]) => [at as string, { allows: ['attack'], crownAt: crownAt as number, weight: 'fight', foes: (p) => [{ ...bruiser(p[0]!), power }] }])

const ENCOUNTERS: Readonly<Record<string, Entry>> = {
  ...Object.fromEntries([...street('first.sunreach', 'ember'), ...street('first.sylvane', 'fang'), ...street('first.northmarch', 'umbral'), ...street('first.corvenna', 'dominion')]),
  ...Object.fromEntries((Object.keys(LINE_UPS) as Power[]).map((power) => [`road.${power}`, { allows: HOOKED, crownAt: 1, weight: 'fight', foes: lineUp(power), clauses: power === 'covenant' ? 1 : 0 }])),
  'boss.bridge': { allows: HOOKED, crownAt: 1, weight: 'boss', foes: bridge, clauses: BOSS.bridge.clauses },
  ...Object.fromEntries((Object.entries(BRIDGES) as [keyof typeof BRIDGES, readonly [keyof typeof BOSS.bridges, Power]][]).map(([kingdom, [outer, inner]]) => [`boss.bridge.${kingdom}`, { allows: HOOKED, crownAt: 1, weight: 'boss', foes: bridgeOf(outer, inner) }])),
  // Every Lieutenant, by her slot: `boss.arclight.outer.lieutenant-1` and the other forty-nine.
  ...Object.fromEntries(SLOTS.filter((s) => s.rank === 'lieutenant').map((s) => [`boss.${s.id}`, { allows: HOOKED, crownAt: 1, weight: 'boss', foes: lieutenant(s.id), ...(s.power === 'covenant' && { clauses: BOSS.covenant.clauses }) }])),
  // Every Herald alone, by her slot: the capital's at graduation. The pair's, below, is the first release's own.
  ...Object.fromEntries(SLOTS.filter((s) => s.rank === 'herald').map((s) => [`boss.${s.id}`, { allows: HOOKED, crownAt: 1, weight: 'boss', foes: heraldAlone(s.id), ...(s.power === 'covenant' && { clauses: BOSS.covenant.clauses }) }])),
  // Every Queen, by her slot, at her stronghold: `boss.arclight.outer.queen` and the other nine. Against ten, so tags are allowed.
  ...Object.fromEntries(SLOTS.filter((s) => s.rank === 'queen').map((s) => [`boss.${s.id}`, { allows: [...HOOKED, 'tag'], crownAt: 1, weight: 'boss', foes: queen(s.id), ...(s.power === 'covenant' && { clauses: BOSS.covenant.clauses }) }])),
  // The Dimmed, by line-up.
  ...Object.fromEntries((Object.keys(DIMMED).map(Number) as (keyof typeof DIMMED)[]).map((n) => [`dimmed.${n}`, { allows: [...HOOKED, 'tag'], crownAt: 1, weight: 'head' in DIMMED[n] ? 'boss' : n === 3 ? 'hard' : 'fight', foes: dimmed(n) }])),
  // Each crowned castle, defended once, and won back if its gate's let go.
  ...Object.fromEntries((Object.entries(OUTER) as [string, Power][]).flatMap(([kingdom, power]) => [
    [`defend.${kingdom}`, { allows: [...HOOKED], crownAt: 1, weight: 'boss', foes: defence(power), hold: { rounds: DEFEND.rounds, gate: DEFEND.gate } }],
    [`winback.${kingdom}`, { allows: HOOKED, crownAt: 1, weight: 'fight', foes: winBack(power) }],
  ])),
  'boss.arclight.outer.herald-1': { allows: HOOKED, crownAt: 1, weight: 'boss', foes: (p, o) => [lead('arclight.outer.herald-1', 'horde-herald', p, o, BOSS.herald.her)] },
  // Her own street, in Aldenmark. `.again` is another try, with the Crown there from the start.
  'first.aldenmark': { allows: ['attack'], crownAt: 2, weight: 'fight', foes: (p) => [bruiser(p[0]!)] },
  'first.aldenmark.again': { allows: ['attack'], crownAt: 1, weight: 'fight', foes: (p) => [bruiser(p[0]!)] },
  'road.two': { allows: ['attack'], crownAt: 1, weight: 'fight', foes: two },
  'road.five': { allows: LESSONS, crownAt: 1, weight: 'fight', foes: five },
  'town.bout': { allows: LESSONS, crownAt: 1, weight: 'fight', foes: bout },
  'cellar.shift': { allows: WITH_CROWN, crownAt: 1, weight: 'fight', foes: shift },
  'cellar.nap': { allows: WITH_CROWN, crownAt: 1, weight: 'fight', foes: nap },
  'cellar.wade': { allows: [...WITH_CROWN, 'sign'], crownAt: 1, weight: 'fight', foes: wade, clauses: 1 },
  'cellar.eel': { allows: WITH_CROWN, crownAt: 1, weight: 'hard', foes: eel },
  'yard.three': { allows: EVERYTHING, crownAt: 1, weight: 'fight', foes: yard(3, YARD.three) },
  'yard.eight': { allows: EVERYTHING, crownAt: 1, weight: 'fight', foes: yard(8, YARD.eight) },
  'yard.champion': { allows: EVERYTHING, crownAt: 1, weight: 'boss', foes: champion },
}
/** Each dungeon's tags: on their end of the room, and on everybody's. */
export const TRICK_TAGS: Readonly<Record<Trick, readonly [foes: string, everybody: string]>> = {
  water: ['wet', 'flooded'], rum: ['rum', 'rum-all'], heat: ['hot', 'hot-all'], dark: ['dark', 'dark-all'], spores: ['drowsy', 'drowsy-all'],
}
const FLOOR_TAGS: Readonly<Record<string, readonly [Trick, 'foes' | 'everybody']>> = Object.fromEntries(
  (Object.entries(TRICK_TAGS) as [Trick, readonly [string, string]][]).flatMap(([trick, [foes, all]]) => [[foes, [trick, 'foes']], [all, [trick, 'everybody']]]))
/** The one new idea each teaching fight brings, in the definition's order ("One new idea a fight"). */
function lessonOf(id: string): Lesson | undefined {
  if (id.startsWith('first.')) return 'street'
  if (id.startsWith('boss.') || id.startsWith('ten.') || id.startsWith('dimmed.') || id.startsWith('queens.')) return 'all'
  return ({ 'road.two': 'road', 'road.five': 'five', 'cellar.shift': 'crown', 'cellar.wade': 'hook' } as const satisfies Record<string, Lesson>)[id as 'road.two']
}
export function encounterOf(order: Pick<BattleOrder, 'encounter'>): Encounter {
  const [id = '', ...tags] = order.encounter.split('+')
  const found = Object.hasOwn(ENCOUNTERS, id) ? ENCOUNTERS[id] : tenOf(id) ?? queensOf(id)
  if (!found) throw new RangeError(`No encounter ${order.encounter}`)
  const opening = tags.includes('behind') ? 'behind' : tags.includes('caught') ? 'caught' : 'face', lesson = lessonOf(id)
  // A floor tag is its trick's: `wet` only their end of the room, `flooded` (or `rum-all`, `hot-all`…) everybody.
  const floorTag = tags.map((t) => FLOOR_TAGS[t]).find(Boolean)
  // What the castle's cracks do to its bosses (docs/siege.md, "The castle taken"): `unarmed` takes away her big move at half
  // health, `late` has everybody with her start Broken, `known` gives away her weaknesses and strikes a clause, and `owed` sends
  // one of her guards off for a drink.
  // `read`, the clerk's Read in town, has one of her weaknesses known from the start (docs/rpg/definition.md, "The first town").
  const unarmed = tags.includes('unarmed'), late = tags.includes('late'), known = tags.includes('known'), owed = tags.includes('owed'), read = tags.includes('read')
  return {
    clauses: 0, ...found, ...(known && { clauses: Math.max(0, (found.clauses ?? 0) - 1) }), opening, floor: floorTag?.[1] ?? 'dry', trick: floorTag?.[0] ?? 'water', ...(lesson && { lesson }),
    foes: (party, o) => {
      const all = found.foes(party, o), gone = owed && all.length > 2 ? all.filter((f) => !f.boss).at(-1)?.id : undefined
      return all.filter((f) => f.id !== gone).map((f) => ({
        ...f,
        // From behind, each has a point less for the first round.
        shield: late && !f.boss ? 0 : opening === 'behind' ? Math.max(1, f.shield - 1) : f.shield,
        eating: tags.includes('pie') && f.id === 'hand-2' ? ROAD.pie : f.eating,
        ...(f.boss && unarmed && { boss: { ...f.boss, tame: true as const } }),
        ...(f.boss && known && { known: [...f.weak] }),
        ...(f.boss && read && !known && { known: f.weak.slice(0, 1) }),
        ...(late && !f.boss && { broken: 2 }),
        ...(gone && f.partner === gone && { partner: null }),
        // Before a hook's been taught, nobody dances, hides, leads a chase or wears a borrowed face (QR33).
        ...(!hooksTaught(o.taught) && { partner: null, hidden: false, leader: false, fake: false }),
      }))
    },
  }
}
