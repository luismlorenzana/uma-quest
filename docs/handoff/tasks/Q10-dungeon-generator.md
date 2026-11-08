# Q10 — The dungeon generator

**uma-quest · Claude · M · Needs: Q5 ✓ (the room-design format) · Unblocks: Q11 (the dungeon screen)**

## Why

Dungeons are generated from fixed seeds, from 15–25 room designs a biome, with every room reachable (DN6). The slice's
dungeon is the forest's, five floors, the Warrior zone's easier one at Lv 1 (SL4, CM25). The generator is pure domain:
the same seed always makes the same floors, so a party's run, its chests and its fights can be saved without saving the
map (DN18), and thousands of seeds can be tested.

## Context (read first)

- [first-slice.md](../../design/first-slice.md): Q10, R11, N9, SL4.
- [kits.md](../../design/kits.md) §6, the room-design format, and `@quest/domain`'s `world/design.ts` (`RoomDesign`,
  `gridOf`, `canStep`, `reachable`).
- [plan.md](../../design/plan.md): DN6, DN7 (fights from the seed and the fight's number), DN9 (mini-boss and boss stand
  visible), DN15 (Springs at the entrance and floor 3), DN16 (waystones), DN22 (chests), DN18 (a run saves no position);
  [campaign.md](../../design/campaign.md): CM25, CM26 (the lead's boss takes the boss room).
- The builder (Q5): `apps/web/src/stage/world/geometry.ts`, which builds any grid in the room format.

## Decisions made

- **Requirements covered:** **R11** (one biome's 15–25 room designs, five floors, every room reachable, the same seed always
  the same layout) and **N9** (deterministic and tested).
- **The forest's room designs:** 16 to 20, hand-authored in `@quest/domain` (`dungeon/forest-rooms.ts`), each parsed by
  `parseRoomDesign` in tests. Generic geometry, no content. **Sockets sit at level 0** on the design's edge; raised parts
  are reached by stairs inside the room. Tags say what a room can be: `start` (has `entrance` and `waystone` spots, and a
  `spring` spot), `end` (an `exit-down` spot, and a `miniboss` spot for floor 3's), `boss-room` (a `boss` spot), and
  ordinary rooms (`chest` and `prop` spots).
- **A floor** is rooms in slots on a small grid (slots 18 tiles apart, a room ≤ 16 × 16 centred in its slot, so the largest rooms are two tiles apart), joined by
  corridors one tile wide between facing sockets: out of one socket, across the gap, and in at the other, with a turn in
  the gap when they don't line up. The rooms are linked as a random spanning tree over the chosen slots plus at most one
  extra link, so floors have a loop now and then. A socket no corridor uses is walled off. The floor is one grid in the
  room format (cells and heights), so the builder builds it unchanged.
- **Floors and what they hold:**

  | Floor | Rooms | Start room | End room |
  |---|---|---|---|
  | 1 | 6 | entrance (out of the dungeon), waystone, **Spring** | stairs down |
  | 2 | 7 | entrance (stairs up), waystone | stairs down |
  | 3 | 8 | entrance, waystone, **Spring** | stairs down, **the mini-boss** standing before them |
  | 4 | 8 | entrance, waystone | stairs down |
  | 5 | 5 | entrance, waystone | **the boss room** |

  Chests: two on floors 1–2, three on floors 3–4, one on floor 5, on `chest` spots of rooms other than the start room.
  Decorations fill the rooms' `prop` spots.
- **Randomness:** one seeded generator (a 32-bit mix) from the dungeon's seed and the floor's number; the room picks follow
  the designs' weights. Same inputs, same floors, on every device.
- **Fights' seeds:** `fightSeed(dungeonSeed, floor, fightNumber)`, so a run saved without its map still meets the same foes
  (DN7). The foes themselves are Q11's.
- **Checks on every floor:** every walkable tile reachable from the start; the stairs down, the boss, the mini-boss, every
  chest and the Spring reachable; nothing on a corridor; the generator retries a floor's layout with the next sub-seed if a
  check fails, a bounded number of times, and the tests require that it never needs the last try.
- **Front walls are cut away:** found while planning this packet. A wall whose north neighbour is walkable and south
  neighbour isn't (a room's or corridor's south edge) would hide the floor behind it from the 35° camera, so the builder
  draws it as a low kerb (a quarter level) instead of two levels; it still blocks walking. Pillars (walkable on both
  sides) stay full height. This also fixes the test room's front row and the town's.

## Do

1. The forest's room designs, each parsed in a test.
2. `generateDungeon({ id, biome, level, seed, designs })` → five floors (`dungeon/generate.ts`), and `fightSeed`.
3. Tests: determinism, the floor table, reachability and every placement over 2,000 seeds, retries never exhausted, no two
   seeds in a sample alike.
4. The builder's front-wall cutaway, with tests.
5. `/test-room`'s pause menu gains **Scene: Dungeon** (floor 1 of a fixed seed, and **Next floor**), so the floors can be
   walked before Q11.
6. The manual: `docs/game/dungeons.md` and its page.

## Done when

- Thousands of seeds pass reachability and placement; one seed always yields the same five floors.
- A generated floor builds and can be walked in the test room.
- `pnpm lint`, `pnpm test` and `pnpm build` pass; main JS unchanged.

## Deliver

Commit to `main` (`feat(dungeon): …`), delete this packet, add a Done row in [the handoff](../README.md) with the workflow
link, and log the packet's D-decision (fetch `main` first).
