# Uma Quest · the kingdom's stores

> The upkeep of the place you run, and the gathering that feeds it. The research behind it is uma-platform's
> `docs/ecosystem/place.md` ([#461](https://github.com/luismlorenzana/uma-platform/issues/461)); the canon gives the direction in
> `games/quest/index.md` ("Four pillars": the place you run, and "What feeds what") and `games/quest/battle.md` (the road keeps its own
> time). The stores are kept by Life's shared stores engine ([uma-platform#463](https://github.com/luismlorenzana/uma-platform/issues/463)),
> with Quest's own names and numbers. The castles' posts and the garrisons' meal are the base's and the farm's calls A1, A2 and E1 of
uma-platform's `docs/ecosystem/pillars.md`, the owner's word of 31 December. Why it exists is [the four pillars](pillars.md). The
desktop page is [upkeep.html](upkeep.html).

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
- **Each crowned castle's granary, smithy, watchtower, chapel and barracks take a post each,** one of its own five beside the
  steward. She works three days and rests the fourth. A posted facility draws its store at the day's end (rations for the granary and
  the barracks, materials for the smithy, the watchtower and the chapel) and goes dark when the store's short. What a castle's posts
  keep is what it can build ([the siege](siege.md)).
- **The garrisons eat at the seat every day:** a ration for every eight crowned castles. The realm's farms grow more in the seat's fields
  for every four, so gathering feeds them and leaves the granaries and barracks something to draw. Hungry garrisons hold their castles
  less well.
- **Nothing here ends the game,** nothing drains while the game's closed, and none of it takes a visit or an evening. The road's own
  upkeep keeps the road's time; the seat's settles at the calendar's day's end.

| Section | Packet | Status |
|---|---|---|
| [The stores](#the-stores) and [the upkeep](#the-upkeep) | [#175](https://github.com/luismlorenzana/uma-quest/issues/175) | Built |
| [Gathering](#gathering): the seat's fields, the castles' mines, stewards and caravans | [#176](https://github.com/luismlorenzana/uma-quest/issues/176) | Built |
| [Posts](#posts) and [the garrisons](#the-garrisons): the castles' facilities, the daily draw, the garrisons' meal and the realm's farms | [#247](https://github.com/luismlorenzana/uma-quest/issues/247) | Built |

## The stores

| Store | A new game starts with | The most it holds | Its fight use | Its bond use |
|---|---|---|---|---|
| **Rations** | 6 | 80 | A rest keeps the five from going hungry; the walls need them; the garrisons, the granaries and the barracks | Supper for two |
| **Materials** (ore, timber, hide) | 4 | 80 | Mending the gear; the walls need them; the forge; the smithies, watchtowers and chapels | A steward's castle, and her word when you're back |

The road keeps its own time (`games/quest/battle.md`), so its upkeep is settled at its own beats, the rests and the walls, never at the
calendar's day's end. The seat's is the calendar's: at each day's end the garrisons eat and the posted facilities draw
([posts](#posts)). Life's stores engine settles every calendar day; Quest's standing order costs nothing a day, and the seat's upkeep is
the kingdom's own, after it.

## The upkeep

| | The rule |
|---|---|
| **A rest** | The campfire on the road, the kettle below, or a night at the inn (the ladder up). The five eat **1** ration |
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
| **The realm's farms** (built with [#247](https://github.com/luismlorenzana/uma-quest/issues/247)) | **1** ration a day more in the seat's fields for every **4** crowned castles, rounded up, in every season; the fields hold a week (**6** days) of it more |
| **A kingdom's mine** | Under its crowned castles, opened with its first crowning. A level for each crowned castle there; **1** material a day, holding **2** for each level it has. It stops going deeper at level **2**, and again at **5**, until there's a steward for each stop passed |
| **Stewards** | Post one of a crowned five as her castle's steward, one a castle, and one castle each; never one who keeps a facility ([posts](#posts)). She counts for her kingdom's mine, a caravan can go with her, and when the five come back to her castle's town she has a word for you (the pack's `road/castle/steward/<n>`, or the game's own). Bring her home whenever she isn't away |
| **Caravans** | Sent from the table to a kingdom with a crowned castle, with one of its stewards, one a kingdom at a time. Back after **6** days with **2** rations and **2** materials. Never fails |
| **A steward's rest** (built with [#198](https://github.com/luismlorenzana/uma-quest/issues/198)) | Home from her **3**rd caravan, a steward wants a rest: she comes home for **6** days (the table says so), and another of her five can take her place meanwhile. Rested, she can be posted again. Her mine keeps what it's dug; only its stops wait for a steward |
| **Gather** | One action at the Crown's table: the fields, every mine and every caravan that's back |
| **The forge** | At a smith, a grade can be raised with materials instead of gold: **2**, and one more for each grade the kind already has |

**How much it brings,** by the simulation in `packages/rules/battle/gathering.test.ts`: a year of 120 days, a castle crowned a week
(each five its own five women), stewards posted and caravans sent as they come, the garrisons eating every day, gathering once a week.
With a road a week nobody goes hungry, the garrisons neither, the walls are short at most twice (in the first weeks, before the mines),
the stores are never full, and what's over a reserve goes to the forge (some eighty grades in the year with nothing posted). With three
roads a week the gathering can't keep up alone, and the shop makes up the rest; nothing ends. With the posts, [below](#posts).

**Not built:** Life's gifts from the harvest. A gift in Life costs nothing and fills no bar, and paying for one from the stores would
make it a price, which the canon's bonds never are (`pages/bonds.md`).

## Posts

> Built with [#247](https://github.com/luismlorenzana/uma-quest/issues/247), from the base's calls A1 and A2 (uma-platform's
> `docs/ecosystem/pillars.md`): the women run the place, and a staffed facility is active.

Every crowned castle has five facilities, and each takes a post: one woman who keeps it. They're at the Crown's table, under the
castle's steward and caravan.

| Facility | Draws, a day she works it |
|---|---|
| **Granary** | **1** ration |
| **Smithy** | **1** material |
| **Watchtower** | **1** material |
| **Chapel** | **1** material |
| **Barracks** | **1** ration |

| | The rule |
|---|---|
| **Who** | One of the castle's own five, as its steward is. A woman holds one post in the realm: a facility or a steward's, never both, never two. A steward resting from her caravans can't take one |
| **Three days on, a day's rest** | She works **3** days at her post, then rests the **4**th, and is back on the 5th by herself: nothing waits on a tap. A day off her post (brought home, or not yet posted again) is a rest, so bringing her home and back the same day changes nothing |
| **The draw** | At the day's end, after the garrisons eat, each posted facility whose woman worked that day draws its store: castle by castle in the order their fives set out, each castle's in the table's order |
| **Dark** | A facility whose store comes up short at the draw goes dark: it takes nothing, and her day doesn't count towards her three. It lights again as soon as the store has enough, and draws at the next day's end. The table says so on the facility |
| **What a post keeps** | A facility that's posted and not dark is kept, her day of rest included (rotation, never punishment). What a castle's posts keep decides what it can build for its defence ([the siege](siege.md)) |
| **The table** | Each crowned castle lists its five facilities, each with a picker of its own five who hold no other post, and how it stands: **Day 1 of 3** to **Day 3 of 3**, **Resting today**, or **Dark: no rations** (or materials). Over them, what each day takes: the garrisons' meal and the posts' draw |

## The garrisons

> Built with [#247](https://github.com/luismlorenzana/uma-quest/issues/247), from the farm's call E1: every game settles its stores at
> the day's end, and Quest adds the crowned castles' garrisons. The road keeps eating at its rests.

| | The rule |
|---|---|
| **The meal** | At each calendar day's end the garrisons eat at the seat: **1** ration for every **8** crowned castles, rounded up (1 to 8 castles eat 1, 9 to 16 eat 2, and the forty a realm can crown eat 5). Nothing eats before the first crowning |
| **What feeds it** | [The realm's farms](#gathering): **1** ration a day more in the seat's fields for every **4** crowned castles, in every season. Gathered each week, they feed the garrisons twice over; the rest is the granaries' and the barracks' |
| **Hungry** | A day's end with too little to eat takes what there is, and the garrisons go hungry, counted in days in a row until a day's end they're fed. While they're hungry, a crowned castle's defence holds as though one more store were short: every post **2** less ([the walls](#the-upkeep)). The table says so |

**How much the posts take,** by the same year (`packages/rules/battle/posts.test.ts`, `simulateYear(1, { posts: true })`): each week, after
gathering, a careful player keeps back the next road's stores and a week of the garrisons' meal, and posts as many facilities as
what's over can draw for the week, castle by castle. With a road a week the garrisons never go hungry, the posts keep at least four
facilities lit on an average day and five or more in the late weeks, fewer than one facility-day in ten goes dark, and the
forge still has a share (some forty grades). With nothing posted the stores never sit at their caps.

## How it's built

| Piece | Where |
|---|---|
| **The kingdom** | `packages/rules/battle/kingdom.ts`: `QUEST_STORES` for Life's `stores` engine and `kingdom`, the engine's module hearing the road's `kingdom/use` and `kingdom/bring` |
| **The numbers** | `packages/rules/battle/upkeep.ts`: `UPKEEP`, every number, apart so the siege and the battle read them without the module |
| **On the road** | `rpg.ts`: the rests, the chest, salvage and wear when a fight's done, the siege's ledger, and `rpg/supper`, `rpg/mend` and `rpg/provision`. `battle.ts` and `blows.ts`: hungry, supper and worn gear in a fight. `siege.ts`: the walls' shortfall (`weak`) |
| **The screens** | The road's line (days, materials, hungry, worn), **Supper for two** after a rest, the smith's **Provisions** and mending (`Shop.tsx`), and the walls' ledger at the gate (`Upkeep.tsx`) |
| **Gathering** | `kingdom.ts`: the fields and a mine and a caravan for each kingdom in `QUEST_STORES`, `GATHER` (in `upkeep.ts`), `mineDepth`, and the kingdom's own `stores/steward` and `stores/caravan`; the seed and the mines' depth at each day's end; the forge's materials in `rpg.ts` |
| **Gathering's screens** | The kingdom's stores at the Crown's table (`KingdomStores` in `Realm.tsx`): what's in and ready, **Gather**, each crowned castle's steward and caravan; the forge's **Raise · materials** in the shop; a steward's word at her castle's inn |
| **Posts and the garrisons** | `kingdom.ts`: `stores/post`, the day's end (`kept`: the garrisons' meal, each post's draw, dark and the three days on), `postStatus`, `keptFacilities`, `dailyUpkeep`, `garrisonMeal`, `realmFarms` and `fieldsCap`; the numbers are `FACILITIES` and `ROTA` in `upkeep.ts`. Hungry garrisons at the castle defended: `rpg.ts` |
| **Their screens** | Each crowned castle's facilities at the Crown's table (`CastlePosts` in `Realm.tsx`), with what each day takes and the garrisons' hunger over them |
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
| **A facility's post is one of its castle's own five** (31 December, [#247](https://github.com/luismlorenzana/uma-quest/issues/247)) | As its steward is: the castle's household is its five, and choosing which of them keeps what is the decision. Five women and six posts mean one stays empty, or the steward stays home |
| **Her rest comes round by itself** | Place rule 3, nothing waits on a tap, and rule 8, rotation never punishment: she's back on the fifth day without being posted again, and a day off her post counts as her rest so a post can't be kept without one |
| **A resting post still keeps its facility** | A day's rest that took a castle's defences away would be a punishment; it saves the day's draw instead |
| **A dark day isn't one of her three** | She can't work without the store; her three days are days the facility ran |
| **The garrisons eat a ration for every eight castles; the realm's farms grow one for every four** | A ration a castle a day would have eaten forty a day by the end, ten times the seat's fields. Growing the farms with the castles keeps E1's daily meal real (the store drains every day, and a week unfed goes hungry) and leaves the castles' lands a surplus for their granaries and barracks |
| **The realm's farms grow in the fourth season** | Only the seat's own fields rest; with the realm's resting too, every winter would starve the garrisons of a large realm |
| **The stores hold 80, and a mine two for each level** | With a road a week the posts had nowhere to draw from: the stores sat at 40 and a mine's level's worth left about one facility lit. Doubled, a careful player keeps a castle's worth lit and the forge its share |
| **Hungry garrisons count as a store short at the castle defended** | Place rule 5, a shortfall weakens a step at a time; the walls' shortfall is the step a player already reads at the gate |
