# Q23 — The Hub and band 1's other four towns

**uma-quest · Claude · M · Phase 5, B2 · Needs: Q22 (towns by id, the map's built list); Q38 (the Hub on the Warrior kit; the
stand-in until then) · Unblocks: Q35 (the chapter 1s open in these towns), Q27 (the party menu at any inn)**

## Why

Wave 1's five chapter 1s open in their Ways' zone-1 towns (SP12), and every traveler in no party rests at the Hub's lodge
(SP6). The slice built one town. This packet builds the other five as designs in the town format: the Hub, and the
Spellblade, Mage, Summoner and Healer towns, each with an inn, a shop, townsfolk, its chapter marker and its gate to the
map, and the Hub's lodge and register board. The four region towns stand on the stand-in town kit until ChatGPT's Q32
draws their kits; the Hub uses the Warrior kit (SP5).

## Context (read first)

- The spec's [part 1](../../design/spec/01-campaign.md) §3 (SP5, SP6) and SP12; [part 3](../../design/spec/03-dungeons.md)'s
  SP39 (claims and registers); [part 6](../../design/spec/06-save-and-screens.md)'s screens (the inn, the register board);
  SP76 (townsfolk).
- The game as built: [town.md](../../game/town.md) and [its page](../../game/previews/town.html) (the Warrior town, its
  markers, inn, shop, townsfolk, measurements); [kits.md](../../design/kits.md) §4 and §7 (the town kit's frames and the
  town format).
- The code: `packages/domain/src/town/warrior-town.ts`, `world/design.ts` (`TownDesign`, `parseTownDesign`, `MarkerKind`),
  `apps/web/src/town/TownScreen.tsx`, `stage/world/standInKit.ts`, `stage/engine.ts` (`loadTown`, the townsfolk).
- uma-platform's townsfolk batches: its [UA11](https://github.com/luismlorenzana/uma-platform/blob/main/docs/handoff/tasks/UA11-townsfolk-batch.md)
  (the template, T2's and T3's outfits) and P93 (batches of ten).

## Decisions made

- **Requirements covered:** SP5, SP6, SP12 (the chapter markers' towns), SP39's register board, SP76; CM12, CM21, CM22.
- **Five designs** in the town format, hand-written like `warrior-town.ts`, generic (no names, no story), 24–36 tiles a
  side (SP5), each with an inn, a shop, one to three houses, its chapter marker, a gate (`world-map`), a spawn, townsfolk
  paths and props, and one raised part with stairs. Each reads as its region's path (SP4):
  - **Spellblade town** (`spellblade-1`, meadow): an open green with hedge rows, a low terrace and a stone bridge's kerb;
  - **Mage town** (`mage-1`, ruins): an old school's courtyard, broken colonnades, a dais up stairs;
  - **Summoner town** (`summoner-1`, marsh): raised boardwalk streets over low ground, stilted houses' fronts;
  - **Healer town** (`healer-1`, coast): shore terraces stepping up from a beach to a small shrine square.
- **The Hub** (`hub`, about 36 × 26, the Warrior kit): an inn, a shop, **the lodge** (a building; marker `lodge`), **the
  register board** (the kit's `noticeboard` prop; marker `register`), a fountain square, and the gate. Five roads' worth of
  banners: it's where the regions meet.
- **The town format grows two markers,** `lodge` and `register` (parse and tests); nothing else changes in it.
- **Kits:** the Hub on `kit-town-warrior` (Q38's pin); the four region towns on the stand-in town kit with a palette for
  each region until Q32. Every design names only props the Warrior kit already has (`well`, `stall-1`, `stall-2`, `fence`,
  `barrel`, `crate`, `bench`, `flower-box`, `noticeboard`, `banner`, `tree-1`, `lantern`), so a region's kit drawn to
  the same names (Q32's contract) drops in without touching a design. The stand-in draws every one of them.
- **Townsfolk (CM12, SP76):** four a town, twenty in all, from uma-platform's townsfolk batches **T2 and T3** (UA11's
  table, in its order): the Hub 103801, 111201, 111901, 104001; Spellblade town 109901, 106301, 110401, 113201; Mage town
  102401, 110301, 108001, 107301; Summoner town 104701, 110701, 107901, 111301; Healer town 107801, 101501, 100201,
  106401. Two stand, two walk a path. Until a set is published, that townsperson stands on a code-drawn stand-in (the
  loader's fallback), so nothing waits on the art. If uma-platform's final lists differ, this table follows them.
- **The request to uma-platform** (SP76): one line to the uma-platform session, through its change protocol: "uma-quest
  Q23: band 1's towns need townsfolk T2 (UA11) and T3 drawn now, twenty outfits, for Q35's chapters." This packet's first
  step; nothing in it waits on the answer.
- **Each townsperson's line** is short and generic when no scene is due (N11), as the Warrior town's.
- **The chapter markers:** each zone-1 town's marker is where its Way's chapter 1 opens (SP12): the Warrior's is the
  slice's; the other four stand idle (a townsperson says a generic line) until Q35 writes the chapters.
- **The lodge sheet (SP6):** the travelers resting there, those touched and in no party, with level and class; with every
  traveler in a party it says so. Q27 moves travelers in and out.
- **The register board sheet (SP39):** band 1's ten dungeons, each claimed one with its party, and its register's Umas by
  master data's names (as the text box reads them); an unclaimed one says **Unclaimed**. Claims and registers start with
  Q26, so until then every dungeon reads Unclaimed.
- **The town screen by id** (`/town/:id`, Q22's route): its design, kit, townsfolk and chapter from a `TOWNS` registry in
  the domain; the inn (Rest, Who leads) and the shop as built in every town; arriving sets the party's `at`. Each visit
  records a `town` measurement with the town's id as its scene.
- **On the map:** Q22's built list gains the five towns.

## Do

1. The request to uma-platform for T2 and T3 (one line, as above).
2. Domain: the five designs, `TOWNS`, the two markers; tests: each design parses, 24–36 a side, every marker, door front,
   prop and path tile reachable from the spawn, props only from the kit's names, four townsfolk a town on walkable tiles.
3. Web: the town screen by id; the region palettes on the stand-in kit; the Hub's lodge and register sheets; the built
   list.
4. Check in the preview, each town at 844 × 390: walk it, reach every marker, open the inn, shop, lodge and register board,
   travel there and back on the map; no console errors.
5. The manual: [town.md](../../game/town.md) for all six towns, its page with each town's plan drawn from its design (as
   the Warrior town's), [world.md](../../game/world.md) (the region palettes), and [map.md](../../game/map.md).

## Done when

- `pnpm lint`, `pnpm test` and `pnpm build` pass; main JS under 180 KB.
- In the preview all six towns open from the map and every marker works.

## Deliver

Commit to `main` (`feat(town): …`), watch the deploy, then delete this packet, add a Done row in [the handoff](../README.md),
and log the packet's D-decision (fetch `main` first).
