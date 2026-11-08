# Q5 — The world builder and the kit spec

**uma-quest · Claude · L · Needs: Q4 · Unblocks: Q7 and Q15 (the kit spec), Q10 (the room-design format), Q12**

## Why

DN28 makes a biome kit 2D art and has code build the 3D world from its tiles. That keeps the art lean (ChatGPT draws
flat tiles and props, the cheapest art that looks fine) and puts the HD-2D look in code: depth, painted light, a few
live lights, fog and optional tilt-shift and bloom. The same builder makes towns from a town kit. The kit spec is the
contract ChatGPT draws the forest kit (Q7) and the town kit (Q15) from, and its room-design format is what the dungeon
generator (Q10) reads, so it's written once, here.

## Context (read first)

- [first-slice.md](../../design/first-slice.md): Q5, R6, R7, SL4, SL6, SL7, and Q10's and Q12's needs.
- [hd2d.md](../../design/hd2d.md): HD4 (camera, depth), HD9 as revised (authored kits), HD10 (light tint first).
- [plan.md](../../design/plan.md): DN6 (room designs), DN15, DN16, DN22 (Springs, waystones, chests: they need spots in a
  room), DN28; [campaign.md](../../design/campaign.md): CM21, CM22 (the town's inn and shop), CM24 (the world map).
- uma-platform's [format.md](https://github.com/luismlorenzana/uma-platform/blob/main/docs/sprites/format.md) §2 (the
  cell, CR3) and §10 (style: full colour, lit from the top front-left, clean antialiased edges, no glow).
- uma-platform's [UA8 packet](https://github.com/luismlorenzana/uma-platform/blob/main/docs/handoff/tasks/UA8-held-items-and-bubbles.md)
  and `packages/art/README.md`: how a uma-art family is laid out (atlas PNG plus JSON, masters, a deterministic export).
- Q4's stage as built: [docs/game/stage.md](../../game/stage.md), the camera's world units and battery saver.

## Decisions made

- **Requirements covered:**
  - **R6:** builds the 3D world from a biome kit's 2D tiles (floors, walls, edges, stairs) plus flat sprite props, with
    light painted into the kit, a few live lights near the party, fog, and optional tilt-shift and bloom. The same
    builder makes towns from a town kit (DN28, HD4).
  - **R7:** a written kit spec that ChatGPT can draw a biome kit and a town kit from.
  - **N1:** the builder and its post effects live in the lazy stage chunk.
- **Calls it rests on:** SL4 (forest and the Warrior region's inner town), SL6 (art packets for ChatGPT, stand-ins until
  then), SL7 (kits authored in full colour with masters and a deterministic export, uma-platform P97 and NA4), NA5 (the
  game that draws a family writes its contract).
- **The grid:** 1 tile = 1 world unit = **128 texels** square (Q4). Walls are a tile wide and **two tiles tall** (one
  storey, 256 texels). Heights come in whole storeys (levels 0–2 in the slice). Kit textures are drawn at the sprites'
  density, so a wall facing the camera shows one texel per device pixel at DPR 3, like a sprite.
- **The kit atlas:** a uma-art family per kit (`kit-forest/`, `kit-town-warrior/`), each an `atlas.png` (≤ 2048 px a
  side, more pages if needed) plus `atlas.json` with named frames, as uma-art's families have. Frame metadata adds:
  - `role`: `floor`, `wall`, `edge`, `corner`, `stairs`, `prop`, `battle-ground`, `battle-back`, `battle-mid`,
    `building`, `roof`, `door`;
  - `variant` weights, so a floor scatters its variants deterministically by cell;
  - for props: `foot` (the ground point in texels), `blocks` (whether it stops walking), and `light` (an optional live
    light: colour, radius, and flicker for a torch);
  - for edges and corners: which neighbours they fit (an autotile mask), so the builder picks the right piece.
- **The tile set a biome kit needs** (Q7 draws to this list; Q5 settles it in the spec): floor (3–4 variants), path
  floor, wall face (3 variants), wall top, outer and inner corners, the floor's edge over a drop (4 sides plus corners),
  stairs up a storey (straight), a ramp; props (trees, bushes, rocks, stumps, flowers and grass tufts, logs, a lantern
  post); and the dungeon's functional props, drawn per biome: a chest (closed, open), a Spring, a waystone, stairs down
  and up markers. The battle set: a ground strip, a back layer and two or three mid props, for Q9's fight backdrop.
- **The town kit adds** streets, plaza paving, building walls and roofs in modules, doors, windows, an inn sign, a shop
  sign, fences, a well and market props. Buildings are flat-faced boxes the builder assembles from modules.
- **The room-design format** (shared with Q10, defined once here as a type and parser in `@quest/domain`):
  - a room is a grid up to 16 × 16 cells; each cell has a height (0–2) and a kind (`floor`, `wall`, `void`, `stairs-n`,
    `stairs-e`, `stairs-s`, `stairs-w`);
  - **sockets** on its edges where corridors may join (side and offset), so the generator can link rooms;
  - **spots** the generator fills: `entrance`, `exit-down`, `spring`, `waystone`, `chest`, `miniboss`, `boss`, `prop`;
  - tags (`start`, `end`, `boss-room`, `rest`, `small`, `large`) and a weight;
  - validated by its parser: every floor cell reachable from every socket at legal steps (one storey only by stairs).
- **The town format:** the room grid, plus buildings (footprint, storeys, door cell, the kit modules), paths for
  townsfolk, and markers (`inn`, `shop`, `chapter`, `world-map`, `spawn`).
- **Lighting and effects:**
  - light is painted into the kit (lit from the top front-left, matching format.md §10);
  - the scene adds a hemisphere light and one directional light, plus **up to four live point lights** nearest the
    party (props with `light`), chosen each frame;
  - `THREE.Fog`, coloured per biome;
  - **tilt-shift** (a depth-aware blur at the top and bottom of the frame) and **bloom** through three.js's
    `EffectComposer`, **off under battery saver** (R5).
- **Building it:** merge static geometry per atlas page, so a room draws in a handful of calls; props are instanced
  quads, billboarded like sprites. The target is **≤ 50 draw calls** in the test room, recorded in `renderer.info`.
- **A stand-in kit drawn in code** (canvas textures to the spec's frames), so the builder runs before Q7 and Q15. It
  draws flat colours and simple marks, no art.
- **The spec doc:** `docs/design/kits.md` with its page `docs/design/previews/kits.html`: the grid, the atlas and its
  metadata, the autotile masks, every role's cell size and anchors, the room-design format, the town format, the style,
  and the export (masters plus a deterministic export script, as UA8's props). It's written for ChatGPT to draw from
  alone.

## Do

1. The room-design and town formats in `@quest/domain`, with parsers and tests (reachability included).
2. The builder in the lazy stage chunk: floors, walls, edges, corners, stairs and props from a kit atlas; towns from a
   town kit with the same code. Tests on pure geometry (face counts, the autotile picks, stairs) without WebGL.
3. Lighting, fog, tilt-shift and bloom, with battery saver turning the effects off.
4. The stand-in kit, and the test room rebuilt from it by the builder, with a small stand-in town beside it.
5. `docs/design/kits.md` and its page. Update [Q7](Q7-forest-kit.md) and Q15's draw lists from it.
6. The manual: `docs/game/world.md` (how a room and a town are built, the lights, the effects and battery saver).
7. Push, watch the deploy.

## Done when

- The test room is built from the stand-in kit by the builder, in ≤ 50 draw calls, at Q4's frame rate.
- The kit spec is complete enough for Q7 and Q15 to start: Q7's packet points at it and ChatGPT can draw from it alone.
- The room-design format's parser and tests are in `@quest/domain` for Q10.
- `pnpm lint`, `pnpm test` and `pnpm build` pass; main JS ≤ 180 KB gzip.

## Deliver

Commit to `main` (`feat(world): …`), delete this packet, add a Done row in [the handoff](../README.md) with the workflow
link, and log the packet's D-decision (fetch `main` first). Tell ChatGPT's queue that Q7 is ready (the handoff's state).
