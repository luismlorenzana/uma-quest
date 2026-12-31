# Uma Quest · the seat and the realm

> The place you run: the seat at Mirrorgate, and the castles you crown and give a Law. The canon is uma-canon's `games/quest/index.md`
> ("Four pillars", and "Castles → the realm"), `games/quest/player.md` (the seat, the Five-Crowned Law, the capital courts, the ten
> that wait), `games/quest/homes.md` (the fifty castles) and `games/quest/hub.md` (the hall of the Empty Crown). Where they differ, the
> canon wins. How a castle is taken and crowned is [the siege](siege.md); why this page exists is [the four pillars](pillars.md). The
> desktop page is [realm.html](realm.html).

## The short answer

- **The hall of the Empty Crown is your seat,** and its table shows the realm: five kingdoms, fifty castles, which fives are on their
  roads, which castles are crowned and with what Law, and how many crowns still wait in the Empty Crown. The menu's map shows the same.
- **A castle's Law does what it says,** in that castle's kingdom: tolls gone from its roads, lunch for everybody below ground, a
  cheaper market, schooling, a kinder watch, a levy for the walls. Each kind counts once in a kingdom, so its eight crownings are eight
  different choices.
- **The courts come to the table.** Each week one of the five capital courts sends an envoy, who offers help, presses a claim or asks
  for a promise. None of them can command you, and saying no never costs anything.
- **The kingdom's stores** (rations and materials, what the road eats and the walls need, and the farming and mining that feed them)
  are [the kingdom's stores](upkeep.md), from uma-platform's research ([#461](https://github.com/luismlorenzana/uma-platform/issues/461)).

| Section | Packet | Status |
|---|---|---|
| [The Crown's table](#the-crowns-table) | [#169](https://github.com/luismlorenzana/uma-quest/issues/169) | Built |
| [A castle's Law](#a-castles-law) | [#170](https://github.com/luismlorenzana/uma-quest/issues/170) | Built |
| [The courts](#the-courts) | [#172](https://github.com/luismlorenzana/uma-quest/issues/172) | Built |

## The Crown's table

The hall at the hub (the walk's `seat`) has a table in it, and the way through behind it, **The Crown's table**, opens **the realm**.
**Map** in the menu shows the same realm under its roads. Nothing on it costs a visit or moves the day: it's your own seat.

**Fifty castles, by kingdom.** Each kingdom has ten districts (`games/quest/homes.md`):

| District | Whose | On the table |
|---|---|---|
| **1 to 8** | A five's castle: the kingdom's fives in number order take its seats 1 to 8, unless the pack's party names its castle | Its five's number, and where its road is: **waiting** (no party chat yet), **on the road** (with its beat: road, town, below, the gate, the siege, the throne, the stone), or **crowned** |
| **9** | The border keep: the kingdom's outer power's stronghold | **Held**, by that power, until Act IV |
| **10** | The court keep: the inner power's stronghold | **Held**, the same |

| A crowned castle shows | Read from |
|---|---|
| **Its five** | The trip's party |
| **Its Law** | The trip's `law`, in the pack's words ([below](#a-castles-law)) |
| **Its siege** | **Held**, or **let go** while the story went on |
| **Its defence** | **Coming**, **held**, or **won back** (the castle defended, [the siege](siege.md#the-castle-defended)) |

**The Empty Crown** counts the crowns still in it: fifty, less one for every crowned castle. The ten strongholds' crowns stay in it to
the end (`games/quest/player.md`, "The ten that wait"), so the count never goes below ten in the first release.

| | The rule |
|---|---|
| **Where the realm comes from** | The save only: each five's trip in the `rpg` module. No new save field. The table reads it again whenever it opens |
| **Names** | The pack's places for the kingdoms, districts and strongholds (`court-1` to `court-5` and their academies in the canon's order round the Mirror Sea, `district-1` to `district-50`, ten a kingdom); the map's plain numbers until it has them |
| **The fives** | The pack's parties, by number, each in the kingdom of its home. Without a pack, the canon's layout: fives 1 and 2 the first kingdom's, 3 and 4 the second's, and again each wave of ten. A five that's set out is in its road's kingdom |
| **The menu's map** | The coast lists each kingdom's ten districts with the same states, in place of the plain "Seat / Border keep / Court keep" |
| **Without 3D** | The hub lists the hall with its other doors, and the hall lists the table |

## A castle's Law

At the crowning the five choose a Law for the people who'll live under it ([the siege](siege.md#a-castles-law)). From then on it
holds in that castle's kingdom: on its roads, in its towns, below them and at its walls, for every five that sets out there after it.
A five takes the Laws in force in its kingdom with it when it sets out.

**Six kinds of Law,** each a rule with its own numbers:

| Kind | The game's own words | What it does in its kingdom |
|---|---|---|
| `tolls` | **No tolls** | The toll gate's hands wave the five through: that fight is settled without being fought, and costs no Vow. The toll box is empty |
| `lunch` | **Lunch for all** | Every fight below ground starts with everybody a tenth of her health better, up to full. The town's Packed Lunch is free, once a road |
| `market` | **Open market** | The town's shop sells for a quarter less: its goods, its charms and the armoury's grades. A home's half price for charms still wins where it's lower |
| `schooling` | **Free schooling** | Skills cost a fifth less to learn on its roads. A home's teacher still wins where she's cheaper |
| `watch` | **The kind watch** | Scandal never goes past two in its towns, so nobody ever stops falling for things |
| `levy` | **The levy** | Every siege in the kingdom starts with the gate 3 sturdier (16), and the Crown has 1 more Focus in the first round |

| | The rule |
|---|---|
| **Once a kingdom** | A kind is either law in a kingdom or it isn't. A second castle with the same Law changes nothing more |
| **The two a castle offers** | Dealt from the six by its seat: seat *k* starts at kind 2*k* − 1, in the table's order, and takes the first two that aren't already law in the kingdom. With fewer than two left, any two, in the same order |
| **The words** | A pack law (`law/<n>`, uma-platform's pieces list) names the kind it does in a `does` field; for each kind dealt, the castle offers the first pack law that does it. Where the pack has none, the game's own words above stand in |
| **The save** | Keeps the Law by its id, as now. A Law from before kinds were kept is read by its words: the definition's "Tolls are illegal" is `tolls`, "Everyone gets lunch" is `lunch`, and a pack law with no `does` is words only |
| **Seen** | The crowning shows each choice's kind and what it does under its words; the town's notice board says the Law and what it does; the Crown's table shows each crowned castle's Law and its kind |
| **The game's own words** | One for each kind, the first two the definition's: "Tolls are illegal." (`tolls`), "Everyone gets lunch." (`lunch`), then `law/own-3` to `law/own-6` for the others |
| **The pack** | A law piece's `does` is asked of uma-platform's pieces list ([uma-platform#467](https://github.com/luismlorenzana/uma-platform/issues/467)), and the story lane writes laws of every kind ([#182](https://github.com/luismlorenzana/uma-quest/issues/182)) |

## The courts

Each capital court (`games/quest/homes.md`) can offer help, press a claim or ask for a promise, and none of them can command you or
crown a five (`games/quest/player.md`). So the courts come to the seat.

| | The rule |
|---|---|
| **When** | Once any five has set out, an envoy waits at the Crown's table from the first day of each week (Life's six-day week). The courts take turns, a kingdom a week, in the canon's order |
| **How long** | She waits that week. A new week brings the next court's envoy, and one left unanswered goes home: nothing is lost |
| **What it costs** | Nothing. Hearing her takes no visit and no time |
| **Her words** | The pack's envoy line where it has one (`envoy/<help|claim|promise>/<n>`, asked of the story lane in [#184](https://github.com/luismlorenzana/uma-quest/issues/184)), then the ask in the game's own words; the court's name is the pack's |

**Her ask,** one of three, dealt by the court and the week:

| Ask | What she says | Yes | No |
|---|---|---|---|
| **Help** | The court offers the next road in its kingdom something: **30 gold** in its purse, **a grade of the armoury**, in any of its eleven kinds (armour included) as the week deals it, or **a charm** | It's yours, and the court is owed one favour | Nothing happens |
| **A claim** | Only from a court that's owed one. She asks for the favour back: **30 gold** from the next road in its kingdom, at its town | The favour's paid, and that court's next help comes doubled | The favour stands, and the court sends claims, not help, until it's paid. Nothing else changes |
| **A promise** | She asks one thing of the next road in its kingdom, dealt from five: **open every crack** (the town's three and the way in from below), **let no post fall**, **settle the talker without a fight**, **leave the card game be**, or **bring a guest to the walls** | Kept, when that kingdom's next castle is crowned: the court sends **a charm**. Broken: nothing's lost, and the court says so | Nothing happens |

| | The rule |
|---|---|
| **One at a time** | A court is owed one favour at most, and holds one promise at most. A court that holds a promise offers help, not another promise |
| **In the kingdom's stores** (built with [#198](https://github.com/luismlorenzana/uma-quest/issues/198)) | Help can also be **6 rations** or **4 materials** for the kingdom's stores, each of the five gifts as likely as the others (doubled after a granted claim, as every gift is); a claim asks for **30 gold** or **4 materials** from the kingdom's stores, every other week. Granting a claim the stores can't meet is refused, and refusing it costs nothing as ever |
| **Which ask** | Dealt from the week: a court that's owed asks its claim; otherwise help or a promise, half and half, and help is one of the five gifts, each as likely: gold, a grade, a charm, rations or materials |
| **The purse** | A court's gold waits for the next five to set out in its kingdom, and goes into its road's purse. A granted claim's gold is paid by that five's town when it arrives, never below nothing |
| **The save** | The courts' state is in the `rpg` module: the weeks answered, what's owed and doubled, what's promised and the purse. Her ask is dealt again from the week and that state, never saved. An answer is taken for this week only, Life's. An old save meets this week's envoy at once |
| **Never** | A court that commands, crowns, takes a Heroine, or takes anything back that was given. A crowned castle and its Law are its five's |

## How it's built

| Piece | Where |
|---|---|
| **The realm** | `packages/rules/battle/realm.ts`: `realmOf`, the fifty castles read from the trips; `districtId` for the map's names; `lawsInForce` and `seatOf` |
| **The courts** | `packages/rules/battle/courts.ts`: `envoyOf` (this week's, dealt), `answered`, `kept`; the `rpg/court` command, the purse at set-out and a crowning's promise in `rpg.ts`; what a town owes in `trip.ts`. The envoy is at the top of the table's screen (`Envoy` in `Realm.tsx`) |
| **The Laws** | `packages/rules/battle/laws.ts`: the six kinds, their numbers (`LAW`) and `lawsOffered`. Each is read where it holds: the toll gate in `road.ts` (`waved`), the shop and Scandal in `town.ts`, lunch below ground in `trip.ts` and `battle.ts` (`fed`), schooling in `rpg.ts`'s lessons, the levy in `siege.ts`. The words and the crowning's offer: `apps/web/src/road/laws.ts` and `Crowning.tsx` |
| **The screens** | `apps/web/src/world/Realm.tsx`: the realm list, shared by the table's screen (`/realm`, opened by the hall's way through, `withTable` in `Walk.tsx`) and the menu's map (`Map.tsx`) |

The kingdom's stores, stewards and caravans sit at the same table ([the kingdom's stores](upkeep.md#gathering)).

## Settled while writing it

Calls made on 30 December 2026 with [#166](https://github.com/luismlorenzana/uma-quest/issues/166), where the canon left the rule
open. The owner can change any of them.

| Call | Why |
|---|---|
| **The table is in the hall, and the map shows the same** | The canon's seat is the hall of the Empty Crown; the menu's map is where the player already looks for the realm |
| **The table opens through a way behind it** (30 December, [#169](https://github.com/luismlorenzana/uma-quest/issues/169)) | The walk's places know people and doors, and a door is also what a phone without 3D lists, so the table is reached the same way on every phone |
| **A kingdom's fives take its seats in number order** | The canon's eight castles a kingdom and the fives' waves (`games/quest/index.md`) give each five one castle; number order puts sister fives side by side |
| **A Law holds in its castle's kingdom** | The canon's district lives with it, and a kingdom's roads run through its districts. The definition's first Laws ("Tolls are illegal", "Everyone gets lunch") already reached the roads |
| **Six kinds, each once a kingdom** | Eight crownings a kingdom: with each kind counted once, every crowning is a real choice, and the last ones are the hardest |
| **The courts take turns, one a week** | One envoy at a time keeps the seat a short stop on the way out, never a chore |
| **Saying no costs nothing** | The courts command nobody (`games/quest/player.md`), and a no is never punished anywhere in Quest |
| **A five takes the Laws in force when it sets out** (30 December, [#170](https://github.com/luismlorenzana/uma-quest/issues/170)) | One moment to read them keeps a road the same from its first screen to its walls, and a five's own crowning changes the roads after it, never its own |
| **The words name their kind** | A Law's words and what it does can't disagree: a pack law says which kind it is, and the game's own words stand in for any kind it hasn't written |
