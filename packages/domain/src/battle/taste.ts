// The three choices the owner hasn't settled one by one ("keep working through everything", 21 December 2026). They're built
// as docs/rpg/definition.md picks them, and each can change here without touching a rule elsewhere.
export interface Taste {
  /** How much a flirt may cost: 'a-turn' lets a hook keep a Heroine out for a while; 'nothing' only ever tempts. */
  flirtMayCost: 'a-turn' | 'nothing'
  /** 'shared': everybody fights at the Crown's level. 'own': each Heroine has hers. */
  level: 'shared' | 'own'
  /** When the narrator stops joking: at crownings and the Dimmed, or at half health in every boss fight too. */
  jokesStop: 'crownings-and-dimmed' | 'every-boss-at-half'
}
export const TASTE: Readonly<Taste> = { flirtMayCost: 'a-turn', level: 'shared', jokesStop: 'crownings-and-dimmed' }

/** The level a Heroine fights at. */
export const fightingLevel = (crown: number, own: number | undefined, taste: Taste = TASTE): number => (taste.level === 'own' ? own ?? crown : crown)

/** Whether the narrator may joke now. */
export function narratorJokes(at: { dimmed: boolean; crowning: boolean; boss: boolean; half: boolean }, taste: Taste = TASTE): boolean {
  if (at.dimmed || at.crowning) return false
  return !(taste.jokesStop === 'every-boss-at-half' && at.boss && at.half)
}
