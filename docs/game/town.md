# The towns

> **Band 1's six towns (Q23, D64):** the Hub and the five zone-1 towns, each at `/town/:id` on its region's kit; the
> Warrior town below is the slice's, and [Band 1's towns](#band-1s-towns-q23) has the other five.
>
> **Status: 2026-11-09, Q12 (D23); the inn, the shop and the pause menu are uma-kit sheets (Q21, D29); the inn on the active party (Q20, D31).** The Warrior region's inner town as it runs: Home → **Play**, or the world map →
> **Warrior town**. Built from ChatGPT's Warrior town kit (Q15, uma-art 2.28.0; Q38, D60), the town waiting up to 2.5 s for its page and
> building on the stand-in only if it doesn't come; the design names the kit's props (`stall-1`, `flower-box`), and a test
> checks every prop it names has a frame; the party and the three townsfolk are master
> data's sets (UA5, UA10). Visual page: [previews/town.html](previews/town.html).

## The short answer

- **Every account starts here** (CM23), and the slice's chapter opens and closes here (CM10).
- **A terrace and a square:** the inn and three houses on the raised terrace at the back, up a flight from the square,
  which holds the shop, a house, the well and the market stall. The south gate leads to the world map.
- **Interact (A)** at the inn, the shop, the townsfolk and the gate. The town never changes for good (CM21): a chapter
  stages what it needs only while a scene plays.

## The places in it

| Where | A does | What |
|---|---|---|
| **The inn** (its door, on the terrace) | **Inn** | **Rest** (Q20): the active party's open run back to full HP and MP, the fallen revived, each Uma at her own maximum, for free; with no run open, everyone is already rested. **Who leads:** the party's leader (`p1.leader` in save v4), at the front of the line on the field; the others follow in the party's order. Fights keep their own order, since each Uma's place there is her class's. **Parties** (Q27) opens [the party menu](parties.md); Who leads shows names. **Classes** (Q28) opens each member's [traveler sheet](growth.md), where her class changes |
| **The shop** (its door, in the square) | **Shop** | DN14's three field items for gold: **Tonic** 30 (one Uma +50% HP), **Party meal** 80 (everyone standing +30% HP), **Revive** 120 (one fallen Uma up at 50% HP). Up to 99 of each. From Q29 a full panel with **Buy** (items and armor by grade), **Smith** (weapon raises) and **Exchange**: [economy.md](economy.md#gold-going-out-q29). The pause menu's **Bag** lists items and materials |
| **The chapter's townsperson** (by the well) | **Talk** | The chapter's scenes when one is due ([story.md](story.md)); a short line otherwise |
| **The other townsfolk** | **Talk** | A short line each; one strolls round the square, one along the terrace |
| **The south gate** | **World map** | The world map ([story.md](story.md#the-world-map)) |

**Gold** comes from chests in the dungeon, paid into the save at once, and a chest's tonic goes into the bag. The bag
is used from the dungeon's Party sheet ([dungeons.md](dungeons.md#playing-a-run-q11)).

## The townsfolk (UA10)

Three townsfolk sets from master data (uma-platform P108, 45 frames each: walks in four directions, turnaround stills,
the six emotes): **101401** stands by the well as the chapter's townsperson, **100103** strolls the square and
**109701** the terrace, pausing a moment at each turn. Code-drawn stand-ins show until a set arrives. Their names come
from master data at run time, never from git.

## The design

`packages/domain/src/town/warrior-town.ts`, in the town format ([kits.md §7](../design/kits.md#7-the-town-format-q12)),
checked by `parseTownDesign` in tests: 30 × 22 tiles, six buildings (the inn two storeys), two paths, five markers
(spawn, world map, inn, shop, chapter) and sixteen props, none on a marker, a door's front or a path. It draws in about
34 calls with the effects on.

## The screen

The stick on the left half and **Dash**; **A** with what it would do over it; **II** for Battery saver, the world map and
Home. At the top: the chapter and where it stands (*in the square*, *to the forest*, *back in town*, *done*), and the
gold. Each visit is recorded as a measurement of kind `town` with the chapter's scenes it played (R17).

**For development:** `/town?debug` puts the engine on `window.questStage`.

## Band 1's towns (Q23)

Every town is a design in the town format with its inn, shop, houses, chapter marker, gate and townsfolk, kept in a
registry (`TOWNS`, [towns.ts](../../packages/domain/src/town/towns.ts)) with its kit, its townsfolk and their lines. The
town screen plays any of them by id; arriving stands the party there (unless it's out on a run).

| Town | Id | Size | Kit | What it holds |
|---|---|---|---|---|
| **The Hub** | `hub` | 36 × 26 | `kit-town-warrior` (SP5) | An inn, a shop, two houses, **the lodge** and **the register board** round a fountain square under a terrace; no chapter marker |
| **Warrior town** | `warrior-1` | 30 × 22 | `kit-town-warrior` | The slice's (above) |
| **Spellblade town** | `spellblade-1` | 30 × 24 | `kit-town-spellblade` | An open green below a low terrace, a hedge row across the middle |
| **Mage town** | `mage-1` | 30 × 24 | `kit-town-mage` | An old school's courtyard, the school on a dais up stairs, broken colonnades |
| **Summoner town** | `summoner-1` | 30 × 24 | `kit-town-summoner` | Stilted houses on a raised boardwalk, the inn and shop on the low street |
| **Healer town** | `healer-1` | 30 × 24 | `kit-town-healer` | A beach street, a terrace above it and a shrine square on top, two flights up |

- **The region towns are on Q32's code-drawn kits,** not stand-ins: every design names only the Warrior kit's props, which
  every town kit draws by the same names.
- **The lodge (SP6):** the travelers resting there, those touched and in no party, with level and class; with every
  traveler in a party it says so. Q27 moves them in and out.
- **The register board (SP39):** band 1's ten dungeons, each claimed one with its party and its Umas by master data's
  names, the rest **Unclaimed** (claims start with Q26).
- **The lodge and the register are markers this game keeps beside the Hub's design** (`extras`), since the shared town
  format in uma-stage has five marker kinds; folding them into it is a "Both apps" request when another game needs them.
- **Townsfolk (CM12, SP76):** four a town, two standing and two walking, from uma-platform's townsfolk batches T2 and T3
  (UA13, UA14; P153), which follow the Ranker's Uma NPCs board in TA2's order (every Uma with no outfit on Playable Umas,
  each in her default outfit; D65); until a set is published, she stands on a code-drawn stand-in. Each says her town's short line when no
  scene is due. The four new chapter markers stand idle until Q35 writes wave 1's chapter 1s.
- **Tested:** each design parses, 24–36 tiles a side; every marker, extra, door front, path point and standing townsperson
  is reachable from the spawn with props blocking; props are only the kit's names and stay off markers, doors and paths.
