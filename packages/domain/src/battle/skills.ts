// The skills the first road uses (QR5). A skill is a shape, and her own arm or art fills it: the same Haymaker is an axe blow
// from one Warrior and a punch from another. Focus makes it stronger, or longer.
import type { Way } from './kinds'

export type SkillId = 'haymaker' | 'come-at-me' | 'twin-cut' | 'crossing' | 'bolt' | 'wave' | 'familiar' | 'parade' | 'mend' | 'round-of-drinks' | 'call-a-friend'
export interface Skill {
  name: string
  text: string
  sp: number
  to: 'foe' | 'foes' | 'friend' | 'friends' | 'herself'
  /** Which of her kinds it hits with; 'both' is one hit of each. */
  with?: 'arm' | 'art' | 'both'
  power?: number
  hits?: number
  /** A share of the healed one's HP. */
  heals?: number
  /** Rounds of more Might. */
  might?: number
  /** Rounds that foes aim at her, while she braces. */
  dares?: number
  /** Rounds your guest from town stays. */
  guest?: number
}
export const SKILLS: Readonly<Record<SkillId, Skill>> = {
  haymaker: { name: 'Haymaker', text: 'One heavy blow', sp: 8, to: 'foe', with: 'arm', power: 1.9 },
  'come-at-me': { name: 'Come At Me', text: 'Foes aim at her for 2 rounds, and she braces', sp: 6, to: 'herself', dares: 2 },
  'twin-cut': { name: 'Twin Cut', text: 'One hit of each of her kinds', sp: 9, to: 'foe', with: 'both', power: 0.95 },
  crossing: { name: 'Crossing', text: 'Her art, on every foe', sp: 12, to: 'foes', with: 'art', power: 0.8 },
  bolt: { name: 'Bolt', text: 'One strong spell', sp: 8, to: 'foe', with: 'art', power: 1.9 },
  wave: { name: 'Wave', text: 'Her art, on every foe', sp: 13, to: 'foes', with: 'art', power: 1.05 },
  familiar: { name: 'Familiar', text: 'Three small bites', sp: 11, to: 'foe', with: 'art', power: 0.62, hits: 3 },
  parade: { name: 'Parade', text: 'Everybody hits harder for 3 rounds', sp: 10, to: 'friends', might: 3 },
  mend: { name: 'Mend', text: 'Heals one friend', sp: 8, to: 'friend', heals: 0.42 },
  'round-of-drinks': { name: 'Round of Drinks', text: 'Heals everybody a little', sp: 14, to: 'friends', heals: 0.24 },
  'call-a-friend': { name: 'Call a Friend', text: 'The washerwoman: a wet towel at the end of 3 rounds', sp: 12, to: 'herself', guest: 3 },
}
/** Each Way's first two, which every Heroine of it knows from the start. */
export const FIRST_SKILLS: Readonly<Record<Way, readonly SkillId[]>> = {
  warrior: ['haymaker', 'come-at-me'], spellblade: ['twin-cut', 'crossing'], mage: ['bolt', 'wave'], summoner: ['familiar', 'parade'], healer: ['mend', 'round-of-drinks'],
}
/** What 0 to 3 Focus make of a skill's power. */
export const BOOST = [1, 1.9, 2.8, 3.7] as const
/** Each Focus on a heal adds this share of it. */
export const HEAL_BOOST = 0.35
