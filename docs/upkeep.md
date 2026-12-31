# Uma Quest · the kingdom's stores

> The upkeep of the place you run, and the gathering that feeds it. The research behind it is uma-platform's
> `docs/ecosystem/place.md` ([#461](https://github.com/luismlorenzana/uma-platform/issues/461)); the canon gives the direction in
> `games/quest/index.md` ("Four pillars": the place you run, and "What feeds what") and `games/quest/battle.md` (the road keeps its own
> time). The stores are kept by Life's shared stores engine ([uma-platform#463](https://github.com/luismlorenzana/uma-platform/issues/463)),
> with Quest's own names and numbers. Why it exists is [the four pillars](pillars.md). The desktop page is [upkeep.html](upkeep.html).

## The short answer

- **The kingdom keeps two stores: rations and materials.** The road's gold stays the road's, as ever.
- **The five eat on the road.** Each rest (the campfire, the kettle below, a night at the inn) eats a day's rations, and the road
  shows how many days are left. With nothing to eat they go hungry: a little down at the start of each fight until they eat.
- **Supper for two at a rest** is a day's rations more: the two start the next fight a little readier, and it's something Life
  keeps for them to talk about.
- **Gear and weapons wear without breaking.** Every fight wears them a step; worn, every hit is a little softer and every blow a
  little harder, until a smith mends them with materials.
- **The walls need stores.** Before a siege the castle's gate shows what the walls need and what's there; each store that's short
  makes every post hold less. Never nothing.
- **What feeds it is gathered the old way:** the seat's fields grow rations on the seasons, better seed each harvest; a mine under each
  kingdom's crowned castles digs materials, deeper with each crowning; a Heroine posted as a castle's steward lets its mine go deeper
  and has a word for you when you're back; caravans bring each kingdom's share after six days. One action at the Crown's table
  gathers it all, and the forge spends materials on the armoury.
- **Nothing here ends the game,** nothing drains by the calendar or while the game's closed, and none of it takes a visit or an
  evening.

| Section | Packet | Status |
|---|---|---|
| [The stores](#the-stores) and [the upkeep](#the-upkeep) | [#175](https://github.com/luismlorenzana/uma-quest/issues/175) | Built |
| [Gathering](#gathering): the seat's fields, the castles' mines, stewards and caravans | [#176](https://github.com/luismlorenzana/uma-quest/issues/176) | Built |

## The stores

| Store | A new game starts with | The most it holds | Its fight use | Its bond use |
|---|---|---|---|---|
| **Rations** | 6 | 40 | A rest keeps the five from going hungry; the walls need them | Supper for two |
| **Materials** (ore, timber, hide) | 4 | 40 | Mending the gear; the walls need them; the forge | [Forging together](#forging-together) at a crowned castle's home, a moment two of its five share; a steward's castle, and her word when you're back |

The road keeps its own time (`games/quest/battle.md`), so its upkeep is settled at its own beats, the rests and the walls, never at the
calendar's day's end. Quest's stores settle at that beat in Life's own engine (uma-life 5.12, `beat`): a rest settles the `rest`
order, a day's rations, with `stores/settle`, and nothing is paid at the calendar's day's end (built with
[#212](https://github.com/luismlorenzana/uma-quest/issues/212)).

## The upkeep

| | The rule |
|---|---|
| **A rest** | The campfire on the road, the kettle below, or a night at the inn (the ladder up). The five eat **1** ration. The kettle is one rest a visit to its floor: sitting again before the next fight eats nothing more |
| **Days left** | Rations, a day a rest, on the road's line at the top |
| **Hungry** | A rest with nothing to eat: every fight after it starts with everybody **a tenth** of her health down, two tenths after two rests in a row. The next rest with rations ends it |
| **Supper for two** | At a rest, once, before the next fight: pick two of the five. **1** ration more; each starts the next fight with **1** more Focus, and Life hears it as something they shared |
| **Wear** | Every road fight wears the kingdom's gear a step, the first time it's won. From **6** it's worn: hits **5%** softer, blows **5%** harder. Never worse |
| **Mending** | At any smith (a town's, or a crowned castle's home): **3** materials, and the wear's gone |
| **Salvage** | A road's first win of a hard fight brings in **1** material, a boss **2**; its chest has **2** rations and **1** material |
| **Buying** | At a town's shop, with the road's gold: a ration **4**, a material **6** |
| **The walls** | When a siege begins they take **4** rations and **4** materials, as much as there is. For each store that's short, every post holds **2** less. The castle's gate shows the ledger first |

**How much it asks,** by the simulation in `packages/rules/battle/kingdom.test.ts`: a road has three rests, two suppers, nine fights (one
hard, two bosses), a mend and a siege. A careful player who buys at the town what the rest of the road needs, and the next road's
first rest, is never hungry and never short at the walls, spends at most 60 of the road's gold on it, and never reaches either cap. A
player who never buys goes hungry and short, and plays on: the walls hold less, never nothing.

## Gathering

> Built with [#176](https://github.com/luismlorenzana/uma-quest/issues/176). Every amount builds up in game days, never in real time,
> and only one action, **Gather** at the Crown's table, brings it in. Gathering takes no visit and no evening.

| | The rule |
|---|---|
| **The seat's fields** | Open from the first day. **2** rations a day, building up to **12**; nothing grows in the fourth season. Each harvest (a gathering with rations in the fields) betters the seed a step: **1** ration a day more each step, **2** at most |
| **A kingdom's mine** | Under its crowned castles, opened with its first crowning. A level for each crowned castle there; **1** material a day, holding as many as it has levels. It stops going deeper at level **2**, and again at **5**, until there's a steward for each stop passed |
| **Stewards** | Post one of a crowned five as her castle's steward, one a castle, and one castle each. She counts for her kingdom's mine, a caravan can go with her, and when the five come back to her castle's town she has a word for you (the pack's `road/castle/steward/<n>`, or the game's own). Bring her home whenever she isn't away |
| **Caravans** | Sent from the table to a kingdom with a crowned castle, with one of its stewards, one a kingdom at a time. Back after **6** days with **2** rations and **2** materials. Never fails |
| **A steward's rest** (built with [#198](https://github.com/luismlorenzana/uma-quest/issues/198)) | Home from her **3**rd caravan, a steward wants a rest: she comes home for **6** days (the table says so), and another of her five can take her place meanwhile. Rested, she can be posted again. Her mine keeps what it's dug; only its stops wait for a steward |
| **Gather** | One action at the Crown's table: the fields, every mine and every caravan that's back. Nothing else brings anything in: the kingdom's rules refuse Life's own open, add, send and spend |
| **The forge** | At a smith, a grade can be raised with materials instead of gold: **2**, and one more for each grade the kind already has |
| **Forging together** | At a crowned castle's home, two of its own five can work that raise together ([below](#forging-together)) |

**How much it brings,** by the simulation in `packages/rules/battle/gathering.test.ts`: a year of 120 days, a castle crowned a week,
stewards posted and caravans sent as they come, gathering once a week, and each crowned castle's defence taking its walls' 4 and 4
when the next road from its kingdom sets out (measured again with [#213](https://github.com/luismlorenzana/uma-quest/issues/213)). With
a road a week, fifteen defences in the year, the five go hungry once, the walls are short three times (in the first weeks, before the
mines) and never at a defence, the stores are never full, and what's over a reserve goes to the forge (some thirty-five grades in the
year). The fourth season, with the fields resting, takes the rations down to nothing by the year's end. With three roads a week the
gathering can't keep up alone, and the shop makes up the rest; nothing ends.

**Not built:** Life's gifts from the harvest. A gift in Life costs nothing and fills no bar, and paying for one from the stores would
make it a price, which the canon's bonds never are (`pages/bonds.md`).

## Forging together

> Built with [#213](https://github.com/luismlorenzana/uma-quest/issues/213), from the alignment audit: rule 1 of uma-platform's
> `docs/ecosystem/place.md` gives every store a bond use and a fight use, and materials had none in play.

| | The rule |
|---|---|
| **Where** | A crowned castle's home shop, at its forge (the inn's **The home shop**) |
| **Who** | Two of that castle's own five: **Two at the forge** picks them, and the materials raise becomes **Raise together** |
| **What it costs** | The raise and nothing more: **2** materials, and one more for each grade the kind already has |
| **What it gives** | The grade, as any raise, and a moment the two shared (`shared-forge`, as supper for two's `shared-supper`), told in the next fight they're both in, so Life keeps it to talk about. Told once |
| **Never** | A gift: the canon's gifts never fill the bar (`pages/bonds.md`). A shared moment is how rations already reach bonds |

## How it's built

| Piece | Where |
|---|---|
| **The kingdom** | `packages/rules/battle/kingdom.ts`: `QUEST_STORES` for Life's `stores` engine and `kingdom`, the engine's module, hearing the road's takes and finds as uma-life 5.12's own `stores/take` and `stores/add` events (`use` and `bring`), and its rests as `stores/settle` |
| **Forging together** | `rpg.ts`: `rpg/forge` with `together`, and `forged` until the next fight they're both in; `battle.ts` tells the `shared-forge` moment. The home shop's **Two at the forge** (`Shop.tsx`) |
| **The numbers** | `packages/rules/battle/upkeep.ts`: `UPKEEP`, every number, apart so the siege and the battle read them without the module |
| **On the road** | `rpg.ts`: the rests, the chest, salvage and wear when a fight's done, the siege's ledger, and `rpg/supper`, `rpg/mend` and `rpg/provision`. `battle.ts` and `blows.ts`: hungry, supper and worn gear in a fight. `siege.ts`: the walls' shortfall (`weak`) |
| **The screens** | The road's line (days, materials, hungry, worn), **Supper for two** after a rest, the smith's **Provisions** and mending (`Shop.tsx`), and the walls' ledger at the gate (`Upkeep.tsx`) |
| **Gathering** | `kingdom.ts`: the fields and a mine and a caravan for each kingdom in `QUEST_STORES`, `GATHER` (in `upkeep.ts`), `mineDepth`, and the kingdom's own `stores/steward` and `stores/caravan`; the seed and the mines' depth at each day's end; the forge's materials in `rpg.ts` |
| **Gathering's screens** | The kingdom's stores at the Crown's table (`KingdomStores` in `Realm.tsx`): what's in and ready, **Gather**, each crowned castle's steward and caravan; the forge's **Raise · materials** in the shop; a steward's word at her castle's inn |
| **In the game** | The `stores` extension in `apps/web/src/settings.ts` |
| **The year's simulation** | `packages/rules/battle/stores-sim.ts` (`simulateYear`), used by the tests and by the design export's chart of the stores over a year (`pnpm design:export`, `design.ts`) |

## Settled while building it

Calls made on 30 December 2026 with [#175](https://github.com/luismlorenzana/uma-quest/issues/175), where the research left the rule
open. The owner can change any of them.

| Call | Why |
|---|---|
| **Two stores, and the road's gold stays the road's** | The research's rule of two or three stores; a kingdom's coin beside the road's gold would be two purses for one thing |
| **The road eats at its rests, not by the calendar** | The canon's road keeps its own time; its rests are its natural beat, and a calendar day would make the bond half pay for the road |
| **Wear is one step, worn or not** | Gear that wears without breaking, never a spiral; one step is easy to read and easy to put right |
| **The walls take what they need when a siege begins** | The research aims the upkeep at the big fight, and a ledger at the gate means a shortfall is never silent |
| **Rations from the fields, materials from the castles** (30 December, [#176](https://github.com/luismlorenzana/uma-quest/issues/176)) | With caravans and mines bringing rations too, the stores sat full; this way each store has one place it grows, and a road a week is fed by the seat |
| **A mine holds as many as its levels** | At a level's worth of materials a day, a year's mines would have finished the armoury on their own; holding a level's worth keeps a week's gathering in proportion |
| **A caravan goes with a steward** | The research's choice is where and whom to send; a steward is the castle's own, so posting her is what opens the road home |
| **Ordinary fights bring in no materials** | With a material a fight, the stores filled to their caps with nothing to spend them on; a hard fight or a boss is worth it, and the forge spends more once gathering comes |
| **A shared moment, not a gift** (31 December, [#213](https://github.com/luismlorenzana/uma-quest/issues/213), the audit's) | Quest's own page refuses gifts paid from the stores (`pages/bonds.md`: a gift never fills the bar), and a shared moment is how rations already reach bonds |
| **At the castle's home** | That's where a crowned five comes back, and where its steward is |
| **The defence charged on the next road from its kingdom** | That's when play brings the five back to it |
| **Told in the next fight they're both in** | Life hears moments only from a fight's report, as supper for two's; a fight without one of the two isn't theirs to tell |
| **The road's takes and finds are Life's own events** | uma-life 5.12 takes what there is and counts a short store as settling does, so Quest's own copy of it went |
