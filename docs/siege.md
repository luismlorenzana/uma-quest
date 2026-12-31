# Uma Quest · the siege and the crowning

> The end of a road: the castle held, its five sworn at the seal-stone, and a Law the district lives with. The canon is uma-canon's
> `games/quest/battle.md` ("The castle and the siege"), `games/quest/player.md` (the oath, a castle's Law, and the Crown that never
> commands) and `games/quest/index.md`. The rules are [the definition](rpg/definition.md)'s "Castles". Where they differ, the canon
> wins. The road up to the gate is [the road](road.md). The desktop page is [siege.html](siege.html).

## The short answer

- **The siege is the bigger mode, and it's a defence.** Each of the five holds a post: the gate, the west wall, the east wall, the
  yard or the throne. Waves come, each showing where it'll push before it does. You give the Crown's Focus where the line is
  thinnest, and the five win by holding for the siege's rounds.
- **The cracks opened in town change the waves.** None is a proper challenge, any two make it comfortable, and all of them is a
  farce.
- **Each castle's power besieges it its own way,** by its hook ([the power at the walls](#the-power-at-the-walls)), and **each of the
  five holds her post as herself**, with her Way's wall move and her bonds ([the five on the walls](#the-five-on-the-walls)).
- **A lost defence can be tried again, or let go while the story goes on.** The crowning comes either way.
- **The crowning:** at the castle's seal-stone, in the hearing of the whole district, each of the five gives her word. Then you swear
  them and hold the Crown to the stone, and the castle's old five shows for a breath. The jokes stop here, and so does the narrator.
- **A castle's Law** is chosen at its crowning, from choices the pack gives, and the district's people live with it: it's on the
  town's notice board from then on.
- **A crowned queen holds her seat by her own oath.** She's never a prize, and the Crown never commands her: it swears and
  remembers.

## The castle taken, in order

The canon's castle is a gate, a yard and a throne, with a hard fight at the drawbridge and the Lieutenant in the throne room
(`games/quest/battle.md`). So a road ends like this:

1. **The drawbridge.** Somebody holds it, and the siege can't begin until she's beaten: **the road's bridge**, its outer power's
   champion with somebody of its inner power doing her paperwork (on the first road, the definition's Horde Champion and Covenant
   Clerk). Every crack you opened changes her:

   | Crack | What it does to the bridge |
   |---|---|
   | **The gate's** | Her big move at half health never comes. On the first road, the Toll Hammer stays in the smith's shop |
   | **The yard's** | Everybody with her is late: they start the fight Broken |
   | **The throne's** | You know what she's weak to from the start, and a clerk has one clause fewer |

2. **The siege,** below: held, or let go while the story goes on.
3. **The throne room.** **The five's own Lieutenant** (the pack's party `foe`, the foe with a name who's theirs), and everyone she
   can call. The throne's crack gives away her weaknesses and sends her best guard off for a drink. When the pack names nobody,
   she's dealt by the five's number from its kingdom's two powers: odd fives the outer's, even fives the inner's, first to fifth.
4. **The seal-stone,** once she's beaten.

Both are bosses (two turns a round, and one change at half health), paid once as bosses, and tried again for free.

## The siege

| | The rule |
|---|---|
| **The posts** | Five, one woman each: **the gate** (13), **the west wall** (9), **the east wall** (9), **the yard** (10) and **the throne** (9). The number is how much each can take before it falls |
| **Who holds what** | Each goes to the post her Way suits: the Warrior to the gate, the Mage the west wall, the Spellblade the east wall, the Healer the yard and the Summoner the throne. Before the first wave, tap two posts to change them over |
| **A wave** | Shows how hard it'll come at each post before it does. Each round is harder than the last, and one wall is the hard one each round. The yard has a rush in the middle, and the last round is the Lieutenant's push, with the Toll Hammer on the gate |
| **Holding** | A woman holds off 2 at her post, 3 at the post her Way suits. The Crown gives **3 Focus** a round, wherever you put it, and each point holds off 2 more. Whatever gets past comes off the post |
| **The Healer** | Mends the weakest post still standing, by 2, at the end of every round |
| **Guests** | Whoever you invited on the road stands on the wall, and holds off 1 wherever it's heaviest |
| **A fallen post** | Whatever comes at it goes on to the gate |
| **Won** | Still standing after the last round: **6 rounds**, or 5 if you came up from below |
| **Lost** | The gate falls, or three posts do. **Again** starts from the first wave with the same posts, or **Let it go** and the story goes on |

**The cracks** each ease their own part of the castle, every round. Every town has one for each part ([the road](road.md), "A road
for each kingdom"); the first town's are these:

| Part | The first town's crack | What it does to the siege |
|---|---|---|
| **The gate** | The Toll Hammer, from the smith | The gate's ram comes late: 4 less at the gate every round, and the hammer on the last round never lands |
| **The yard** | The Champion's mum, from the pie lady | The yard's busy: 4 less at the yard every round, and no rush |
| **The throne** | Clause four, from the deputy clerk | The Lieutenant has a weakness she can't sign away: 4 less at the throne every round, and her last push is no harder than the rest |
| **Below** | The way in from below, from the dungeon | You're inside before the first wave forms: one round fewer |

**How hard it is,** measured by bots over 300 sieges (`packages/rules/battle/siege.test.ts`):

| With | Giving the Focus where the most gets through | All of it on the gate | None at all |
|---|---|---|---|
| **No cracks** | Holds about 3 times in 4 | About 1 in 6 | Never |
| **Any two** | More than 9 times in 10 | | |
| **All four** | Every time | | Nearly every time |

**Paid once.** To the rest of the game the siege is one fight, `siege/<party>`: it's told once, when it's held or let go, and costs
each of the five 4 Vow, as a boss does. Trying again is free.

## The power at the walls

> Built with [#167](https://github.com/luismlorenzana/uma-quest/issues/167), from the review ([the four pillars](pillars.md)).

Every castle is held by one power, and its siege comes as that power: **the five's Lieutenant's**, whoever's on the throne (the pack's
party `foe`, or dealt by the five's number, [above](#the-castle-taken-in-order)). So sister fives get different sieges, and each of the
ten powers flirts at the walls by its own rule, as it does in every fight ([the ten powers](foes.md), `games/quest/foes.md`).

**Her leader.** Each round the power's leader stands at one post still standing, never the same one two rounds running, and the wave
shows where she is. **Hold her post clean**, with nothing getting past it that round, and her hook ends: she raises it again two rounds
later. That's the siege's Break, and anybody can do it.

**Her hook,** while it's up, is one rule for the round, shown on the wave before it comes, like everything else in a siege:

| Power | Hook | At the walls | Its own answer |
|---|---|---|---|
| **The Iron Horde** | **The dare** | The leader dares the woman at her post: no Crown's Focus can go there this round, and she holds off 1 more | Hold it clean anyway: she's won the dare, and the Crown has 1 more Focus next round |
| **The Brass Covenant** | **The offer** | Her collector stands with her leader, so that post comes 3 harder. A contract each round: sign, and the Crown has 2 more Focus this round. When the round ends, the collector takes 4 off the weakest post still standing, past anybody there | Sign in a round her leader's post is held clean, and nobody collects |
| **The Coral Dominion** | **The song** | A tune for both sides, changed every two rounds: **nothing mends** (no Healer's mend that round), then **the tide's in** (what comes at the gate and the yard trade places) | Use the tune: it holds for her side too |
| **The Gilded Tails** | **The faces** | Two posts show 1 more, and one of them is a copy: her mark holds the wrong arm, and her 1 never comes. Focus at the copy's post beyond what really comes there was aimed at her face: a tail for each point, and every tail makes her leader's post 1 harder for the rest of the siege, 3 at most | Read the wrong arm. Held clean, her faces are gone for three rounds, not two |
| **The Ember Throne** | **Treasure** | The leader names a woman, and next round takes her: she's off her post for two rounds, safe, and holds off nothing there (the Crown's Focus still counts). While she's away the Crown has 1 more Focus a round. Once she's back, nobody's named for two rounds | 3 of the Crown's Focus at the leader's post in the round she names, and she drops her: the hook's down |
| **The Velvet Houses** | **The dance** | Two posts side by side dance: half of whatever gets past either one, rounded down, comes off the other too | The Crown's Focus on either, and somebody's cut in: no dance this round |
| **The Umbral Court** | **Hide and seek** | The wave hides where it'll push: only her leader's post shows, and how much comes in all | A point of the Crown's Focus at her leader's post finds her, and the whole wave shows. She hides again three rounds later |
| **The Rime Court** | **The proposal** | She proposes to a woman, with three rounds to object, counting this one. If nobody does, that woman sits out the rest of the siege admiring the ring, holding off nothing at her post | A round with the proposed-to woman's own post held clean is her no, and the hook's down. Afterwards, her leader's post held clean ends the engagement |
| **The Fang Thrones** | **The chase** | The pack goes where her leader is: nothing more the first round, then 1 more for every round in a row it's gone on, 3 at most | Throw the Packed Lunch, if the five carry one: the pack stops to eat, there's no chase this round, and it starts again from nothing. Once a siege |
| **The Thorn Court** | **The swap** | Two women trade posts, and with them which post suits whom. Each holds off 1 more there, showing off the other's moves | Use it, or end it at her leader's post |

| | The rule |
|---|---|
| **Four rules hold, as in every fight** | She shows it first; it never takes a woman from a post that's fallen; her leader's post held clean ends any hook at once, whatever it's doing; and a lost siege can be tried again or let go |
| **The cracks** | Unchanged: each still eases its part of the castle. The throne's crack also starts the siege with her hook down for the first round |
| **The Crown's Focus** | 3 a round, and never more than 5 with everything that adds to it |
| **The screen** | Her leader's mark on her post, the hook's one line over the posts, a mark on every post it touches (dared, a face, the wrong arm, wanted, carried off, proposed to, the ring, dancing, chased, traded), a hidden wave as **?** with how much comes in all, and the answer's button where it has one (**Sign**, **Throw the lunch**) |

**How hard each power's siege is,** measured by bots over 500 sieges each (`packages/rules/battle/walls.test.ts` keeps every power's
between 60% and 90% with no cracks, at 100% with all four, and at nothing without the Crown's Focus). The careful player makes the
five's wall moves ([below](#the-five-on-the-walls)), gives the Crown's Focus where the most would get through, finds her when she
hides, holds her leader's post clean where that ends a hook worth ending, cuts in on a dance, signs only when nobody will collect,
throws the lunch at a chase that's going on, and lets a treasure be taken rather than pay three to stop it. Nobody's bonds are lit:

| Power | No cracks | Any two |
|---|---|---|
| **The Covenant**, **the Dominion**, **the Ember Throne** | 89% | 100% |
| **The Rime Court**, **the Fang Thrones** | 87% | 100% |
| **The Gilded Tails**, **the Thorn Court** | 86% | 100% |
| **The Velvet Houses** | 84% | 100% |
| **The Iron Horde** | 82% | 100% |
| **The Umbral Court** | 69% | 100% |

## The five on the walls

> Built with [#168](https://github.com/luismlorenzana/uma-quest/issues/168), after [#167](https://github.com/luismlorenzana/uma-quest/issues/167).

The women on the walls are themselves. **Each has one wall move a siege, by her Way** (`games/quest/power.md`, "Five Ways, five
parts"), and the perks her Vow lights in every fight light on the walls too.

**Her wall move,** made before a wave comes, once a siege. A woman carried off or admiring a ring can't make it:

| Way | Move | What it does this round |
|---|---|---|
| **Warrior** | **Sally** | She meets the wave outside: what comes at her post is halved, rounded down |
| **Spellblade** | **Run the wall** | She holds a neighbouring post as well: it holds off 2 more |
| **Mage** | **Bring down the ram** | 4 less at any one post still standing, and a hidden wave shows |
| **Summoner** | **Call the town** | Every guest holds off 2 more, and with no guest, one comes for the round |
| **Healer** | **Raise the wall** | Straight away: a fallen post stands again with 4, or a standing one gets 4 back, up to its most |

**Neighbours:** the gate stands by both walls and the yard; each wall by the gate and the yard; the yard by all four; the throne by the
yard.

**Her bonds,** lit as in battle, by the same four levels of Vow ([the definition](rpg/definition.md#bonds-in-battle)), read once as the
siege begins:

| Lit | Perk | On the walls |
|---|---|---|
| **Friend**, above 0 | **Got Your Back** | Once a round, 1 of what gets past a neighbour's post (the one losing most) comes off hers instead, if hers has more left. A Warrior or a Healer takes 2 |
| **Trusted**, above 25 | **Shared Break** | When her post's held clean, the Crown has 1 more Focus next round: once a round, however many do it |
| **Dating**, above 50 | **Head Over Heels** | She holds off 1 more at her post |
| **True Love**, above 75 | **The Crowned Strike** | Once a siege, with 3 of the Crown's Focus at her post: nothing gets past it this round, and the leader's hook ends. The Crown rings |

| | The rule |
|---|---|
| **The Crown's Focus** | 3 a round, and never more than 5 with everything that adds to it |
| **What the siege tells Life** | Its moments, as a battle's: who stood in front of a neighbour (Got Your Back), who stopped it in time (a sally that met something, a Crowned Strike), and, when it's held, who held the wall and who kept the Crown on the last round. Life keeps them to talk about at supper. Trying again keeps what was said |
| **Trying again** | Gives every wall move and the Strike back, with the same bonds |
| **The screen** | Each woman's move on her post (tap it, then the post, where it needs one; **Cancel** to change your mind), and **Crowned Strike** on her post when it's ready |
| **How hard** | The bots measure with no bonds lit, as for every fight, and make the wall moves: the bands are [the power at the walls](#the-power-at-the-walls)' |

## The crowning

At the castle's seal-stone, after the siege (held or let go) and the throne room. Nothing in it is a joke, and the narrator says nothing.

1. **The district gathers** to hear it: the oath is public, never in a back room.
2. **Each of the five gives her word,** one line each.
3. **You swear them,** and hold the Crown to the stone. The seal answers.
4. **For a breath, five others stand where they stand,** and then it's only the five. Nobody explains it.
5. **The five choose a Law.**

The book's own crowning chapter for each party (`party/<n>/crowning`, slice 3) plays around this when the story comes in. Until then
the five's words are the game's own.

## A castle's Law

| | The rule |
|---|---|
| **Where it comes from** | Two kinds of Law, dealt by the castle's seat in its kingdom, each in the words of the first pack law that does it (uma-platform's pieces list, `law/<n>` with `does`), or the game's own ([the realm](realm.md#a-castles-law)) |
| **Who chooses** | The five, for the people who'll live under it |
| **What it does** | The district lives with it: it's pinned to the town's notice board, and the town says it's crowned. The save keeps the Law by its id, and the words are always the pack's. What each kind of Law does in its kingdom is [the realm](realm.md#a-castles-law)'s |

## How it's built

| Piece | Where |
|---|---|
| **The siege's rules** | `packages/rules/battle/siege.ts`: the posts, the waves (`wavesOf`), the round as the wall sees it with the castle's power at it (`roundOf`, `WALLS`), `siegeStep` and the advice the bots use (`adviseFocus`, `adviseSiege`) |
| **In the trip** | `trip.ts`: the drawbridge's fight at the gate (`castleOrder`, `beaten`), `besiege`, `siege`, `to-the-throne` or `let-go`, the throne room's fight (`lieutenantOf`), `to-the-stone` and `crown`. The `rpg` module tells the rest of the game about the siege once, on `to-the-throne` or `let-go` |
| **The screens** | The bridge stands on the gate's drawbridge (`cast.ts`); `apps/web/src/road/Siege.tsx` (the siege and the throne room) and `Crowning.tsx`. The Law's words: `laws.ts` |

**A crowned castle gives** (QR19): its Law, above; **its party crown**, the five's move together, offered in their fights until it's
used, once a road; and **a home**, opened from the crowned town's inn: the inn itself, which keeps its sashes, a teacher who teaches
for a quarter less, and a shop with the charms for half.

**Not built yet:** the home's new places for dates, which are the calendar's (with slice 3,
[#177](https://github.com/luismlorenzana/uma-quest/issues/177)). What a castle's Law does in its kingdom is [the realm](realm.md#a-castles-law).

## The castle defended

> Built with [#197](https://github.com/luismlorenzana/uma-quest/issues/197), from the second review ([the four pillars](pillars.md)): the
> defence is the bigger mode now, where it was a fight on the wall with the gate's own HP.

Once a castle's crowned, its kingdom's outer power comes back for it once: the next time the five are there, never while they're away
(the definition's "Defended", QR18). The crowning leaves it due, so nothing comes on the crowning visit; it comes the first time the five
arrive at that town again, back from Home or setting out once more. A save from before this with the attack already coming keeps it. They hold it as a siege at the castle's own posts.

| | The rule |
|---|---|
| **Where** | The crowned castle's own five posts, on [the siege's](#the-siege) rules: waves shown before they come, the Crown's Focus, holding for **6** rounds |
| **Who comes** | Its kingdom's outer power, by its own hook ([the power at the walls](#the-power-at-the-walls)) |
| **Who holds** | The five, with their wall moves and lit perks ([the five on the walls](#the-five-on-the-walls)). The castle's steward, if one's posted, stands with them as a guest, and so does a guest from its town |
| **The garrison** | When the defence begins, the walls take what they need of the kingdom's stores, **4** rations and **4** materials, shown first on the ledger; every post holds **2** less for each store short ([the kingdom's stores](upkeep.md#the-upkeep)). The castle's own Law holds: the levy makes its gate sturdier |
| **No cracks** | It's the five's own castle: nobody in town is holding a door open for the power |
| **Held** | The power goes home for good |
| **Lost** | Try again, or **let the gate go** and win it back in a short fight against three of them. The story goes on either way |
| **Paid once** | One fight to the rest of the game, `defend/<party>`, costing each of the five 4 Vow as a boss does, with the moments of the walls. Trying again is free |
| **The screen** | The siege's own, with the ledger on the paper that says they've come back |

**How hard,** measured by bots over 200 defences each (`packages/rules/battle/defence.test.ts` keeps each kingdom's between 60% and
95% with the garrison stocked and no steward, and at nothing without the Crown's Focus): the Coral Dominion's 92%, the Ember Throne's
90%, the Fang Thrones' 88%, the Iron Horde's 87%, the Umbral Court's 63%. A little easier than taking a castle, as holding your own
should be.

## Settled while building it

Calls made on 29 December 2026 with [#87](https://github.com/luismlorenzana/uma-quest/issues/87), where the canon or the definition
left something open. The owner can change any of them.

| Call | Why |
|---|---|
| **The siege is the castle taken, played as a defence of five posts** | The canon calls the siege a defence held for its rounds, with Umas on the walls and the gate. The definition's gate, yard and throne become posts, and the walls are the canon's own |
| **A siege is its own small mode, not a battle** | "Holding wins" and the Crown's Focus spent where the line is thinnest are about the whole line, not one fight. It reuses the battle's ideas: a push shown before it lands, and Focus saved for where it counts |
| **Each crack eases its own part of the castle** | The definition says any two make it comfortable and all is a farce; a crack that only nudged one round couldn't do that |
| **Letting a lost defence go still leads to the crowning** | The canon: a lost defence can be accepted while the story goes on. The five's oath is what crowns them |
| **The siege costs 4 Vow, once** | It's the road's biggest fight, a boss's weight in the definition's "Bonds in battle" |
| **A castle offers two of the pack's laws** | The definition's crowning offers "one of two" |
| **The bridge is the gate's hard fight, before the siege** (30 December, [#149](https://github.com/luismlorenzana/uma-quest/issues/149)) | The canon's gate is "a hard fight at the drawbridge", and the definition's first boss holds a bridge and is changed by the first town's three cracks (the Toll Hammer, the Champion's mum, clause four) |
| **Every crack changes the bridge, each its own way; the throne's also changes the Lieutenant** | The definition's "with the three cracks changing it", and the canon's throne crack ("you know her weaknesses already; her best guard owes your Warrior a drink") |
| **The Lieutenant comes after the siege, held or let go** | The siege's last round is already her push. Letting the defence go still goes on, as the canon says; the throne room is where she's faced |
| **The five's Lieutenant is the pack's party `foe`, or dealt by its number** | The engine's party has "the foe with a name who's theirs". Dealt, the first two fives get the Horde's and the Covenant's first, as the first release's bosses were |
| **The castle's two fights start with everybody well** | Coming up from below or through the gate is a fresh start, as the siege is |
| **The castle defended is a siege** (30 December, [#197](https://github.com/luismlorenzana/uma-quest/issues/197)) | The canon's siege is a defence held for its rounds, and the bigger mode should be one mode: the posts, the hook, the wall moves and the stores all play in it now |
| **Its band reaches 19 in 20** | Holding your own castle, with no cracks against you but none for you either, came out a little easier than taking one; that's how it should feel, so the band moved rather than the defence |
| **The castle's power is the five's Lieutenant's** (30 December, [#167](https://github.com/luismlorenzana/uma-quest/issues/167)) | The throne room is hers, and the canon's hooks are real mechanics (`games/quest/foes.md`); sister fives get different sieges |
| **Her leader's post held clean is the siege's Break** | Every hook in a fight ends at a Break, and anybody can do it; on the walls, the one thing anybody can do is hold a post |
| **Her leader adds nothing by herself** | The bots: a leader who also pushed harder made every siege too hard to hold. Her hook is what makes her post matter |
| **The covenant's collector, the faces' three rounds, the chase that starts from nothing, the swap's showing off** | Each tuned by the bots so care holds every power's siege between 3 in 5 and 9 in 10 |
| **The five's wall moves, once a siege each** (30 December, [#168](https://github.com/luismlorenzana/uma-quest/issues/168)) | Each Way does one thing at the walls no other can, as in town (`games/quest/battle.md`); once a siege keeps each a choice of when |
| **The dare's extra hold is 1** | With the wall moves in play the Horde's siege went past 9 in 10; the dare at 1 brings it to 82% |
| **A careful player lets a treasure be taken** | Two rounds without her, with a point more of the Crown's Focus each, costs less than three points to stop it. Stopping it is still there for whoever wants her kept |
