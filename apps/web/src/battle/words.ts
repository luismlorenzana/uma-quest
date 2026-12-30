// What the storyteller says: one line at a time, in the voice of a woman telling this in a loud tavern. These are the game's own,
// for every moment it has. Where the pack has lines for a moment, they take their place (lines.ts). `{who}`, `{whom}` and `{her}` are
// whoever it's about, and `*word*` is said louder.
import type { Arm, Art, Foe, Fight, Kind, Line, Power, Trouble } from '@quest/rules/battle'

/** Every moment that can have a line: the ones the rules pick (`cueOf`), and the ones a lesson needs. */
export type Cue = Line | 'opening' | 'again' | 'resumed' | 'behind' | 'caught' | 'pie' | 'crown' | 'bright' | 'gives' | 'bounced' | 'chip' | 'many' | 'now' | 'hurtHer' | 'back' | 'beaten'
  | 'lift' | 'hold' | 'trough' | 'shove' | 'swing' | 'heave' | 'barrel' | 'hammer' | 'eating' | 'guard' | 'heal' | 'might' | 'dares' | 'claim' | 'propose' | 'wet' | 'flooded' | 'jumped' | 'fish' | 'eel' | 'zapped' | 'guest' | 'towel'
/** One line, or several to take in turn. `chip` counts instead: its place in the list is how many points are left. */
export type Script = Readonly<Partial<Record<Cue, string | readonly string[]>>>

// --- her own street, one a kingdom ---------------------------------------------------------------------------------------

/** What's the same on every street. */
const STREET: Script = {
  crown: 'And *that’s* when the Crown rang. The light went over {her} like a warm coat, and she stood up straighter.',
  again: 'Again, then. This time the Crown was lit from the start.',
  resumed: 'Where was I? Oh, yes. *There.*',
  now: 'Now. *Everything* she’s got.',
}
const ORC: Script = {
  ...STREET,
  opening: 'She was only a customer, until she took the pub’s door off. She liked the door. She kept it.',
  bounced: ['It bounced off the door. {her} had another idea, though. She always has another idea.', 'It bounced off the door again. The door was enjoying itself.', 'Still a door.'],
  chip: ['The door gave up.', 'One plank left. You could see the orc thinking about it.', 'A plank came off the door. *Two* to go.', 'A plank came off the door! *Three* to go.'],
  lift: 'She picked up the water trough, water and all. It lands in *two* rounds.',
  hold: 'She held it up there and waited to be admired. It lands *next*.',
  shove: ['“’Scuse me, love.” She was very strong, and very nice about it.', '“Mind your back!” There wasn’t time to.', '“Oops,” said the orc, on purpose.'],
  stopped: 'The door gave up. So did the trough. It was *cold*, and she was under it.',
  break: 'The door gave up. The orc looked at the handle, still in her hand.',
  hurtHer: ['They felt that one in the next street.', 'She made a noise nobody will ever let her forget.'],
  back: 'She came back with the pub’s tabletop. It had a chair on it.',
  trough: 'The trough came down. It was, by any measure, a lot of water.',
  won: 'The orc got up, soaked, and shook everybody’s hand. “Same time next week?”',
  lost: 'The orc put {her} down gently on a sack of flour. She apologised to the flour.',
}
const DRAGON: Script = {
  ...STREET,
  opening: 'She’d come to look at the plates. She’d never seen such plates. She was holding *all* of them.',
  bounced: ['It rang off the plates. They’re very good plates. {her} tried to think of something else.', '*Ting.* You could have eaten your dinner off that one.', 'Ting, again. The plates were having a lovely time.'],
  chip: ['The last of the plates went.', 'Five plates left, and she was counting them out loud.', 'Another five plates gone. *Two* piles to go.', 'Five plates, all at once! Somebody’s mother screamed. *Three* piles to go.'],
  lift: 'Then she breathed in. She kept on breathing in. It comes out in *two* rounds.',
  hold: 'Still breathing in. The washing leaned towards her. It comes out *next*.',
  shove: ['She meant to step round. The tail didn’t.', '“Sorry! Sorry. It has its own ideas,” she said, about the tail.', 'She patted {her} out of the way. It was a big pat.'],
  stopped: 'The plates went, and so did the breath, all at once, as a *hiccup*. There was a very small puff of smoke.',
  break: 'The plates went. She sat down in the middle of them and said a word in Old Dragon.',
  hurtHer: ['The windows hummed all the way down the street.', 'She went pink to the horns.'],
  back: 'She came back with the soup tureen. She’d been *saving* it.',
  trough: 'Out it came. Everybody’s washing was dry by lunchtime.',
  won: 'She paid for the plates. She asked if she could keep one. It’s on her wall.',
  lost: 'She carried {her} home under one arm, and blew the fire up nicely, and left.',
}
const WOLF: Script = {
  ...STREET,
  opening: 'She’d borrowed a cart wheel. The cart was still using it. It was a very *short* argument.',
  bounced: ['It bounced off the wheel, and the wheel went round. Everybody watched it. {her} thought again.', 'Round it went. She’d started to enjoy that.', 'Round and *round*.'],
  chip: ['That was the end of the wheel.', 'Only a quarter of a wheel now. She held it like a slice of pie.', 'Another piece! It’s more of a *half* now.', 'A spoke, a bit of rim, and off it went down the hill. *Three* pieces to go.'],
  lift: 'She trotted off to the far end of the street and turned round. She gets here in *two* rounds.',
  hold: 'She pawed the ground. She checked nobody’s nan was in the way. She gets here *next*.',
  shove: ['She bounced off {her}, and came back, and did it again, for fun.', '“Tag!” It was a heavy sort of tag.', 'She’d only wanted to say hello. She says it with her shoulder.'],
  stopped: 'She was halfway down the street when she ran out of wheel. She arrived *anyway*, on her back.',
  break: 'She sat down. Her ears went flat, one after the other.',
  hurtHer: ['Three dogs barked. One of them was her cousin.', 'She yelped, and then she laughed, and that was *worse*.'],
  back: 'She came back with a barrow. There was a goose in it, and it didn’t look *surprised*.',
  trough: 'She got there. So did the fruit stall, the fence and most of a Tuesday.',
  won: 'She rolled over, got up, shook herself, and asked who wanted to go again.',
  lost: 'She fetched {her} home by the collar, very gently, and sat on the step till morning.',
}
const ELF: Script = {
  ...STREET,
  opening: 'She came down the street under a market umbrella. It wasn’t raining. She said it *would* be.',
  bounced: ['It slid off the umbrella, the way rain does. {her} tried to think what isn’t like rain.', 'She twirled it. There was no need to *twirl* it.', 'Off it slid. She yawned, behind one hand.'],
  chip: ['That was the last of the umbrella.', 'One bit of umbrella, and she was *still* standing under it.', 'Another flap gone. She moved along a bit, to stay in the shade.', 'A great flap of it came off! *Three* to go.'],
  lift: 'And then she wasn’t there. A voice started counting, quite close. “*Two…*”',
  hold: '“*…One,*” said the voice. It sounded as if it was smiling.',
  shove: ['She walked through {her}, more or less, and said good evening.', 'A tap on the shoulder. It was the wrong shoulder. It’s *always* the wrong shoulder.', '“Excuse me,” somebody said, afterwards.'],
  stopped: 'It’s hard to vanish with half an umbrella on your head. Everybody was very kind about it.',
  break: 'She sat down, on purpose, she said, and it had *always* been on purpose.',
  hurtHer: ['“Ow,” said the shadows, and *then* they remembered not to.', 'She lost count.'],
  back: 'She came back with a bigger umbrella. It had fringes.',
  trough: '“*Boo*,” said somebody, very near {her}’s ear.',
  won: 'She bowed, and vanished. You could still see her boots.',
  lost: '{her} woke up at home, tucked in, with the curtains drawn. Nobody’d seen who. There was a *fringe* on the floor.',
}
const SIREN: Script = {
  ...STREET,
  opening: 'She’d come up from the harbour, and she’d brought her boat. She was wearing it, more or less.',
  bounced: ['It went *bonk*. It’s a very well-made boat. {her} thought about it.', 'Bonk! The boat was in tune. She was *pleased*.', 'Bonk, an octave up.'],
  chip: ['That was the end of the boat.', 'It’s one plank now. You couldn’t call it a *boat*.', 'Another plank gone! She’s started to let in air.', 'A plank sprang off it! *Three* to go.'],
  lift: 'She opened her mouth and found a note. She’s going to hold it for *two* rounds.',
  hold: 'She was still on it. The glasses had joined in. It lands *next*.',
  shove: ['She leaned on {her}, the way the tide does.', '“And *one*, and two,” she said, and three was a shove.', 'She turned round quickly. The boat turned round *after* her.'],
  stopped: 'The boat went, and she lost the note. She looked for it everywhere. It’s still up there somewhere.',
  break: 'She sat down with a splash. It hasn’t rained since *Sunday*, and nobody can explain the splash.',
  hurtHer: ['It was a high C. It hadn’t *meant* to be.', 'Every gull on the roof took off at once.'],
  back: 'She came back with half a pier.',
  trough: 'The note landed. There’s not a wine glass left in the street.',
  won: 'She sang you both a verse, very quietly. The dog cried. She’s promised to bring the boat back.',
  lost: 'She sang {her} to sleep and carried her home. It was three in the *afternoon*.',
}

// --- anywhere else -----------------------------------------------------------------------------------------------------------

/** For any fight, whoever's in it. */
const ANYWHERE: Script = {
  opening: ['There they were, and there *you* were, and somebody had to say something.', 'It was a nice quiet evening. This is the end of that bit.'],
  behind: 'They never looked round. {her} coughed politely, and *then* it started.',
  caught: 'They’d been standing behind her for some time. One of them had been doing her walk.',
  again: 'Again. They’d kept your places.',
  resumed: 'Where was I? Oh, yes. *There.*',
  found: ['*That* one she felt. She tried not to look as if she had.', 'It turns out she doesn’t care for that at *all*.', 'Ooh. Do that again.'],
  break: ['Her shield went. Most of the breastplate went *with* it.', 'Down she sat. That’s one swing nobody has to duck.', 'It went that way, and she went the other.'],
  many: 'All of them. At *once*. There’s somebody in the next valley who still talks about the noise.',
  stopped: ['She was just about to. She’ll tell you so herself. She was *just* about to.', 'In the nick of time. I don’t know who Nick was. He was *busy*, though.'],
  'big-turn': ['“And *that*,” the innkeeper says, every time, “is why we have a new bridge.”', 'You could have heard it from the castle. They *did* hear it from the castle.', 'She’d been saving that since breakfast.'],
  beaten: ['She lay down in the road and called it a draw.', '“Lovely,” she said, and stopped.', 'That one waved a white flag. It was a tablecloth.'],
  back: ['She wasn’t finished. She said so. Twice.', 'Up again, and embarrassed about it.'],
  kneel: ['{who} sat down for a moment. She had earned it.', '{who} went down on one knee, still arguing.'],
  stand: ['“Up you get.” And up {whom} *got*.', '{whom} was back on her feet, and she had a few things to say.'],
  miss: ['She’d meant to do that. She told everyone so.', 'It missed {who} by a hair. She’s kept the hair.'],
  'stepped-in': ['{who} got in the way of it. On purpose. She’s like that.', 'It was meant for {whom}. {who} didn’t think so.'],
  kept: ['“That’s not *yours*,” said {who}.', 'She got as far as {who}. Nobody gets further than {who}.'],
  knocked: ['She only wanted a look at it. That’s what she *said*.', 'She had both hands on the Crown before anybody noticed. She went away *glowing*.'],
  bright: 'The Crown’s bright enough to *steal* now. Give its light to one of them, or somebody had better guard.',
  gives: ['The light went to {who}. You could feel the rest of them *watching*.', 'All of it, to {who}. She didn’t say thank you. She *grinned*.'],
  crown: 'And *that’s* when the Crown rang.',
  flourish: ['And then {who} did the thing. You know. *Her* thing.', 'There’s only one woman who does that, and it’s {who}.'],
  strike: 'The Crown rang. Your hand was on her shoulder. I don’t do the *voices* for this one.',
  'party-crown': 'All five of them, *together*. People ask me what it looked like. It looked like weather.',
  heal: ['“Hold still.” Nobody held still. It worked anyway.', 'A drop of something, and nobody asked what.'],
  might: ['She did the thing with the drum. Everybody stood up *taller*.', 'Up went the sleeves.'],
  guard: ['{her} dug her heels in. It looked good. She knew.', '{her} got ready to be *leaned* on.'],
  dares: '“Come *here*, then!” And every single one of them turned round.',
  raised: 'She lifted something big. It lands *next round*, on everybody.',
  hammer: ['Down it came. The road’s been mended since. There’s a *plaque*.', 'It landed. So did everybody else.'],
  heave: 'She picked up a barrel, looked along the line, and stopped at {her}. “*You*, gorgeous. Next round.”',
  barrel: 'The barrel arrived. It had been a good year, for the barrel.',
  eating: ['“Mmf,” she said. It was a very good pie.', 'She was on the crust now. Give her a minute.'],
  // The powers, and what each of them does instead of asking nicely.
  dared: ['“You and *me*, then,” said {who}, and threw down a glove. {whom} picked it up. You don’t *not* pick it up.', 'It was a dare. {whom} has never once said no to a dare.'],
  offered: ['“Just *there*, and there, and initial there.” {who} had brought her own pen.', 'It was a very short contract. That’s the worst kind. {whom} read it anyway.'],
  collects: ['It had said “payable at sunset”, in letters the size of an *ant*.', 'The bill came. It hit {whom} quite hard.'],
  claim: '“That one,” said {who}, looking at {her}. “I’m having *that* one.” She’ll take her next round.',
  propose: 'She went down on one knee, in front of {her}, with a ring made of ice. There are *three* rounds to object.',
  taken: ['And she had her. One arm, no effort. {whom} was *furious*, and quite high up.', '{whom} was gone. You could hear her complaining.'],
  objected: ['“I *object!*” said {who}, and she’d never enjoyed saying anything so much.', 'Somebody has to say it. {who} said it with her whole arm.'],
  traded: '{who} looked at her hands. They were {whom}’s hands. Well, they knew what {whom}’s hands *know*.',
  song: ['{who} started a tune, and the whole road fell in with it. You can’t *not*.', 'It’s a lovely song. That’s the trouble with it.'],
  lunch: 'Somebody threw them the sandwiches. There’s nothing in the *world* as quiet as that.',
  spotted: ['“*There* you are,” said {who}.', '{whom} was behind the one thing nobody had looked behind.'],
  gone: ['It was only smoke. It *winked* first.', 'Not that one! That one was a coat of paint and a grudge.'],
  unmasked: ['“She’s holding it in the wrong *hand!*” said {who}. And the rest of them went out like candles.', 'That was the real one. You could tell. She looked *caught*.'],
  changes: ['She laughed, and rolled her sleeves up. “*Now* then,” said {who}.', 'That was half of her. You could see her decide to be the *other* half.'],
  won: ['They shook on it. They always shake on it.', 'It was over. Somebody asked if you were *seeing* anybody.'],
  lost: 'They carried you all to the inn, and the clerk’s billed you for the *carrying*.',
  jumped: ['It hit one of them, and then it went *looking*.', 'All of them. From *one*.'],
}

/** Fight two: whoever goes next is on the ribbon, and two of you can stop her. */
const HANDS: Script = {
  opening: 'Two of the Horde, one road, and one argument about whose turn it was to do the shouting. It was *both* their turns.',
  behind: 'They never looked round. {her} coughed politely, and *then* it started.',
  caught: 'They’d been standing behind her for some time. One of them had been doing her walk.',
  again: 'Again. They’d kept your places.',
  bounced: ['It bounced off the lid. It had been a good lid, once, for soup.', 'Clang. Not that one, then.', 'The lid rang. Everybody waited politely for it to stop.'],
  chip: ['', 'One more like that. And there’s a friend right *behind* you.', 'A dent! She looked at the dent. She’d borrowed that lid.'],
  break: ['The lid went that way and she went the other.', 'Down she sat. That’s one swing nobody has to duck.'],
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
  break: ['Down she went, and the lid kept going.', 'She sat down. It was *that* kind of evening.'],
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
  break: ['Down she went, like a very friendly tree.', 'She sat down so hard the inn’s sign fell off again.'],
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
  break: ['She sat down in it. She stayed sat.', 'Down, and *under*, briefly.'],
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

/** Which words go with a fight. Anything else is told the way it happens anywhere. */
const SCRIPTS: readonly (readonly [RegExp, Script])[] = [
  [/^first\.aldenmark/, ORC], [/^first\.sunreach/, DRAGON], [/^first\.sylvane/, WOLF], [/^first\.northmarch/, ELF], [/^first\.corvenna/, SIREN],
  [/^road\.two/, HANDS], [/^road\.five/, GATE], [/^town\.bout/, BOUT], [/^cellar\.shift/, SHIFT], [/^cellar\.nap/, NAP], [/^cellar\.eel/, EEL],
]
export const scriptOf = (encounter: string): Script => { const own = SCRIPTS.find(([is]) => is.test(encounter))?.[1] ?? {}; return encounter.startsWith('first.') ? own : { ...ANYWHERE, ...own } }

/** How the paper reads when it's over. */
export interface Ending { won: string; wonText: string; lost: string; lostText: string; on: string; hint?: string }
const HIT_HINT = 'A shield only breaks to the right kind of hit. If one bounces, try her other one.', saves = (it: string) => `${it} lands two rounds after it starts. Save your Focus, and take the last pieces off in one turn.`
const street = (o: { won: string; wonText: string; lostText: string; hint: string }): Ending => ({ lost: 'She wins this one', on: 'Go on', ...o })
const ENDINGS: readonly (readonly [RegExp, Ending])[] = [
  [/^first\.aldenmark/, street({ won: 'Won, and wet', wonText: 'Her street’s her own again, and you two should probably be introduced.', lostText: 'The orc carries her home, puts the kettle on, and leaves a note: “Good arm! Again tomorrow?”', hint: saves('The trough') })],
  [/^first\.sunreach/, street({ won: 'Won, and warm', wonText: 'Her street’s her own again. It’ll be sweeping up plates till Thursday.', lostText: 'The dragon carries her home, lights the fire, and leaves a plate on the step. It’s a *nice* plate.', hint: saves('The breath') })],
  [/^first\.sylvane/, street({ won: 'Won, by a nose', wonText: 'Her street’s her own again. The wheel’s still going, somewhere.', lostText: 'She wakes up at home with a blanket on, and somebody’s left a stick. It’s a very *good* stick.', hint: saves('The run-up') })],
  [/^first\.northmarch/, street({ won: 'Won, in the end', wonText: 'Her street’s her own again. Somebody, somewhere, is still counting.', lostText: 'She wakes up at home. The note’s signed “Nobody”. It’s got a *kiss* on it.', hint: saves('The surprise') })],
  [/^first\.corvenna/, street({ won: 'Won, and in tune', wonText: 'Her street’s her own again, and it’ll be humming that for a week.', lostText: 'She wakes up at home, humming. There’s a shell on the pillow.', hint: saves('The note') })],
  [/^road\.two/, { won: 'The road’s clear', wonText: 'They’ve pulled over to let you by. One of them is still holding your hand. It’s time to stop shaking.', lost: 'They win this one', lostText: 'You wake up under a hedge with a blanket on, and the lid beside you, full of soup.', on: 'Walk on', hint: 'Both of you, on the *same* one. Her lid only has two dents in it, and whoever’s Broken doesn’t get to swing.' }],
  [/^road\.five/, { won: 'The gate’s up', wonText: 'The toll box is yours: 25 gold, four buttons and a poem.', lost: 'They win this one', lostText: 'You wake up by the fire. There are five blankets, and one of them is hers.', on: 'Through the gate', hint: 'There are four of them, and some skills hit all four. When a barrel has a name on it, that’s who should Guard.' }],
  [/^town\.bout/, { won: 'A fair bout', wonText: '“Nobody’s asked me to dance in *years*,” said the porter. It hadn’t been a dance. You didn’t say anything.', lost: 'She wins this one', lostText: 'She brought your friend back to you in a wheelbarrow. There was a blanket in it, and a biscuit.', on: 'Take the key', hint: 'The barrel lands a round after she picks it up. Break her first, or *Guard*, and it only does half.' }],
  [/^cellar\.shift/, { won: 'Shift’s over', wonText: 'The steps down are behind them. They’re *very* behind them now.', lost: 'They win this one', lostText: 'You wake up tucked in, and well, and smelling of hops.', on: 'Squelch on', hint: 'Beer on the floor makes everybody standing in it *Soaked*. Lightning finds one of them, and then all of them. There’s a tap by the ladder.' }],
  [/^cellar\.nap/, { won: 'Let them lie', wonText: 'The chest’s free. It’s got a face-shaped dent in it.', lost: 'They win this one', lostText: 'You had a very good sleep. *Everybody* had a very good sleep.', on: 'Tiptoe on', hint: 'Four dents to a lid, and both of them hit hard. Pick *one*, all five of you.' }],
  [/^cellar\.eel/, { won: 'Lights out', wonText: 'Gerald’s back in his tub. There’s a warm kettle round the corner, and nobody on it.', lost: 'Gerald wins this one', lostText: 'You’re dry, you’re warm, and your hair will go down by *Thursday*.', on: 'To the kettle', hint: 'Gerald takes a round to land. Break the brewer while she’s holding him, or *Guard*. And you don’t have to stand in it: there’s a plug.' }],
]
/** Losing is a scene, in that power's own way (docs/rpg/definition.md, "Losing"). */
const LOST_TO: Readonly<Record<Power, string>> = {
  horde: 'You wake up at a very long table. Somebody’s kept you a seat, and a pie. They all want to know how you did the *thing* with the shield.',
  covenant: 'You wake up between clean sheets. There’s an itemised bill on the pillow, and somebody’s drawn a heart over the total.',
  dominion: 'You wake up in a hammock with a tune in your head, and salt in your hair. There’s an encore on *Friday*, if you’re free.',
  tails: 'You wake up, and all five of you are there. You count again. All *six* of you are there.',
  ember: 'You wake up on a heap of gold with a ticket round your neck. It says “Mine”, and then, underneath, “Please”.',
  velvet: 'You wake up in very good chairs, with your boots polished. There’s a dance card in your hand. It’s *full*.',
  umbral: 'You wake up at the inn. Nobody saw who brought you. There are five kisses on the window, in the frost.',
  rime: 'You wake up under a white fur, with a slice of wedding cake. It wasn’t *your* wedding. You’re nearly sure.',
  fang: 'You wake up in the middle of a heap. It’s warm, and it’s snoring, and one of them’s using you as a pillow.',
  thorn: 'You wake up in a flower bed, tucked in to the chin. You’ve been watered.',
}
const HOOK_HINT: Readonly<Record<Power, string>> = {
  horde: 'Whoever’s dared can only hit whoever dared her. Break the one who dared her, or send her in with a friend’s art on her blade.',
  covenant: 'Break the clerk, and every clause she’s written goes with her. And signing’s free when there’s nobody left to collect.',
  dominion: 'Her song’s a rule for *both* sides. Break the singer, or use it.',
  tails: 'One of those faces is the real one, and she’s holding the wrong thing. Hold a finger on them and look.',
  ember: 'When she’s got somebody, three points off her shield and she drops her. Or Break her.',
  velvet: 'While they’re dancing, half of every hit lands on her partner. If one of you Guards, there’s no dance.',
  umbral: 'You can’t hurt what you can’t see. Light finds her. So does a good book.',
  rime: 'One hit that counts stops a wedding. You’ve got three rounds to object.',
  fang: 'They all go for one of you. That’s who should Guard. Break their leader, and nobody gets chased.',
  thorn: 'Your skills have changed hands. Use what you’ve got, or Break the gardener and get them back.',
}
export function endingOf(fight: Fight): Ending {
  const own = ENDINGS.find(([is]) => is.test(fight.order.encounter))?.[1], power = fight.foes.find((f) => f.boss)?.power ?? fight.foes.find((f) => f.power)?.power
  return own ?? { won: 'Won', wonText: 'They shook on it. They always do.', lost: fight.foes.length > 1 ? 'They win this one' : 'She wins this one', lostText: power ? LOST_TO[power] : 'They carried you all to the inn. The clerk’s billed you for the carrying.', on: 'Go on', ...(power && { hint: HOOK_HINT[power] }) }
}
/** What to try after a lost first fight: whichever half of the trick was missing. */
export const FIRST_HINT = HIT_HINT

// --- names, and what things are ----------------------------------------------------------------------------------------------

const FIRST_FOE: Partial<Record<Power, string>> = { ember: 'the dragon girl', fang: 'the beastgirl', umbral: 'the dark elf', dominion: 'the siren' }
const LOOKS: Readonly<Record<Foe['look'], string>> = {
  bruiser: 'the orc', hand: 'the toll hand', sergeant: 'the sergeant', brewer: 'the brewer', champion: 'the champion', darer: 'the one with the glove', bailiff: 'the bailiff', clerk: 'the clerk', dragon: 'the dragon', servant: 'the footwoman',
  dancer: 'the dancer', leader: 'the leader', pack: 'the wolf', gardener: 'the gardener', flower: 'the flower', shade: 'the shadow', bride: 'the bride', maid: 'the bridesmaid', singer: 'the singer', chorus: 'the alto', face: 'the fox',
  toll: 'the champion', 'horde-lieutenant': 'the Lieutenant', 'covenant-lieutenant': 'the Lieutenant', notary: 'the notary', 'horde-herald': 'the Herald',
  dimmed: 'the Dimmed',
}
const BY_ID: Readonly<Record<string, string>> = { porter: 'the porter', cooper: 'the cooper' }
/** What a foe's called when nobody's told us her name. */
export const foeName = (f: Pick<Foe, 'id' | 'look' | 'power'>): string => (f.look === 'bruiser' && f.power && FIRST_FOE[f.power]) || BY_ID[f.id] || LOOKS[f.look]
export const ORDINALS = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth'] as const

export const KIND_WORDS: Readonly<Record<Kind, string>> = { sword: 'Sword', axe: 'Axe', lance: 'Lance', bow: 'Bow', fist: 'Fist', fire: 'Fire', ice: 'Ice', lightning: 'Lightning', light: 'Light', dark: 'Dark' } satisfies Record<Arm | Art, string>
/** What a finger held on something says (docs/rpg/definition.md, "The screen, on a phone"). */
export const ABOUT = {
  attack: 'Hits whoever you’re aiming at. If she’s weak to it, it takes a point off her shield. Slide up for one more hit with each Focus.',
  skills: 'What she’s learned. Skills cost SP, and Focus makes them stronger.',
  guard: 'Halves what hits her until her next turn, and she’s early next round. She keeps the Crown safe too, and gets a little SP back.',
  focus: 'One more each turn she doesn’t spend any, five at most. Spend up to three at once. A hit gets one more hit for each, and a skill gets stronger.',
  crown: 'It gathers one light a round, three at most. Give all of it to one of them, for nobody’s turn. The brighter it is, the more they want it.',
  shield: 'How many right hits it takes to Break her. Broken, she loses her turns and takes double.',
  weak: 'What her shield can’t stop. A question mark is one you haven’t found yet.',
  ring: 'Her ring fills when she’s hit and when she Breaks somebody. Full, she can do her own big thing, and still have her turn.',
  strike: 'Both her kinds at once, always a weakness, and three points off a shield. Once a fight, for three Focus.',
  'party-crown': 'All five of them, on everybody. Once a road.',
  sign: 'Three Focus, now. At the end of the round, the clerk’s strongest friend collects.',
  lunch: 'Throw them the sandwiches. They’ll stop to eat.',
  tag: 'Her partner in the second row comes in and goes instead. Free, and once a round. The second row can’t be hit, and gets its breath back.',
  gate: 'Guard the gate as she’d guard herself: what comes at it until her next turn is halved. Hold it until the last round, and it’s held.',
  auto: 'She picks for herself. She’ll leave the big moves to you.',
  quick: 'Everything happens twice as fast.',
  order: 'Who’s next, this round and then the one after. Broken, she misses her turn.',
} as const
export const TROUBLE_ABOUT: Readonly<Record<Trouble | 'soaked', string>> = {
  flustered: 'Can’t spend Focus. A foe’s big move waits.', smitten: 'Won’t lay a hand on whoever did it.', tipsy: 'Hits a third harder, at anybody.', unbuckled: 'Takes a quarter more.', dozing: 'Misses her turns until she’s hit.', soaked: 'The next ice or lightning always counts, and lightning jumps.',
}

