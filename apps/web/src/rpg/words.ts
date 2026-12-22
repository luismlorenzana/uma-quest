// What the narrator says (QR14): one line at a time, in the voice of a storyteller in a loud tavern. These are the slice's own;
// stand-in story and then the real one take their place by the same keys. `{her}` is whoever it's about, and `*word*` is said
// louder.
export type Cue =
  | 'opening' | 'again' | 'behind' | 'caught' | 'pie' | 'crown' | 'bounced' | 'chip' | 'broke' | 'soaked' | 'many' | 'now' | 'hurtHer' | 'back' | 'beaten'
  | 'lift' | 'hold' | 'trough' | 'shove' | 'swing' | 'heave' | 'barrel' | 'eating' | 'guard' | 'heal' | 'might' | 'dares' | 'kneel' | 'won' | 'lost'
  | 'wet' | 'flooded' | 'jumped' | 'fish' | 'eel' | 'zapped' | 'guest' | 'towel'
/** One line, or several to take in turn. `chip` counts instead: its place in the list is how many points are left. */
export type Script = Readonly<Partial<Record<Cue, string | readonly string[]>>>

const STREET: Script = {
  opening: 'She was only a customer, until she took the pub’s door off. She liked the door. She kept it.',
  again: 'Again, then. This time you were there from the start.',
  crown: 'And *that’s* when you came round the corner, holding the Crown. It rang. She stood up straighter.',
  bounced: ['It bounced off the door. She had another idea, though. She always has another idea.', 'It bounced off the door again. The door was enjoying itself.', 'Still a door.'],
  chip: ['The door gave up.', 'One plank left. You could see the orc thinking about it.', 'A plank came off the door. *Two* to go.', 'A plank came off the door! *Three* to go.'],
  lift: 'She picked up the water trough, water and all. It lands in *two* rounds.',
  hold: 'She held it up there and waited to be admired. It lands *next*.',
  shove: ['“’Scuse me, love.” She was very strong, and very nice about it.', '“Mind your back!” There wasn’t time to.', '“Oops,” said the orc, on purpose.'],
  soaked: 'The door gave up. So did the trough. It was *cold*, and she was under it.',
  broke: 'The door gave up. The orc looked at the handle, still in her hand.',
  now: 'Now. *Everything* she’s got.',
  hurtHer: ['They felt that one in the next street.', 'She made a noise nobody will ever let her forget.'],
  back: 'She came back with the pub’s tabletop. It had a chair on it.',
  trough: 'The trough came down. It was, by any measure, a lot of water.',
  won: 'The orc got up, soaked, and shook everybody’s hand. “Same time next week?”',
  lost: 'The orc put her down gently on a sack of flour. She apologised to the flour.',
}
/** Fight two: whoever goes next is on the ribbon, and two of you can stop her. */
const HANDS: Script = {
  opening: 'Two of the Horde, one road, and one argument about whose turn it was to do the shouting. It was *both* their turns.',
  behind: 'They never looked round. {her} coughed politely, and *then* it started.',
  caught: 'They’d been standing behind her for some time. One of them had been doing her walk.',
  again: 'Again. They’d kept your places.',
  bounced: ['It bounced off the lid. It had been a good lid, once, for soup.', 'Clang. Not that one, then.', 'The lid rang. Everybody waited politely for it to stop.'],
  chip: ['', 'One more like that. And there’s a friend right *behind* you.', 'A dent! She looked at the dent. She’d borrowed that lid.'],
  broke: ['The lid went that way and she went the other.', 'Down she sat. That’s one swing nobody has to duck.'],
  now: 'She’s wide open. *Now.*',
  hurtHer: ['That’ll be a story by Thursday.', 'She said a word the hedge had never heard.', 'The birds left.'],
  back: ['She found another lid. How many did they *bring?*', 'Up again, and embarrassed about it.'],
  swing: ['She swung. It was more of a hug, at speed.', '“Toll!” said the fist.', 'She apologised first. That’s how you know it’s coming.'],
  beaten: ['She lay down in the road and called it a draw.', '“I’ll just be here,” she said, from the ground.'],
  kneel: '{her} sat down for a moment. She had earned it.',
  won: 'They paid *you* the toll. Nobody’s sure how that happened. One of them asked if you were seeing anybody.',
  lost: 'They carried you both back up the road, and argued about it the whole way.',
}
/** Fight three: everybody at once, and somebody's name on a barrel. */
const GATE: Script = {
  opening: 'The toll was one coin, one kiss or one fall. “And that,” said the sergeant, “is *per person*.”',
  behind: 'Nobody ever comes at a toll gate from the *back*. It isn’t that it’s hard. It’s just rude.',
  caught: 'They saw you coming, waited till you’d stopped to look at the flag, and jumped out from behind it.',
  pie: '“Is that *pie?*” One of them sat straight down. That’s how it was five against *three*, for a bit.',
  again: 'Again. The sergeant had her barrel ready this time, and so did you.',
  bounced: ['Clang. Try something else on that one.', 'It bounced. She winked.', 'Good hit, wrong lid.'],
  chip: ['', 'Nearly. Who’s got one more?', 'A dent. The sergeant said that was coming out of somebody’s wages.'],
  broke: ['Down she went, and the lid kept going.', 'She sat down. It was *that* kind of evening.'],
  many: 'All of them. At *once*. There’s somebody in the next valley who still talks about the noise.',
  now: 'She’s down. Who’s been *saving* something?',
  hurtHer: ['You could have heard it from the castle.', 'That was the good one. She’ll be telling people.', 'The torches went sideways.'],
  back: ['Up again! With somebody else’s lid.', 'She wasn’t finished. She said so. Twice.'],
  swing: ['She meant it kindly. It landed the other way.', '“That’s the *kiss* option,” she said. It was not.', 'A fist like a front door.'],
  heave: 'The sergeant picked up a barrel, looked along the line, and stopped at {her}. “*You*, gorgeous. Next round.”',
  barrel: 'The barrel arrived. It had been a good year, for the barrel.',
  eating: ['“Mmf,” she said. It was a very good pie.', 'She was on the crust now. Give her a minute.'],
  guard: '{her} dug her heels in. It looked good. She knew.',
  heal: ['“Hold still.” Nobody held still. It worked anyway.', 'A drop of something, and nobody asked what.'],
  might: 'She did the thing with the drum. Everybody stood up *taller*.',
  dares: '“Come *here*, then!” And every single one of them turned round.',
  beaten: ['She sat down by the fire and took her boots off. Done for the day.', '“Lovely,” she said, and stopped.', 'That one waved the white flag. It was a tablecloth.'],
  kneel: ['{her} sat down for a moment. She had earned it.', '{her} went down on one knee, still arguing.'],
  won: 'The sergeant lifted the gate herself, and held it, and looked at *you* the whole time you walked under it.',
  lost: 'She carried all five of you back to the fire. She went back for the fifth. She tucked you in.',
}
/** The porter, one against one, with the whole inn watching. */
const BOUT: Script = {
  opening: 'A fair bout, outside the inn, with everybody watching. The porter rolled her sleeves up. That took a *while*.',
  again: 'Again. The porter had brought a stool out for you, for between rounds.',
  bounced: ['It bounced. She said “ooh”, to be nice.', 'Not that one.'],
  chip: ['', 'She’s wobbling. One more like that.', 'She rocked back. She looked *pleased*.', 'She felt that. She said so. “I *felt* that!”'],
  broke: ['Down she went, like a very friendly tree.', 'She sat down so hard the inn’s sign fell off again.'],
  now: 'She’s down. *Everything* you’ve saved.',
  hurtHer: ['“That’s the *spot!*” said the porter. “Left a bit!”', 'Something in her back went *click*. She looked amazed.'],
  back: 'Up again, and stretching. “I’ve not moved like this in *years*.”',
  swing: ['She swung like somebody loading a cart. {her} was the cart.', 'She pulled it, a bit. It was still a *lot*.'],
  heave: 'She picked up barrel number twelve, and looked at {her}. “*Catch*,” she said. “Next round.”',
  barrel: ['It was a full one.', 'It’s all in the knees, she says. The barrel wasn’t in the knees.'],
  guard: '{her} dug her heels in. Somebody at the back had money on it.',
  heal: 'She took a breath, and something for it.',
  might: 'She did the thing with the drum. The crowd joined in.',
  dares: '“Come *here*, then!” There was only one of her. She came.',
  won: 'The porter lay on her back in the street and laughed until the barrels rolled away.',
  lost: 'She caught {her} before she hit the ground. She’s good at catching. It’s most of the job.',
}
/** What the water does, said the same way on both floors. */
const WET: Script = {
  jumped: ['It hit one of them, and then it went *looking*.', 'Beer, it turns out, is an excellent conductor. So is everybody standing in it.', 'All of them. From *one*. The smell was incredible.'],
  guest: 'Somebody came down the ladder backwards, with a basket. “I heard *shouting*,” said the washerwoman. “I brought the big towel.”',
  towel: ['*Slap.* You could hear how wet it was.', '“That’s for my *sheets*,” said the washerwoman.', 'Right in the face. She folded it afterwards.'],
}
/** The day shift, on the first floor. */
const SHIFT: Script = {
  ...WET,
  opening: 'The day shift. They’d been told to keep an eye on the barrels, and they’d kept an eye on *one* of them until it was empty.',
  wet: 'They looked at the floor. They looked at the tap. They looked at *you*. “Was that you?” said the wet one.',
  behind: 'They were arguing about whose round it was. It was about to be *yours*.',
  caught: '“You can’t be down here,” said a voice behind you. “*We’re* not even supposed to be down here.”',
  again: 'Again. They’d mopped. They’d *tried* to mop.',
  bounced: ['It bounced off a barrel lid. There are a great many barrel lids down here.', 'Clang. That one said MILD on it.', 'Not that one.'],
  chip: ['', 'One more. She’s only holding the *rim* now.', 'A stave came off.', 'That got through!'],
  broke: ['She sat down in it. She stayed sat.', 'Down, and *under*, briefly.'],
  many: 'All three. There was a splash like a wedding cake falling downstairs.',
  now: 'She’s sat in the beer. *Now*, while she’s enjoying it.',
  hurtHer: ['The barrels hummed.', 'Upstairs, somebody’s drink moved.', 'That’s coming out of the deposit.'],
  back: ['She’s up. She’s had a drink, by accident, and she’s *braver*.', 'Up again, and dripping.'],
  swing: ['“Staff only!” said the fist.', 'She swung a mop. It was a heavy *mop*.', 'It wasn’t personal. She said so, during.'],
  guard: '{her} got behind the biggest barrel she could find.',
  heal: ['“Drink this.” “What is it?” “*Drink* it.”', 'Better. Stickier, but better.'],
  might: 'She found something to bang on. There’s a lot down here to bang on.',
  dares: '“Over *here!*” It echoed. They went for the echo first, and then for her.',
  beaten: ['She floated off, quite content.', '“That’s my *shift* done,” she said, and lay down in it.'],
  kneel: ['{her} sat down for a moment, and then noticed what in.', '{her} went down on one knee. *Splash*.'],
  won: 'They knocked off early. One of them held the door for you. One of them held it for quite a long *time*.',
  lost: 'They put you all to bed in a row, on hop sacks, and turned the lantern down, and tiptoed. They’re terrible at tiptoeing.',
}
/** Two of them asleep on the only chest in the place. */
const NAP: Script = {
  ...SHIFT,
  opening: 'They woke up. You could see them deciding whether to have *not*.',
  behind: 'The cooper was asleep on the chest. Her friend was asleep on the *cooper*. {her} coughed.',
  again: 'They’d gone back to sleep, waiting for you.',
  heave: 'The cooper got up, picked up the barrel she’d been using as a *pillow*, and pointed it at {her}.',
  barrel: 'It was still warm.',
  won: '“Five more minutes,” said the cooper, from the floor. She’s got as long as she likes.',
  lost: 'You woke up in a heap, with the two of them asleep on top. It took a while to be *sure* who’d won.',
}
/** The brewer, and Gerald. */
const EEL: Script = {
  ...SHIFT,
  opening: '“Mind the eel,” said the brewer. She’d had that sentence *ready*. “His name’s Gerald. He does the lights.”',
  flooded: '“Mind the eel,” said the brewer. Everybody looked down. Everybody was up to the *ankles*. “His name’s Gerald.”',
  behind: 'She was singing to the eel. It’s hard to say which of you was more *embarrassed*.',
  caught: '“You’re standing in my best bitter,” said the brewer, in {her}’s ear.',
  again: 'Again. Gerald’s had a rest, and some fish.',
  fish: ['She rolled her sleeve up, reached into the tub, and got hold of Gerald. Gerald lands *next round*. On everybody.', 'Out came Gerald. He’s been in a *mood*.'],
  eel: ['Gerald went in the beer. For a moment you could see *everybody’s* bones.', '*BZZZT*, said Gerald.'],
  zapped: ['Gerald isn’t on anybody’s side. Her own two found that out.', '“Not *us*, Gerald!”'],
  won: 'The brewer gave you the kettle, the door and a small barrel. “Gerald likes you,” she said. “He doesn’t like *anyone*.”',
  lost: 'She fished you out one at a time, and pegged you up by the kettle to dry. Gerald looked sorry. It’s hard to *tell*, with Gerald.',
}
export type ScriptId = 'street' | 'hands' | 'gate' | 'bout' | 'shift' | 'nap' | 'eel'
export const SCRIPTS: Readonly<Record<ScriptId, Script>> = { street: STREET, hands: HANDS, gate: GATE, bout: BOUT, shift: SHIFT, nap: NAP, eel: EEL }

/** What to try after a loss: one hint, for what went wrong. */
export const HINTS = {
  weakness: 'A shield only breaks to the right kind of hit. If one bounces, try her other one.',
  focus: 'The trough lands two rounds after it’s lifted. Save your Focus, and take the last planks off in one turn.',
  together: 'Both of you, on the *same* one. Her lid only has two dents in it, and whoever’s Broken doesn’t get to swing.',
  barrel: 'The barrel lands a round after she picks it up. Break her first, or *Guard*, and it only does half.',
  water: 'Beer on the floor makes everybody standing in it *Soaked*. Lightning finds one of them, and then all of them. There’s a tap by the ladder.',
  nap: 'Four dents to a lid, and both of them hit hard. Pick *one*, all five of you.',
  eel: 'Gerald takes a round to land. Break the brewer while she’s holding him, or *Guard*. And you don’t have to stand in it: there’s a plug.',
  skills: 'There are four of them, and some skills hit all four. When a barrel has a name on it, that’s who should Guard.',
} as const
/** How the paper reads when it's over. */
export const ENDINGS: Readonly<Record<ScriptId, { won: string; wonText: string; lost: string; lostText: string; on: string }>> = {
  street: { won: 'Won, and wet', wonText: 'Her street’s her own again, and you two should probably be introduced.', lost: 'She wins this one', lostText: 'The orc carries her home, puts the kettle on, and leaves a note: “Good arm! Again tomorrow?”', on: 'Take the road' },
  hands: { won: 'The road’s clear', wonText: 'They’ve pulled over to let you by. One of them is still holding your hand. It’s time to stop shaking.', lost: 'They win this one', lostText: 'You wake up under a hedge with a blanket on, and the lid beside you, full of soup.', on: 'Walk on' },
  gate: { won: 'The gate’s up', wonText: 'The toll box is yours: 25 gold, four buttons and a poem.', lost: 'They win this one', lostText: 'You wake up by the fire. There are five blankets, and one of them is hers.', on: 'Through the gate' },
  bout: { won: 'A fair bout', wonText: '“Nobody’s asked me to dance in *years*,” said the porter. It hadn’t been a dance. You didn’t say anything.', lost: 'She wins this one', lostText: 'She brought your friend back to you in a wheelbarrow. There was a blanket in it, and a biscuit.', on: 'Take the key' },
  shift: { won: 'Shift’s over', wonText: 'The steps down are behind them. They’re *very* behind them now.', lost: 'They win this one', lostText: 'You wake up tucked in, and well, and smelling of hops.', on: 'Squelch on' },
  nap: { won: 'Let them lie', wonText: 'The chest’s free. It’s got a face-shaped dent in it.', lost: 'They win this one', lostText: 'You had a very good sleep. *Everybody* had a very good sleep.', on: 'Tiptoe on' },
  eel: { won: 'Lights out', wonText: 'Gerald’s back in his tub. There’s a warm kettle round the corner, and nobody on it.', lost: 'Gerald wins this one', lostText: 'You’re dry, you’re warm, and your hair will go down by *Thursday*.', on: 'To the kettle' },
}
