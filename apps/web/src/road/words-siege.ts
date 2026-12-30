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
  /** The power at the walls (docs/siege.md): one line for her hook, and a mark on the posts it touches. */
  hook: {
    dare: 'The dare: no Focus at her post. Held clean anyway, she’s won it.',
    offer: 'The offer: sign for 2 Focus. She collects unless her post holds clean.',
    still: 'The song: nothing mends, on either side.',
    tide: 'The song: the tide’s in. The gate and the yard trade.',
    faces: 'The faces: one’s a copy. Look for the wrong arm.',
    named: (who: string) => `Treasure: she wants ${who}. 3 Focus at her post, and she drops her.`,
    taken: (who: string) => `${who} has been carried off. She’s fine. She’ll be back.`,
    dance: 'The dance: two posts share what gets past. Focus on either cuts in.',
    hide: 'Hide and seek: a point of Focus at her post finds her.',
    proposed: (who: string) => `She’s proposed to ${who}. Hold that post clean to say no.`,
    ring: (who: string) => `${who} is admiring the ring.`,
    chase: 'The chase: they all go where she is, and they’re getting keen.',
    swap: 'The swap: two have traded posts.',
    down: 'Her leader’s on the wall. Hold her post clean and her trick stops.',
    end: ' Hold her post clean to end it.',
  },
  marks: {
    leader: '♛ Her leader', dared: 'Dared', face: 'A face', copy: 'A face · wrong arm', wanted: 'Wanted', taken: 'Carried off', proposed: 'Proposed to',
    ring: 'The ring', dancing: 'Dancing', chased: (n: number) => `Chased${n ? ` +${n}` : ''}`, traded: 'Traded',
  },
  hidden: (total: number) => `? coming · ${total} in all`,
  /** Each Way's wall move, once a siege (docs/siege.md, "The five on the walls"). */
  moves: { sally: 'Sally', run: 'Run the wall', ram: 'Bring down the ram', town: 'Call the town', raise: 'Raise the wall' },
  aim: (move: string) => `${move}: tap the post.`,
  cancel: 'Cancel',
  strike: 'Crowned Strike',
  sign: 'Sign',
  lunch: 'Throw the lunch',
  held: { title: 'Held', text: 'The last of them went back down the hill. The walls are yours, and so is the quiet after.', go: 'To the seal-stone' },
  lost: {
    title: 'The castle’s lost, for now',
    text: (gate: boolean) => (gate ? 'The gate gave way. Nobody’s hurt, and nobody’s pleased.' : 'Three posts fell, and the rest had to come back. Nobody’s hurt.'),
    again: 'Again, from the first wave',
    letGo: 'Let it go, and carry on',
  },
} as const

/** The castle's two bosses (docs/siege.md, "The castle taken"). Their names are the pack's; these are only what's said around them. */
export const CASTLE = {
  bridge: {
    name: 'Whoever holds the drawbridge',
    barred: 'Somebody’s standing on the drawbridge, and she isn’t moving for anybody.',
    won: 'The drawbridge is yours. Inside, they’re getting ready.',
    cracks: { gate: 'The gate’s crack: her big swing won’t come', yard: 'The yard’s crack: her friends are late', throne: 'The throne’s crack: you know what she’s weak to' },
  },
  throne: {
    title: 'The throne room',
    text: 'At the top of the stairs, with everybody she could still call, the one who’s been waiting for the five all along.',
    nobody: 'Her Lieutenant',
    face: 'Face her',
    won: 'She’s beaten. Whatever becomes of her is the story’s to say.',
    stone: 'Up to the seal-stone',
    cracks: { throne: 'The throne’s crack: you know her weaknesses, and her best guard owes your Warrior a drink' },
  },
} as const

/** A crowned castle's home (QR19): its inn, its teacher and its shop. */
export const HOME_WORDS = {
  title: 'Home',
  text: 'The castle’s yours now, and so is a corner of the inn. Somebody up at the castle teaches, and the shop keeps the good charms back for you.',
  teacher: 'The teacher',
  shop: 'The home shop',
  teacherNote: 'Lessons here cost a quarter less.',
  shopNote: 'The kingdom’s best charms, for half.',
} as const

/** A crowned castle, attacked once (docs/rpg/definition.md, "Defended"). Who comes is the kingdom's outer power; its words are the story's. */
export const DEFENDED = {
  title: 'They’ve come back for it',
  text: 'Up on the wall, the five can see them coming: the whole lot of them, and something heavy for the gate.',
  again: 'The gate’s still yours, just. They’re regrouping at the bottom of the hill.',
  wall: 'To the wall',
  later: 'Not yet',
  letGo: 'Let the gate go',
  letGoNote: 'The story goes on either way. Let it go, and you’ll win it back in a short fight.',
  lost: 'They’ve got the gate. Only the gate, and only for now.',
  winBack: 'Win it back',
  held: 'The wall held. They won’t be back.',
  wonBack: 'The gate’s yours again, and so is the castle.',
  defend: 'Them, at the gate',
  holders: 'Whoever’s holding the gate',
  /** The castle defended, as a siege (docs/siege.md). */
  siegeHeld: { title: 'Held', text: 'They’ve gone home, and they won’t be back. The castle’s yours, and its walls know it.', go: 'Back to the town' },
  siegeLost: { title: 'The gate’s gone, for now', letGo: 'Let the gate go, and win it back' },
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
