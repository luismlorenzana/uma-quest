# Uma Quest · the four pillars

> Quest's review for M4, the pillars: each of the canon's four pillars set against this game's docs and its code. The first round
> ([#166](https://github.com/luismlorenzana/uma-quest/issues/166)) found the gaps and filed #167 to #174, and the second
> ([#196](https://github.com/luismlorenzana/uma-quest/issues/196)) filed #197 and #198. This is the third round
> ([#208](https://github.com/luismlorenzana/uma-quest/issues/208), 30 December 2026), against main as built, played with the build's
> playthrough and screen check. The canon is uma-canon's `games/quest/index.md` ("Four pillars", and
> "What feeds what") and `pages/index.md` ("Four pillars"); where they differ from anything here, the canon wins. The plan is
> uma-platform's roadmap, "The pillars (M4)". The desktop page is [pillars.html](pillars.html).

## The short answer

- **Every pillar reads deep, is built, and plays as Quest's own. Quest has reached M4's stop.**
- **Bonds went from precise to deep with [#177](https://github.com/luismlorenzana/uma-quest/issues/177).** Each kingdom's capital is now
  on Life's map, with its academy, a bath-house and an inn. It opens when one of its fives sets out, and the Heroines of its fives live
  there two days a week. A crowned castle's home opens there too, with a table for supper.
- **The fight's last mechanics are built: Act IV**, with [#203](https://github.com/luismlorenzana/uma-quest/issues/203). Each Queen builds
  the whole fight on her hook against her kingdom's ten, allies come back to help, and the Dimmed fight with no hook and no narrator.
- **What's left is words and chapters, nothing else.** Every "Left to others" row was checked. The mechanics there are built, and what
  remains is the story lane's: names, lines, date cards, and the chapters that start Acts II to IV
  ([#141](https://github.com/luismlorenzana/uma-quest/issues/141), [#182](https://github.com/luismlorenzana/uma-quest/issues/182),
  [#184](https://github.com/luismlorenzana/uma-quest/issues/184), [#194](https://github.com/luismlorenzana/uma-quest/issues/194),
  [#205](https://github.com/luismlorenzana/uma-quest/issues/205), [#206](https://github.com/luismlorenzana/uma-quest/issues/206)).
- **Uma Design charts all four** from `pnpm design:export`:
  - the fight: bodies, win rates, growth, and each Queen
  - the bigger mode: its waves and each power's siege
  - bonds: Vow's costs, and its refill on Quest's own tuning
  - the place you run: the kingdom's stores over a year

| Pillar | Its docs | What plays | The biggest gaps |
|---|---|---|---|
| **The fight** | **Deep:** [the definition](rpg/definition.md), [the ten powers](foes.md), [the road](road.md), with numbers and the bots' bands | All of it on the road, with tests: forty roads dealt from five, every boss's hook, the hardest telling. Act IV: ten Queens (77% to 83% for ten that play well), allies, the Dimmed | None. The story starts Acts II to IV by its word |
| **The bigger mode** | **Deep:** [the siege](siege.md): ten powers at the walls, the five's wall moves and bonds, the walls' ledger, the castle defended | The siege, measured per power (69% to 89% for a careful player, 100% with two cracks), and a crowned castle's defence at its own posts (63% to 92%) | None in M4: the defence became a siege with [#197](https://github.com/luismlorenzana/uma-quest/issues/197) |
| **The place you run** | **Deep:** [the seat and the realm](realm.md), [the kingdom's stores](upkeep.md) | The Crown's table, six kinds of Law, the courts in gold and in stores, rations and materials, fields, mines, stewards in rotation and caravans, the forge, a castle's garrison | None in M4: the courts and stewards came into the stores with [#198](https://github.com/luismlorenzana/uma-quest/issues/198) |
| **Bonds** | **Deep:** [the week](life.md), [the world](world.md#the-capitals-and-their-academies), [chapters](story.md), the definition's "Bonds in battle" | Life's road on the Crownwheel, Vow on Quest's own pace, perks in battle and on the walls, supper for two, the tourney, a steward's word, and five capitals with their academies, residents and a crowned castle's home | None. The date cards there are the story's ([#206](https://github.com/luismlorenzana/uma-quest/issues/206)) |

## How it was reviewed

Each pillar was read in the canon (`games/quest/index.md`, "Four pillars" and "What feeds what"; `player.md`, `hub.md`, `homes.md`,
`power.md`, `battle.md`, `foes.md`; the shared `pages/bonds.md` and `pages/combat.md`), then in `docs/`, then in the code on main:
`packages/rules/battle` and `apps/web/src`. The build's playthrough (the first ten minutes, 0 faults) and screen check (56 screens at
every size, 0 faults) were run. The screen check covers a Queen and her court, the Dimmed with two allies, and the map with a capital
open once a five is on its road. The dev road's jumps (`/rpg/road?dev=1&jump=siege`) and the dev fights
(`/rpg/fight/boss.virelai.outer.queen?dev=1`) show the rest. A doc's claim counted for nothing until the code showed it.

## The fight

**Built and reachable:** the whole battle; ten hooks and a road fight for each power; a road dealt for each of the forty fives from its
kingdom's, by its side of the pair and its wave ([the road](road.md#each-fives-own-road)); a bridge and the five's own Lieutenant at every
castle; growing, the armoury, charms and the forge; losing and trying again; the hardest telling's second trick
([the definition](rpg/definition.md#losing-and-how-hard-it-is)); the kingdom's upkeep in every fight (hungry, supper, worn gear).

**Built, started by the story:** ten side by side and a pair's Herald (Act III). Act IV ([the Queens](foes.md#the-queens),
[allies](foes.md#allies), [the Dimmed](foes.md#the-dimmed)): each Queen asks her question every round against her kingdom's ten, her
court takes it up at half her health, beaten foes whose fate is to be an ally help at the end of each round, and the Dimmed fight
with no hook and no narrator ([#203](https://github.com/luismlorenzana/uma-quest/issues/203)).

**The gaps, ranked:** none. The dungeon is the kingdom's, the same for its eight fives, on purpose: it teaches one
trick and one hook the same way ([the road](road.md), "Settled while building the road").

**Its own:** shields and Breaks, Focus saved for one turn, a visible order, hooks as rules. Never a light passed down a chain, never a
grid (`pages/combat.md`, "Keep them apart").

## The bigger mode

**Built and reachable:** the siege at the castle's five posts, held for its rounds; each castle's power at the walls by its own hook
([the power at the walls](siege.md#the-power-at-the-walls)); each Way's wall move and the five's lit perks
([the five on the walls](siege.md#the-five-on-the-walls)); the cracks, the levy, and the walls' ledger of the kingdom's stores
([the kingdom's stores](upkeep.md#the-upkeep)); the crowning and its Law.

**The gaps, ranked:** none. A crowned castle's defence became a siege at its own posts with
[#197](https://github.com/luismlorenzana/uma-quest/issues/197) ([the castle defended](siege.md#the-castle-defended)).

**Its own:** a defence held at posts, the Crown's Focus where the line is thinnest, holding wins. Never the Farm's two fronts with its
Leaders, never ship stations under orders (`pages/index.md`, "Four pillars").

## The place you run

**Built and reachable:** the Crown's table in the hall at the seat and on the menu's map ([the Crown's table](realm.md#the-crowns-table));
six kinds of Law, each a rule in its kingdom ([a castle's Law](realm.md#a-castles-law)); an envoy from the courts each week
([the courts](realm.md#the-courts)); two stores, rations and materials, eaten at the road's rests, taken by the walls, worn and mended
([the upkeep](upkeep.md#the-upkeep)); the seat's fields, a mine under each kingdom's crowned castles, stewards, caravans, one action to
gather, and the forge ([gathering](upkeep.md#gathering)).

**The gaps, ranked:** none. The courts and the stewards trade in the kingdom's stores, and stewards rest in rotation, with
[#198](https://github.com/luismlorenzana/uma-quest/issues/198) ([the courts](realm.md#the-courts), [gathering](upkeep.md#gathering)).

**Its own:** a seat you hold among free courts, castles crowned by oath and given a Law, a kingdom fed by fields and mines on the old
roads. Never a mayor's desk and city budget, never a ship's rooms and ports.

## Bonds

**Built and reachable:** Life's road on the Crownwheel (visits, evenings, dates, festivals, tiers, weddings, endings); Vow drawn down by
fights and refilled on Quest's own pace ([Vow, on Quest's own pace](life.md#vow-on-quests-own-pace)); the rest day's tourney as an outing
with whoever rides it; the four perks in battle and on the walls; supper for two on the road, and the moments every fight and siege
tells Life; a steward's word when her five come back. The capitals and their academies
([the world](world.md#the-capitals-and-their-academies)): one a kingdom, on Life's own areas, opened by the roads, with the Heroines
of its fives there two days a week; and a crowned castle's home there, with its table
([evenings](life.md#evenings-in-the-capitals-and-at-a-castles-home), [#177](https://github.com/luismlorenzana/uma-quest/issues/177)).

**The gaps, ranked:** none. The capitals' names and the date cards there are words, the story's
([#206](https://github.com/luismlorenzana/uma-quest/issues/206)).

**Its own:** an oath renewed, which the road draws down and a night fills, on the Crownwheel's six-day week. Never the Farm's city
days, never crew life on the Captain's Calendar.

## What Uma Design charts

`pnpm design:export` writes `.cache/design/design.json` from the rules (`packages/rules/battle/design.ts`), never typed by hand:

| Pillar | Charts |
|---|---|
| **The fight** | Each Way at level 1; how often a road fight of five is won, by how it's played; HP as the Crown's level grows; skill points to learn; how much a fight teaches by the road's rank; how often ten beat each Queen, alone and with two allies |
| **The bigger mode** | What comes at each post, round by round; how often the walls hold by where the Crown's Focus goes; how often a careful player holds each power's siege, with no cracks and with two |
| **Bonds** | What a fight costs in Vow; what time together gives her Vow, Quest's own against the shared table |
| **The place you run** | The kingdom's stores over a year with a road a week (`stores-sim.ts`, the stores engine's own days) |

## The packets

| Packet | Pillar | Spec | Status |
|---|---|---|---|
| [#177](https://github.com/luismlorenzana/uma-quest/issues/177): the capitals and their academies, and a crowned castle's home | Bonds | [world.md](world.md#the-capitals-and-their-academies), [life.md](life.md#evenings-in-the-capitals-and-at-a-castles-home) | Built |
| [#203](https://github.com/luismlorenzana/uma-quest/issues/203): Act IV's Queens, allies and the Dimmed | The fight | [foes.md](foes.md#the-queens) | Built |
| [#197](https://github.com/luismlorenzana/uma-quest/issues/197): a crowned castle's defence is a siege, held from its garrison's stores | The bigger mode | [siege.md](siege.md#the-castle-defended) | Built |
| [#198](https://github.com/luismlorenzana/uma-quest/issues/198): the courts and the stewards trade in the kingdom's stores | The place you run | [realm.md](realm.md#the-courts), [upkeep.md](upkeep.md#gathering) | Built |

**The second round's** are #197 and #198 above. **The first round's,** all built: [#167](https://github.com/luismlorenzana/uma-quest/issues/167) each castle's power besieges it its own way
· [#168](https://github.com/luismlorenzana/uma-quest/issues/168) the five on the walls · [#169](https://github.com/luismlorenzana/uma-quest/issues/169)
the Crown's table · [#170](https://github.com/luismlorenzana/uma-quest/issues/170) a castle's Law does what it says ·
[#171](https://github.com/luismlorenzana/uma-quest/issues/171) each five walks its own road · [#172](https://github.com/luismlorenzana/uma-quest/issues/172)
the courts · [#173](https://github.com/luismlorenzana/uma-quest/issues/173) how she tells it · [#174](https://github.com/luismlorenzana/uma-quest/issues/174)
Vow on Quest's own pace · [#175](https://github.com/luismlorenzana/uma-quest/issues/175) the kingdom's upkeep ·
[#176](https://github.com/luismlorenzana/uma-quest/issues/176) its gathering.

## Left to others

Every row was checked this round. Anything that was a mechanic rather than words or a chapter's story is now built, and only words and
chapters are left.

| What | Whose | Why |
|---|---|---|
| **The lines only the story writes** | The story lane: [#141](https://github.com/luismlorenzana/uma-quest/issues/141), [#182](https://github.com/luismlorenzana/uma-quest/issues/182), [#184](https://github.com/luismlorenzana/uma-quest/issues/184), [#194](https://github.com/luismlorenzana/uma-quest/issues/194), [#205](https://github.com/luismlorenzana/uma-quest/issues/205) | Road and castle lines, laws, envoys and stewards, each Queen's lines and an ally's; the game plays its own words until then |
| **The capitals' names and their date cards** | The story lane: [#206](https://github.com/luismlorenzana/uma-quest/issues/206) | Words: the places work on the map's plain words, and a date that fits any day plays there |
| **The chapters that start Acts II to IV** | The story lane, with [#88](https://github.com/luismlorenzana/uma-quest/issues/88) | Ten side by side, a pair's Herald, the Queens and the Dimmed are all built and reachable on the dev route; the story starts them by its word |

## Settled in the review

| Call | Why |
|---|---|
| **The castle's power is the five's Lieutenant's** | The throne room is hers, and the pack's party `foe` (or the deal by the five's number) already says which power that is, so sister fives get different sieges |
| **A Law holds in its castle's kingdom, each kind once** | The canon's district lives with it, and the kingdom's roads run through its districts. Counting each kind once makes the eight crownings of a kingdom eight different choices |
| **The courts give and ask, and never take** | `games/quest/player.md`: they can offer, press and ask, and command nobody. A no costs nothing, as everywhere in Quest |
| **A mechanic is built in M4 even where the story starts it** (the coordinating session's word, 30 December) | Acts II to IV only need their chapters to begin: the Queens, allies, the Dimmed and the capitals are built now, on golden stand-ins |
| **A capital opens when one of its fives sets out, and its castle home with a crowning** (30 December, [#177](https://github.com/luismlorenzana/uma-quest/issues/177)) | The road runs to its academy, and a crowned castle's home is the canon's new place for dates. Read from the roads, so an older save opens them too |
| **The place you run reads deep, once #198 landed** | Its rules and numbers are written and built, and its courts, stewards and castles' garrisons all trade in its stores |
