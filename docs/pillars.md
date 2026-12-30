# Uma Quest · the four pillars

> Quest's review for M4, the pillars ([#166](https://github.com/luismlorenzana/uma-quest/issues/166), 30 December 2026): each of the
> canon's four pillars set against this game's docs and its code. The canon is uma-canon's `games/quest/index.md` ("Four pillars", and
> "What feeds what") and `pages/index.md` ("Four pillars"); where they differ from anything here, the canon wins. The plan is
> uma-platform's roadmap, "The pillars (M4)". The desktop page is [pillars.html](pillars.html).

## The short answer

- **The fight is deep, and almost all of it plays.** The definition has the numbers, the rules package has the tests, and every road's
  fights, bosses and hooks are reachable. What's thin is around it: a kingdom's eight fives walk one identical road, and the hardest
  telling adds nothing.
- **The bigger mode is precise but plain.** The siege is built, measured and reachable, but every one of the forty is the same numbers:
  the ten powers' hooks, which every fight is built on, never reach the walls, and the five on them are five interchangeable posts.
- **The place you run is the thinnest.** A crowned castle gives its home, its party crown and a defence, but its Law changes nothing,
  the seat at the hub is an empty room, and the realm shows nowhere. The courts never speak.
- **Bonds play on Life's shared road,** with Quest's own costs and perks in battle. What isn't Quest's own is the refill: Vow fills
  exactly as the other games' bars do, and the rest day's tourney gives nothing.
- **Eight packets, in M4, in this order:** [#167](https://github.com/luismlorenzana/uma-quest/issues/167) to
  [#174](https://github.com/luismlorenzana/uma-quest/issues/174), below. The upkeep and gathering of the place you run are
  uma-platform's [#461](https://github.com/luismlorenzana/uma-platform/issues/461), which files those packets.

| Pillar | The canon gives | The docs | What plays | The biggest gaps |
|---|---|---|---|---|
| **The fight** | Party battles with shields and Breaks, on the road | Deep: [the definition](rpg/definition.md), [the ten powers](foes.md), [the road](road.md), with numbers and the bots' bands | Nearly all of it, with tests | One road for a kingdom's eight fives; the hardest telling adds nothing |
| **The bigger mode** | The castle siege: hold the walls and the gate, and holding wins | Precise but small: [the siege](siege.md), five posts and their waves | All of it, with tests | Every siege is the same; the five on the walls are only their Ways |
| **The place you run** | The seat at Mirrorgate, and the castles you crown and give a Law | Thin: a castle's Law is words; nothing about the seat | The crowning, the home, the party crown, the defence | Laws do nothing; the seat is an empty room; the realm shows nowhere; no courts |
| **Bonds** | Mirrorgate, the towns and the academies, on the Crownwheel | [The week](life.md), [chapters](story.md), the definition's "Bonds in battle" | Life's shared road, Quest's costs and perks in battle, moments to talk about | Vow refills like the other games' bars; the tourney gives nothing; no academies |

## How it was reviewed

Each pillar was read in the canon (`games/quest/index.md`, `player.md`, `hub.md`, `homes.md`, `power.md`, `battle.md` and `foes.md`, and
the shared `pages/bonds.md` and `pages/combat.md`), then in every page of `docs/`, then in the code: `packages/rules/battle` and
`apps/web/src`, checked for whether each rule is built, whether the game reaches it, and whether anything plays it. A doc's claim that
something is built counted for nothing until the code showed it.

## The fight

**The docs:** deep. The definition settles every moment of a battle with numbers (shields, Breaks, Focus, the Crown's light, statuses,
the five Ways, sashes, Habits, big moves), [the ten powers](foes.md) gives every hook and boss with the bots' measured bands, and
[the road](road.md) gives a road for each kingdom.

| | What |
|---|---|
| **Built and reachable** | The whole battle; ten hooks and a road fight for each power; a road for each kingdom (three screens, a town of eight, three dungeon floors, a bridge and the five's own Lieutenant); growing, the armoury and charms; losing and trying again; threads; Kindly |
| **Built, unreachable for now** | Ten side by side (`ten.*`) and a pair's Herald: only the story's word starts them, in Act III, with slice 3 ([#88](https://github.com/luismlorenzana/uma-quest/issues/88)) |
| **Not built** | The hardest telling's second trick: `how-she-tells-it` hits like "as it happened". The Queens, and allies called in, are Act IV's, with slice 3 |
| **Canon direction, not yet mechanics** | "A road is one five's trip to one castle" (`games/quest/battle.md`): forty roads, where the game has five |

**The gaps, ranked:**

1. **A kingdom's eight fives walk one identical road.** The same foes in the same places, the same eight townsfolk with the same
   cracks, the same floors: only the Lieutenant on the throne differs. → [#171](https://github.com/luismlorenzana/uma-quest/issues/171),
   [the road](road.md#each-fives-own-road).
2. **The hardest telling adds nothing.** The definition promises a boss's second trick. →
   [#173](https://github.com/luismlorenzana/uma-quest/issues/173), [the definition](rpg/definition.md#losing-and-how-hard-it-is).

It already plays as Quest's own: shields and Breaks, Focus saved for one turn, a visible order, hooks as rules. Nothing in it passes a
turn down a chain or stands on a grid (`pages/combat.md`, "Keep them apart").

## The bigger mode

**The docs:** precise but small. [The siege](siege.md) gives five posts and how much each can take, waves shown before they land, the
Crown's three Focus, the Healer's mend, guests, the cracks, and the bots' measured holds; then the castle taken, the crowning, a Law and
the castle defended.

| | What |
|---|---|
| **Built and reachable** | The siege (`siege.ts`, `Siege.tsx`), with the bridge before it and the throne room after; the crowning; the castle defended and won back |
| **Not built** | Bonds' perks on the walls (siege.md said so); anything from the castle's power |
| **Canon direction, not yet mechanics** | The siege as the bigger mode of a game whose foes flirt by rules (`games/quest/foes.md`): a hook is "a real mechanic", and it stops at the walls |

**The gaps, ranked:**

1. **Every siege is the same siege.** Forty castles, ten powers, one set of waves: the cracks are the only difference. →
   [#167](https://github.com/luismlorenzana/uma-quest/issues/167), [the power at the walls](siege.md#the-power-at-the-walls).
2. **The five on the walls are only their Ways.** The one choice is where the Crown's Focus goes; no Gift or bond shows, and the siege
   reports nothing to Life. → [#168](https://github.com/luismlorenzana/uma-quest/issues/168),
   [the five on the walls](siege.md#the-five-on-the-walls).

It stays Quest's: a defence held at posts, the Crown's Focus where the line is thinnest, holding wins. Never the Farm's two fronts with
its Leaders, and never ship stations under orders (`pages/index.md`, "Four pillars").

## The place you run

**The docs:** thin. [The siege](siege.md) gives a castle's Law as words on its town's board, and what a crowned castle gives (its home,
its party crown). Nothing describes the seat, the realm or the courts. The definition's "Castles" gave each Law an effect, but nothing
built it.

| | What |
|---|---|
| **Built and reachable** | The crowning and its Law's words; a crowned castle's home (the inn and its sashes, a teacher for a quarter less, charms for half); its party crown once a road; its defence |
| **Built but unreachable** | The hall of the Empty Crown is a room you can walk into at the hub, with nothing in it to do |
| **Not built** | A Law that does anything; the realm at the seat; the menu map's fifty districts are plain numbers, the same before and after a crowning |
| **Canon direction, not yet mechanics** | `games/quest/player.md`: your seat receives the five capital courts, which offer help, press claims and ask for promises, and command nobody; the ten crowns that wait. `games/quest/index.md`: "Castles → the realm", the district lives with its Law |

**The gaps, ranked:**

1. **A castle's Law does nothing.** Forty choices with no consequence. → [#170](https://github.com/luismlorenzana/uma-quest/issues/170),
   [a castle's Law](realm.md#a-castles-law).
2. **The seat runs nothing, and the realm shows nowhere.** A crowned castle exists only on its own road. →
   [#169](https://github.com/luismlorenzana/uma-quest/issues/169), [the Crown's table](realm.md#the-crowns-table).
3. **The courts never speak.** → [#172](https://github.com/luismlorenzana/uma-quest/issues/172), [the courts](realm.md#the-courts).
4. **No upkeep, and nothing gathered for it:** the kingdom on rations and materials for gear and weapons, fed by farming and mining.
   That's uma-platform's [#461](https://github.com/luismlorenzana/uma-platform/issues/461), which files Quest's packets for it; the
   realm page leaves room at the table.

The table, the Laws and the courts build in that order (#169 first), since the Laws and the courts are seen at the table.

## Bonds

**The docs:** [the week](life.md) and [chapters](story.md) follow Life's shared road (visits, evenings, dates, festivals, tiers,
weddings, endings), and the definition's "Bonds in battle" gives Vow's four perks and what each fight costs, with numbers. What refills
Vow isn't in Quest's docs at all: it's Life's shared table.

| | What |
|---|---|
| **Built and reachable** | Life's whole road on the Crownwheel; Vow drawn down once a fight (1, 2, a boss 4); the four perks lit in battle; the moments a battle reports, which Life keeps to talk about |
| **Built, not Quest's own** | The refill: Life's one table for all three games (`TUNINGS` in uma-platform's `packages/life/src/tuning.ts`). The rest day's tourney is a game that gives nothing |
| **Canon direction, not yet mechanics** | `games/quest/power.md`: a talk, a feast or a tourney restores a little Vow, and her Ember night fills it. `games/quest/index.md`: the academies are part of the bond half; a crowned castle's home brings new places for dates |

**The gaps, ranked:**

1. **Vow refills like the other games' bars,** and the tourney gives nothing. → [#174](https://github.com/luismlorenzana/uma-quest/issues/174),
   [Vow, on Quest's own pace](life.md#vow-on-quests-own-pace). It needs uma-platform's
   [#460](https://github.com/luismlorenzana/uma-platform/issues/460), each game's own bond tuning.
2. **Bonds go dark on the walls.** Part of [#168](https://github.com/luismlorenzana/uma-quest/issues/168).
3. **No academies, and no date at her own castle.** Life's map of Quest is the hub and three towns. The academies are Act II's, so they
   come with slice 3 and a shared map change; a crowned castle's places for dates need the story's date cards as well. Left to M5:
   [#177](https://github.com/luismlorenzana/uma-quest/issues/177).

## The packets, in order

| Order | Packet | Pillar | Spec | Status |
|---|---|---|---|---|
| 1 | [#167](https://github.com/luismlorenzana/uma-quest/issues/167): each castle's power besieges it its own way | The bigger mode | [siege.md](siege.md#the-power-at-the-walls) | Built |
| 2 | [#168](https://github.com/luismlorenzana/uma-quest/issues/168): the five on the walls, their Ways and their bonds | The bigger mode, bonds | [siege.md](siege.md#the-five-on-the-walls) | Built |
| 3 | [#169](https://github.com/luismlorenzana/uma-quest/issues/169): the Crown's table, the realm at the seat | The place you run | [realm.md](realm.md#the-crowns-table) | Built |
| 4 | [#170](https://github.com/luismlorenzana/uma-quest/issues/170): a castle's Law does what it says | The place you run | [realm.md](realm.md#a-castles-law) | Built |
| 5 | [#171](https://github.com/luismlorenzana/uma-quest/issues/171): each five walks its own road | The fight | [road.md](road.md#each-fives-own-road) | Built |
| 6 | [#172](https://github.com/luismlorenzana/uma-quest/issues/172): the courts at the seat | The place you run | [realm.md](realm.md#the-courts) | Built |
| 7 | [#173](https://github.com/luismlorenzana/uma-quest/issues/173): how she tells it, every boss's second trick | The fight | [definition](rpg/definition.md#losing-and-how-hard-it-is) | Built |
| 8 | [#174](https://github.com/luismlorenzana/uma-quest/issues/174): Vow on Quest's own pace | Bonds | [life.md](life.md#vow-on-quests-own-pace) | Built |

Then the upkeep and gathering packets uma-platform's [#461](https://github.com/luismlorenzana/uma-platform/issues/461) filed: [#175](https://github.com/luismlorenzana/uma-quest/issues/175) the kingdom's upkeep and [#176](https://github.com/luismlorenzana/uma-quest/issues/176) its gathering, both built ([the kingdom's stores](upkeep.md)).

## Left to others

| What | Whose | Why |
|---|---|---|
| **Upkeep and gathering** for the place you run | Researched in uma-platform [#461](https://github.com/luismlorenzana/uma-platform/issues/461), built in Quest [#175](https://github.com/luismlorenzana/uma-quest/issues/175) and [#176](https://github.com/luismlorenzana/uma-quest/issues/176) ([the kingdom's stores](upkeep.md)) | Researched for all three games at once, on the owner's word of 30 December |
| **Ten side by side, a pair's Herald, the Queens, allies called in** | Slice 3, [#88](https://github.com/luismlorenzana/uma-quest/issues/88) | Acts II to IV: built where the rules allow, started by the story |
| **The academies as places, and dates at her crowned castle** | Slice 3, [#177](https://github.com/luismlorenzana/uma-quest/issues/177), with a shared map change | Act II's, and the date cards are the story's |

## Settled in the review

| Call | Why |
|---|---|
| **The castle's power is the five's Lieutenant's** | The throne room is hers, and the pack's party `foe` (or the deal by the five's number) already says which power that is, so sister fives get different sieges |
| **A Law holds in its castle's kingdom, each kind once** | The canon's district lives with it, and the kingdom's roads run through its districts. Counting each kind once makes the eight crownings of a kingdom eight different choices |
| **The courts give and ask, and never take** | `games/quest/player.md`: they can offer, press and ask, and command nobody. A no costs nothing, as everywhere in Quest |
| **The academies wait for slice 3** | They're Act II's place, and putting them on Life's map is a shared change best made once, with the chapters that use them |
