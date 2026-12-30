// What's said in the brewery under the bridge (docs/road.md, "The dungeon"): the game's own lines, by Way, until the story's take
// their place by the same keys.
import type { CellarFight, Trick } from '@quest/rules/battle'
import type { ByWay } from './words-road'

export const TAPPED = 'It said PLEASE DO NOT. The gutter filled up, and round the corner somebody said “…is it *raining?*”'
export const CELLAR_CHEST = 'Thirty gold, and a bottle of stout with a note on it: “For emergencies. *This is one.*”'
export const NAPPING = 'Two of them, asleep on the chest, sharing a barrel for a pillow. You could leave them be.'
export const PLUG = {
  title: 'A plug, on a chain', text: 'You’re up to your ankles in beer. So’s everybody. There’s something further down that hums.',
  votes: {
    warrior: 'Pull it. My boots are *new*.', spellblade: 'Leave it. I’ve got lightning, and they’ve got wet feet.', mage: 'Leave it. Whatever it does to us, it does to *them*.',
    summoner: 'What if it’s holding something *up?*', healer: 'Pull it. Somebody’s going to catch their *death*.',
  } satisfies ByWay,
  pull: 'Pull the plug', leave: 'Leave it in',
  pulled: 'It went *glorp* for about a minute. The floors below are dry, and something down there sounded disappointed.',
  left: 'You left it in. Two of you are pretending that’s fine. *Squelch*.',
} as const
export const KETTLE = {
  title: 'The kettle’s warm', opens: 'It’s copper, it’s the size of a cottage, and it hums. Past the wall, somebody is talking to an eel.',
  says: {
    warrior: 'That’s the brewer. And that’s not a *dog*.', spellblade: 'One of them’s heavy, and one of them’s *slippery*. Guess which I want.', mage: 'Eels and water. I’ve read about this. It ends *badly*, for somebody.',
    summoner: 'We could just ask nicely. We could ask nicely and *then* hit her!', healer: 'Boots off, feet by the fire. Nobody’s fighting an eel in wet *socks*.' } satisfies ByWay,
  closes: 'Everybody’s dry, everybody’s mended, and nobody wants to be the first to stand up.', go: 'Stand up',
} as const
export const LADDER = { title: 'A ladder, up to the inn', text: 'One ladder, and you’re in a bed. Everybody’s well in the morning, and the cellar stays as you left it.', go: 'Up to the inn', stay: 'Stay down here' } as const
/** Said as you come down to a floor. */
export const ARRIVING_BELOW: Readonly<Record<1 | 2 | 3, ByWay>> = {
  1: { warrior: 'It says PLEASE DO NOT. It doesn’t say *what*.', spellblade: 'A tap, a gutter, and three of them standing in it. I’m only *saying*.', mage: 'Beer conducts. I’ve got the burns. Turn the tap.', summoner: 'Ooh, a handle! Can I? Can I *please?*', healer: 'Nobody’s to drink that. Nobody’s to *lick* that.' },
  2: { warrior: 'It’s in my boots. It’s in my *boots*.', spellblade: 'If they’re wet and we’re wet, whoever’s quicker is dry.', mage: 'Something’s humming down there. Fish don’t hum. *Most* fish.', summoner: 'It’s warm! Why’s it *warm?*', healer: 'Pick your feet up. Don’t splash. Don’t— *thank* you.' },
  3: { warrior: 'Is that a kettle or a *house?*', spellblade: 'Heat. Finally. If anyone wants me I’ll be *on* it.', mage: 'Copper. Hot. Nobody say anything to me for ten minutes.', summoner: 'It’s a big warm *kettle!* I love it here!', healer: 'Everyone by the fire. That wasn’t a suggestion.' },
}
export const WON_BELOW: Readonly<Record<CellarFight, string>> = {
  shift: 'The day shift sat down in the gutter and asked if anyone had a towel.',
  nap: 'They woke up, lost, and went back to sleep. The chest is yours.',
  wade: 'The cellarmen waded off, muttering about overtime.',
  eel: 'The brewer bowed. The eel didn’t. Past them, a door, and stairs going up into daylight.',
}
/** A dungeon's words by its trick (docs/road.md, "The dungeon"): what it's called, its first floor's switch, the second floor's way
 * to clear it, the kettle, its boss, and what's said as each fight's won. The brewery's are its own; the rest are plain until the
 * story writes them. */
export interface BelowWords {
  place: string
  tap: { name: string; does: string; done: string }
  plug: { name: string; title: string; text: string; votes: ByWay; pull: string; leave: string; pulled: string; left: string }
  kettle: { title: string; opens: string; says: ByWay; closes: string; go: string }
  boss: string
  won: Readonly<Record<CellarFight, string>>
  /** Said coming down to each floor, where there's something to say. */
  arriving?: Readonly<Record<1 | 2 | 3, ByWay>>
}
const VOTES: ByWay = {
  warrior: 'Clear it. I can’t fight like this.', spellblade: 'Leave it. It’s worse for them than for us.', mage: 'Leave it. Whatever it does to us, it does to *them*.',
  summoner: 'What if it’s holding something *up?*', healer: 'Clear it. Somebody’s going to get hurt.',
}
const WAITING: ByWay = {
  warrior: 'Whoever’s past that wall, she’s *big*.', spellblade: 'One way out, and somebody standing in it. As usual.', mage: 'Rest first. Then the plan. Then, possibly, a second plan.',
  summoner: 'We could ask nicely! We could ask nicely and *then* hit her!', healer: 'Boots off, feet by the fire. Nobody fights tired.',
}
const plainKettle = (opens: string) => ({ title: 'A warm corner', opens, says: WAITING, closes: 'Everybody’s rested, everybody’s mended, and nobody wants to be the first to stand up.', go: 'Stand up' })
const plainWon = (keeper: string): Readonly<Record<CellarFight, string>> => ({
  shift: 'They sat down where they stood and asked for a break.', nap: 'They woke up, lost, and went back to sleep. The chest is yours.',
  wade: 'They went off muttering about overtime, and so did the clerk.', eel: `${keeper} bowed. Past her, a door, and stairs going up into daylight.`,
})
export const BELOW: Readonly<Record<Trick, BelowWords>> = {
  water: {
    place: 'The brewery', tap: { name: 'The tap', does: 'Turn it', done: TAPPED }, plug: { name: 'The plug', ...PLUG }, kettle: KETTLE, boss: 'The brewer, and Gerald', won: WON_BELOW, arriving: ARRIVING_BELOW,
  },
  rum: {
    place: 'The smugglers’ cove', tap: { name: 'A rum cask', does: 'Knock the bung out', done: 'Out came the bung, and in came the smell. At the far end of the cove somebody started singing.' },
    plug: { name: 'The sea door', title: 'A sea door, on a wheel', text: 'The rum’s ankle-deep, and everybody’s feeling it. A door to the sea would wash it out.', votes: VOTES, pull: 'Open the sea door', leave: 'Leave it shut', pulled: 'The sea came in and the rum went out. Everybody’s sober, and damp.', left: 'You left it shut. Somebody’s *humming*.' },
    kettle: plainKettle('A dry ledge with a fire on it, before the last cave. Past it, somebody’s counting barrels.'), boss: 'The cove’s keeper', won: plainWon('The cove’s keeper'),
  },
  heat: {
    place: 'The forge', tap: { name: 'The bellows', does: 'Work the bellows', done: 'You worked the bellows. At the far end of the forge, somebody took her armour off.' },
    plug: { name: 'The vents', title: 'The vents, on a chain', text: 'It’s hot enough down here to bake bread, and armour’s coming off. The vents would cool it.', votes: VOTES, pull: 'Open the vents', leave: 'Leave them shut', pulled: 'Cold air came down like a bucket of water. Everybody buckled up again.', left: 'You left them shut. It’s *very* warm.' },
    kettle: plainKettle('A cool corner by the quenching trough, before the last room. Past it, somebody’s hammering.'), boss: 'The forge-mistress', won: plainWon('The forge-mistress'),
  },
  dark: {
    place: 'The deep', tap: { name: 'The lamps', does: 'Light the lamps', done: 'You lit the lamps. Now you can see who’s down here, and they can see you.' },
    plug: { name: 'The lamp chain', title: 'A lamp chain', text: 'It’s dark down here, the kind that moves. A chain would light the whole floor.', votes: VOTES, pull: 'Pull the chain', leave: 'Leave it dark', pulled: 'Every lamp on the floor came on at once. Somebody at the far end said a word.', left: 'You left it dark. Everybody’s holding hands, and nobody’s saying so.' },
    kettle: plainKettle('A lit room with a stove, before the last of the dark. Past it, something is waiting quietly.'), boss: 'The keeper of the dark', won: plainWon('The keeper of the dark'),
  },
  spores: {
    place: 'The hollow', tap: { name: 'A puffball', does: 'Stamp on it', done: 'You stamped on it. A cloud of spores, and at the far end somebody yawned and lay down.' },
    plug: { name: 'The draught door', title: 'A draught door', text: 'The air’s thick with spores, and everybody’s yawning. A door would let the wind through.', votes: VOTES, pull: 'Open the door', leave: 'Leave it shut', pulled: 'The wind came through and took the spores with it. Everybody’s wide awake.', left: 'You left it shut. Somebody’s eyes are closing.' },
    kettle: plainKettle('A clear patch round a fire, before the last of the hollow. Past it, something is humming to itself.'), boss: 'The hollow’s keeper', won: plainWon('The hollow’s keeper'),
  },
}

/** What Patch up did. */
export const patched = (healer: string, mends: number, ate: readonly string[]): string => {
  const food: Readonly<Record<string, string>> = { pie: 'the pie', 'packed-lunch': 'the packed lunch', stout: 'the stout' }, had = ate.map((a) => food[a]!)
  if (!had.length) return mends > 2 ? `${healer} went round twice. Nobody was allowed to say they were *fine*.` : `${healer} said “hold *still*,” and everybody did, which is how you know it was bad.`
  return `${mends ? `${healer} did what she could, and then you had ${had.join(' and ')}` : `You had ${had.join(' and ')}`}. There was one bite left over. There was a *discussion*.`
}
export const FINE = 'Everybody’s fine. Somebody’s *enjoying* being asked.'
export const SPENT = 'There’s nothing left to patch anybody up with. The kettle would do it. So would the inn.'
export const DOWN_AGAIN = 'You all had a proper night at the inn. There are fresh socks.'
export const GATE = {
  title: 'The castle’s gate',
  text: 'Walls, a gate, a yard behind it, and a throne room at the top. The town gave you a way into each, if you asked the right people.',
  parts: { gate: 'The gate', yard: 'The yard', throne: 'The throne' },
  none: 'No cracks yet. It’ll be a hard siege.',
  siege: 'Hold the castle',
  home: 'Home for now',
} as const
/** A crowned castle's Law, on the town's notice board. */
export const LAW = { name: 'The Law', says: 'Pinned to the board, and already dog-eared:', crowned: 'Crowned' } as const
