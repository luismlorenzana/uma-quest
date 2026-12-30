// What's said at the siege and the crowning (docs/siege.md): the game's own lines until the story's take their place. The jokes
// stop at the seal-stone (definition, "Three picks of taste"), so the crowning's lines are plain, and the narrator says nothing.
import type { PostId, Way } from '@quest/rules/battle'

export const SIEGE_WORDS = {
  title: 'The siege',
  round: (n: number, of: number) => `Round ${n} of ${of}`,
  focus: (n: number) => `The Crown’s Focus: ${n}`,
  posts: { gate: 'The gate', west: 'West wall', east: 'East wall', yard: 'The yard', throne: 'The throne' } satisfies Record<PostId, string>,
  fallen: 'Fallen',
  coming: (n: number, holds: number) => `${n} coming · holds ${holds}`,
  first: 'Each of the five is at her post. Tap two posts to change them over, give the Crown’s Focus where the line is thinnest, and hold.',
  after: (last: Partial<Record<PostId, { came: number; through: number }>>) => {
    const hurt = Object.entries(last).filter(([, l]) => l && l.through > 0)
    return hurt.length ? `${hurt.map(([post, l]) => `${(SIEGE_WORDS.posts as Record<string, string>)[post]} took ${l!.through}`).join(', ')}.` : 'Every post held. *Every* one.'
  },
  hold: 'Hold',
  held: { title: 'Held', text: 'The last of them went back down the hill. The walls are yours, and so is the quiet after.', go: 'To the seal-stone' },
  lost: {
    title: 'The castle’s lost, for now',
    text: (gate: boolean) => (gate ? 'The gate gave way. Nobody’s hurt, and nobody’s pleased.' : 'Three posts fell, and the rest had to come back. Nobody’s hurt.'),
    again: 'Again, from the first wave',
    letGo: 'Let it go, and carry on',
  },
} as const

export const CROWNING = {
  title: 'The seal-stone',
  gathered: 'The whole district came up the hill to hear it: the porter, the smith, the pie lady with her hat on, and everybody else.',
  word: 'Each of the five gives her word, in the hearing of the people who’ll live with it.',
  oaths: {
    warrior: 'I’ll keep this gate, and everybody behind it.',
    spellblade: 'What this town has, it keeps. I’ll see to that.',
    mage: 'I’ll know what’s coming before it comes, and say so.',
    summoner: 'Nobody here will be alone with their trouble. Not while I’m here.',
    healer: 'Whoever’s hurt in this district, I’ll come.',
  } satisfies Record<Way, string>,
  sworn: 'Then you swear them, and hold the Crown to the stone. The seal answers, warm.',
  breath: 'For a breath, five others stand where they stand. Then it’s only the five, and the town.',
  law: 'A Law, for the people who’ll live with it. The five choose.',
  done: 'Crowned',
  home: 'Into town',
} as const
