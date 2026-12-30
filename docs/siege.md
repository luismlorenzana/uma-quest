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

At the castle's seal-stone, after the siege, held or let go. Nothing in it is a joke, and the narrator says nothing.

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
| **In the trip** | `trip.ts`: `besiege`, `siege`, `to-the-stone`, `let-go` and `crown`, after the gate. The `rpg` module tells the rest of the game once, on `to-the-stone` or `let-go` |
| **The screens** | `apps/web/src/road/Siege.tsx` and `Crowning.tsx`, opened from the castle's gate. The Law's words: `laws.ts` |

**Not built yet:** the castle defended later in the story (the definition's "Defended", when the power comes back once), the party
crown's move once a road, the home a crowned castle gives (an inn, a teacher, a shop), and bonds' perks during a siege.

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
