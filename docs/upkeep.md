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
- **Nothing here ends the game,** nothing drains by the calendar or while the game's closed, and none of it takes a visit or an
  evening.

| Section | Packet | Status |
|---|---|---|
| [The stores](#the-stores) and [the upkeep](#the-upkeep) | [#175](https://github.com/luismlorenzana/uma-quest/issues/175) | Built |
| Gathering: the seat's fields, the castles' mines, stewards and caravans | [#176](https://github.com/luismlorenzana/uma-quest/issues/176) | To build |

## The stores

| Store | A new game starts with | The most it holds | Its fight use | Its bond use |
|---|---|---|---|---|
| **Rations** | 6 | 40 | A rest keeps the five from going hungry; the walls need them | Supper for two |
| **Materials** (ore, timber, hide) | 4 | 40 | Mending the gear; the walls need them | A steward's castle, with gathering ([#176](https://github.com/luismlorenzana/uma-quest/issues/176)) |

The road keeps its own time (`games/quest/battle.md`), so its upkeep is settled at its own beats, the rests and the walls, never at the
calendar's day's end. Life's stores engine still settles every calendar day; Quest's standing order costs nothing a day.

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

## How it's built

| Piece | Where |
|---|---|
| **The kingdom** | `packages/rules/battle/kingdom.ts`: `QUEST_STORES` for Life's `stores` engine and `kingdom`, the engine's module hearing the road's `kingdom/use` and `kingdom/bring` |
| **The numbers** | `packages/rules/battle/upkeep.ts`: `UPKEEP`, every number, apart so the siege and the battle read them without the module |
| **On the road** | `rpg.ts`: the rests, the chest, salvage and wear when a fight's done, the siege's ledger, and `rpg/supper`, `rpg/mend` and `rpg/provision`. `battle.ts` and `blows.ts`: hungry, supper and worn gear in a fight. `siege.ts`: the walls' shortfall (`weak`) |
| **The screens** | The road's line (days, materials, hungry, worn), **Supper for two** after a rest, the smith's **Provisions** and mending (`Shop.tsx`), and the walls' ledger at the gate (`Upkeep.tsx`) |
| **In the game** | The `stores` extension in `apps/web/src/settings.ts` |

## Settled while building it

Calls made on 30 December 2026 with [#175](https://github.com/luismlorenzana/uma-quest/issues/175), where the research left the rule
open. The owner can change any of them.

| Call | Why |
|---|---|
| **Two stores, and the road's gold stays the road's** | The research's rule of two or three stores; a kingdom's coin beside the road's gold would be two purses for one thing |
| **The road eats at its rests, not by the calendar** | The canon's road keeps its own time; its rests are its natural beat, and a calendar day would make the bond half pay for the road |
| **Wear is one step, worn or not** | Gear that wears without breaking, never a spiral; one step is easy to read and easy to put right |
| **The walls take what they need when a siege begins** | The research aims the upkeep at the big fight, and a ledger at the gate means a shortfall is never silent |
| **Ordinary fights bring in no materials** | With a material a fight, the stores filled to their caps with nothing to spend them on; a hard fight or a boss is worth it, and the forge spends more once gathering comes |
