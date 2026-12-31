# Uma Quest's RPG · the definition

> **The battle spec of the new Uma Quest,** accepted by the owner on 25 December 2026. The packets build from it: the rules
> ([#83](https://github.com/luismlorenzana/uma-quest/issues/83)), the screen ([#84](https://github.com/luismlorenzana/uma-quest/issues/84)),
> the ten powers ([#85](https://github.com/luismlorenzana/uma-quest/issues/85)), the road ([#86](https://github.com/luismlorenzana/uma-quest/issues/86))
> and the siege ([#87](https://github.com/luismlorenzana/uma-quest/issues/87)). What's built so far is in [How it's built](#how-its-built).
> Every number is a starting point. The visual page, with a battle you can play, is [definition.html](definition.html).

> **This page is the game's rules.** Elarion, the five kingdoms, the ten powers and the women are Quest's own canon in
> the private uma-canon workspace: `games/quest/index.md`, `homes.md`, `peoples.md`, `foes.md`, `power.md` and `battle.md`, and
> `pages/combat.md`. Where the two meet, the canon wins.

<!-- visual: play -->

## The short answer

- **It's an Octopath-style game about a very bad idea: five women, one Crown, and fifty castles full of monster girls who
  think you're cute.** You walk roads in HD-2D, stop in towns, send the right woman to talk to the right stranger, go down a
  dungeon, take a castle and crown the five who took it.
- **Battles are Octopath's, whole:** a turn order you can see, shields that Break when you hit a weakness, and **Focus**
  each Heroine saves for one big turn. Focus becomes her own, not a shared pool.
- **You hold the Crown, and that's your part in a fight.** It gathers light, and you choose who gets it. The foes want it too.
- **The foes flirt with rules.** Each of the ten powers has one hook, and it's a real mechanic: an orc's dare, a succubus's
  contract, a frost bride's proposal. Answering it well is how you win, and it's where most of the jokes are.
- **Town and castle are one plan.** People in town each hold a crack in the castle's defence. Your five talk, trade, brawl
  and charm those cracks open, and the siege changes with every one.
- **200 Heroines from one sheet each:** a Way, an arm, an art, a Gift and a Manner. No two are alike, and none needs a
  hand-made kit.
- **The first fight can be lost,** and it teaches the whole trick in five turns: a pub door, a water trough, and you arriving
  just in time.
- **Nothing grinds.** One level for everyone, foes you can see and walk around, free rest, and losing is a joke that puts
  you back in front of the same fight.

<!-- visual: loop -->

## What makes Octopath work

What we take, what we change, and why. Where a rule of theirs isn't confirmed by a source, the [notes](#sources) say so.

| Octopath Traveler 1 and 2 | Why it works | Here |
|---|---|---|
| **Shields and Breaks** | Every hit matters twice: for damage, and for the shield. Finding a weakness feels like a discovery | **Whole** |
| **Boost points**, one a turn, five at most, three at once | Waiting becomes a move. The best turn is one you set up three turns ago | **Whole,** as Focus, one bar for each Heroine |
| **Turn order on screen** | You Break a foe *before* she acts, so timing is a skill and not luck | **Whole:** this round and the next |
| **Path actions** | Townsfolk become a puzzle with prizes, and each traveler does it her own way | **Kept and joined to the castles.** Each has a proper way and a cheeky way |
| **Second jobs** | The same eight people make many different parties | **Kept:** five sashes, one woman each |
| **Latent powers** (the second game) | One moment that's only hers | **Kept,** as her Flourish |
| **Eight fighters in two rows** (Octopath 0 and the phone game) | Swapping partners is a choice every turn | **Only when two sister fives fight side by side,** ten in all |
| **Bosses that change the rules** | Locked weaknesses, guards, a second act | **Whole,** and every trick has a silly reason |
| **Random fights** | Critics found the first game grindy, and these are the grind | **Dropped:** foes stand on the road, and you see them |
| **Every chapter has the same beats** | The most repeated complaint about the first game | **Changed:** a road's shape depends on which cracks you open |
| **Travelers who barely speak to each other** | The next most repeated | **Changed:** five friends who argue all the way, in walking bubbles and in battle |

Other games worth stealing from:

| Game | What it does well | What we take |
|---|---|---|
| **Shin Megami Tensei** | You can talk to a foe instead of fighting her, and she's rude about it | Every road has one **talker** you can settle with |
| **Like a Dragon** | A silly fight played completely straight | The foes are ridiculous, and the rules behind them are fair |
| **Chained Echoes** | Visible foes, no filler | Fewer fights, each worth having |
| **Sea of Stars** | Big moves shown early, with a way to stop them | Wind-ups. Critics disliked locks nobody could break in time, so ours can always be stopped |

## The first ten minutes

The first fight can be lost, and it's won with the game's own trick. The bar is [the roadmap's](https://github.com/luismlorenzana/uma-platform/blob/main/docs/ecosystem/roadmap.md#the-first-ten-minutes).

| Minute | What happens | Whose |
|---|---|---|
| **0 to 2** | Her street, her work, and an orc who's just taken the pub's door off. One choice, with its own answer | Engine, story and art |
| **2 to 4** | **The first fight** | This page |
| **4 to 5** | Won. The orc shakes hands. The two of you are introduced: she's **Met** | Story |
| **5 to 8** | Her page, and something to do with her today | Life |
| **8 to 10** | The road, a friend, and the second fight | This page |

### The first fight: her own street

She's alone, as every opening is. It works with any Heroine you start with, because the foe is sized to her and weak
to **the kind her Way doesn't reach for first.**

<!-- visual: first -->

- **You can see all of it.** The orc is seven feet tall. Her shield is a pub door with four planks, and a plank comes off with
  every right hit. Her big move is a water trough, held over her head for a whole round.
- **Focus comes from the Crown.** She has none until you walk round the corner with it. That's what you're for in
  every battle after: the light they fight by.
- **It can be lost.** The same bots played it 500 times, with each of the five Ways:

| Bot | Wins |
|---|---|
| **Presses one button** | Never |
| **Finds the weakness, never spends Focus** | Never |
| **Taps anything** | 43% |
| **Uses Focus** | Always, in five or six turns |

- **Losing costs ten seconds.** The orc carries her home and leaves a note. **Again** starts at once, you're there from round one,
  and one hint says what to try. After two losses, the right move glows.
- **What hasn't been taught isn't on screen.** No Skills, no SP and no Guard until the fights that need them.
- **Each kingdom has its own.** The outer power comes to town with a silly shield and a slow, silly threat, on the same rules:

| Kingdom | Who | Her shield | What she's about to do |
|---|---|---|---|
| **Aldenmark** | An orc | The pub's door | Drop a water trough on you |
| **Sunreach** | A dragon girl | A stack of somebody's best plates | Breathe in, for two rounds |
| **Sylvane** | A beastgirl | A cart wheel | Take a run-up from the far end of the street |
| **The Northmarch** | A dark elf | A market umbrella | Vanish, counting aloud |
| **Corvenna** | A siren | An upturned rowing boat | Hold one very long note |

**You can play it now,** with any of the five, on [the page](definition.html#sketch).

### One new idea a fight

Each lesson is a fight that can't be won without noticing it. The narrator says it in one line, the first time only. Hold a finger
on any word or mark to hear it again.

| When | The new idea | How it's taught |
|---|---|---|
| **1 · Her street** | Weaknesses, shields, Breaks, saving Focus | The door and the trough |
| **2 · The road,** two against two | Hit the same one, together. The ribbon says who's next | Two foes, each weak to one kind from each of you. Two who team up win 96% of bot fights. Two who split up win 3% |
| **3 · All five,** against four | Skills, SP and Guard | More foes than hits, and one skill reaches them all. A barrel with somebody's name on it lands a round later: Break the sergeant, or Guard. Skills take careful bots from 76% to 93% |
| **The town** | Sending the right woman | A porter who's having a bad day |
| **The dungeon** | **The Crown's light:** you give it, and foes go for it. Then a power's hook, small | It fills while the day shift watches, and one of them comes for it. Then a junior clerk, with one clause |
| **The boss** | Her Gift, and the ring that fills round her face. Then all of it | |
| **The academy** | Sashes | You're given one, and somebody has to wear it |

## A road, from start to finish

A road is one party's trip to one castle. It takes 75 to 90 minutes, and it can stop anywhere: every screen saves.

| Beat | Minutes | What you do | What carries on |
|---|---|---|---|
| **The road** | 10 | Walk three or four screens. Fight or dodge what you see, settle with the talker, find what's hidden | Gold, a charm, news of the town |
| **The town** | 20 | Read the people, send the right woman to each, open the castle's cracks. Buy, eat, change sashes. Anything romantic is the calendar's | Cracks, guests, secrets |
| **The dungeon** | 15 | Three short floors under or beside the castle, with one trick and one boss | The old queens' seal, and the way in from below |
| **The castle taken** | 20 | The gate, the yard, the throne. Each crack changes one of them. The Lieutenant is in the throne room | The castle |
| **The crowning** | 5 | The five swear, you hold the Crown, the narrator finally shuts up | A Law, and a home |
| **The castle defended** | 10 | Later in the story, the power comes back for it. Hold the walls | Its friendship with the castle next door |

**How it follows the acts** ([the canon's ladder](http://127.0.0.1:4328/#/bonds)):

| Act | The battle half | New in play |
|---|---|---|
| **I · The road to the academy** | Her town is attacked; the five meet; a first Lieutenant | Shields, Focus, path actions, foes one power at a time |
| **II · The academy** | The board's jobs, then the capital against its Herald | **Sashes** (second jobs), wind-ups, contracts and dances |
| **III · The castles** | A full road for each five: cracks, dungeon, siege, crowning, defence. Sister fives fight a Herald as ten | The tavern table, Laws, **partners** |
| **IV · The Queens** | The ten strongholds, then the Gloaming | Each power's hook at its worst. Then no hooks at all |

- **You travel with one five at a time,** and change at any inn. A party's five fight their own story battles. On free roads
  and dungeons, any five Heroines who've joined can go. (Built with [#212](https://github.com/luismlorenzana/uma-quest/issues/212):
  [free roads](../road.md#free-roads).)
- **No clock**. A road never costs a day and never has a deadline. What runs down is [Vow](#bonds-in-battle).

## The road

| What you meet | How often | What it is |
|---|---|---|
| **Foes you can see** | Four or five groups, two of them in the way | They're doing something when you find them: asleep on the toll gate, losing at cards, sunbathing on the only path |
| **The talker** | One a road | A foe who'd rather make you an offer. Pay, flirt, or fight. Whoever you send decides how it goes |
| **Something hidden** | Two or three | A path behind the waterfall, a chest nobody could have put there |
| **A bad idea** | One | A lever, a pie on a windowsill, a horse with no owner. Your five vote. The vote is never unanimous |
| **A campfire** | One, before the dungeon (the castle's fights start everybody well, so there's none before the throne room) | Free rest, sashes, saving. The five talk |

**How a fight starts is up to you:**

| You… | The fight opens with… |
|---|---|
| Touch her from behind | Your five first, and each foe a shield down |
| Walk up to her face | An ordinary start; if she's the talker, she talks |
| Get caught from behind | The foes first |
| Come back five levels stronger | No fight. She waves you through, and says something about your arms |

## Towns and path actions

You're never drawn and you never speak except through choices. So in town you **pick who steps up.** Each Way does one
thing no other Way can, and every one can be done properly or cheekily.

<!-- visual: paths -->

| Way | Action | Properly: always works, costs something | Cheekily: free, a chance, may cause Scandal | What you get |
|---|---|---|---|---|
| **Warrior** | **Challenge** | A fair bout, one against one | She starts it with a chair | A blocked door opens; a rival's respect |
| **Spellblade** | **Relieve** | Haggle and pay | She has it already, and nobody's noticed | Keys, gear, somebody's sandwich |
| **Mage** | **Read** | Buy a drink and listen | Read the diary | Secrets: stashes, weaknesses, who's sleeping where |
| **Summoner** | **Invite** | Do them a favour, then ask | Sweep them off their feet | A **guest** who joins your road and your battles |
| **Healer** | **Tend** | Treat what ails them | "Doctor's orders": off to bed, now | Someone out of the way, or a shop's best price |

- **Her Manner is the second half of the puzzle.** Everyone in town has a type, and a type they can't stand. Six Manners:
  **Bold, Sweet, Sly, Proud, Earnest, Deadpan.** A cheeky try starts at 50%: 35 more if she's their type, 25 less if she's
  the other one. The number shows before you commit, once you know them.
- **So it's always a real question.** The guard with the key falls for Earnest women. Your only Spellblade is Sly. Do you
  pay, risk it, or give the sash to somebody sweeter?
- **A sash carries its Way's action too,** so every five can do everything in every town.
- **Failing is funny and costs little.** It adds one **Scandal**, three at most:

| Scandal | The town… |
|---|---|
| **0 · Charming** | Has no idea |
| **1 · Whispers** | Stops talking when you walk in |
| **2 · Gossip** | Has a drawing of you on the notice board. It's not a good likeness. **Some people only talk to you from here up** |
| **3 · Scandal** | Closes to cheeky tries until you stand the whole tavern a round |

- **Three lines at most.** A path action is a set-up, a try and a result, and it never stops the game for longer.
- **A town is eight to twelve people** worth meeting. Each holds two or three things, one of them usually a crack.

**The first town, as built.** Everybody's first line has a clue to her type. The number stays a question mark until you've tried
somebody on her, or the barkeep has told you.

| Who | What she holds | How |
|---|---|---|
| **The porter** | The cellar key, and the way on | Challenge (a fair bout) or Tend |
| **The barkeep** | Everybody's type; a free round | Read; Tend. The inn's upstairs |
| **The deputy clerk** | **Crack: clause four.** One weakness the Champion can't sign away. And one you know from the start | Relieve; Read |
| **The smith** | **Crack: the Toll Hammer** comes a round late. And half price in her shop | Challenge; Tend |
| **The washerwoman** | What was in the garrison's pockets; her company, with a wet towel | Relieve; Invite |
| **The pie lady** | **Crack: the Champion's mum** comes with you. And a pie | Invite (a favour); Relieve |
| **The artist** | Where something's hidden; your picture, down | Read; Relieve. Only from Gossip up |
| **The guard** | A bet | Challenge |

- **One cheeky try for each thing.** If it goes wrong, that person won't fall for it again, but the proper way stays open.
- **Three Scandal is never the end.** A round costs 20 gold and clears it. The washing-up is free and takes it down one.
- **The key can always be had,** broke and disgraced or not: a fair bout costs nothing.
- **She remembers the pie.** If you took it off the windowsill, the pie lady's harder to charm.

## Dungeons

- **Three floors, fifteen minutes,** about a room a minute.
- **One trick each,** taught on the first floor, twisted on the second and used by the boss on the third. A brewery where
  the floor's wet. A vault where every door wants a signature. A ballroom where the statues follow you if you're alone.
- **HP and SP carry over** between fights. One button, **Patch up,** spends the Healer's SP and then your food to get
  everybody fit. Chests give charms and food. A shortcut opens back to the entrance, and a campfire waits before the boss.
- **No random fights.** Foes patrol, guard and doze, and a clever route skips half of them.

**The first dungeon, as built: the brewery under the bridge.** Three floors, and one trick: beer on the floor
([docs/road.md](../road.md), "The dungeon").

| Where | What's there | The trick |
|---|---|---|
| **Floor one** | A tap that says PLEASE DO NOT, the day shift, two asleep on a chest you can leave alone | Turn the tap first, and the day shift starts every round Soaked. One bolt of lightning reaches all three |
| **Floor two** | Flooded. A plug on a chain, a ladder up to the inn, and the cellarmen up to their knees in it | Now you're standing in it too, and so are they. Leave the plug in and the floors below stay flooded; pull it and they drain |
| **Floor three** | The kettle, a free rest before the boss. Then the brewer with Gerald, who's an eel | Gerald hits everybody who's Soaked, hers included. With the plug in it's quicker and riskier; pulled, it's slower and safer |

- **Patch up** spends the Healer's SP, then the stout, the pie and the packed lunch, and only opens food when somebody's badly hurt.
- **Losing puts everybody to bed,** so the next try starts fresh. So does a night back at the inn, which is one ladder away.
- **What the town gave you counts from here on.** A sash adds its Way's two first skills and one kind of hit. The Wet Towel starts
  one foe Soaked, and the Garter gives whoever leads 1 more Focus. Whoever Invites can call the washerwoman, who throws a wet towel
  at the end of each of three rounds.

## Castles

<!-- visual: castle -->

**The tavern table.** Upstairs in the inn is a table with the castle drawn on it in gravy. It shows its three parts and a
few **cracks**: some you've opened, some you've only heard about. Go when you like. More cracks make a shorter, stranger
siege.

| Part | With no cracks | Cracks somebody in town might hold |
|---|---|---|
| **The gate** | A hard fight at the drawbridge | The porter's day off. The cook's back door. A wine cart exactly five women wide |
| **The yard** | Two fights, no rest between them | A guest's friends turn up. The kennels are open. Laundry day, so half the garrison has no trousers |
| **The throne** | The Lieutenant, and everyone she can call | You know her weaknesses already. Her best guard owes your Warrior a drink |

- **Four to six cracks a castle.** Any two make it comfortable, none is a proper challenge, and all of them is a farce.
- **The dungeon's a crack too,** the one every road has: it comes up under the throne.

**Defended.** The power comes back once, the next time the five are there after the crowning: never on the crowning visit and never
while you're away. Until the story's chapters come in, coming back is when. As built it's a siege at the castle's own posts, held from its garrison's stores ([the siege](https://github.com/luismlorenzana/uma-quest/blob/main/docs/siege.md#the-castle-defended)); as first written, you fought on your own wall:

- Hold the gate for five to seven rounds, against waves of up to eight.
- Everyone you invited on that road can stand on the wall. Each guest does one thing a round.
- **Losing is allowed.** You can try again, or let the gate go and win it back in a short fight. The story goes on either way.
- **How a hold works:** a foe can mean her blow for the gate instead of a woman, and shows it like any other. A Heroine can
  guard the gate as she'd guard herself. It has its own HP: at zero the wall's lost, and if it's standing when the last round
  ends, you've held.

**The crowning.** The five each swear in one line. The jokes stop, and the joke-teller stops too. Then the castle's yours:

| A crowned castle gives | What it means |
|---|---|
| **A Law** | Choose one of two: "Tolls are illegal" (foes on that kingdom's roads let you pass) or "Everyone gets lunch" (each fight starts with your five a little healed). Forty castles, forty choices. Six kinds now, each holding in its castle's kingdom: [the realm](https://github.com/luismlorenzana/uma-quest/blob/main/docs/realm.md#a-castles-law) |
| **A party crown** | The five gain a move all of them do together, once a road |
| **A home** | An inn, a teacher, a shop with that kingdom's best charms, and new places for dates |

## The battle, moment by moment

<!-- visual: sketch -->

Five Heroines on the right, up to eight foes on the left. The road's own light, the road's own weather.

**One turn:**

1. The ribbon along the top shows everyone's turn, this round and next. It's hers.
2. She gains 1 Focus, unless she spent some last turn.
3. You see what each foe is about to do, and to whom.
4. If you like, you give the Crown's light to somebody first. It costs nobody's turn.
5. You choose: **attack** with her arm or her art, use a **skill**, or **guard**. Slide up to add Focus.
6. She does it. The narrator has a comment.

### Shields and Breaks

- **Ten kinds of hit.** Five arms: **sword, axe, lance, bow, fist.** Five arts: **fire, ice, lightning, light, dark.**
- Each foe has a **shield** (1 to 10) and one to five weaknesses, shown as question marks until something finds them.
- A hit she's weak to does 30% more and takes one point off her shield. At zero she **Breaks**.
- **A Broken foe loses the rest of this round and all of the next, and takes double damage.** Then she's back with a full
  shield, and she goes first.
- So **when** you Break her matters. Before her turn, she misses two. After it, only one.

<!-- visual: break -->

### Focus

| Rule | Number |
|---|---|
| She starts a fight with | 1 |
| Each of her turns | 1 more, if she spent none last turn |
| The most she can hold | 5 |
| The most she can spend at once | 3 |
| On an attack | One more hit for each. Four hits take four shields |
| On a skill | 1.9, 2.8 or 3.7 times as strong, or a longer effect |

**Why each Heroine has her own bar.** It makes five small stories: who's loaded, who's empty, who's been waiting since round
one.

### The Crown's light

You never fight. You stand at the five's back with the Crown, and it lends one of them the Focus for her biggest turn. (The
canon's `games/quest/power.md` and `games/quest/player.md`.)

| Rule | |
|---|---|
| **It gathers** | 1 light a round, 3 at most |
| **You give it** | All of it, to one woman, on anybody's turn. She gains that much Focus at once. It costs no turn |
| **Foes want it** | With 2 in it, a foe may go for the Crown instead of a woman. With 3, one always does. She shows it like any other move |
| **If she gets there** | She shoulders somebody aside, keeps the light as Might, and it gathers nothing next round |
| **What stops her** | Somebody guarding, who takes the blow instead. A Break. **Come At Me.** Or giving the light away before she comes |

- **So it's a question every round:** spend it now, or guard it for a bigger turn.
- **You're never hurt and never drawn.** She's after the Crown, not you.
- **It has to cost something to ignore.** In the first version a foe who went for the Crown only wasted her turn, and never touching it
  was the best plan. That's why she comes away stronger.

### Does saving pay?

Simple bots played the real rules 500 times each, in **the training yard:** plain foes with no hook, used only to check the numbers.
Five Heroines who know their first two skills, at level 1.

<!-- visual: bots -->

| Bot | Three foes | Eight foes | A champion |
|---|---|---|---|
| **Only attacks** | Wins, 5.4 rounds | Never wins | **Never wins** |
| **Spends Focus as it comes** | Wins, 2.4 rounds | Wins, 5.0 rounds | Wins 63%, 11.6 rounds |
| **Saves it for Breaks** | Wins, 3.1 rounds | Wins 98%, 4.3 rounds | **Wins, 9.4 rounds** |

- **Small fights reward speed and big ones reward patience,** which is what we want.
- **A bond is worth having.** With one Heroine at True Love and her bar full, even the bot who spends too soon beats the champion every
  time, and the one who saves needs 8 rounds instead of 9.4. In the first sketch the Crowned Strike made almost no difference.
- **Kindly** takes the careless bot from 63% to 99%.

### Statuses, buffs and guarding

- **Three stats go up or down:** Might, Guard and Haste, for three rounds. Using it again adds time, never size, up to six rounds.
  The other way takes time off.

| Stat | Up | Down |
|---|---|---|
| **Might** | Hits a quarter harder | A fifth softer |
| **Guard** | Takes a fifth less | A quarter more |
| **Haste** | Comes round sooner | Later |

- **Guarding** halves damage until her next turn, she goes early in the next round, and she gets a little SP back. It also keeps
  the Crown.
- **Six statuses,** and both sides can have them:

| Status | What it does | How long | How it looks |
|---|---|---|---|
| **Flustered** | Can't spend Focus on her next turn. A foe's big move waits a turn, and her plain blow is half of itself | Her next turn | Red to the ears |
| **Smitten** | Won't aim at whoever did it, unless there's nobody else | 2 rounds | Little hearts, denied |
| **Tipsy** | Hits a third harder, at anybody on the other side | 2 rounds | Leans |
| **Unbuckled** | Takes a quarter more | 3 rounds | Holding something up with one hand |
| **Soaked** | The next ice or lightning always counts as a weakness. Lightning then jumps to everybody else on that side who's Soaked | Until it's used | Drips |
| **Dozing** | Misses turns until she's hit | 3 rounds at most, so nobody waits forever | A bubble |

- **One hit in sixteen is critical,** and half again as strong. That starts with Gifts, never in a lesson.

### The narrator

One line at the top of the screen says what happened, in the voice of [the tavern storyteller](http://127.0.0.1:4328/#/voice).
It's the battle log and most of the comedy, and it never makes you wait.

| When | It might say |
|---|---|
| A Break | "Her shield went. Most of the breastplate went with it." |
| A weakness found | "It turns out orcs do not care for cold hands." |
| A miss | "She'd meant to do that. She told everyone so." |
| A Heroine kneels | "She sat down for a moment. She had earned it." |
| Three Focus into a Broken foe | "And *that*," the innkeeper says every time, "is why we have a new bridge." |
| Somebody gets to the Crown | "She only wanted a look at it. That's what she said." |
| **The Dimmed arrive** | Nothing. The narrator stops, and stays stopped. That's how you know |

It picks the biggest thing that happened and says one line about it. The rules choose the moment, and the words are the story's.

## The five Ways

Each Way has eight skills, learned in any order, the last one only after the other seven. **A skill is a shape, and her own
arm or art fills it:** Haymaker is an axe blow from one Warrior and a punch from another, so they Break different foes.

| Way | Her part | The eight skills |
|---|---|---|
| **Warrior** | Takes the hits, opens armour | **Haymaker** one heavy blow · **One, Two, Three** three light hits · **Sweep** everyone · **Strip the Plate** a blow that leaves her Unbuckled · **Come At Me** foes aim at her · **Hold the Line** takes hits for the others · **Second Wind** heals herself · *Last:* **The Bill**, stronger for every blow she's taken |
| **Spellblade** | Speed and both kinds at once | **Twin Cut** one arm, one art · **Crossing** her art on everyone · **Cut In** pushes a foe to the end of the round · **Lend an Edge** a friend's hits carry her art · **Quickstep** first next round · **Riposte** answers the next hit · **Show Off** a Break fills her ring · *Last:* **The Last Word**, two turns in one |
| **Mage** | The biggest numbers, and the foe's secrets | **Bolt** one strong spell · **Wave** everyone · **Twice Over** everyone, two small hits · **Read Her Like a Book** shows weaknesses and strikes a clause · **Name a Weakness** adds her art to a foe's weaknesses · **Not Now, Dear** delays a wind-up · **Overheat** the next spell hits harder and costs double · *Last:* **Everything at Once**, all five arts |
| **Summoner** | Company. She brings people | **Familiar** three small bites · **Call a Friend** a guest from town fights for three rounds · **Encore** the guest goes again · **Parade** everyone's Might up · **Decoy** the guest takes the next hit · **After You** swaps two friends' turns · **Stage Fright** a foe is Flustered · *Last:* **The Whole Tavern**, one hit from everyone you've invited on this road |
| **Healer** | Keeps them standing, hands out Focus | **Mend** one · **Round of Drinks** everyone · **Up You Get** stands a friend up · **Pep Talk** gives a friend Focus · **Bubble Bath** clears statuses, heals over time · **Stern Word** a hit that lowers Might · **Kiss It Better** heals and shields · *Last:* **Not On My Watch**, nobody kneels for two rounds |

- **SP** pays for skills (4 to 40). It comes back at rest, with food, and a little each turn she guards.
- **After You costs none of her turn,** or nobody would ever use it. **The Bill** counts eight blows at most.
- **A clause** is the Covenant's hook, so striking one out comes with [the ten powers](#the-ten-powers). Until then *Read Her Like a
  Book* shows a foe's weaknesses.
- **Habits** are small things always on: three for each Way, at two, five and eight skills. She wears any three.

| Way | At two skills | At five | At eight |
|---|---|---|---|
| **Warrior** | **Sleeps in Her Armour:** starts each fight guarded | **Holds a Grudge:** a quarter more to whoever hit her last | **Front of the Queue:** while she's up, her friends take a tenth less |
| **Spellblade** | **Light on Her Feet:** a sixth faster | **Both Hands:** 15% more when she changes her kind of hit | **Last Orders:** beating a foe gives her 1 Focus |
| **Mage** | **Reads Ahead:** shows every foe's second move in round one | **Reads the Small Print:** her skills cost a fifth less | **Big Finish:** 15% more from a skill with 3 Focus or more |
| **Summoner** | **Brings Snacks:** everyone gets a little SP back each round | **Good Company:** her guests stay a round longer | **Knows Everybody:** her guest is there from the start, for a round |
| **Healer** | **Clean Hands:** her heals are 15% better | **Carries Plasters:** whoever's worst off gets a little back each round | **Keeps a Spare:** once a fight, the first friend to kneel gets straight up |

### Sashes: the second job

Each kingdom's academy teaches one Way to anyone, and gives **one sash** for it.

| Academy | Sash | The kind it adds |
|---|---|---|
| Crown Academy, Highbridge | Warrior | Axe |
| Sun Academy, Solmere | Spellblade | Fire |
| Frost Academy, Wintercrown | Mage | Ice |
| Grove Academy, Greenhallow | Summoner | Bow |
| Tide Academy, Tidecross | Healer | Light |

- A sash gives her that Way's skills, path action and Habits, and one more kind of hit. She keeps what she's learned.
- **One sash, one woman, and never her own Way.** With one of each Way in the party, there are 44 ways to deal the five.
  Change them at any inn or campfire.
- This is the choice the first road is built around: the Healer who hits hard, or the Warrior who can stand her up?

### Big moves: the Flourish and the party crown

| | Who has it | When | What it is |
|---|---|---|---|
| **Three Focus on a skill** | Everyone | Any turn | The big turn you planned |
| **Her Flourish** | Everyone | Her ring's full: it fills when she's hit, when she Breaks someone, and when somebody flirts with her | Her Gift, turned right up. It costs no turn |
| **The Crowned Strike** | A Heroine who loves you | Once a battle, 3 Focus, enough Vow | Below, in [bonds](#bonds-in-battle) |
| **The party crown** | A crowned five | Once a road | All five at once, one hit of every kind they have, on every foe. It's the turn of whoever calls it |

**Her ring** fills by about a fifth for an ordinary blow, more for a bad one, and by a third for a Break. What's in it comes along to
the next fight.

## Two hundred women, one sheet each

<!-- visual: sheet -->

| Part of her sheet | How many | Where it comes from | What it changes |
|---|---|---|---|
| **Way** | 5 | Her fighting style. The game owns it | Her skills and her path action |
| **Arm** and **art** | 5 × 5 | Her weapon and her colours | Which foes she Breaks |
| **Gift** | 25 | Her character, picked from a list | The one thing people remember about her |
| **Manner** | 6 | Her temperament, the same in every world | Who falls for her in town, how she fights, what she shouts |
| **Lean** | 6 | Her build | Two stats up and one down, by 8% |
| **Her own words** | About 20 lines | Her story, stand-in first | Barks, her Crowned Strike, her perk lines |

- **There's room.** A test deal gave sheets to 200 invented women in 40 parties. Nobody shared her Way, her kinds *and* her
  Gift with anybody. At most three share a Way and both kinds, and every party covered all ten kinds.
- **The real deal starts from who she is,** so it'll be less even. Nearly half of the 40 fighters live today use a blade. Her
  arm stays true to her, and her art and Gift do the balancing.
- **A new Heroine is one row of data,** and she's playable the same day. Her row comes in the story pack, as a piece of kind `sheet`
  with the id `sheet/<her id>`. Until she has one, she's dealt one from her id, and it's always the same one.

| Build | More | Less |
|---|---|---|
| **Sturdy** | HP, defence | Speed |
| **Quick** | Speed, arm | Defence |
| **Sharp** | Art, speed | HP |
| **Steady** | Defence, resistance | Arm |
| **Fierce** | Arm, art | Resistance |
| **Tireless** | SP, HP | Art |

**The 25 Gifts.** One line always on, and one when her ring is full. Each party gets five from five different families. A pack's
sheets play as written, and its check reports a five that breaks this; a Heroine dealt a sheet from her id, whose Gift's family somebody
in her five already has, gets the next Gift from hers whose family nobody has yet.

| Family | Gift | Always | Flourish |
|---|---|---|---|
| **Starters** | Early Riser | Acts first in round one | Acts again at the end of this round |
| | Packed Lunch | Starts with 1 more Focus | Gains 3 Focus |
| | Sharp Eye | Shows one weakness on every foe | Shows them all, and her next hit always counts |
| | Borrowed Blade | Picks her arm at the start of each fight | Her next attack hits once with every arm |
| | Good Boots | Starts with Haste | All five go before the foes next round |
| **Breakers** | Heavy Hand | Her first weak hit takes 2 shields | Her next hit takes 3, whatever its kind |
| | Domino | A Break takes 1 shield from the foes beside her | 1 shield from everyone |
| | Kick Her While She's Down | A quarter more to the Broken | A Broken foe stays down a round longer |
| | Door Kicker | A third more to a full shield | A foe only gets 1 shield back, all fight, so every right hit Breaks her |
| | Follow-Through | Leftover damage hits the next foe | Her next attack hits everyone |
| **Keepers** | Thick Skin | A fifth less damage | Takes every hit for the party until her next turn |
| | Stubborn | Once a fight, stays up at 1 HP | Back to full, statuses gone |
| | Warm Hands | Her heals clear a status | Her next heal reaches everyone |
| | Mother Hen | Friends under a third of their HP take less | Everyone gets a small shield |
| | Clean Living | Can't be Tipsy or Flustered | Nor can anybody else, for three rounds |
| **Gamblers** | All In | 8% more for each Focus she's holding | Can spend five at once |
| | Lucky Coin | One skill in four is free | Rolls a die and hits that many times |
| | Bad Idea | Under half HP, a third more damage | Trades half her HP for 3 Focus |
| | Show-Off | Criticals fill her ring | Her next three hits are criticals |
| | Double Dare | More damage when outnumbered | Every foe aims at her until her next turn. Half of them miss, and each miss gives 1 Focus |
| **Charmers** | Heartbreaker | The first foe to aim at her is Smitten | Every foe is Flustered |
| | Light Fingers | Her Breaks steal something | Steals a foe's buff and wears it, or her Might if she has none |
| | Muse | Whoever acts after her hits 15% harder | Gives a friend her whole ring |
| | Loud | Foes prefer her | Foes who aimed at her this round lose Might |
| | Bad Influence | Her statuses last a round longer | Everyone's Tipsy. Everyone |

## The ten powers

Who each power is, its land, its rule and its Queen are in the canon (`games/quest/foes.md`). Here are their hooks in a
fight. **The exact rules, the bosses and the numbers are in
[the ten powers](https://github.com/luismlorenzana/uma-quest/blob/main/docs/foes.md).**

**One hook, one shape.** Each power flirts in one way, and the flirt is a rule. Each lines up in one way, so you know who
you're fighting before the names appear. A Lieutenant twists the hook, a Herald twists it twice, and a Queen builds a whole
fight on it.

<!-- visual: powers -->

| Power | Lines up as | Her hook, as a rule | How to answer it | What she says | When she wins |
|---|---|---|---|---|---|
| **The Iron Horde** · orc amazons · Aldenmark | A few big slow ones, big wind-ups | **The dare.** One Heroine may aim only at her for two rounds, and gains 1 Focus | Take it, and Break her | "You! With the arms! Loser buys." | Carries your five home over her shoulders. Goes back for the fifth |
| **The Brass Covenant** · succubi · Aldenmark | Clerks behind somebody dangerous | **The offer.** Clauses lock a friend's weaknesses. Sign and gain Focus now; pay for it this round | Break the clerk, or sign when her friend can't swing | "Sign here, here and here. Not there. That's my address." | Leaves an invoice. *Compliments, eleven* |
| **The Ember Throne** · dragon girls · Sunreach | One enormous, a few servants, heat rising | **Treasure.** She picks somebody up and puts her on the pile. She's out of the fight, quite comfortable, gaining Focus | Take three shields and she drops her | "Mine. No, that one's mine *too*." | You wake on a heap of gold with a label on |
| **The Velvet Houses** · vampires · Sunreach | Elegant pairs | **The dance.** While they dance, half of every hit on her lands on her partner | Guard the partner to cut in | "One dance. I only bite if I'm asked." | Clean beds, breakfast, a very polite note |
| **The Fang Thrones** · beastgirls · Sylvane | Six to eight, small shields | **The chase.** The pack picks one, and each hit on her that round is harder than the last | Guard her, Break the leader, or throw your lunch | "Run! It's better when you run!" | You've been adopted. There are blankets |
| **The Thorn Court** · dryads and fairy queens · Sylvane | Gardeners behind flowers that heal them | **The swap.** Two Heroines trade skills until she's Broken | Use it: a Mage with a Haymaker is a fine thing | "I'll trade you. No, I shan't say for what." | You wake outside the wood with flowers in your hair, owing a favour |
| **The Umbral Court** · dark elves · the Northmarch | Fast, thin, never where you looked | **Hide and seek.** No intents, no weaknesses, until somebody finds her | Read her, or use light | "You were looking for me. I noticed." | You wake in your own camp. Everything's been folded |
| **The Rime Court** · frost brides · the Northmarch | A procession: a bride and her maids | **The proposal.** Three rounds, then a Heroine sits out admiring the ring | Object. A hit of the right kind stops the wedding | "Does anyone object? Speak up. I like that." | You're married to nobody, but there's cake |
| **The Coral Dominion** · lamia and sirens · Corvenna | A choir | **The song.** One rule for everybody while it lasts: the slow go first, or nothing heals | Break the singer to change the tune, or use it | "Louder. The back row isn't swooning." | The beach, a sunburn, and a tune you can't lose |
| **The Gilded Tails** · kitsune · Corvenna | Copies of your own five | **The faces.** One is real, and each wrong hit gives her another tail | Look for the one who gets your friend wrong | "Which of me do you like best?" | A receipt for five hats |

- **Hands off.** Foes flirt with you too; you're the one with the Crown. When one does, **the Heroine who loves you gains 1
  Focus.** She isn't jealous. She'd just like that noted.
- **Every foe takes no with good grace.** She's an adult, so is everybody, and nothing's explicit. Beaten, she's won
  over, sent home or offered a job. A Lieutenant can turn up in your castle's kitchen later, as a guest.
- **The Dimmed have no hook.** Nobody flirts, nobody jokes, and the music drops to one instrument. After thirty hours of
  this, silence is the scariest thing in the game.

### Bosses

Every boss asks **one question**, shows it early, and has a joke for a reason. Three rules for all of them: she acts twice a
round, she never stops you from playing for a whole round, and at half health the question changes once.

| Boss, on the first road | |
|---|---|
| **Who** | *The Bridge and the Small Print:* a Horde Champion holding a toll bridge, and the Covenant Clerk who does her paperwork |
| **The question** | The clerk's clauses lock the Champion's weaknesses. ("Clause four: the undersigned is not weak to swords.") Who do you Break first? |
| **The answers** | Break the clerk and every clause is struck out. Read one away. Or wait for the contract, and sign it while the Champion can't swing |
| **At half health** | The Champion stops reading and lifts the Toll Hammer. One full round of warning, then it hits everyone. A Break stops it |
| **If you lose** | She carries you back to the inn. The clerk bills you for the carrying |

**You can play a sketch of this fight on [the page](definition.html#sketch).**

The next four show the range: a **dragon** who puts your healer on her pile first, a **bride** whose wedding is the fight and
whose guests keep arriving, a **siren** whose second song turns the whole order backwards, and a **kitsune** who spends the
first half of the fight as you: the Crownbearer, whom nobody has ever seen.

## Bonds in battle

[Life's definition](https://github.com/luismlorenzana/uma-platform/blob/main/docs/life/definition.md) owns what a bond is. This is what it does here, on the canon's four perks (`games/quest/power.md`, under Vow).

| Tier | Perk | In battle | Lit while Vow is |
|---|---|---|---|
| **Friend** | **Got Your Back** | Once a round, she follows up when a friend Breaks a foe. A Warrior or a Healer instead steps in front of a friend about to kneel, and takes half | Above 0 |
| **Trusted** | **Shared Break** | When she Breaks a foe, she picks a friend: that friend goes next, with 1 more Focus. She picks somebody close to her, then whoever's saved the most | Above 25 |
| **Dating** | **Head Over Heels** | She starts with 1 more Focus, and hits and heals 10% better, or 5% at 75 Vow and under | Above 50 |
| **True Love** | **The Crowned Strike** | Once a battle, for 3 Focus: both her kinds at once, always a weakness, three shields. The Crown rings, and your hand's on her shoulder | Above 75 |

<!-- visual: vow -->

- **The four levels are Life's,** the same in all three games. This game reads which perks are lit and never works it out.
- **What battles cost:** a fight takes 1 Vow, a hard one 2, a boss 4. It's paid once for each encounter, won or lost, and trying
  again is free. A bar that's full at the start of a road reaches the throne room at 83, with everything still lit. A whole
  road costs a Heroine 25, so one night together lasts about one road.
- **Empty costs nothing** but the perks. She's never weaker than her base, and she never mentions it.
- **You don't lose the finisher by using it.** It's paid in Focus, not in Vow.
- **What battles give back:** `moments`, as who did what for whom: she stepped in front of the Mage, she took the orc's dare,
  she objected at a wedding. Life turns them into something to talk about at supper. No battle ever changes a bond.

## Ten side by side

In Act III, sister fives fight a Herald together. Each Heroine has a **partner** in the second row, from the other party.

- On her turn, tap her partner to **tag in**: the partner acts instead. It's free, once each a round.
- The second row can't be hit, and gets back a little HP and SP each round. Focus is each woman's own.
- Whoever kneels, her partner steps in at the next round. Somebody taken or ringed hasn't knelt: she stays in the front row, held,
  until she's let go. Only when nobody left in the front row can act does her partner step in for her, and she's still held from the
  second row (foes.md, "The Queens").
- So the question becomes *who's fresh*, and ten bars of Focus make the biggest Break in the game.

## Growing, spending and resting

| | The rule | Why |
|---|---|---|
| **Level** | **One level for everybody, the Crown's,** 1 to 50. The whole cast has it, whoever fought | With 200 Heroines, separate levels would mean using five and forgetting the rest |
| **Skill points** | Her own. She earns them by fighting; everyone at camp gets half | Her skills are hers. A favourite is ahead in choices, not in numbers |
| **Learning** | A Way's skills cost 10, 20, 40, 70, 110, 160, 220 and 300, in any order. She starts with the first two. One road pays about 230 | Five skills by the end of her first road, and her last one by the fourth |
| **The armoury** | Ten kinds of weapon and one of armour, grades 1 to 10, **shared by everybody** | Raise your axes, and every axe-woman hits harder. No 200 inventories |
| **Charms** | Two each. Small, odd, and they change how she plays: *Wet Towel* (the first foe starts Soaked), *Garter of Office* (1 more Focus at the start; the town notices), *Somebody's Lucky Spoon* | This is where finding things is fun |
| **Gold** | From fights, chests and jobs. It buys armoury grades, charms, food, tolls, proper path actions, and rounds for the tavern | Something to spend it on in every beat |
| **Food** | Cooked at the inn or the camp, five carried at most. Heals out of a fight, and can be thrown at a wolf | A small bag, no hoarding |
| **Rest** | Free at any inn or campfire. It never moves the calendar | Nobody should walk back to town to save eight gold |

**What limits you is Vow, not patience.** You can fight all day. You'll want to go home and see her.

## Losing, and how hard it is

- **Nobody dies.** At zero HP she kneels, out of breath, and stands again after the fight.
- **Losing is a scene.** When all five kneel, the power wins in its own way (the last column above): one picture and two
  lines, new ones for the first few times. Then **Again** puts you straight back at the start of that fight, or **Camp**
  at the last fire. You lose nothing. (Built with [#228](https://github.com/luismlorenzana/uma-quest/issues/228): the picture is the
  power's banner over the five until art exists, and Camp and the fires are [the road's](../road.md#losing-on-the-road).)
- **Three ways to tell it,** changed at any campfire: **Kindly** (foes do a third less), **As It Happened**, and **How She
  Tells It** (bosses have a second trick). They change numbers and tricks, never the story or the rewards.
- **How She Tells It, exactly** (built with [#173](https://github.com/luismlorenzana/uma-quest/issues/173)): every boss shows her second
  trick sooner, changing her question at **three-quarters** of her health rather than half, and every foe hits **a twentieth harder**.
  Over 120 fights a boss, the bots' careful player wins each of the sixteen road bosses between 53% and 77% of the time (against 69% to
  79% as it happened), and one button never does (`packages/rules/battle/tellings.test.ts`). The story and the rewards are the same.
  Starting every boss on her second question, as first written, made several easier (an early big move hands a careful five a Break)
  and one nearly unbeatable, so it changes sooner instead.
- **No gates by level.** Foes on a road are sized for a party that walked there. If you're stuck, the answer is a sash, a
  crack or a charm, and the narrator will drop a hint after the second loss.

## Walking around

| | |
|---|---|
| **The look** | uma-stage's look path: a real perspective camera, low sun and long shadows, a roof or a branch blurred in front, haze behind, always something moving. The [look bible](https://github.com/luismlorenzana/uma-platform/blob/main/docs/look/bible.md) is the target, not the old flat stage |
| **Controls** | A floating stick under the left thumb, or tap where you want to go. One button on the right says what it'll do: *Talk, Open, Climb, Bad idea* |
| **The five** | One leads, and the rest follow in line. Their bubbles come and go as you walk, and never stop you. Swap the leader with a tap: people greet her differently |
| **A screen** | 40 to 60 seconds across, with one thing to look at, one thing to find and one way to get into trouble |
| **People** | Anyone worth talking to has a small mark. Get close, and it shows who in your five could help |
| **Finding your way** | A pin on the edge of the screen, and a map of the road that fills in. No quest arrows on the ground |

## The screen, on a phone

Made for 844 × 390 and 667 × 375, both thumbs, notch on either side.

<!-- visual: screen -->

| Part | Where | Size |
|---|---|---|
| **The ribbon** | Along the top: this round, then the next one, fainter. Yours are round and theirs are square. Somebody Broken stays on it, crossed out, so you see what the Break cost her | 30 pt faces |
| **The narrator** | Under the ribbon, one line, or two when it's worth it | 16 pt |
| **Foes** | The left half: up to four in a line, and more in two rows. What she's about to do is over her head, and her shield and weaknesses are under her feet. A question mark is one you haven't found | Tap area at least 44 pt |
| **Your five** | The right third, on a diagonal | |
| **Five cards** | Along the bottom left: face, HP, SP, five Focus pips. Her Flourish is a ring round her face, with a star when it's full | Up to 104 pt wide, and 74 on the smallest phone |
| **Commands** | Bottom right, under the thumb: her arm, her art, Skills, Guard. Over them, Focus and the Crown, and anything big the moment she has it | 54 to 74 pt, and never under 44 |
| **Auto and 2×** | Top right, beside the shell's own menu | 48 × 44 pt |

- **One tap** attacks the foe you're already aiming at. **Two** use a skill. Nothing takes more than three.
- **A command that gets through to her has a tick on it,** once you've found out that it does.
- **Slide up on any command to add Focus,** and let go to do it. Slide back down to change your mind. There's a button for it
  too.
- **Give the Crown's light in two taps:** the Crown, then her card. The light crosses the street to her, and her pips fill.
- **Hold a finger on anything** to see what it is. Tapping her card, or the foe you're aiming at, does the same.
- **A move she can't make says why,** and what to do instead.
- **2× speed and Auto** are always there. Auto plays sensibly and never uses a Flourish or a Crowned Strike without you.
- Stop halfway and come back tomorrow: the fight's waiting on the same turn, from the same seed.

## Camera, hits and sound

**Quick by default, slow when it counts.** An ordinary turn takes just over a second.

| Moment | Camera | Time | Hit and sound |
|---|---|---|---|
| **Choosing** | A slow sway, so it's never a still picture | — | The music's quieter by a little |
| **A hit** | Nothing | 0.9 s | 60 ms freeze, a small shake, the number jumps. A weak hit rings like a bell |
| **Adding Focus** | Leans in a little with each point | — | A rising note: one, two, three. The third hums |
| **A big turn,** three Focus | Drops low, looks up, lit from below | 1.6 s | What she's doing is named across the screen, she says something of her own, every hit lands in one flurry, and one number says what it came to |
| **A Break** | Snaps to her and holds | 1.1 s | Everything stops for a third of a second. Colour drains, glass breaks, the music ducks, then comes back with drums |
| **A Flourish** | Close on her face | 1.4 s | Her own colour, her own line |
| **The Crowned Strike** | Behind her, over your shoulder, then the sky | 3.5 s, tap to skip | A bell. The only one like it in the game |
| **The last foe falls** | Slows and pulls back | 1.5 s | The town theme starts before the fight has finished |

- **Stand-ins are made in code** (simple synths and shapes) until real ones exist, so nothing waits on a licence.
- **Phone rules:** 60 frames a second in a fight if it holds, 30 when it doesn't, and a saver setting. Reduced motion keeps
  the timings and drops the shakes, freezes and camera moves.

### The moments that need a sound

> **Parked** ([uma-platform #253](https://github.com/luismlorenzana/uma-platform/issues/253)): the game ships silent, and every moment
> has to read without sound. What follows is the plan for when it comes back.

uma-engine plays them and `uma-stand-in-art/sound` makes them. "First" means the first road needs it. Where a moment is the same as the Farm's,
it has the same name.

- **One set of notes.** Every chime is from G major pentatonic, and fight music is in E minor, which shares those five notes. So
  nothing ever clashes.
- **Nobody speaks.** No recorded voices: the narrator is a line of text.
- **Everything reads with the sound off.** A sound never carries news by itself.

| Music | What it is | First |
|---|---|---|
| `music.street` | Fiddle and hand drum: a town with something going on | Yes |
| `music.road` | The same tune, walking. A second layer joins when foes are near | Yes |
| `music.fight` | Fast. Four layers: drums, then strings at the first Break, then the tune, then everything while a foe's Broken | Yes |
| `music.boss` | The fight tune in that power's own instrument (brass for the Horde, a harpsichord for the Covenant), and up a key at half health | Yes, one |
| `music.dungeon`, `music.siege`, `music.crowning` | Dripping; marching; one voice humming | The first only |
| `music.dimmed` | One instrument, holding one note | |
| `music.won`, `music.lost` | Eight bars of a tavern going up; the same tune on a kazoo | Yes |

| In a fight | The moment | First |
|---|---|---|
| `turn.hers`, `turn.pick`, `turn.confirm`, `turn.no` | Her turn starts; a button; the go; not now | Yes |
| `focus.gain` | A pip fills: one soft note | Yes |
| `focus.1` to `focus.3` | Sliding up. Three rising notes, and the third keeps humming until she acts | Yes |
| `hit.sword`, `hit.axe`, `hit.lance`, `hit.bow`, `hit.fist` | The five arms | Yes |
| `cast.fire`, `cast.ice`, `cast.lightning`, `cast.light`, `cast.dark` | The five arts | Yes |
| `hit.weak`, `hit.dull` | A bell; a knock on wood | Yes |
| `shield.chip` | A point comes off. Each one's a step higher, so you hear a Break coming | Yes |
| `break` | Silence for a third of a second, then the crash, then the drums | Yes |
| `foe.back` | She's up, and her shield's back | Yes |
| `foe.windup`, `foe.blow` | A creak that climbs until it lands. You can hear how long you've got | Yes |
| `guard.up`, `guard.hit` | Boots planted; a hit taken well | Yes |
| `hurt`, `kneel`, `stand` | She's hit; she's down; she's up again | Yes |
| `heal`, `buff`, `debuff` | Warm; up; down | Yes |
| `status.flustered` and five more | One each: a squeak, a sigh, a hiccup, a buckle, a splash, a snore | The buckle and the splash |
| `flourish.ready`, `flourish.go` | Her ring closes; her moment | Yes |

| The big moments | The moment | First |
|---|---|---|
| `crown.ring` | You arrive, or a foe flirts with you and somebody minds. One small, clear bell | Yes |
| `crown.strike` | That bell, enormous. The only time it's ever loud | Yes |
| `foe.flirt` | A foe tries her hook: two cheeky notes on a plucked string | Yes |
| `dare`, `offer`, `offer.taken`, `offer.refused`, `clause`, `clause.struck` | A slap on a table; a page turned; a pen; a laugh; a stamp; a rip | Yes |
| The other eight hooks | One each: `treasure`, `dance`, `chase`, `swap`, `hide`, `proposal`, `song`, `faces` | |
| `crowned` | The bell five times, once for each of them, and then nothing | |

| On the road and in town | The moment | First |
|---|---|---|
| `step.stone`, `step.grass`, `step.wood` | Footsteps, five pairs | Yes |
| `foe.sees-you`, `you.surprise-her` | A "hm?"; a gasp and a head start | Yes |
| `find`, `chest`, `door`, `lever` | Something hidden; a chest; a way through; a bad idea | Yes |
| `try.properly`, `try.cheekily`, `try.works`, `try.fails` | A path action's four beats | Yes |
| `scandal` | A room going quiet | Yes |
| `crack` | A castle's weak point found: a stone shifting | Yes |
| `camp`, `rest`, `coin`, `charm` | A fire; a night; money; a new thing | Yes |

**If only twelve can be first,** the first fight needs these: `music.street`, `music.fight`, `turn.confirm`, `focus.1` to `focus.3` (one
sound at three pitches), `hit.dull`, `hit.weak`, `shield.chip`, `foe.windup`, `foe.blow`, `break`, `crown.ring` and `music.won`.

## What it keeps, and what it leaves out

| From | Kept | Left out |
|---|---|---|
| **The canon** | The Crownbearer who never fights. Four perks, Vow, the Crowned Strike. Nobody dies. The ten powers and their ranks. No clock. The narrator's voice. Everyone an adult, nothing explicit | Nothing |
| **Octopath** | Everything in the first table | Random fights, chapters all one shape |
| **Other RPGs** | Foes that show what they'll do | Limit Breaks, a class for each woman, ranks and 50-level ladders, a level for each traveler, random dungeons to repeat, healing from a menu (Patch up does it) |

**Not the Farm's fight.** A weakness there gives you another move; here it breaks a shield. There, elements come in pairs and
each woman has one. Here there are ten kinds, and every foe hides a different few.

## How it's built

Quest asks the shared reader for a combat portrait by subject and look. An exact match can fill the battle cards
once its bytes arrive. The moving figure supplies the first face while that request is pending. A retry discards
the previous fight's response. Both renderers use the same combat request, including copies made during a turn.

| Piece | Where | Notes |
|---|---|---|
| **The fight's rules** | [`packages/rules/battle`](https://github.com/luismlorenzana/uma-quest/blob/main/packages/rules/README.md) | A frozen setup, a seed and a list of commands: `prepare`, `step` and `result`. Tests replay whole fights, and bots check the balance. Its README says what's built and what isn't, section by section |
| **The fight's screen** | [`apps/web/src/battle`](https://github.com/luismlorenzana/uma-quest/blob/main/apps/web/src/battle/README.md) | Every fight the rules have, on uma-stage's look path. A story scene opens one by a word. A fight on a road is fought in front of its own place (QR28: `stage/sets.ts`, the road, the town, the dungeon and the castle in each kingdom's colours); anything else, on her street. Without WebGL the same fight plays on a flat street |
| **The road, the town and the dungeon** | The same package, as data and pure rules | A town is a list of people: what they hold, their type, what they can't stand |
| **The road whole** | `packages/rules/battle/trip.ts` | One five's road as one piece of the save, from the hub to the castle's gate ([docs/road.md](../road.md), [#86](https://github.com/luismlorenzana/uma-quest/issues/86)) |
| **The road's, the town's and the dungeon's screens** | `apps/web/src/road` | On uma-stage's place view, at `/rpg/road`, reached from the hub's square once a five has had its party chat |
| **The siege, the crowning and a castle's Law** | `packages/rules/battle/siege.ts`, `apps/web/src/road/Siege.tsx` and `Crowning.tsx` | After the castle's gate ([docs/siege.md](../siege.md), [#87](https://github.com/luismlorenzana/uma-quest/issues/87)) |

**What it needs from the shared libraries:**

| From | What |
|---|---|
| **The shell, saves and packs** | A story scene opens a fight and hears how it went. A fight is plain data, so a save holds one |
| **Life** | `BondView` in, `barSpent` and `moments` out. The four perks' names on her page |
| **The story** | Townsfolk (two or three lines for each action), barks by Manner, narrator lines, ten powers' losing scenes. The golden stories stand in until they're written |
| **The art** | Five Heroines in battle poses, an orc, a clerk, eight townsfolk. Simple shapes until then |

## The first road

About twenty-five minutes, on stand-in art, with the first released party's five. Names load from the private pack and never go
in git.

| Part | What's in it | Built |
|---|---|---|
| **Her own street** | The first fight, whole, for whichever of the five you start with | Yes |
| **The Toll Road** | Three screens, four groups of foes (the second and third lessons first), one talker, one hidden path, one bad idea | Yes, for the five together after their party chat: three groups and the talker, the hidden chest, the bad idea and the campfire ([docs/road.md](../road.md)) |
| **One small town** | Eight people, all five path actions both ways, Scandal, an inn, a shop. Three cracks | Yes |
| **The dungeon** | A brewery under the bridge: three floors, one trick (wet floors, and what lightning does to them), a campfire before its boss | Yes |
| **The boss** | The Bridge and the Small Print, whole, with the three cracks changing it | Yes, at the castle's gate, and a bridge for every kingdom ([docs/siege.md](../siege.md)) |
| **Choices** | Two sashes for five women. Two Heroines have bonds, so the perks show | The sashes. Not the perks |

**It's good enough when** somebody who's never played one of these wins the first fight inside five minutes, and gets through the
road without a manual. A road fight takes under a minute and the boss four to six. The saving bot beats the spending one by 25
points or more. Every fight replays from its seed. It holds 30 frames a second on the owner's phone, and both sizes fit. And the
owner laughs at least once.

## Settled while building the rules

Calls made on 26 December 2026, with [#83](https://github.com/luismlorenzana/uma-quest/issues/83), where this page or the canon left
something open. The owner can change any of them.

| Call | Why |
|---|---|
| **You give the Crown's light, all of it at once, for nobody's turn** | The canon says you choose who gets it. One tap keeps it quick |
| **A foe who reaches the Crown keeps its light as Might** | If she gained nothing, ignoring the Crown would be the best plan |
| **The Crown is taught in the dungeon, and Gifts with the boss** | One new idea a fight. The five lessons before are full |
| **A Flustered foe's big move waits, and her blow is halved** | Foes have no Focus, so the status needed a meaning for them |
| **Dozing ends after three rounds** | Otherwise a fight could wait forever |
| **Critical hits exist, one in sixteen** | Two Gifts need them. Chance still lives in the towns most of all |
| **Half the blows miss a Double Dare** | Her Flourish pays for misses, and nothing else in a fight misses |
| **Light Fingers takes Might when there's no buff to steal** | Foes rarely have one, so she could hardly ever use her Flourish |
| **After You is free** | Spending a turn to swap two others is never worth it |
| **The other thirteen Habits** | This page named two. The table above has them all |
| **A fight is told how far the player's been taught, and refuses whatever comes later** (30 December, [#146](https://github.com/luismlorenzana/uma-quest/issues/146)) | QR33, wherever a road puts the fight. The save keeps the furthest lesson of any fight finished: her street, the road, all five, the Crown, a hook, a Gift and the rest. A fight opened only to look at has everything |
| **Before a hook is taught, nobody uses one** | The road's power fights come before the dungeon on a first road, so their foes swing instead of daring, signing, dancing, hiding or leading a chase. On a later road they have their hooks |
| **The brewery's junior clerk is on its second floor, with the cellarmen** | "Then a junior clerk, with one clause": the first hook, small, after the Crown on the first floor |
| **The telling is picked at any campfire: the road's fire and the dungeon's kettle** | QR27. The save keeps it, and every fight after is told that way |
| **A won fight pays once, by its weight: 20 skill points, 30 for a hard one, 40 for a boss** (30 December, [#148](https://github.com/luismlorenzana/uma-quest/issues/148), retuned with [#149](https://github.com/luismlorenzana/uma-quest/issues/149)) | To whoever fought it, and half to the rest of the five. A first road pays each of its five 230, as this page says: four fights, the dungeon's boss, and three bosses (the bridge, the siege and the Lieutenant). Trying again after a loss pays nothing more |
| **The Crown's points are the fight's Vow cost: 1, 2 or 4, and eighteen make a level** | So a first road (four fights, the dungeon's boss and three bosses) is exactly one level. A road's rank is the level it's pitched at, by its five's wave: 1 for the first ten fives, 13 for the next ten, and so on |
| **A road ahead of the Crown teaches it more, and one behind it less, never nothing** | A quarter more for each level the road is ahead, an eighth less for each level behind, a quarter at least. That's how a late five, walked first, catches the Crown up without a grind |
| **Lessons and Habits are at the campfire, the kettle and the inn** | One sheet for the five: her skill points, her Way's eight skills at their prices, and the Habits she's earned. A Habit is earned by how many of her Way's skills she knows, the ones she started with included |
| **Every road ends with two bosses: the bridge at the castle's gate, and the five's Lieutenant in its throne room** (30 December, [#149](https://github.com/luismlorenzana/uma-quest/issues/149)) | The canon's castle: "a hard fight at the drawbridge", and "the Lieutenant is in the throne room". The bridge comes before the siege and bars it; the Lieutenant after it, held or let go. [The siege](../siege.md) has the order and what each crack does |
| **Every power has a boss shape** | Her road fight's lead with a boss's two turns, and her own people with her. At half health she raises something big every third round. Each is tuned so a five that plays well wins about three times in four ([the foes](../foes.md)) |
| **The dungeon's boss acts twice a round, and at half health uses its trick every other round** | QR13 for every boss. She hits a little softer for it, so the dungeons stay about as hard as they were |
| **The armoury is the ten kinds of hit and armour, bought from any road's smith with that town's gold** (30 December, [#150](https://github.com/luismlorenzana/uma-quest/issues/150)) | "Ten kinds of weapon and one of armour": the five arms and the five arts. Each grade above the first is 3% more from that kind's hits, or 2.5% less from every blow, so grade 10 is about a quarter. The next grade costs 10 gold and 5 for each grade, 20 to 60, so a road's gold raises two or three |
| **Six charms, kept by the five from road to road, two worn each** | The definition's three (the Wet Towel, now on the first foe whoever wears it; the Garter, now 1 more Focus for whoever wears it; Somebody's Lucky Spoon, her first hit critical) and three as small and odd: Odd Socks (first in the first round), a Love Letter (the first foe to aim at her is Flustered) and a Spare Plaster (the first time she'd kneel, she doesn't). The smith sells them, and the five may own more than one of each |
| **All five sashes hang behind every inn's bar** | QR6's five sashes, until the academies give them in the story. One woman each, never her own Way |
| **Ten side by side: whoever kneels, her partner steps in at the next round, and it isn't lost while the second row stands** (30 December, [#151](https://github.com/luismlorenzana/uma-quest/issues/151)) | A woman who's knelt has no turn to tag on, so without it a partner could never come in for her. The second row gets back 6% of its HP and 10% of its SP each round |
| **A pair's Herald fight is the Herald and both its fives' Lieutenants, `ten.<herald>,<lieutenant>,<lieutenant>` by slot** | QR23 and the canon's "the pair's Herald and its two Lieutenants". Three bosses with two turns each, so each hits at six tenths, the Herald has seven tenths of her toughness and each Lieutenant under half. Ten that tag win about three times in four; five alone about one in five |
| **A crowned castle is attacked the next time the five are there** | "When the story says so and never while you're away": until the story's chapters come in, coming back is when. Once held, or won back, it's done for good |
| **The wall: eight of the kingdom's outer power, the second four two rounds behind, two in three ramming the gate; hold six rounds** | "Waves of up to eight" and "five to seven rounds". The gate is worth nine of their average blows. Careful play holds about four times in five, and one button always loses it at the wall |
| **Let the gate go, and it's three of them holding it** | The definition's "win it back in a short fight". Losing it costs nothing, and the story goes on either way |
| **The party crown comes with the crowning, and is spent for the rest of that road once used** (30 December, [#152](https://github.com/luismlorenzana/uma-quest/issues/152)) | QR19's "once a road". The crowned five's fights offer it, the defence and the story's fights alike; the save keeps that it's been used. A lost try that used it can use it again: losing costs nothing |
| **Whoever the five invite in town is counted in every fight after** | QR20. The guest already helps at the end of each round and stands on the siege's walls; now the skills that hit once for each guest count her too |
| **A crowned castle's home: its inn, a teacher who teaches for a quarter less, and a shop with the charms for half** | "An inn, a teacher, a shop with that kingdom's best charms". Opened from the crowned town's inn, which keeps its sashes. New places for dates are the calendar's, so they wait for Life |

## Settled while building the screen

Calls made on 26 December 2026, with [#84](https://github.com/luismlorenzana/uma-quest/issues/84). The owner can change any of them.

| Call | Why |
|---|---|
| **In the first fight the Crown *rings* in round two. Nobody says you've just arrived** | Her opening may have you at her back already, or coming round the corner. One line suits both |
| **The first fight's lines are the game's own. Everywhere else, the pack's come first** | They teach the trick in order, so they can't be swapped one at a time |
| **Outside the first fight, the narrator tells one thing a turn:** the biggest | It's a crowd, and a line you can't finish reading isn't a joke |
| **Each street has its own fight to look at:** plates and a breath, a cart wheel and a run-up, an umbrella and a vanishing, a boat and a long note | The rules are one fight. The joke has to be five |
| **A new idea holds the screen once, ever,** and the save remembers | A second Heroine's first fight shouldn't explain planks again |
| **However many tries a fight takes, the story hears of it once,** with what the first try cost | "Paid once, and trying again is free" |
| **After a loss there's a second button,** *Come back to it later* | Nobody should be stuck in front of a fight. From a story's fight it goes to the title, and Continue comes back to the fight; from a road's it goes to the hub, the save's place to come back to, and the road comes back to the fight |
| **A story's word with no fight behind it yet is a fight on her own street** | A scene never stops at a fight that isn't there. The road's packets give each its own |
| **The neighbours come out to watch when she's alone, and go in when there are five of you** | There isn't room on the kerb |
| **The first fight's lost at the trough and won on it** | So the shield, the wind-up and the Focus are all one lesson |

## The calls

Accepted by the owner on 25 December 2026.

| Call | |
|---|---|
| **QR1** | Octopath's battle, whole: a visible order, shields and Breaks, saved boosts. We change things only for a reason |
| **QR2** | Focus belongs to each Heroine: 1 to start, 1 a turn, 5 at most, 3 at once |
| **QR3** | Ten kinds of hit: sword, axe, lance, bow, fist; fire, ice, lightning, light, dark |
| **QR4** | A Broken foe loses the rest of the round and all of the next, takes double, and comes back first |
| **QR5** | Five Ways of eight skills. A skill is a shape that her own arm or art fills |
| **QR6** | Second jobs are five sashes, one from each academy. One woman each, never her own Way |
| **QR7** | Every Heroine is one sheet: Way, arm, art, Gift, Manner, lean, and her words |
| **QR8** | 25 Gifts, each with an always and a Flourish |
| **QR9** | The Flourish is each Heroine's own big move. There are no Limit Breaks |
| **QR10** | Each power has one hook and one line-up. The flirt is the rule |
| **QR11** | When a foe flirts with you, the Heroine who loves you gains 1 Focus |
| **QR12** | The Dimmed have no hook, no jokes and no narrator |
| **QR13** | Every boss asks one question and changes it once |
| **QR14** | A tavern narrator is the battle log |
| **QR15** | Foes are visible on the road. No random fights anywhere |
| **QR16** | Path actions by Way, each proper or cheeky, with six Manners and three steps of Scandal |
| **QR17** | Town people hold a castle's cracks, and the siege is planned at the tavern table |
| **QR18** | A castle is a gate, a yard and a throne, then a crowning, then one defence |
| **QR19** | A crowned castle gives a Law, a party crown and a home |
| **QR20** | Guests from town join your road, your battles and your walls |
| **QR21** | The four perks as above, lit above 0, 25, 50 and 75 Vow (Life's levels) |
| **QR22** | A fight costs 1 Vow, a hard one 2, a boss 4. Paid once, and trying again is free |
| **QR23** | Ten fight side by side only when sister fives meet a Herald |
| **QR24** | One level for the whole cast, and one shared armoury. Skills and charms are her own |
| **QR25** | Rest is free, and there's no clock |
| **QR26** | Losing is a scene in that power's voice, then the same fight again |
| **QR27** | Three difficulties that change numbers and tricks, never the story |
| **QR28** | The look path's perspective stage for roads, towns, dungeons and fights |
| **QR29** | Slide up to add Focus; three taps at most for anything |
| **QR30** | Battle rules written new and small for this game |
| **QR31** | The first fight is one Heroine, alone, against one foe she can lose to. It's won by saving Focus for the Break |
| **QR32** | Focus comes from the Crown. She has none until you arrive |
| **QR33** | One new idea a fight, and nothing on screen before it's taught |
| **QR34** | The moments that need a sound, by name. Chimes in G major pentatonic, fights in E minor, no recorded voices |
| **QR35** | One cheeky try for each thing somebody holds. The proper way never closes |
| **QR36** | At three Scandal, a round for the tavern clears it, and the washing-up takes it down one for nothing |
| **QR37** | The first town's three cracks: clause four, the Toll Hammer and the Champion's mum |
| **QR38** | Lightning on somebody Soaked jumps to everybody else on her side who is |
| **QR39** | The brewery floods both ways: the tap is yours to use, the plug is yours to pull, and the eel is on nobody's side |
| **QR40** | A lost dungeon fight starts again with everybody well. Whoever knelt in a won one gets up at a fifth of her health |

## Three picks of taste

Accepted by the owner on 25 December 2026, with the calls above.

| Question | The pick |
|---|---|
| **How much may a flirt cost you?** | A lot. A dragon can take your healer for two rounds, and a bride can take your Mage |
| **One level for all 200?** | Yes. Use anyone, any time |
| **When does the joking stop?** | Only for crownings and the Dimmed. Every other boss is funny to the end |

## Sources

- **Boost and Break:** [Destructoid](https://www.destructoid.com/break-and-boost-system-guide-octopath-traveler-2/), [Twinfinite](https://twinfinite.net/guides/break-and-boost-system-octopath-traveler-2-explained/), [Gamer Guides](https://www.gamerguides.com/octopath-traveler/guide/the-basics/game-mechanics/battle-system) (double damage, a lost turn, first on recovery, 5 held and 3 spent). They don't agree on exactly how long a Break lasts, so QR4 is our own rule.
- **Path actions and latent powers:** [Samurai Gamers](https://samurai-gamers.com/octopath-traveler-2/path-action-list/), [Game8](https://game8.co/games/Octopath-Traveler-2/archives/404035). **Locked weaknesses:** [Shacknews](https://shacknews.com/article/106344/olberic-boss-weaknesses-and-strategies---octopath-traveler).
- **Two rows of four:** [Nintendo Life](https://www.nintendolife.com/reviews/nintendo-switch-2/octopath-traveler-0). **Touch controls:** [the App Store page](https://apps.apple.com/no/app/id1597675715?l=no).
- **What critics disliked:** [Kotaku](https://kotaku.com/octopath-traveler-the-kotaku-review-1827537100), [Twinfinite](https://twinfinite.net/reviews/octopath-traveler-review/), [Tom's Guide's round-up](https://www.tomsguide.com/us/octopath-traveler-review-roundup,news-27601.html).
- **The others:** [Kotaku on Shin Megami Tensei V](https://kotaku.com/shin-megami-tensei-vs-demons-are-cheeky-little-bastards-1848092492), [Inverse on Like a Dragon](https://www.inverse.com/gaming/yakuza-like-a-dragon-review), [PC Gamer on Chained Echoes](https://www.pcgamer.com/chained-echoes-is-a-jrpg-throwback-that-isnt-scared-to-throw-out-old-ideas), [RPGamer on Sea of Stars](https://rpgamer.com/review/sea-of-stars-review/).
- These are guides and reviews, mostly read as search excerpts. Claude wrote this page from them, and hasn't played the
  games.
- **The numbers:** the fights are the real rules' (`packages/rules/battle/bots.ts` plays them, and `whole.test.ts` holds them). The first
  fight's four bots and the 200 dealt sheets are the sketch's: `node docs/rpg/sketch/sim.mjs` and `node docs/rpg/sketch/deal.mjs`.
