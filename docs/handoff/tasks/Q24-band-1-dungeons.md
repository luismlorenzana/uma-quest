# Q24 — Band 1's ten dungeons

**uma-quest · Claude · L · Phase 5, B2 · Needs: Q19 ✓, Q20 ✓; Q22 (dungeons by id; side by side, whichever lands first adds
the `/dungeon/:id` route) · Unblocks: Q25 (each dungeon's foes), Q26 (pay and claims), Q35 (the chapters' dungeons)**

## Why

Band 1 is ten dungeons, Lv 1 to 10, two in each inner zone, on five biomes. The slice built one, the forest. This packet
writes the four new biomes' room designs, gives the ten dungeons their data (level, weapon kind, biome, one seed for
good), and makes the dungeon screen play any of them. Each new biome stands on a stand-in kit until ChatGPT's Q33 draws
it; foes stay the forest's until Q25 gives each dungeon its encounters (D34).

## Context (read first)

- The spec's [part 3](../../design/spec/03-dungeons.md) §1, §2 and §4 (SP31–SP38, SP42: a run's shape, foes' levels, one
  seed a dungeon, each biome's designs) and [part 1](../../design/spec/01-campaign.md) §2 and §4 (SP4, SP7, SP8: biomes,
  levels, weapon kinds); their pages.
- The game as built: [dungeons.md](../../game/dungeons.md) and [its page](../../game/previews/dungeons.html) (the
  generator, a run, the forest's designs, front walls), [kits.md](../../design/kits.md) §4, §6 and §9 (a biome kit's frames,
  the room format, the stand-in kits).
- The code: `packages/domain/src/dungeon/forest-rooms.ts` (the forest's 18 designs and their helper), `generate.ts`
  (`generateDungeon`, `floorProblems`, `FLOOR_PLAN`, `SLOT`), `dungeons.ts` (`DUNGEONS`, `FOREST_DUNGEON`),
  `world/places.ts` (Q22), `apps/web/src/dungeon/DungeonScreen.tsx` and `director.ts`, `stage/world/kits.ts` and
  `standInKit.ts`.

## Decisions made

- **Requirements covered:** SP7, SP8, SP31, SP32, SP38, SP42 for band 1; SP4's band-1 biomes.
- **Four biomes' room designs** (SP42), written like `forest-rooms.ts` (a helper a biome so each room reads as its
  features), each in the forest's mix: 4 start rooms, 4 end rooms, 2 boss rooms and the rest ordinary (one large, one rest
  room, one or two small or corridor rooms), every socket at level 0, each role's spots (start: entrance, waystone,
  Spring; end: stairs down and the mini-boss's spot; boss: the boss's spot; ordinary: chests and decoration `prop` spots),
  rooms up to 16 × 16:
  - **meadow, 16:** open rooms, hedge rows as walls, low ledges, streams as `void`;
  - **ruins, 18:** broken walls, daises up stairs, pillars, collapsed floor as `void`;
  - **marsh, 16:** boardwalks (floor) over water (`void`), reed blocks as walls, a few raised hummocks;
  - **coast, 16:** sand and rock shelves (raised), wrecks as walls, tide pools as `void`.
- **The ten dungeons' data** in `DUNGEONS` (`DungeonInfo` grows `kind` and the biome union; the forest's are unchanged):

  | Dungeon | Lv | Biome | Kind | Name (Q22's) |
  |---|---|---|---|---|
  | `warrior-1a` | 1 | forest | greatsword | The forest (seed 20,261,108, as Q20 fixed it) |
  | `spellblade-1a` | 2 | meadow | katana | The meadow |
  | `mage-1a` | 3 | ruins | tome-fire | The old school |
  | `summoner-1a` | 4 | marsh | bow | The bog |
  | `healer-1a` | 5 | coast | lance | The tide shore |
  | `warrior-1b` | 6 | forest | axe | The thicket |
  | `spellblade-1b` | 7 | meadow | tome-lightning | The storm fields |
  | `mage-1b` | 8 | ruins | tome-ice | The cold cloister |
  | `summoner-1b` | 9 | marsh | tome-dark | The gloom fen |
  | `healer-1b` | 10 | coast | tome-light | The pearl strand |

  Levels and kinds are read from Q22's places (one source); each new dungeon's seed is chosen once and written in its data,
  its five floors tested sound. Two dungeons of one biome never share a seed.
- **The generator stays the slice's** (SP42): a dungeon's floors are `generateDungeon` over its biome's designs. Tested over
  500 seeds a biome (2,500 floors): every tile and piece reachable, every floor on its first few layouts, each role's spots
  present.
- **Kits:** the forest's two dungeons on Q7's kit; the meadow, ruins, marsh and coast on the stand-in biome kit, given a
  palette each (floor, wall, riser and decoration colours; `void` drawn as the biome's hazard: a stream, a collapse,
  water, a tide pool) and their own battle set colours, until Q33. Decorations scatter from each biome's own prop names
  (the stand-in draws them), which are the names Q33 draws: meadow `flowers`, `grass`, `bush-1`, `rock-1`, `fence`;
  ruins `pillar-broken`, `rubble`, `urn`, `bookcase`, `grass`; marsh `reeds`, `stump`, `lily`, `log`, `mushrooms`; coast
  `rock-1`, `rock-2`, `shell`, `driftwood`, `seaweed`.
- **Foes until Q25:** every dungeon fields the forest's fights at its own levels (SP32: *L* − 1, *L*, *L* + 1 by floor),
  on stand-in bodies; Q25 gives each dungeon its own encounters, and Q34's batches their faces (D34).
- **The dungeon screen by id** (`/dungeon/:id`): its biome's designs and kit, its seed, its level, its name in the prompts
  (**Leave the meadow**) and the cleared dialog; measurements' scenes `<id>-<floor>`. A party opens a run in any open
  dungeon (one open run a party, SP36, as Q22's map enforces). The chapter's boss swap (SP13) stays as built for the
  stand-in chapter in `warrior-1a`.
- **On the map:** Q22's built list gains the nine.
- **The balance bar** (Q19's): a party on curve at each dungeon's level wins its random fights at least 80% of 200 and its
  mini-boss and boss on three seeds, on the forest's fights for now (Q25 re-runs it on each dungeon's encounters).

## Do

1. Domain: the four biomes' designs; the ten dungeons' data and seeds; tests (every design parses, each biome's mix, the
   generator over 500 seeds a biome, each dungeon's five floors sound, levels and kinds equal part 1's tables, the
   balance bar at Lv 1–10).
2. Web: the dungeon screen by id; the four stand-in palettes and their decorations; names in the prompts; the built list.
3. Check in the preview: open each of the ten from the map, walk floor 1, go down a floor, fight once, leave; a floor of
   each new biome drawn on the canvas fallback (the preview can't screenshot WebGL); no console errors.
4. The manual: [dungeons.md](../../game/dungeons.md) (band 1's ten, each biome's designs) and its page with a floor drawn
   from each biome's generator output; [world.md](../../game/world.md) and [kits.md](../../design/kits.md) §9 (the stand-in
   palettes).

## Done when

- `pnpm lint`, `pnpm test` and `pnpm build` pass; main JS under 180 KB.
- In the preview all ten dungeons open and play a floor.

## Deliver

Commit to `main` (`feat(dungeon): …`), watch the deploy, then delete this packet, add a Done row in
[the handoff](../README.md), and log the packet's D-decision (fetch `main` first).
