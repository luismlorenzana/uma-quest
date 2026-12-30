// A castle's Law (docs/realm.md, "A castle's Law"; canon `games/quest/player.md` and `index.md`, "Castles → the realm"): chosen at its
// crowning, and lived with in its kingdom by every five that sets out after it. Six kinds, each a rule with its own numbers, each
// counted once a kingdom. The words are the pack's (a law that names the kind it does), or the game's own.

export const LAW_KINDS = ['tolls', 'lunch', 'market', 'schooling', 'watch', 'levy'] as const
export type LawKind = typeof LAW_KINDS[number]
/** Every number, in one place. */
export const LAW = {
  /** Lunch for all: how much of her health everybody starts each fight below ground better by. */
  lunch: 0.1,
  /** Open market: what the town's shop charges, against its price. */
  market: 0.75,
  /** Free schooling: what a skill costs to learn on its roads, against its price. */
  schooling: 0.8,
  /** The kind watch: the most Scandal there can be in its towns. */
  watch: 2,
  /** The levy: how much sturdier every siege's gate is, and the Crown's Focus more in the first round. */
  levy: { gate: 3, focus: 1 },
} as const
/** The definition's own two, read by their ids, for a castle crowned before kinds were kept. */
export const OWN_LAW_KINDS: Readonly<Record<string, LawKind>> = { 'law/own-1': 'tolls', 'law/own-2': 'lunch' }
export const isLawKind = (x: unknown): x is LawKind => (LAW_KINDS as readonly unknown[]).includes(x)

/** The two a castle offers, by its seat in its kingdom (1 to 8): from kind 2 × seat − 1 in the table's order, the first two that aren't
 * already law there. With fewer than two left, any two, in the same order. */
export function lawsOffered(seat: number, inForce: readonly LawKind[] = []): [LawKind, LawKind] {
  const from = ((2 * Math.max(1, seat) - 2) % LAW_KINDS.length + LAW_KINDS.length) % LAW_KINDS.length
  const order = Array.from({ length: LAW_KINDS.length }, (_, i) => LAW_KINDS[(from + i) % LAW_KINDS.length]!)
  const fresh = order.filter((k) => !inForce.includes(k))
  const two = fresh.length >= 2 ? fresh : [...fresh, ...order.filter((k) => !fresh.includes(k))]
  return [two[0]!, two[1]!]
}
