// What's said in the town by the bridge (docs/road.md, "The town"): the game's own lines, until the pack's townsfolk take their
// place (`town/<action>/<how>/<n>`). Three lines a try, at most: a set-up, the try, and how it went. `{her}` is whoever stepped
// up, and everybody here's a grown woman who can say no, and sometimes does.
import { townOf, type Action, type Charm, type CrackId, type Forge, type GoodId, type Kingdom, type Manner, type PersonId, type Prize, type Way } from '@quest/rules/battle'
import type { ByWay } from './words-road'

export const DOES: Readonly<Record<Action, string>> = { challenge: 'Challenge', relieve: 'Relieve', read: 'Read', invite: 'Invite', tend: 'Tend' }
export const SCANDAL = ['Charming', 'Whispers', 'Gossip', 'Scandal'] as const
/** Said as it goes up. */
export const TALK: readonly string[] = ['', 'The street’s gone a bit quiet. Somebody’s curtain moved.', 'There’s a drawing of you on the notice board now. It’s not a good likeness. The *legs* are good.', 'That’s a *Scandal*. Nobody’s falling for anything till you’ve stood the whole tavern a round.']
type CrackWords = { name: string; does: string; heard: string }
const CRACKS_SAID: Readonly<Record<CrackId, CrackWords>> = {
  clause: { name: 'Clause four', does: 'One weakness the Champion can’t sign away', heard: 'The deputy clerk keeps the bridge’s contract in her bottom drawer.' },
  hammer: { name: 'The Toll Hammer', does: 'It’s at the smith’s, so it comes a round late', heard: 'The Champion’s hammer is at the smithy, having its handle seen to.' },
  mum: { name: 'The Champion’s mum', does: 'She’s coming too. The Champion doesn’t know yet', heard: 'The pie lady’s daughter has gone up in the world. About forty feet.' },
  // The other kingdoms' towns, by the part of the castle each eases: the gate, the yard and the throne.
  'sea-door': { name: 'The sea door', does: 'A way in under the gate, at low tide', heard: 'Somebody in town knows when the tide’s out under the castle wall.' },
  'shore-leave': { name: 'Shore leave', does: 'Half the yard’s down at the harbour', heard: 'The garrison’s owed a night ashore, and somebody could give it to them.' },
  manifest: { name: 'The manifest', does: 'Everything the throne room’s got, on one list', heard: 'There’s a list of what came into the castle, and somebody kept a copy.' },
  'water-rights': { name: 'The water rights', does: 'The gate’s cistern belongs to somebody else', heard: 'Somebody in town owns the castle’s water, and could turn it off.' },
  caravan: { name: 'The late caravan', does: 'The yard’s waiting for a delivery that won’t come', heard: 'The yard’s expecting a caravan, and somebody knows it’s not coming.' },
  veil: { name: 'The veil', does: 'The throne room’s curtains open the wrong way', heard: 'Somebody hung the throne room’s curtains, and remembers how.' },
  thaw: { name: 'The thaw', does: 'The gate’s ice gives way a round early', heard: 'Somebody in town knows where the gate’s ice is thin.' },
  mead: { name: 'The mead barrels', does: 'The yard had a long night', heard: 'The yard’s mead order is in town, and somebody could make it bigger.' },
  oath: { name: 'The old oath', does: 'The throne’s guard swore something once, and remembers', heard: 'Somebody in town heard what the throne’s guard swore.' },
  bramble: { name: 'The bramble gap', does: 'A way round the gate that the hedge forgot', heard: 'There’s a gap in the castle’s hedge, and somebody planted it.' },
  herd: { name: 'The herd', does: 'The yard’s full of somebody’s goats', heard: 'Somebody in town could send her whole herd up to the castle.' },
  pact: { name: 'The pact', does: 'The throne owes somebody a favour, in writing', heard: 'The throne signed an old pact, and somebody in town has the other half.' },
}
/** A crack's words: what it's called, what it does to the siege, and what the town says about it before you've got it. */
export const crackSaid = (crack: CrackId): CrackWords => CRACKS_SAID[crack] ?? { name: 'A crack', does: 'A way into the castle', heard: 'Somebody in town knows a way in.' }
export const prizeName = (p: Prize): string => {
  switch (p.kind) {
    case 'key': return 'the cellar key'
    case 'crack': return p.crack === 'mum' ? 'her company' : crackSaid(p.crack).name.replace(/^The /, 'the ')
    case 'gold': return `${p.gold} gold`
    case 'types': return 'who likes what'
    case 'weakness': return 'the Champion’s weak spot'
    case 'bargain': return 'half price'
    case 'tab': return 'a free round'
    case 'stash': return 'what she’s seen'
    case 'pie': return 'a pie'
    case 'portrait': return 'your picture, down'
    case 'guest': return 'her company'
  }
}
/** What you've got now, on a ticket. */
export const got = (p: Prize): string => {
  switch (p.kind) {
    case 'key': return 'The cellar key'
    case 'crack': return `A crack: ${crackSaid(p.crack).name}`
    case 'gold': return `+${p.gold} gold`
    case 'types': return 'You know everybody’s type'
    case 'weakness': return 'You know where the Champion’s weak'
    case 'bargain': return 'Half price at the smithy'
    case 'tab': return 'The next round’s free'
    case 'stash': return 'Something’s hidden by the well'
    case 'pie': return 'A pie, for the road'
    case 'portrait': return 'Your picture. Scandal −1'
    case 'guest': return 'A guest: the washerwoman'
  }
}

type Three = readonly [string, string, string]
export interface Lines { /** Doing it properly. A bout or a favour has its own. */ properly: Three; /** The set-up and the try, then how it goes. */ cheekily: readonly [string, string]; works: string; fails: string }
export interface Words { name: string; /** What she's like, and a clue to her type. */ hint: string; /** Before she'll talk to you. */ shy?: string; done: string; ways: Readonly<Partial<Record<Way, Lines>>> }
export const FOLK: Readonly<Record<PersonId, Words>> = {
  porter: {
    name: 'The porter',
    hint: '“Eleven barrels up. Eleven down. And nobody ever asks how my *back* is. It’s all ‘ooh, you’re strong, let’s wrestle.’” She was sitting on the cellar door.',
    done: '“Mind the third step,” said the porter. “It’s not there.”',
    ways: {
      warrior: {
        properly: ['', '', ''],
        cheekily: ['{her} picked up a chair, and asked the porter if this seat was taken.', 'It was a good chair. It *had* been a good chair.'],
        works: 'The porter sat down in what was left of it, laughing too hard to stand. “*Take* the key. Nobody’s made me laugh since March.”',
        fails: '“I *liked* that chair,” said the porter, and put {her} on top of a wardrobe. There’s a crowd now.',
      },
      healer: {
        properly: ['{her} asked about her back. Properly *asked*, and then waited for the answer.', 'It took ten gold of ointment, and there was a noise like a door opening.', 'The porter stood up straight for the first time since the harvest. She’s two inches taller. “Cellar key,” she said, and had a little cry.'],
        cheekily: ['“Doctor’s orders,” said {her}, who isn’t one. “*Bed.* Now.”', '“…Alone?” said the porter.'],
        works: '“To *sleep*,” said {her}, and tucked her in, and took the key off the nail.',
        fails: 'It got a laugh, and then it got *repeated*. By lunch there were three versions, and you’re in all of them.',
      },
    },
  },
  barkeep: {
    name: 'The barkeep',
    hint: 'She’d been polishing the same glass since you came in. “Everyone who walks in here is *delightful*,” she said. “It’s exhausting. I’d kill for somebody dull.”',
    done: '“Same again,” said the barkeep. It wasn’t a question. It might have been a compliment.',
    ways: {
      mage: {
        properly: ['{her} bought a drink, and didn’t say anything.', 'Neither did the barkeep. It went on for twenty minutes. It was the best night either of them had had in *ages*.', 'Then she told {her} everything about everybody: who likes what, and how much, and what it had cost them.'],
        cheekily: ['The barkeep keeps a diary behind the gin. {her} had found the gin.', '“*Tuesday*,” it began. “*Nothing. Good.*”'],
        works: 'Then it got to Wednesday. You now know what sort of woman *everybody* in this town goes for. There’s a chart.',
        fails: '“That’s volume nine,” said the barkeep, right behind her. “You’ll want to start with one.” She said it to the whole room.',
      },
      healer: {
        properly: ['{her} asked to see her hands. Thirty years of glasses.', 'It was ten gold of hand cream, and she did each finger *separately*. The bar went very quiet.', '“Your next round’s on the house,” said the barkeep, in the same voice as always, holding on to the bar.'],
        cheekily: ['“You’re on your feet all day,” said {her}. “*Off* them. I’ll mind the bar.”', '“You,” said the barkeep.'],
        works: 'Four minutes later she was asleep upstairs, and {her} had sold nine drinks and an ornament. The next round’s *free*.',
        fails: '{her} minded the bar. The bar’s now mostly on the floor.',
      },
    },
  },
  clerk: {
    name: 'The deputy clerk',
    hint: '“Form nine to cross the bridge. Form ten to complain about form nine.” Her tail drooped. “Nobody’s been *nice* to me since induction. And don’t be clever. Everyone here’s clever.”',
    done: '“I’ve put you down as ‘satisfied’,” said the clerk. “There wasn’t a box for the rest.”',
    ways: {
      spellblade: {
        properly: ['“I’d like to buy clause four,” said {her}.', '“You can’t *buy* a clause.” She looked it up. You can. It’s twenty-five gold, and there’s a form.', 'She crossed it out herself, with a ruler, and breathed out for the first time since Monday.'],
        cheekily: ['{her} asked to borrow a pen.', 'She gave it back. She gave back a *different* pen. For a while there were a lot of pens.'],
        works: 'And when everybody had their own pen again, clause four was down {her}’s boot.',
        fails: '“Is that my pen,” said the clerk, “in your *boot?*” It’s gone on the record. She has lovely handwriting.',
      },
      mage: {
        properly: ['{her} bought her a hot chocolate, and asked how work was.', 'It took forty minutes. There was a *diagram*.', '“…and what makes the Champion wobble is all in appendix C,” she finished, blowing her nose. “Nobody ever reads appendix C.”'],
        cheekily: ['{her} read the contract over her shoulder. *Closely* over her shoulder.', '“You’re breathing on my clauses,” said the clerk.'],
        works: '“You can stay,” she added, and turned the page for her. Appendix C: *Things the Champion Doesn’t Like*.',
        fails: 'The paper noticed. It’s that sort of paper. It screamed “*SNOOP!*” until somebody sat on it.',
      },
    },
  },
  smith: {
    name: 'The smith',
    hint: 'She’d bent a poker, on purpose, so you’d see her bend it back. “Go *on*,” she said. “Say something. I can’t bear the ones who just stand there.”',
    done: '“It’s the *handle*,” said the smith, loudly, to nobody, and winked with her whole face.',
    ways: {
      warrior: {
        properly: ['{her} put her elbow on the table.', 'The smith put hers down beside it. The table had a think about its future.', '{her} won, and you’re paying for the table. But a bet’s a bet: the Toll Hammer isn’t ready till the smith *says* so.'],
        cheekily: ['No table. {her} just rolled her sleeves up and said “*You.*”', 'The smith had been waiting for somebody to say that for eleven years.'],
        works: 'It was close, and then it was *very* close, and then {her} won. That hammer’s handle is going to be loose for as long as you like.',
        fails: 'The smith picked her up, walked once round the forge so that everyone could see, and put her down. “*Lovely*,” she said. “Next.”',
      },
      healer: {
        properly: ['{her} looked at her shoulder, and then at the smith, and said “How *long?*”', '“It only hurts when I hit things.” “You’re a *smith*.” “…Yeah.”', 'It was ten gold of bandage, and she can lift her arm again. She’s waving at everyone. Half price, for ever.'],
        cheekily: ['“Shirt,” said {her}. “For the *shoulder*.”', 'Every hammer in the street stopped.'],
        works: 'It really was for the shoulder. The smith was completely cured, and slightly disappointed. Half price, for ever.',
        fails: '“Buy me a drink first,” said the smith, at the top of her voice, and the whole street went “*Oooooh.*”',
      },
    },
  },
  washerwoman: {
    name: 'The washerwoman',
    hint: 'She was holding the Champion’s drawers up to the light. “You can tell everything about a woman from these,” she said. “The honest ones are so *dull*. Give me a rogue.”',
    done: '“Hearts,” said the washerwoman, shaking her head at the line. “Who’d have thought it. *Hearts*.”',
    ways: {
      spellblade: {
        properly: ['“What’s in the pockets,” said {her}, “and what’s it worth to you?”', 'They went at it for some time. Two women came out to *watch*.', 'Ten gold, for the whole basket marked “finders”. There was forty in it. They shook hands for a bit too long.'],
        cheekily: ['She was pegging out a sheet. {her} went behind the sheet.', 'A shadow did something clever. The washerwoman watched the *shadow*.'],
        works: '“Thirty years I’ve been doing this,” she said, “and that was *beautiful*. Keep it.”',
        fails: 'Then the wind changed, and there {her} was, up to the elbow in the Champion’s second-best trousers.',
      },
      summoner: {
        properly: ['{her} asked what she’d charge for an afternoon off.', '“Twelve gold,” said the washerwoman, “and somebody tells me I look nice.”', '“You look *nice*,” said {her}. She went pink, and fetched her biggest, wettest towel.'],
        cheekily: ['{her} bowed, and offered her an arm, and the open road, and danger.', '“Will there be *mud?*” said the washerwoman.'],
        works: '“So much mud,” said {her}. She was packed before the end of the sentence.',
        fails: '“I’ve a wash on,” she said, and pegged {her} to the line by the collar, where people could see.',
      },
    },
  },
  mum: {
    name: 'The pie lady',
    hint: '“You’re all *elbows*,” said the orc behind the pies. “Sit. Eat. My daughter’s the Champion, up on that bridge. She never writes. Be nice to me and I might cry. Be *smooth* and I’ll know.”',
    done: '“I’ve brought her a *vest*,” said the Champion’s mum, patting her handbag. “It’s windy up there.”',
    ways: {
      summoner: {
        properly: ['{her} asked if there was anything she could *do*.', 'There was a pie. There’s always a pie. “For her on the bridge. She’s on nights. She looks *thin*.”', 'You have one hot pie, and about four minutes. Take it to the guard.'],
        cheekily: ['“Come up and see her, then,” said {her}. “We’re going that way. I’ll carry your *bag*.”', 'It was a very heavy bag. It had a rolling pin in it.'],
        works: '“What *lovely* manners,” said the Champion’s mum, already locking up. “Are you courting?”',
        fails: '“I know when I’m being charmed,” she said. “I married a *troubadour*.” And she told the whole queue about the troubadour.',
      },
      spellblade: {
        properly: ['“One pie,” said {her}, and put the money down like an honest woman.', '“And one for your friend. And one for your *other* friend.”', 'You have a great many pies. You paid for one. She won’t hear another word about it.'],
        cheekily: ['Four seconds is a long time for a pie to be alone.', '{her} whistled. Nobody innocent *whistles*.'],
        works: 'You have a pie. The pie lady’s pretending not to have seen, and has put out a *fork*.',
        fails: 'She didn’t shout. She was *disappointed*. Then the whole market was disappointed. Somebody’s gran came out to be disappointed.',
      },
    },
  },
  artist: {
    name: 'The artist',
    hint: '“It’s *you!*” said the artist. “Is it a good likeness? Look me in the eye and *mean* it. The last one just said ‘Hm.’ I was in bed for a week.”',
    shy: '“I only draw *interesting* people,” said the artist, looking past you for one.',
    done: '“Hold that,” said the artist. “No. The *other* face.”',
    ways: {
      mage: {
        properly: ['{her} bought her a drink, and asked to see the sketchbook.', 'It was all bottoms. Some of them were very *good*.', 'And one little map. “Oh, that’s where the last lot hid the takings. By the well. I only liked the *light*.”'],
        cheekily: ['{her} read the sketchbook, while the artist drew {her} reading the sketchbook.', 'There were eleven drawings of the guard. Nine of them were of her *forearms*.'],
        works: 'And a map, with a well on it, and an X, and “ask nobody”. You didn’t ask anybody.',
        fails: '“Hm,” said {her}. *Hm!* The artist’s gone up a ladder. She’s adding a moustache.',
      },
      spellblade: {
        properly: ['“How much,” said {her}, “for it to be *down?*”', '“Down?” said the artist. “I’d have to cry about that. Crying’s ten.”', 'It came down. You can keep it. It’d make a very good sail.'],
        cheekily: ['It was twelve feet high, it was nailed on, and it was broad daylight.', '{her} turned her collar up.'],
        works: 'Nobody saw a thing. Nobody can explain the *shape* of her coat.',
        fails: 'It tore. Only the bottom half’s left now. It’s worse. It’s so much *worse*.',
      },
    },
  },
  guard: {
    name: 'The guard',
    hint: '“Bridge is shut. Boss’s orders. Come up through the cellar, like a burglar.” She yawned. “Anybody want a bet? No *heroes*, please. It’s heroes all day. I like a quiet one.”',
    done: 'The guard was looking at the pie stall. The guard is *always* looking at the pie stall.',
    ways: {
      warrior: {
        properly: ['“Ten gold says I can stand on one leg for longer than you,” said {her}.', 'An hour went by. A bird landed on the *guard*.', 'She paid up with the bird still on her head, and asked if you do this every week.'],
        cheekily: ['{her} challenged her to a duel, and then *tickled* her.', 'That isn’t in the rules. The guard went and looked at the rules.'],
        works: 'It really isn’t in the rules. She paid up anyway. She’s still giggling.',
        fails: 'The guard isn’t ticklish. {her} *is*. You could hear it from the castle.',
      },
    },
  },
}
/** The pie, handed over. */
/** Every other kingdom's town has the same eight, with plain lines of the game's own until the pack's townsfolk speak for them. */
const PLAIN_HINT: Readonly<Record<PersonId, string>> = {
  porter: 'She’s sitting on the cellar hatch, and she isn’t getting up for just anybody.',
  barkeep: 'She knows everybody’s business, and what they’re drinking.',
  clerk: 'She has a pen behind each ear and a list of everybody who owes the castle.',
  smith: 'She’s mending something too big for the anvil, and she’s annoyed about it.',
  washerwoman: 'She’s heard everything that ever came out of anybody’s pockets.',
  mum: 'She’s baking for somebody up at the castle. She doesn’t say who.',
  artist: 'She’s drawing the street, and she’s put you in it.',
  guard: 'She’s off duty, and bored, and she’ll bet on anything.',
}
const PLAIN_TRY: Readonly<Record<Action, Lines>> = {
  challenge: { properly: ['{her} offered a fair bout, by the rules.', 'It was a good one. Everybody came out to watch.', 'She shook {her}’s hand afterwards, and paid up.'], cheekily: ['{her} picked up a chair.', 'It went about how you’d think.'], works: 'She laughed until she had to sit down. “All right. You win.”', fails: 'She put the chair back, and {her} with it. The street saw.' },
  relieve: { properly: ['{her} named a price, and then a better one.', 'They haggled, the way people do who enjoy it.', 'A handshake, and it changed hands.'], cheekily: ['{her} wandered over, chatting.', 'And wandered back, with it.'], works: 'Nobody noticed. Nobody ever does.', fails: '“I *saw* that.” So did everybody else.' },
  read: { properly: ['{her} bought her a drink and listened.', 'For a long time. About everything.', 'And then, the useful bit.'], cheekily: ['{her} found her diary.', 'And read it, with a straight face.'], works: 'There it was, in her own hand.', fails: 'She came back early. It was *her* diary.' },
  invite: { properly: ['{her} did her a favour first.', 'A proper one, that took a while.', '“Well,” she said. “All right. I’ll come.”'], cheekily: ['{her} swept her off her feet.', 'Literally, for a moment.'], works: 'She was still laughing when she said yes.', fails: 'She put {her} down, and herself, carefully. “No.”' },
  tend: { properly: ['{her} asked what hurt.', 'It took a while, and some ointment.', 'She stood up straight and said thank you.'], cheekily: ['“Doctor’s orders,” said {her}.', '“Bed. Now.”'], works: 'She went, too surprised to argue.', fails: '“You’re not a doctor.” Everybody heard.' },
}
/** Plain names, until the story names a town's people (docs/road.md): what each of them does. */
const PLAIN_NAME: Readonly<Record<PersonId, string>> = {
  porter: 'The porter', barkeep: 'The barkeep', clerk: 'The clerk', smith: 'The smith', washerwoman: 'The washerwoman', mum: 'The pie seller', artist: 'The artist', guard: 'The guard',
}
/** A clue to her type, in a line: a town turned by kingdom and wave has its people's types turned, so the clue is the turned one's. */
export const CLUE: Readonly<Record<Manner, string>> = {
  bold: 'She can’t bear the ones who just stand there.',
  sweet: 'Be kind to her, and she might cry.',
  sly: 'The honest ones bore her. She’d rather be fooled well.',
  proud: 'She wants somebody who carries herself as if she owns the street.',
  earnest: 'She’d like somebody who means what she says, for once.',
  deadpan: 'Everybody’s so *delightful*. She’d kill for somebody dull.',
}
const PLAIN_FOLK: Readonly<Record<PersonId, Words>> = Object.fromEntries((Object.keys(FOLK) as PersonId[]).map((who) => [who, {
  name: PLAIN_NAME[who], hint: PLAIN_HINT[who], done: 'She’s told you all she’s going to.', ...(FOLK[who].shy && { shy: 'She won’t talk to people the town isn’t talking about.' }),
  ways: Object.fromEntries(Object.keys(FOLK[who].ways).map((way) => [way, PLAIN_TRY[({ warrior: 'challenge', spellblade: 'relieve', mage: 'read', summoner: 'invite', healer: 'tend' } as const)[way as Way]]])),
}])) as Record<PersonId, Words>
/** A town's people's words: the first town's own, and plain ones with plain names anywhere else. The first town as its first wave finds
 * it has its own clues; any town turned by kingdom or wave gives each her plain line and the clue to her type as the town has it now. */
export function folkOf(kingdom: string | undefined, wave = 0): Readonly<Record<PersonId, Words>> {
  const first = !kingdom || kingdom === 'aldenmark'
  if (first && !wave) return FOLK
  const people = townOf((kingdom ?? 'aldenmark') as Kingdom, wave), base = first ? FOLK : PLAIN_FOLK
  return Object.fromEntries((Object.keys(base) as PersonId[]).map((who) => [who, { ...base[who], hint: `${PLAIN_HINT[who]} ${CLUE[people[who].likes]}` }])) as Record<PersonId, Words>
}
/** The favour done: the guard's pie handed over, and who's coming up to the castle because of it. */
export const handedOf = (kingdom: string | undefined): Three => (!kingdom || kingdom === 'aldenmark' ? HANDED : ['The guard took the parcel, and opened it, and went quiet.', 'Behind you, somebody shut up her stall and fetched her coat.', '“Right,” she said. “Let’s go up to the castle.”'])

export const HANDED: Three = ['The guard looked at the pie, and her lip wobbled. “Did she say I looked *thin?*”', 'Behind you, somebody pulled down the shutter on a pie stall, and picked up her handbag.', '“Right,” said the Champion’s mum. “Let’s go and see my *daughter*.”']
/** What she makes of whatever became of her windowsill pie. */
export const WINDOWSILL = {
  there: '', left: '“You’re the ones who left my windowsill pie alone. I put that out to see what sort of people you are.”',
  taken: 'Then she saw your pie dish. It was *her* pie dish.', eaten: '“Somebody’s had my windowsill pie,” she said, to nobody, and then to each of you in turn.',
} as const
export const DUG = 'Thirty-five gold, and a note: “Dear me, do *not* spend this on pies. Love, me.”'
export const CELLAR_SHUT = 'It’s locked, and there’s a porter on it.'

export const INN = {
  title: 'Upstairs at the Sorry Bridge', text: 'There’s a table with the bridge drawn on it, in gravy.', shop: 'Her shop', inn: 'Upstairs',
  round: 'Stand everyone a round', wash: 'Do the washing-up',
  rounded: 'By the second verse you were everybody’s favourite again. Nobody remembers a thing. One of them remembers *some* of it.',
  washed: 'Five women, one sink. You broke eight plates and a record. The town’s decided you’re only *Gossip*.',
  sashes: 'All five sashes behind the bar, left to settle tabs. Whoever wears one can do as its Way does.',
} as const
export const SHOP: Readonly<Record<GoodId, { name: string; does: string }>> = {
  'packed-lunch': { name: 'Packed Lunch', does: 'Feeds all five, once, between fights' },
}
export const SHOP_TITLE = {
  title: 'The smith’s other shelf', text: '“I make *everything*,” said the smith. “Don’t ask about the garter.”',
  food: 'For the road', charms: 'Charms', armoury: 'The armoury',
  charmsNote: 'The five keep them from road to road. Each of you wears two: see to it at a fire or the inn.',
  armouryNote: 'Everybody’s. Raise the axes, and every axe-woman hits harder.',
  raise: (price: number) => `Raise · ${price} gold`, buy: (price: number) => `Buy · ${price} gold`, best: 'As good as it gets', owned: (n: number) => (n ? `You have ${n}` : ''),
} as const
/** The smith's charms: small, odd, and they change how she plays. */
export const CHARM_WORDS: Readonly<Record<Charm, { name: string; does: string }>> = {
  'wet-towel': { name: 'Wet Towel', does: 'The first foe starts Soaked' },
  garter: { name: 'Garter of Office', does: 'She starts with one more Focus' },
  'lucky-spoon': { name: 'Somebody’s Lucky Spoon', does: 'Her first hit is a critical one' },
  'odd-socks': { name: 'Odd Socks', does: 'She’s first in the first round' },
  'love-letter': { name: 'A Love Letter', does: 'The first foe to aim at her reads it, and is Flustered' },
  'spare-plaster': { name: 'A Spare Plaster', does: 'The first time she’d kneel, she doesn’t' },
}
/** The armoury's kinds, as the smith calls them. */
export const FORGE_WORDS: Readonly<Record<Forge, string>> = {
  sword: 'Swords', axe: 'Axes', lance: 'Lances', bow: 'Bows', fist: 'Gauntlets', fire: 'Fire wands', ice: 'Ice wands', lightning: 'Storm rods', light: 'Lanterns', dark: 'Shadow glass', armour: 'Armour',
}

/** Said as you come into town. */
export const ARRIVING_TOWN: ByWay = { warrior: 'That’s a big bridge. That’s a *small* town. I bet they talk about the bridge a lot.', spellblade: 'Eight people, two exits, one cellar. What? I’m *only* looking.', mage: 'They’re all looking at us. I’d like to go back to the fire.', summoner: 'It’s so *pretty!* Hello, everybody! …They’re shy.', healer: 'Somebody look at that porter’s back. No? Nobody? *Fine.*' }
