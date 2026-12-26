// When the narrator may joke (docs/rpg/definition.md, "The calls"): always, except at a crowning and with the Dimmed. A funny boss
// stays funny to the end.
export const narratorJokes = (at: { dimmed: boolean; crowning: boolean }): boolean => !at.dimmed && !at.crowning
