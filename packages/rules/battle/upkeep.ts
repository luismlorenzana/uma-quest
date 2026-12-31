// The kingdom's stores, by the numbers (docs/upkeep.md). Here alone, so the siege and the battle read them without the kingdom's module.

/** Every number, in one place. */
export const UPKEEP = {
  /** What a new game starts with, and the most each store holds. */
  start: { rations: 6, materials: 4 }, cap: { rations: 80, materials: 80 },
  /** A rest on the road (the campfire, the kettle, a night at the inn): the five eat a day's rations. */
  rest: 1,
  /** Hungry: each rest in a row with nothing to eat takes a tenth of everybody's health at the start of each fight, two at most. */
  hungry: 0.1, hungriest: 2,
  /** Supper for two at a rest: a day's rations more, and each starts the next fight with this much more Focus. */
  supper: { rations: 1, focus: 1 },
  /** Wear: a fight a step, worn from this many; worn gear hits a twentieth softer and lets a twentieth more through. */
  wornAt: 6, worn: 0.05,
  /** Mending at a smith: what it takes. */
  mend: 3,
  /** What a won fight brings in, the first time, by its weight; and what the road's chest has. */
  salvage: { fight: 0, hard: 1, boss: 2 }, chest: { materials: 1, rations: 2 },
  /** What a town's shop asks, gold each. */
  price: { rations: 4, materials: 6 },
  /** What the walls need when a siege begins, and how much less each post holds for each store that's short. */
  walls: { rations: 4, materials: 4 }, short: 2,
} as const

/** Gathering (docs/upkeep.md, "Gathering"): the seat's fields, the castles' mines, stewards and caravans. */
export const GATHER = {
  /** The seat's fields: rations a day, a step more for each step of seed, to a cap; nothing grows in the fourth season. */
  fields: { daily: 2, cap: 12, seed: 2, rest: 3 },
  /** A kingdom's mine, under its crowned castles: a level for each, a material a day, holding so many for each level. It stops going
   * deeper at these levels until there's a steward for each stop passed. */
  mine: { daily: 1, holds: 2, stops: [2, 5] },
  /** A caravan to a kingdom: back after so many days, with its share of rations and materials. */
  caravan: { days: 6, rations: 2, materials: 2 },
  /** The forge: a grade raised with materials, so many and one more for each grade it already has. */
  forge: 2,
  /** A steward wants a rest after so many caravans, and has it for so many days (rotation, never punishment). */
  steward: { caravans: 3, rest: 6 },
  /** The realm's farms: a ration a day more in the seat's fields for every so many crowned castles, rounded up, in every season, and
   * a week's worth more they can hold. */
  realm: 4, week: 6,
} as const

/** A crowned castle's facilities, in the table's order (docs/upkeep.md, "Posts"). */
export const FACILITIES = ['granary', 'smithy', 'watchtower', 'chapel', 'barracks'] as const
export type Facility = typeof FACILITIES[number]

/** Posts and the garrisons (docs/upkeep.md, "Posts" and "The garrisons"). */
export const ROTA = {
  /** What each facility draws, and how much, at the day's end of a day she works it. */
  draws: { granary: 'rations', smithy: 'materials', watchtower: 'materials', chapel: 'materials', barracks: 'rations' } as const satisfies Record<Facility, 'rations' | 'materials'>,
  draw: 1,
  /** Days she works a post, then a day's rest. */
  on: 3,
  /** The garrisons eat a ration a day at the seat for every so many crowned castles, rounded up. */
  garrison: 8,
} as const
