// What's said in the brewery under the bridge: the slice's own lines, by Way, until stand-in story and then the real one take
// their place by the same keys.
import type { CellarFight, CellarSpot, Way } from '@quest/domain/battle'
import type { Remark } from './words-road'

type ByWay = Readonly<Record<Way, string>>
export const CELLAR_DOES: Readonly<Record<CellarSpot, string>> = { ladder: 'Up to town', tap: 'Turn it', chest: 'Open it', steps: 'Down', plug: 'The plug?', kettle: 'Sit down', door: 'The bridge' }
export const SPOTTED: Readonly<Record<CellarFight, string>> = { shift: '“Oi! *Tasting’s* on Thursdays!”', nap: '', eel: '“Customers, Gerald!”' }
export const TAPPED = 'It said PLEASE DO NOT. The gutter filled up, and round the corner somebody said “…is it *raining?*”'
export const CELLAR_CHEST = 'Thirty gold, and a bottle of stout with a note on it: “For emergencies. *This is one.*”'
export const PLUG = {
  title: 'A plug, on a chain', text: 'You’re up to your ankles in beer. So’s everybody. There’s something further in that hums.',
  votes: {
    warrior: 'Pull it. My boots are *new*.', spellblade: 'Leave it. I’ve got lightning, and they’ve got wet feet.', mage: 'Leave it. Whatever it does to us, it does to *them*.',
    summoner: 'What if it’s holding something *up?*', healer: 'Pull it. Somebody’s going to catch their *death*.',
  } satisfies ByWay,
  pull: 'Pull the plug', leave: 'Leave it in',
  pulled: 'It went *glorp* for about a minute. The floor’s dry, and something further in sounded disappointed.',
  left: 'You left it in. Two of you are pretending that’s fine. *Squelch*.',
} as const
export const KETTLE = {
  title: 'The kettle’s warm', opens: 'It’s copper, it’s the size of a cottage, and it hums. Six feet over your heads, something heavy is walking up and down.',
  says: {
    warrior: 'That’s her. The Champion. Listen to that. That’s a *good* walk.', spellblade: 'Two of them up there. One of them’s heavy, and one of them’s got a *pen*.', mage: 'Read everything before you sign anything. In fact, don’t sign anything. In fact, let *me* read it.',
    summoner: 'We could just ask nicely. We could ask nicely and *then* hit her!', healer: 'Boots off, feet by the fire. Nobody’s fighting a Champion in wet *socks*.' } satisfies ByWay,
  mum: '“Is she eating?” said the Champion’s mum, looking up at the ceiling. “She *sounds* thin.”',
  closes: 'Everybody’s dry, everybody’s mended, and nobody wants to be the first to stand up.', go: 'Stand up',
} as const
/** What Patch up did. */
export const patched = (healer: string, mends: number, ate: readonly string[]): string => {
  const food: Readonly<Record<string, string>> = { pie: 'the pie', 'packed-lunch': 'the packed lunch', stout: 'the stout' }, had = ate.map((a) => food[a]!)
  if (!had.length) return mends > 2 ? `${healer} went round twice. Nobody was allowed to say they were *fine*.` : `${healer} said “hold *still*,” and everybody did, which is how you know it was bad.`
  return `${mends ? `${healer} did what she could, and then you had ${had.join(' and ')}` : `You had ${had.join(' and ')}`}. There was one bite left over. There was a *discussion*.`
}
export const FINE = 'Everybody’s fine. Somebody’s *enjoying* being asked.'
export const SPENT = 'There’s nothing left to patch anybody up with. A kettle would be nice. Or the inn.'
export const CELLAR_REMARKS: Readonly<Record<1 | 2, readonly Remark[]>> = {
  1: [
    { at: 5.4, who: 'friend', when: 'five', says: { warrior: 'It says PLEASE DO NOT. It doesn’t say *what*.', spellblade: 'A tap, a gutter, and three of them standing in it. I’m only *saying*.', mage: 'Beer conducts. I’ve got the burns. Turn the tap.', summoner: 'Ooh, a handle! Can I? Can I *please?*', healer: 'Nobody’s to drink that. Nobody’s to *lick* that.' } },
    { at: 22.6, who: 'leader', when: 'five', says: { warrior: 'Somebody’s *snoring* back there. Behind the barrels. I could snore back.', spellblade: 'Two asleep, on a chest. That’s practically an invitation.', mage: 'We don’t have to wake them. I’m noting that I *said* that.', summoner: 'Aw. They’re sharing a barrel.', healer: 'Let them sleep. Unless it’s a *good* chest.' } },
  ],
  2: [
    { at: 3.4, who: 'friend', when: 'five', says: { warrior: 'It’s in my boots. It’s in my *boots*.', spellblade: 'If they’re wet and we’re wet, whoever’s quicker is dry.', mage: 'Something’s humming. Fish don’t hum. *Most* fish.', summoner: 'It’s warm! Why’s it *warm?*', healer: 'Pick your feet up. Don’t splash. Don’t— *thank* you.' } },
    { at: 24.8, who: 'leader', when: 'five', says: { warrior: 'Is that a kettle or a *house?*', spellblade: 'Heat. Finally. If anyone wants me I’ll be *on* it.', mage: 'Copper. Hot. Nobody say anything to me for ten minutes.', summoner: 'It’s a big warm *kettle!* I love it here!', healer: 'Everyone by the fire. That wasn’t a suggestion.' } },
    { at: 31.2, who: 'leader', when: 'five', says: { warrior: 'Hear that? That’s a *good* walk. She’s going to be fun.', spellblade: 'Two of them. One’s heavy, and one’s got a *pen*.', mage: 'Read everything. Sign *nothing*.', summoner: 'We could ask nicely! We could ask nicely, and *then* hit her!', healer: 'Shoulders back. Hair. *Teeth*. Right. Up we go.' } },
  ],
}
export const DOWN_AGAIN = 'You all had a proper night at the inn. There are fresh socks.'
export const DOOR = { title: 'Under the bridge', text: 'The Champion stops walking. Somebody up there clicks the end of a pen. That’s as far as this road’s been built: the bridge comes next.', again: 'Walk it again' } as const
