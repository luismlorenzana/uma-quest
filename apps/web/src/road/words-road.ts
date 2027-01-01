// What the five say along the road (docs/road.md). The game's own lines, by Way until each of them has her own: the story's take
// their place by the same keys once they're written.
import type { RoadFight, Way } from '@quest/rules/battle'

export type ByWay = Readonly<Record<Way, string>>
/** Said as you come into a place, by one of the five. */
export const ARRIVING: Readonly<Record<string, ByWay>> = {
  'road-1': {
    warrior: 'Out of town at last. I can *breathe*. I can swing an axe without apologising.',
    spellblade: 'A toll gate, and nobody minding it. That’s nearly an invitation.',
    mage: 'Three screens of road, one town, one cellar. I’ve read ahead.',
    summoner: 'Road trip! Everyone hold hands. No? Fine. Hold *something*.',
    healer: 'Water, everyone. Now. Before anybody tells me they’re fine.',
  },
  'road-2': {
    warrior: 'Somebody’s standing in the road like she owns it.',
    spellblade: 'There’s a gap in that hedge. I notice gaps.',
    mage: 'Cards, on a verge, at this hour. They’re losing, and they’re cross about it.',
    summoner: 'She’s waving at us! Is that a wave? That might be a *threat*.',
    healer: 'Nobody gamble. Nobody. I can *see* you thinking about it.',
  },
  'road-3': {
    warrior: 'A fire. Somebody’s left a fire going. Rude not to sit by it.',
    spellblade: 'The town’s over the bridge. I can smell the pies from here.',
    mage: 'Ten minutes by the fire, and then we go in with a plan. One plan. *Mine*.',
    summoner: 'Can we toast something? I want to toast something.',
    healer: 'Sit. Boots off. Feet to the fire. That’s not a suggestion.',
  },
  gate: {
    warrior: 'There it is. Walls, gate, and somebody on every one of them.',
    spellblade: 'Front gate, back door, and a hole we just climbed out of. I like our odds.',
    mage: 'Three parts to a castle. Gate, yard, throne. I drew it on a napkin.',
    summoner: 'It’s *huge*. Do you think they’ll let us in if we knock?',
    healer: 'Nobody’s going up there until everybody’s eaten something.',
  },
}
/** Said when they see you first. */
export const NOTICED: Readonly<Record<RoadFight | 'shift' | 'wade', string>> = {
  toll: '“Huh? Wha? *Customers!*”', talker: '“Oh, now you’ve done it.”', cards: '“Oi! You’re standing on my *hand!*”',
  shift: '“Oi! *Tasting’s* on Thursdays!”', wade: '“Mind the puddle! It’s *ours!*”',
}

/** Said by a foe who waves the five through, come back far stronger (docs/road.md, "Waved through"): something about their arms. */
export const WAVED: Readonly<Record<RoadFight | 'shift' | 'nap' | 'wade' | 'eel', string>> = {
  toll: '“…You know what? Toll’s waived. For arms like those.”', talker: '“Forget the offer. Arms like that don’t need to buy anything.”',
  cards: '“Deal you in? *No.* Walk on, and mind those arms on your way.”', shift: '“Nobody saw nothing. Lovely arms, by the way.”',
  nap: '*(One opens an eye, sees those arms, and very carefully goes back to sleep.)*', wade: '“After you. Mind the puddle. And *those* arms.”',
  eel: '*(It takes one look at those arms and sinks out of the way.)*',
}

export const PIE = {
  title: 'A pie, on a windowsill',
  text: 'It’s still warm. There’s nobody about. You put it to the vote.',
  votes: { warrior: 'Take it.', spellblade: 'I already have. I’m *asking* whether to put it back.', mage: 'It’s bait. I vote we fall for it.', summoner: 'We should ask first! *(She asks the pie.)*', healer: 'We could leave a note. And a coin. And then take it.' } satisfies ByWay,
  take: 'Take the pie', leave: 'Leave it',
  took: 'You have a pie. It’s heavier than it looks, and everybody’s walking a bit closer to you.',
  left: 'You left the pie. Nobody’s talking about it. *Everybody’s* thinking about it.',
} as const
export const CHEST = 'Forty gold, and a note: “Whoever finds this, I’ve moved. Keep the chest. It’s haunted.”'
export const TALKER = {
  title: 'An orc with an offer',
  /** Whoever's on this road, by her power: the first road's is an orc. */
  titleOf: (power: string): string => ({
    horde: 'An orc with an offer', covenant: 'A clerk with an offer', dominion: 'A singer with an offer', tails: 'A fox with an offer', ember: 'A dragon’s servant with an offer',
    velvet: 'A dancer with an offer', umbral: 'A shadow with an offer', rime: 'A bride-to-be with an offer', fang: 'A hunter with an offer', thorn: 'A gardener with an offer',
  } as Record<string, string>)[power] ?? 'Somebody with an offer',
  text: '“This is my road,” she says. “There’s a toll. Or you can make it worth my while. Or we can do this the fun way.”',
  pay: (price: number) => `Pay ${price} gold`, flirt: 'Charm her', fight: 'Fight her',
  who: 'Who charms her?',
  paid: (type: string) => `She bit the coin, winked, and stepped aside. “The porter in town likes them *${type}*. You didn’t hear it from me.”`,
  charmed: (type: string) => `She went pink to the tusks. “Go on, then. And tell the porter in town I said hello. She likes them *${type}*.”`,
  cross: 'She cracked her knuckles. “Right,” she said. “The fun way.”',
  broke: 'You haven’t got enough gold.',
} as const
/** Walking (docs/road.md, "Walking"): what the five say as they go, one at a time, by Way, until the pack has walking barks. */
export const WALKING: Readonly<Record<Way, readonly string[]>> = {
  warrior: ['Keep up. The road won’t walk itself.', 'If anything jumps out, it’s mine.', 'Nice day for hitting something.'],
  spellblade: ['Three ways out of here already. I counted.', 'Left foot, right foot, *flourish*.', 'Somebody’s following us. Oh. It’s us.'],
  mage: ['Whoever paved this hated corners.', 'I’ve mapped it. Mostly. Roughly.', 'These trees are *very* old. And judging us.'],
  summoner: ['Is that a bird? Can we keep it?', 'I’m humming. I’m going to keep humming.', 'Do you think the road gets lonely?'],
  healer: ['Everybody drink some water.', 'Blisters are a choice. Swap your socks.', 'Slow down. All five of us get there.'],
}
/** How the town greets whoever leads, by her Way. */
export const GREETED: Readonly<Record<Way, (folk: string, her: string) => string>> = {
  warrior: (folk, her) => `${folk} looks ${her} up and down, and stands a little straighter.`,
  spellblade: (folk, her) => `${folk} watches ${her}’s hands, then her own purse, then ${her}’s hands again.`,
  mage: (folk, her) => `${folk} lowers her voice for ${her}, as if the walls are listening.`,
  summoner: (folk, her) => `${folk} can’t help smiling back at ${her}.`,
  healer: (folk, her) => `${folk} asks after ${her}’s knee before ${her} has asked anything.`,
}
/** Close to somebody worth talking to: who in the five could help her. */
export const COULD_HELP = (folk: string, names: readonly string[]): string => `${folk}: ${names.join(', ')} could help`
export const LEADS = { label: 'Who leads' } as const
/** What the one button on the right says it'll do, for whoever or whatever is within reach (the definition's "Walking around"). */
export const BUTTON = {
  talk: 'Talk', fight: 'Bad idea', open: 'Open', climb: 'Climb', look: 'Look', sit: 'Sit down', in: 'Go in', dig: 'Dig', turn: 'Turn it', read: 'Read',
} as const
/** Free roads (docs/road.md, "Free roads"): a crowned castle's road walked again, by any five who've joined. */
export const FREE = {
  title: 'Free roads',
  note: 'A crowned castle’s road, walked again as it was: its town and its dungeon, and no siege at the end.',
  road: (five: number | null, first: string) => (five ? `Five ${five}’s road` : `${first}’s five’s road`),
  walk: (names: string) => `Walk it · ${names}`,
  carryOn: (names: string) => `Carry on the free walk · ${names}`,
  end: 'Let the walk go',
  done: 'The walk’s done: a free road ends at the dungeon’s far door.',
} as const

/** Camp at the last fire, after a loss (docs/road.md, "Losing on the road"): the five are there, rested, and the fight waits. */
export const CAMPED = {
  campfire: 'Back at the campfire. Everybody’s warm, nobody’s talking about it, and she’s still out there.',
  start: 'Back round the fire the five set out from. The road’s still there, and so is she.',
  kettle: 'Back at the kettle. Everybody’s mended, somebody’s made tea, and she’s still down there.',
  inn: 'Up the ladder to the inn, a bed each, and nobody asked for the night’s money. She’s still down there.',
} as const

export const FIRE = {
  sashes: 'The five sashes, out of somebody’s bag. Whoever wears one can do as its Way does.',
  title: 'A campfire, going nicely',
  opens: 'Somebody built it and left. It’s warm, it’s free, and it doesn’t care what day it is.',
  says: {
    warrior: 'I’ll take first watch. I’ll take every watch. I’m not sleepy.',
    spellblade: 'The toll gate’s takings are in my boot. Don’t look at my boot.',
    mage: 'The town has eight people worth meeting. I’ve made a list. It’s colour-coded.',
    summoner: 'I saved everybody a sausage! I ate one of the sausages.',
    healer: 'Everybody’s mended. Everybody’s fed. Nobody’s *touching* that pie.',
  } satisfies ByWay,
  closes: 'Rested, fed and arguing about the plan, which is how five women go into a town.',
  go: 'On to town',
} as const
export const WON: Readonly<Record<RoadFight, string>> = {
  toll: 'The toll box was under the sergeant. It isn’t now.',
  talker: 'She sat down in the road and laughed. “Fair enough. Mind the river.”',
  cards: 'The pot was twenty gold and a button. You kept the button too.',
}
