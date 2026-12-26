// Habits: small things always on, three for each Way. She earns them at two, five and eight of its skills, and wears any three.
import type { Way } from './kinds'
import { SKILLS, type SkillId } from './skills'

export interface Habit { way: Way; /** How many of the Way's skills it takes. */ at: 2 | 5 | 8; name: string; text: string }
export const HABITS = {
  'sleeps-in-her-armour': { way: 'warrior', at: 2, name: 'Sleeps in Her Armour', text: 'Starts each fight guarded' },
  'holds-a-grudge': { way: 'warrior', at: 5, name: 'Holds a Grudge', text: 'A quarter more to whoever hit her last' },
  'front-of-the-queue': { way: 'warrior', at: 8, name: 'Front of the Queue', text: 'While she’s up, her friends take a tenth less' },
  'light-on-her-feet': { way: 'spellblade', at: 2, name: 'Light on Her Feet', text: 'A sixth faster' },
  'both-hands': { way: 'spellblade', at: 5, name: 'Both Hands', text: '15% more when she changes her kind of hit' },
  'last-orders': { way: 'spellblade', at: 8, name: 'Last Orders', text: 'Beating a foe gives her 1 Focus' },
  'reads-ahead': { way: 'mage', at: 2, name: 'Reads Ahead', text: 'Shows every foe’s second move in round one' },
  'small-print': { way: 'mage', at: 5, name: 'Reads the Small Print', text: 'Her skills cost a fifth less' },
  'big-finish': { way: 'mage', at: 8, name: 'Big Finish', text: '15% more from a skill with 3 Focus or more' },
  'brings-snacks': { way: 'summoner', at: 2, name: 'Brings Snacks', text: 'Everyone gets a little SP back each round' },
  'good-company': { way: 'summoner', at: 5, name: 'Good Company', text: 'Her guests stay a round longer' },
  'knows-everybody': { way: 'summoner', at: 8, name: 'Knows Everybody', text: 'Her guest is there from the start, for a round' },
  'clean-hands': { way: 'healer', at: 2, name: 'Clean Hands', text: 'Her heals are 15% better' },
  'carries-plasters': { way: 'healer', at: 5, name: 'Carries Plasters', text: 'Whoever’s worst off gets a little back each round' },
  'keeps-a-spare': { way: 'healer', at: 8, name: 'Keeps a Spare', text: 'Once a fight, the first friend to kneel gets straight up' },
} as const satisfies Readonly<Record<string, Habit>>
export type HabitId = keyof typeof HABITS
export const HABIT_IDS = Object.keys(HABITS) as HabitId[]
export const WORN = 3
/** The Habits she's earned: her Way's, and her sash's while she wears it. `skills` is all she knows. */
export const earnedHabits = (skills: readonly SkillId[]): HabitId[] =>
  HABIT_IDS.filter((id) => skills.filter((k) => SKILLS[k].way === HABITS[id].way).length >= HABITS[id].at)
