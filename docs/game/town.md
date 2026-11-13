# The town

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
| **The inn** (its door, on the terrace) | **Inn** | **Rest** (Q20): the active party's open run back to full HP and MP, the fallen revived, each Uma at her own maximum, for free; with no run open, everyone is already rested. **Who leads:** the party's leader (`p1.leader` in save v4), at the front of the line on the field; the others follow in the party's order. Fights keep their own order, since each Uma's place there is her class's. The party menu (Parties, Classes) arrives with Q27 and Q28 |
| **The shop** (its door, in the square) | **Shop** | DN14's three field items for gold: **Tonic** 30 (one Uma +50% HP), **Party meal** 80 (everyone standing +30% HP), **Revive** 120 (one fallen Uma up at 50% HP). Up to 99 of each. Prices and strengths are stand-ins until the design spec's economy (Q17) |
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
