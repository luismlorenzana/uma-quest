// The kingdom's stores, by the numbers (docs/upkeep.md). Here alone, so the siege and the battle read them without the kingdom's module.

/** Every number, in one place. */
export const UPKEEP = {
  /** What a new game starts with, and the most each store holds. */
  start: { rations: 6, materials: 4 }, cap: { rations: 40, materials: 40 },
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
