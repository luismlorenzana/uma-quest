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
| **Where it comes from** | The pack's laws (uma-platform's pieces list, `law/<n>`). A castle offers two of them, a different pair for each road, the same pair every time. A pack with fewer than two uses the definition's own: "Tolls are illegal" and "Everyone gets lunch" |
| **Who chooses** | The five, for the people who'll live under it |
| **What it does** | The district lives with it: it's pinned to the town's notice board, and the town says it's crowned. The save keeps the Law by its id, and the words are always the pack's |

## How it's built

| Piece | Where |
|---|---|
| **The siege's rules** | `packages/rules/battle/siege.ts`: the posts, the waves (`wavesOf`), `siegeStep` and the advice the bots use |
| **In the trip** | `trip.ts`: the drawbridge's fight at the gate (`castleOrder`, `beaten`), `besiege`, `siege`, `to-the-throne` or `let-go`, the throne room's fight (`lieutenantOf`), `to-the-stone` and `crown`. The `rpg` module tells the rest of the game about the siege once, on `to-the-throne` or `let-go` |
| **The screens** | The bridge stands on the gate's drawbridge (`cast.ts`); `apps/web/src/road/Siege.tsx` (the siege and the throne room) and `Crowning.tsx`. The Law's words: `laws.ts` |

**A crowned castle gives** (QR19): its Law, above; **its party crown**, the five's move together, offered in their fights until it's
used, once a road; and **a home**, opened from the crowned town's inn: the inn itself, which keeps its sashes, a teacher who teaches
for a quarter less, and a shop with the charms for half.

**Not built yet:** bonds' perks during a siege, and the home's new places for dates, which are the calendar's.

## The castle defended

Once a castle's crowned, its kingdom's outer power comes back for it once: the next time the five are there, never while they're
away (the definition's "Defended", QR18). It's a fight on the castle's own wall.

| | The rule |
|---|---|
| **The gate** | Has its own HP, nine of the attackers' average blows, shown over the fight with the round it's held after |
| **Who comes** | Eight of the outer power, the second four two rounds behind the first. Two in three mean their blows for the gate, and show it like any other blow |
| **Guarding it** | A Heroine guards the gate as she'd guard herself: until her next turn, what comes at it is halved |
| **Held** | Standing when the sixth round ends. At nothing, the wall's lost |
| **Lost** | Try again, or **let the gate go** and win it back in a short fight against three of them. The story goes on either way |
| **Guests** | Whoever the five invited on the road stands on the wall with them, as in any fight |

Careful play holds it about four times in five; with one button it always falls at the wall (`packages/rules/battle/defended.test.ts`).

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
