// The 25 Gifts (docs/rpg/definition.md, "Two hundred women, one sheet each"): the one thing people remember about her. Each has
// something always on, and a Flourish for when her ring is full, which costs no turn.
export const FAMILIES = ['starters', 'breakers', 'keepers', 'gamblers', 'charmers'] as const
export type Family = typeof FAMILIES[number]
export interface Gift {
  family: Family
  name: string
  always: string
  flourish: string
  /** Who the Flourish needs pointing at: a foe, one who's Broken, or a friend. */
  at?: 'foe' | 'broken' | 'friend'
}
export const GIFTS = {
  'early-riser': { family: 'starters', name: 'Early Riser', always: 'Acts first in round one', flourish: 'Acts again at the end of this round' },
  'packed-lunch': { family: 'starters', name: 'Packed Lunch', always: 'Starts with 1 more Focus', flourish: 'Gains 3 Focus' },
  'sharp-eye': { family: 'starters', name: 'Sharp Eye', always: 'Shows one weakness on every foe', flourish: 'Shows them all, and her next hit always counts' },
  'borrowed-blade': { family: 'starters', name: 'Borrowed Blade', always: 'Picks her arm at the start of each fight', flourish: 'Her next attack hits once with every arm' },
  'good-boots': { family: 'starters', name: 'Good Boots', always: 'Starts with Haste', flourish: 'All five go before the foes next round' },
  'heavy-hand': { family: 'breakers', name: 'Heavy Hand', always: 'Her first weak hit takes 2 shields', flourish: 'Her next hit takes 3, whatever its kind' },
  domino: { family: 'breakers', name: 'Domino', always: 'Her Breaks take 1 shield from the foes beside', flourish: 'Takes 1 shield from everyone' },
  'kick-her': { family: 'breakers', name: 'Kick Her While She’s Down', always: 'A quarter more to the Broken', flourish: 'A Broken foe stays down a round longer', at: 'broken' },
  'door-kicker': { family: 'breakers', name: 'Door Kicker', always: 'A third more to a full shield', flourish: 'A foe only gets 1 shield back, all fight', at: 'foe' },
  'follow-through': { family: 'breakers', name: 'Follow-Through', always: 'Leftover damage hits the next foe', flourish: 'Her next attack hits everyone' },
  'thick-skin': { family: 'keepers', name: 'Thick Skin', always: 'Takes a fifth less', flourish: 'Takes every blow for the others until her next turn' },
  stubborn: { family: 'keepers', name: 'Stubborn', always: 'Once a fight, stays up at 1 HP', flourish: 'Back to full, and nothing’s the matter with her' },
  'warm-hands': { family: 'keepers', name: 'Warm Hands', always: 'Her heals clear a status', flourish: 'Her next heal reaches everyone' },
  'mother-hen': { family: 'keepers', name: 'Mother Hen', always: 'Friends who are badly hurt take a quarter less', flourish: 'Everyone gets a small shield' },
  'clean-living': { family: 'keepers', name: 'Clean Living', always: 'Can’t be Tipsy or Flustered', flourish: 'Nor can anybody else, for 3 rounds' },
  'all-in': { family: 'gamblers', name: 'All In', always: '8% more for each Focus she’s holding', flourish: 'Can spend five at once' },
  'lucky-coin': { family: 'gamblers', name: 'Lucky Coin', always: 'One skill in four is free', flourish: 'Rolls a die, and hits that many times', at: 'foe' },
  'bad-idea': { family: 'gamblers', name: 'Bad Idea', always: 'A third more when she’s under half', flourish: 'Trades half her HP for 3 Focus' },
  'show-off': { family: 'gamblers', name: 'Show-Off', always: 'Critical hits fill her ring', flourish: 'Her next three hits are critical' },
  'double-dare': { family: 'gamblers', name: 'Double Dare', always: 'A fifth more when outnumbered', flourish: 'Every foe aims at her, half of them miss, and each miss gives 1 Focus' },
  heartbreaker: { family: 'charmers', name: 'Heartbreaker', always: 'The first foe to aim at her is Smitten', flourish: 'Every foe is Flustered' },
  'light-fingers': { family: 'charmers', name: 'Light Fingers', always: 'Her Breaks steal something', flourish: 'Steals a foe’s buff and wears it, or her Might if she has none', at: 'foe' },
  muse: { family: 'charmers', name: 'Muse', always: 'Whoever acts after her hits 15% harder', flourish: 'Gives a friend her whole ring', at: 'friend' },
  loud: { family: 'charmers', name: 'Loud', always: 'Foes prefer her', flourish: 'Foes who aimed at her this round lose Might' },
  'bad-influence': { family: 'charmers', name: 'Bad Influence', always: 'Her statuses last a round longer', flourish: 'Everyone’s Tipsy. Everyone' },
} as const satisfies Readonly<Record<string, Gift>>
export type GiftId = keyof typeof GIFTS
export const GIFT_IDS = Object.keys(GIFTS) as GiftId[]
export const giftOf = (id: GiftId): Gift => GIFTS[id]
