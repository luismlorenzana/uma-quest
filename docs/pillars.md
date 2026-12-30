# Uma Quest · the four pillars

> Quest's review for M4, the pillars: each of the canon's four pillars set against this game's docs and its code. The first round
> ([#166](https://github.com/luismlorenzana/uma-quest/issues/166)) found the gaps and filed #167 to #174; this is the second round
> ([#196](https://github.com/luismlorenzana/uma-quest/issues/196), 30 December 2026), against main as built, played with the build's
> playthrough and screen check. The canon is uma-canon's `games/quest/index.md` ("Four pillars", and
> "What feeds what") and `pages/index.md` ("Four pillars"); where they differ from anything here, the canon wins. The plan is
> uma-platform's roadmap, "The pillars (M4)". The desktop page is [pillars.html](pillars.html).

## The short answer

- **All four pillars are built and play as Quest's own.** The fight was deep already; the first round made the siege the ten powers'
  own, gave the place you run a table, Laws, courts and stores, and put Vow on Quest's own pace.
- **The two gaps this round found are built:** [#197](https://github.com/luismlorenzana/uma-quest/issues/197), a crowned castle's
  defence is a siege at its own posts, held from its garrison's stores; and [#198](https://github.com/luismlorenzana/uma-quest/issues/198),
  the courts and the stewards trade in the kingdom's stores. **Every pillar is built and its own, and none has a gap left for M4:
  Quest has reached M4's stop.**
- **What's left of the fight and bonds is the story's,** in M5: ten side by side, a pair's Herald, the Queens
  ([#88](https://github.com/luismlorenzana/uma-quest/issues/88)), and the academies and dates at a crowned castle
  ([#177](https://github.com/luismlorenzana/uma-quest/issues/177)).
- **Uma Design charts all four** from `pnpm design:export`: the fight's bodies, win rates and growth; the bigger mode's waves and each
  power's siege; Vow's costs and its refill on Quest's own tuning; and the kingdom's stores over a year.

| Pillar | Its docs | What plays | The biggest gaps |
|---|---|---|---|
| **The fight** | **Deep:** [the definition](rpg/definition.md), [the ten powers](foes.md), [the road](road.md), with numbers and the bots' bands | All of it on the road, with tests: forty roads dealt from five, every boss's hook, the hardest telling | None in M4. Acts II to IV start from the story ([#88](https://github.com/luismlorenzana/uma-quest/issues/88)) |
| **The bigger mode** | **Deep:** [the siege](siege.md): ten powers at the walls, the five's wall moves and bonds, the walls' ledger, the castle defended | The siege, measured per power (69% to 89% for a careful player, 100% with two cracks), and a crowned castle's defence at its own posts (63% to 92%) | None in M4: the defence became a siege with [#197](https://github.com/luismlorenzana/uma-quest/issues/197) |
| **The place you run** | **Deep:** [the seat and the realm](realm.md), [the kingdom's stores](upkeep.md) | The Crown's table, six kinds of Law, the courts in gold and in stores, rations and materials, fields, mines, stewards in rotation and caravans, the forge, a castle's garrison | None in M4: the courts and stewards came into the stores with [#198](https://github.com/luismlorenzana/uma-quest/issues/198) |
| **Bonds** | **Precise:** [the week](life.md), [chapters](story.md), the definition's "Bonds in battle" | Life's road on the Crownwheel, Vow on Quest's own pace, perks in battle and on the walls, supper for two, the tourney, a steward's word | The academies and dates at a crowned castle are slice 3's ([#177](https://github.com/luismlorenzana/uma-quest/issues/177)) |

## How it was reviewed

Each pillar was read in the canon (`games/quest/index.md`, "Four pillars" and "What feeds what"; `player.md`, `hub.md`, `homes.md`,
`power.md`, `battle.md`, `foes.md`; the shared `pages/bonds.md` and `pages/combat.md`), then in `docs/`, then in the code on main:
`packages/rules/battle` and `apps/web/src`. The build's playthrough (the first ten minutes, 0 faults) and screen check (52 screens at
every size, 0 faults) were run, and the dev road's jumps (`/rpg/road?dev=1&jump=siege`) to see the siege, the table and the courts in
the preview. A doc's claim counted for nothing until the code showed it.

## The fight

**Built and reachable:** the whole battle; ten hooks and a road fight for each power; a road dealt for each of the forty fives from its
kingdom's, by its side of the pair and its wave ([the road](road.md#each-fives-own-road)); a bridge and the five's own Lieutenant at every
castle; growing, the armoury, charms and the forge; losing and trying again; the hardest telling's second trick
([the definition](rpg/definition.md#losing-and-how-hard-it-is)); the kingdom's upkeep in every fight (hungry, supper, worn gear).

**Built, started by the story:** ten side by side and a pair's Herald (Act III). **Not built:** the Queens and allies called in
(Act IV). Both are slice 3's.

**The gaps, ranked:** none worth an M4 packet. The dungeon is the kingdom's, the same for its eight fives, on purpose: it teaches one
trick and one hook the same way ([the road](road.md), "Settled while building the road").

**Its own:** shields and Breaks, Focus saved for one turn, a visible order, hooks as rules. Never a light passed down a chain, never a
grid (`pages/combat.md`, "Keep them apart").

## The bigger mode

**Built and reachable:** the siege at the castle's five posts, held for its rounds; each castle's power at the walls by its own hook
([the power at the walls](siege.md#the-power-at-the-walls)); each Way's wall move and the five's lit perks
([the five on the walls](siege.md#the-five-on-the-walls)); the cracks, the levy, and the walls' ledger of the kingdom's stores
([the kingdom's stores](upkeep.md#the-upkeep)); the crowning and its Law.

**The gaps, ranked:**

1. **A crowned castle's defence is still a plain fight on the wall.** When its kingdom's outer power comes back, the five fight at the
   gate with its own HP: none of the siege's posts, hook, wall moves or the kingdom's stores. The canon's siege is a defence held for
   its rounds, so the defence should be one. → [#197](https://github.com/luismlorenzana/uma-quest/issues/197),
   [the castle defended](siege.md#the-castle-defended).

**Its own:** a defence held at posts, the Crown's Focus where the line is thinnest, holding wins. Never the Farm's two fronts with its
Leaders, never ship stations under orders (`pages/index.md`, "Four pillars").

## The place you run

**Built and reachable:** the Crown's table in the hall at the seat and on the menu's map ([the Crown's table](realm.md#the-crowns-table));
six kinds of Law, each a rule in its kingdom ([a castle's Law](realm.md#a-castles-law)); an envoy from the courts each week
([the courts](realm.md#the-courts)); two stores, rations and materials, eaten at the road's rests, taken by the walls, worn and mended
([the upkeep](upkeep.md#the-upkeep)); the seat's fields, a mine under each kingdom's crowned castles, stewards, caravans, one action to
gather, and the forge ([gathering](upkeep.md#gathering)).

**The gaps, ranked:**

1. **The courts and the stewards trade in gold, never in the stores, and a steward never rests.** The research asks that the women run
   the place in rotation, never punishment, and the courts' help and claims are the seat's other economy. →
   [#198](https://github.com/luismlorenzana/uma-quest/issues/198), [the courts](realm.md#the-courts) and
   [gathering](upkeep.md#gathering).

**Its own:** a seat you hold among free courts, castles crowned by oath and given a Law, a kingdom fed by fields and mines on the old
roads. Never a mayor's desk and city budget, never a ship's rooms and ports.

## Bonds

**Built and reachable:** Life's road on the Crownwheel (visits, evenings, dates, festivals, tiers, weddings, endings); Vow drawn down by
fights and refilled on Quest's own pace ([Vow, on Quest's own pace](life.md#vow-on-quests-own-pace)); the rest day's tourney as an outing
with whoever rides it; the four perks in battle and on the walls; supper for two on the road, and the moments every fight and siege
tells Life; a steward's word when her five come back.

**The gaps, ranked:** none worth an M4 packet. The academies and dates at a crowned castle's home are Act II's places and need a shared
map change and the story's date cards: slice 3, [#177](https://github.com/luismlorenzana/uma-quest/issues/177).

**Its own:** an oath renewed, which the road draws down and a night fills, on the Crownwheel's six-day week. Never the Farm's city
days, never crew life on the Captain's Calendar.

## What Uma Design charts

`pnpm design:export` writes `.cache/design/design.json` from the rules (`packages/rules/battle/design.ts`), never typed by hand:

| Pillar | Charts |
|---|---|
| **The fight** | Each Way at level 1; how often a road fight of five is won, by how it's played; HP as the Crown's level grows; skill points to learn; how much a fight teaches by the road's rank |
| **The bigger mode** | What comes at each post, round by round; how often the walls hold by where the Crown's Focus goes; how often a careful player holds each power's siege, with no cracks and with two |
| **Bonds** | What a fight costs in Vow; what time together gives her Vow, Quest's own against the shared table |
| **The place you run** | The kingdom's stores over a year with a road a week (`stores-sim.ts`, the stores engine's own days) |

## The packets

| Packet | Pillar | Spec | Status |
|---|---|---|---|
| [#197](https://github.com/luismlorenzana/uma-quest/issues/197): a crowned castle's defence is a siege, held from its garrison's stores | The bigger mode | [siege.md](siege.md#the-castle-defended) | Built |
| [#198](https://github.com/luismlorenzana/uma-quest/issues/198): the courts and the stewards trade in the kingdom's stores | The place you run | [realm.md](realm.md#the-courts), [upkeep.md](upkeep.md#gathering) | Built |

**The first round's,** all built: [#167](https://github.com/luismlorenzana/uma-quest/issues/167) each castle's power besieges it its own way
· [#168](https://github.com/luismlorenzana/uma-quest/issues/168) the five on the walls · [#169](https://github.com/luismlorenzana/uma-quest/issues/169)
the Crown's table · [#170](https://github.com/luismlorenzana/uma-quest/issues/170) a castle's Law does what it says ·
[#171](https://github.com/luismlorenzana/uma-quest/issues/171) each five walks its own road · [#172](https://github.com/luismlorenzana/uma-quest/issues/172)
the courts · [#173](https://github.com/luismlorenzana/uma-quest/issues/173) how she tells it · [#174](https://github.com/luismlorenzana/uma-quest/issues/174)
Vow on Quest's own pace · [#175](https://github.com/luismlorenzana/uma-quest/issues/175) the kingdom's upkeep ·
[#176](https://github.com/luismlorenzana/uma-quest/issues/176) its gathering.

## Left to others

| What | Whose | Why |
|---|---|---|
| **Ten side by side, a pair's Herald, the Queens, allies called in** | Slice 3, [#88](https://github.com/luismlorenzana/uma-quest/issues/88) | Acts II to IV: built where the rules allow, started by the story |
| **The academies as places, and dates at her crowned castle** | Slice 3, [#177](https://github.com/luismlorenzana/uma-quest/issues/177), with a shared map change | Act II's, and the date cards are the story's |
| **The lines only the story writes** | The story lane: [#141](https://github.com/luismlorenzana/uma-quest/issues/141), [#182](https://github.com/luismlorenzana/uma-quest/issues/182), [#184](https://github.com/luismlorenzana/uma-quest/issues/184), [#194](https://github.com/luismlorenzana/uma-quest/issues/194) | Road and castle lines, laws, envoys and stewards; the game plays its own words until then |

## Settled in the review

| Call | Why |
|---|---|
| **The castle's power is the five's Lieutenant's** | The throne room is hers, and the pack's party `foe` (or the deal by the five's number) already says which power that is, so sister fives get different sieges |
| **A Law holds in its castle's kingdom, each kind once** | The canon's district lives with it, and the kingdom's roads run through its districts. Counting each kind once makes the eight crownings of a kingdom eight different choices |
| **The courts give and ask, and never take** | `games/quest/player.md`: they can offer, press and ask, and command nobody. A no costs nothing, as everywhere in Quest |
| **The academies wait for slice 3** | They're Act II's place, and putting them on Life's map is a shared change best made once, with the chapters that use them |
| **The fight and bonds need no M4 packet in the second round** (30 December, [#196](https://github.com/luismlorenzana/uma-quest/issues/196)) | Everything left of either is started by the story (Acts II to IV) or is a slice 3 place; building it now would build what M5 plays |
| **The place you run reads deep, once #198 landed** | Its rules and numbers are written and built, and its courts, stewards and castles' garrisons all trade in its stores |
