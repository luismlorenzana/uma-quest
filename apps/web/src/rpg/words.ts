// What the narrator says in the first fight (QR14): one line, in the voice of a storyteller in a loud tavern. These are the
// slice's own; stand-in story and then the real one take their place by the same keys.
export const LINES = {
  opening: 'She was only a customer, until she took the pub’s door off. She liked the door. She kept it.',
  again: 'Again, then. This time you were there from the start.',
  crown: 'And *that’s* when you came round the corner, holding the Crown. It rang. She stood up straighter.',
  bounced: ['It bounced off the door. She had another idea, though. She always has another idea.', 'It bounced off the door again. The door was enjoying itself.', 'Still a door.'],
  plank: ['The door gave up.', 'One plank left. You could see the orc thinking about it.', 'A plank came off the door. *Two* to go.', 'A plank came off the door! *Three* to go.'],
  lift: 'She picked up the water trough, water and all. It lands in *two* rounds.',
  hold: 'She held it up there and waited to be admired. It lands *next*.',
  shove: ['“’Scuse me, love.” She was very strong, and very nice about it.', '“Mind your back!” There wasn’t time to.', '“Oops,” said the orc, on purpose.'],
  soaked: 'The door gave up. So did the trough. It was *cold*, and she was under it.',
  broke: 'The door gave up. The orc looked at the handle, still in her hand.',
  now: 'Now. *Everything* she’s got.',
  hurtHer: ['They felt that one in the next street.', 'She made a noise nobody will ever let her forget.'],
  back: 'She came back with the pub’s tabletop. It had a chair on it.',
  trough: 'The trough came down. It was, by any measure, a lot of water.',
  won: 'The orc got up, soaked, and shook everybody’s hand. “Same time next week?”',
  lost: 'The orc put her down gently on a sack of flour. She apologised to the flour.',
} as const satisfies Record<string, string | readonly string[]>

/** What to try after a loss: one hint, for what went wrong. */
export const HINTS = {
  weakness: 'A shield only breaks to the right kind of hit. If one bounces, try her other one.',
  focus: 'The trough lands two rounds after it’s lifted. Save your Focus, and take the last planks off in one turn.',
} as const
