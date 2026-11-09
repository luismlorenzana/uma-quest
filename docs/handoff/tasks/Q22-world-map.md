# Q22 — The world map's 25 zones

**uma-quest · Claude · M · Phase 5, B2 · Needs: Q20 ✓ (save v4) · Unblocks: Q23 (towns by id), Q24 (dungeons by id), Q26's
pennants, Q27, Q35**

## Why

The slice's map is two places on a green field: the Warrior town and its forest. Band 1 is played across the Hub and the
five inner towns, and the whole world is a Hub and five regions of five zones. This packet puts the world's places in
the domain (all 76: the Hub, 25 towns, 50 dungeons, each with its region, band, biome, level and weapon kind), draws the
map as the spec's disc, and adds the party picker. Towns and dungeons open on the map as later packets build them: Q23
the Hub and four towns, Q24 nine dungeons. Bands 2–5 stay closed in Phase 5.

## Context (read first)

- The spec's [part 1](../../design/spec/01-campaign.md) §1–§4 (SP1–SP10: the map's shape, ids, travel, biomes, levels,
  weapon kinds) and [its page](../../design/spec/previews/01-campaign.html); [part 6](../../design/spec/06-save-and-screens.md)'s
  screens table (the world map) and SP71 (the party picker).
- The game as built: [story.md](../../game/story.md#the-world-map) (the slice's map), [architecture.md](../../game/architecture.md#the-save)
  (save v4: `story.places`, `parties[].at`, `active`, `dungeons[].claimedBy`).
- The code: `apps/web/src/map/WorldMap.tsx` (`PLACES`, `ROADS`, `canTravel`), `apps/web/src/app/router.tsx`,
  `packages/domain/src/dungeon/dungeons.ts` (`FOREST_DUNGEON`, `HOME_TOWN`), `packages/domain/src/save/party.ts`.

## Decisions made

- **Requirements covered:** SP1–SP3, SP71; SP4, SP7 and SP8 as data.
- **The world's places in the domain** (`world/places.ts`, main entry, small tables only): the Hub `hub`; 25 towns
  `<region>-<band>`; 50 dungeons `<town>a` and `<town>b` (SP2). Each with its region (Warrior, Spellblade, Mage,
  Summoner, Healer, clockwise from the top, SP1), band, biome (SP4's table), and for a dungeon its level by SP7's rule
  (region *r* in band *b*: *p* = (*r* − (*b* − 1)) mod 5, Lv 10(*b* − 1) + *p* + 1 and five more for *b*) and its weapon kind
  by SP8's table (`greatsword`, `axe`, `katana`, `tome-lightning`, `tome-fire`, `tome-ice`, `bow`, `tome-dark`, `lance`,
  `tome-light`). Tested against part 1's tables for all 50.
- **Working names** for band 1's sixteen places, original and generic: the Hub; Warrior, Spellblade, Mage, Summoner and
  Healer town; the forest (`warrior-1a`, Lv 1), the meadow (`spellblade-1a`, 2), the old school (`mage-1a`, 3), the bog
  (`summoner-1a`, 4), the tide shore (`healer-1a`, 5), the thicket (`warrior-1b`, 6), the storm fields (`spellblade-1b`,
  7), the cold cloister (`mage-1b`, 8), the gloom fen (`summoner-1b`, 9), the pearl strand (`healer-1b`, 10). Bands 2–5
  show their region, zone and level only (Phase 6 names them).
- **Links and travel (SP3):** the Hub to the five zone-1 towns; a town to its two dungeons; a town to the next town out in
  its region. A place is travellable when it's **reached, or linked to a reached place**. **The Hub counts as reached in
  every save** (SP3: a new save has reached it), so no save needs a new version.
- **Built places only:** a place opens when the game has built it (a town with its design, a dungeon with its designs and
  data): today `warrior-1` and `warrior-1a`. Every other place shows on the map, dimmed, with **Not open yet**; Q23 and
  Q24 open band 1's others by adding them to the built list.
- **Routes:** `/town/:id` and `/dungeon/:id`. `/town` and `/dungeon` redirect to `warrior-1` and `warrior-1a`, so an
  installed app's history still lands. The screens read their id (only the built ones exist; another id goes to the map).
- **The screen** (landscape, on `KitStage`):
  - **The disc** on the stage's left, the Hub in its middle, five wedges clockwise from the top, zone *b* the *b*-th ring
    out, each zone a tap target tinted by its biome, its town a marker and its two dungeons two pips; reached, linked and
    closed states drawn apart; **a pennant** on a claimed dungeon (`dungeons[id].claimedBy`, set from Q26);
    the active party's marker where it stands.
  - **Tapping a zone** opens a kit sheet from the right: its town and two dungeons, each with its level, biome and kind,
    and a note (the party's open run and its floor, the chapter waiting there, claimed by `p1`), and **Travel** for each
    open, travellable place. Tapping the Hub opens the Hub's.
  - Sized for 844 × 390: a zone-1 sector is at least 44 px on its narrow side; the outer rings are wider.
- **The party picker (SP71):** the map's top right lists the parties (`p1` until Q27) with where each stands (a town, or
  floor *n* of its run in a dungeon). Choosing one makes it the active party and goes where it is. Only the active party
  travels.
- **Travel sets where the party is:** arriving in a town sets the party's `at` to it (`withPartyAt`, in the domain); a
  run sets `at` to its dungeon as Q20 does. A party with a run open elsewhere can't start another (SP36): the other
  dungeon's card says where its run is open and offers **Continue it**.
- **Home's Continue** names the run's dungeon: **Continue the forest · floor 3**.
- **Not in this packet:** new towns (Q23), new dungeons (Q24), claims (Q26), more parties (Q27). Bands 2–5 stay closed
  until Phase 6.

## Do

1. Domain: `world/places.ts` (the 76 places, links, `canTravel` with the Hub reached, `isBuilt`), `withPartyAt`; tests
   (SP7's and SP8's tables for all 50, SP4's biomes, the links, travel from a new and a migrated save, ids unique and
   matching save v4's patterns).
2. Web: the routes; the disc and the zone sheets; the picker; travel setting `at`; Home's Continue; the map's own tests
   (each zone's sector, no two overlapping, every tap target at least 44 px).
3. Check in the preview at 844 × 390 and turned: all 25 zones drawn, the forest and the Warrior town travelled to and
   back, a closed place refused, the picker showing `p1` and where it stands, no console errors.
4. The manual: a new [map.md](../../game/map.md) with its page (the disc drawn from the domain's data), and
   [story.md](../../game/story.md) pointing to it; [architecture.md](../../game/architecture.md)'s pages table.

## Done when

- `pnpm lint`, `pnpm test` and `pnpm build` pass; main JS under 180 KB.
- In the preview the disc shows every zone, and travel works for the built places only.

## Deliver

Commit to `main` (`feat(map): …`), watch the deploy, then delete this packet, add a Done row in [the handoff](../README.md),
and log the packet's D-decision (fetch `main` first).
