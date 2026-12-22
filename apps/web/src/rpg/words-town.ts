// What's said in the town by the bridge: the slice's own lines, until stand-in story and then the real one take their place by the
// same keys. Three lines a try, at most: a set-up, the try, and how it went. `{her}` is whoever stepped up, and everybody here's
// a grown woman who can say no, and sometimes does.
import type { Action, CrackId, GoodId, PersonId, Prize, Way } from '@quest/domain/battle'
import type { Remark } from './words-road'

export const DOES: Readonly<Record<Action, string>> = { challenge: 'Challenge', relieve: 'Relieve', read: 'Read', invite: 'Invite', tend: 'Tend' }
export const SCANDAL = ['Charming', 'Whispers', 'Gossip', 'Scandal'] as const
/** Said as it goes up. */
export const TALK: readonly string[] = ['', 'The street’s gone a bit quiet. Somebody’s curtain moved.', 'There’s a drawing of you on the notice board now. It’s not a good likeness. The *legs* are good.', 'That’s a *Scandal*. Nobody’s falling for anything till you’ve stood the whole tavern a round.']
export const CRACK: Readonly<Record<CrackId, { name: string; does: string; heard: string }>> = {
  clause: { name: 'Clause four', does: 'One weakness the Champion can’t sign away', heard: 'The deputy clerk keeps the bridge’s contract in her bottom drawer.' },
  hammer: { name: 'The Toll Hammer', does: 'It’s at the smith’s, so it comes a round late', heard: 'The Champion’s hammer is at the smithy, having its handle seen to.' },
  mum: { name: 'The Champion’s mum', does: 'She’s coming too. The Champion doesn’t know yet', heard: 'The pie lady’s daughter has gone up in the world. About forty feet.' },
}
export const prizeName = (p: Prize): string => {
  switch (p.kind) {
    case 'key': return 'the cellar key'
    case 'crack': return { clause: 'clause four', hammer: 'the Toll Hammer', mum: 'her company' }[p.crack]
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
    case 'crack': return `A crack: ${CRACK[p.crack].name}`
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
  sashes: 'Two sashes behind the bar, left to settle a tab. Whoever wears one can do as its Way does.',
} as const
export const SHOP: Readonly<Record<GoodId, { name: string; does: string }>> = {
  'wet-towel': { name: 'Wet Towel', does: 'The first foe you meet starts Soaked' },
  'packed-lunch': { name: 'Packed Lunch', does: 'Feeds all five, once, between fights' },
  garter: { name: 'Garter of Office', does: 'One more Focus at the start. People notice' },
}
export const SHOP_TITLE = { title: 'The smith’s other shelf', text: '“I make *everything*,” said the smith. “Don’t ask about the garter.”' } as const

export const TOWN_REMARKS: readonly Remark[] = [
  { at: 2.4, who: 'friend', when: 'five', says: { warrior: 'That’s a big bridge. That’s a *small* town. I bet they talk about the bridge a lot.', spellblade: 'Eight people, two exits, one cellar. What? I’m *only* looking.', mage: 'They’re all looking at us. I’d like to go back to the fire.', summoner: 'It’s so *pretty!* Hello, everybody! …They’re shy.', healer: 'Somebody look at that porter’s back. No? Nobody? *Fine.*' } },
  { at: 22.2, who: 'leader', when: 'five', says: { warrior: 'Is that the *Toll Hammer?* Can I hold it? Just for a minute.', spellblade: 'That hammer’s got a handle as thick as my leg. I’d steal it on *principle*.', mage: 'A hammer that size is a cry for help.', summoner: 'Somebody painted *stripes* on it. That’s nice.', healer: 'Who hits people with *that?* Who hits people with that and then paints it?' } },
  { at: 40.6, who: 'friend', when: 'five', says: { warrior: 'We could just walk across. I could just *walk* across.', spellblade: 'She’s watching the bridge. Nobody’s watching the *cellar*.', mage: 'The contract’s nailed to the gate. There are forty clauses. There’s a *moat* of clauses.', summoner: 'She looks lonely up there. The big one. Don’t you think?', healer: 'If anybody gets thrown off that, I’m *not* going in after them.' } },
]
export const DOWN = { title: 'Down the cellar steps', text: 'It smells of beer and bad ideas, and it goes a long way under the bridge. That’s as far as this road’s been built: the cellar comes next.', again: 'Walk it again' } as const
