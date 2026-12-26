// The forty skills, eight to a Way (docs/rpg/definition.md, "The five Ways"). A skill is a shape, and her own arm or art fills
// it: the same Haymaker is an axe blow from one Warrior and a punch from another. Focus makes it stronger, or longer.
import type { Way } from './kinds'
import type { Stat, Trouble } from './types'

export interface Skill {
  way: Way
  name: string
  text: string
  sp: number
  /** Who it needs pointing at. `fallen` is a friend who's kneeling, and `two` is two friends who've yet to act. */
  to: 'foe' | 'foes' | 'friend' | 'friends' | 'herself' | 'fallen' | 'two'
  /** Which of her kinds it hits with: `both` is one hit of each, and `arts` is all five arts, hers or not. */
  with?: 'arm' | 'art' | 'both' | 'arts'
  power?: number
  hits?: number
  /** More power for every blow she's taken in this fight, up to eight. */
  perBlow?: number
  /** One hit for each guest she's invited on this road. */
  perGuest?: true
  /** A share of the healed one's HP. */
  heals?: number
  /** Rounds of more of a stat for whoever it's for, or of less for a foe. */
  shifts?: Partial<Record<Stat, number>>
  /** What it leaves a foe with, and for how many rounds. */
  leaves?: Partial<Record<Trouble, number>>
  /** Rounds that foes aim at her, while she braces. */
  dares?: number
  /** Rounds your guest from town stays. */
  guest?: number
  /** What it does that nothing else does: `acts.ts` has each one. */
  does?: 'hold' | 'cut-in' | 'edge' | 'first' | 'riposte' | 'showing' | 'extra' | 'read' | 'name' | 'delay' | 'heat' | 'encore' | 'decoy' | 'swap' | 'pep' | 'bath' | 'cushion' | 'nobody'
  /** She still has her turn after it. */
  free?: true
  /** Needs a guest with you, a foe with something raised, or somebody invited on this road. */
  needs?: 'guest' | 'raised' | 'invited'
}
const SKILL_LIST = {
  haymaker: { way: 'warrior', name: 'Haymaker', text: 'One heavy blow', sp: 8, to: 'foe', with: 'arm', power: 1.9 },
  'come-at-me': { way: 'warrior', name: 'Come At Me', text: 'Foes aim at her for 2 rounds, and she braces', sp: 6, to: 'herself', dares: 2 },
  'one-two-three': { way: 'warrior', name: 'One, Two, Three', text: 'Three light hits', sp: 10, to: 'foe', with: 'arm', power: 0.66, hits: 3 },
  sweep: { way: 'warrior', name: 'Sweep', text: 'Her arm, on every foe', sp: 12, to: 'foes', with: 'arm', power: 0.95 },
  'strip-the-plate': { way: 'warrior', name: 'Strip the Plate', text: 'A blow that leaves her Unbuckled', sp: 10, to: 'foe', with: 'arm', power: 1.2, leaves: { unbuckled: 3 } },
  'hold-the-line': { way: 'warrior', name: 'Hold the Line', text: 'Takes the blows meant for her friends, for 2 rounds', sp: 10, to: 'herself', does: 'hold' },
  'second-wind': { way: 'warrior', name: 'Second Wind', text: 'Heals herself', sp: 9, to: 'herself', heals: 0.4 },
  'the-bill': { way: 'warrior', name: 'The Bill', text: 'Stronger for every blow she’s taken', sp: 22, to: 'foe', with: 'arm', power: 1.4, perBlow: 0.35 },

  'twin-cut': { way: 'spellblade', name: 'Twin Cut', text: 'One hit of each of her kinds', sp: 9, to: 'foe', with: 'both', power: 0.95 },
  crossing: { way: 'spellblade', name: 'Crossing', text: 'Her art, on every foe', sp: 12, to: 'foes', with: 'art', power: 0.8 },
  'cut-in': { way: 'spellblade', name: 'Cut In', text: 'A hit that sends a foe to the end of the round', sp: 8, to: 'foe', with: 'arm', power: 0.9, does: 'cut-in' },
  'lend-an-edge': { way: 'spellblade', name: 'Lend an Edge', text: 'A friend’s hits carry her art for 3 rounds', sp: 9, to: 'friend', does: 'edge' },
  quickstep: { way: 'spellblade', name: 'Quickstep', text: 'She goes first next round, and keeps Haste', sp: 5, to: 'herself', shifts: { haste: 3 }, does: 'first' },
  riposte: { way: 'spellblade', name: 'Riposte', text: 'Halves the next blow on her, and answers it', sp: 7, to: 'herself', does: 'riposte' },
  'show-off': { way: 'spellblade', name: 'Show Off', text: 'For 3 rounds, a Break fills her ring', sp: 6, to: 'herself', does: 'showing' },
  'the-last-word': { way: 'spellblade', name: 'The Last Word', text: 'Two turns in one', sp: 24, to: 'herself', does: 'extra' },

  bolt: { way: 'mage', name: 'Bolt', text: 'One strong spell', sp: 8, to: 'foe', with: 'art', power: 1.9 },
  wave: { way: 'mage', name: 'Wave', text: 'Her art, on every foe', sp: 13, to: 'foes', with: 'art', power: 1.05 },
  'twice-over': { way: 'mage', name: 'Twice Over', text: 'Two small hits, on every foe', sp: 18, to: 'foes', with: 'art', power: 0.6, hits: 2 },
  'read-her-like-a-book': { way: 'mage', name: 'Read Her Like a Book', text: 'Shows a foe’s weaknesses', sp: 5, to: 'foe', with: 'art', power: 0.5, does: 'read' },
  'name-a-weakness': { way: 'mage', name: 'Name a Weakness', text: 'Adds her art to a foe’s weaknesses', sp: 12, to: 'foe', does: 'name' },
  'not-now-dear': { way: 'mage', name: 'Not Now, Dear', text: 'Puts off a big move by a round', sp: 8, to: 'foe', needs: 'raised', does: 'delay' },
  overheat: { way: 'mage', name: 'Overheat', text: 'Her next spell hits harder and costs double', sp: 4, to: 'herself', does: 'heat' },
  'everything-at-once': { way: 'mage', name: 'Everything at Once', text: 'All five arts, on one foe', sp: 30, to: 'foe', with: 'arts', power: 0.85 },

  familiar: { way: 'summoner', name: 'Familiar', text: 'Three small bites', sp: 11, to: 'foe', with: 'art', power: 0.62, hits: 3 },
  parade: { way: 'summoner', name: 'Parade', text: 'Everybody hits harder for 3 rounds', sp: 10, to: 'friends', shifts: { might: 3 } },
  'call-a-friend': { way: 'summoner', name: 'Call a Friend', text: 'Your guest helps at the end of 3 rounds', sp: 12, to: 'herself', guest: 3 },
  encore: { way: 'summoner', name: 'Encore', text: 'Your guest goes again, now', sp: 7, to: 'herself', needs: 'guest', does: 'encore' },
  decoy: { way: 'summoner', name: 'Decoy', text: 'Your guest takes the next blow', sp: 8, to: 'herself', needs: 'guest', does: 'decoy' },
  'after-you': { way: 'summoner', name: 'After You', text: 'Swaps two friends’ turns, and costs none of hers', sp: 5, to: 'two', free: true, does: 'swap' },
  'stage-fright': { way: 'summoner', name: 'Stage Fright', text: 'A foe is Flustered', sp: 7, to: 'foe', leaves: { flustered: 1 } },
  'the-whole-tavern': { way: 'summoner', name: 'The Whole Tavern', text: 'One hit from everyone you’ve invited on this road', sp: 26, to: 'foe', with: 'both', power: 0.7, perGuest: true, needs: 'invited' },

  mend: { way: 'healer', name: 'Mend', text: 'Heals one friend', sp: 8, to: 'friend', heals: 0.42 },
  'round-of-drinks': { way: 'healer', name: 'Round of Drinks', text: 'Heals everybody a little', sp: 14, to: 'friends', heals: 0.24 },
  'up-you-get': { way: 'healer', name: 'Up You Get', text: 'Stands a friend up', sp: 15, to: 'fallen', heals: 0.4 },
  'pep-talk': { way: 'healer', name: 'Pep Talk', text: 'Gives a friend 2 Focus', sp: 9, to: 'friend', does: 'pep' },
  'bubble-bath': { way: 'healer', name: 'Bubble Bath', text: 'Clears what’s the matter with a friend, and heals her for 3 rounds', sp: 10, to: 'friend', does: 'bath' },
  'stern-word': { way: 'healer', name: 'Stern Word', text: 'A hit that lowers Might', sp: 9, to: 'foe', with: 'art', power: 1.1, shifts: { might: -3 } },
  'kiss-it-better': { way: 'healer', name: 'Kiss It Better', text: 'Heals a friend, and shields her', sp: 12, to: 'friend', heals: 0.3, does: 'cushion' },
  'not-on-my-watch': { way: 'healer', name: 'Not On My Watch', text: 'Nobody kneels for 2 rounds', sp: 28, to: 'friends', does: 'nobody' },
} as const satisfies Readonly<Record<string, Skill>>
export type SkillId = keyof typeof SKILL_LIST
export const SKILLS: Readonly<Record<SkillId, Skill>> = SKILL_LIST
export const SKILL_IDS = Object.keys(SKILLS) as SkillId[]
/** Each Way's eight, the last one last. */
export const skillsOf = (way: Way): SkillId[] => SKILL_IDS.filter((id) => SKILLS[id].way === way)
/** Each Way's first two, which every Heroine of it knows from the start. */
export const FIRST_SKILLS: Readonly<Record<Way, readonly SkillId[]>> = {
  warrior: ['haymaker', 'come-at-me'], spellblade: ['twin-cut', 'crossing'], mage: ['bolt', 'wave'], summoner: ['familiar', 'parade'], healer: ['mend', 'round-of-drinks'],
}
/** What each Focus makes of a skill's power. More than three takes a Flourish. */
export const BOOST = [1, 1.9, 2.8, 3.7, 4.6, 5.5] as const
/** Each Focus on a heal adds this share of it. */
export const HEAL_BOOST = 0.35
