// The words for growing (docs/rpg/definition.md, "Growing, spending and resting"): the Crown's level, which is everybody's, and each
// woman's lessons and Habits, at any inn or campfire.
export const GROWING = {
  open: 'Lessons and Habits',
  title: 'Lessons and Habits',
  text: 'Whatever she’s learned on the road, she can put to use tonight. The Crown grows with every fight, and so does everybody.',
  crown: (level: number, toward: number, per: number) => `The Crown · level ${level}${level >= 50 ? '' : ` · ${Math.floor(toward)} of ${per} to the next`}`,
  points: (n: number) => `${n} skill point${n === 1 ? '' : 's'}`,
  known: 'Known',
  last: 'Last of all',
  learn: (price: number) => `Learn · ${price}`,
  habits: (worn: number, most: number) => `Habits · ${worn} of ${most} worn`,
  charms: (worn: number, most: number) => `Charms · ${worn} of ${most} worn`,
  noCharms: 'No charms yet. The smith in town sells them.',
} as const
