# The world

> **Status: 2026-11-08, Q5 (D15).** How a room and a town are built and walked, as running in the test scenes
> (`/test-room`, the pause menu's **Scene**). **The forest is built from ChatGPT's forest kit** (Q7; pinned by Q37, D30)
> **and the towns from its Warrior town kit** (Q15; pinned by Q38, D60), both from uma-art **2.28.0**: `stage/world/kits.ts`
> parses each atlas with `parseKitAtlas`, refuses it if `kitMissing` finds a gap, and hands it to uma-stage, which loads
> its page once as a texture. A room or dungeon builds on the stand-in until its page arrives, then rebuilds on it; the
> town waits up to 2.5 s for its kit (in the install, so it usually arrives at once), then builds once. 2.28.0 also holds
> the four band-1 biomes' kits (Q33, drawn in code), which band 1's dungeons build on (Q24), and the four region towns'
> (Q32), which band 1's towns build on (Q23). The contract is [the kit spec](../design/kits.md). Visual page:
> [previews/world.html](previews/world.html).

## The short answer

- **A scene is a design plus a kit.** The design is a grid of tiles with heights; the kit is a 2D atlas. Code builds the
  3D (DN28).
- **Two test scenes:** a forest hall (a raised back up a flight of stairs, a drop, two pillars, a Spring, a waystone, a
  chest, the stairs down) and a town corner (an inn, a house, a shop, a square with a well, a terrace up a flight).
- **Light** is painted into the kit; the scene adds a sky light, a key light from the top front-left, the four nearest
  live lights (a lantern, the Spring, the waystone), fog, and **tilt-shift and bloom when battery saver is off**.

## Building a scene

| | |
|---|---|
| Units | A tile is 1 × 1; a level is one tile high; a wall is two levels; heights 0–2 |
| Floors | A top a tile, a kit floor variant picked by the tile's position (the same room always looks the same) |
| Walls | A front face two levels tall and a top |
| Raised floors | A riser face a level, wherever the tile in front is lower |
| Stairs | Four steps climbing one level, each with its top and its front |
| A drop | Nothing, or the kit's dark `void` a level below |
| Faces built | Only tops and south faces: the camera never turns, so east, west and north faces are never seen |
| Front walls | A wall at the south edge of walkable ground is cut down to a kerb (a quarter level) so it can't hide the party; pillars and back walls stay full (Q10, D18) |
| Props | Upright cards at a tile's middle, stretched like the sprites; the dungeon's pieces on their spots, decorations on `prop` spots; a blocking prop closes its tile |
| Town buildings | A front of modules a level per column (a door on the ground storey, a wall and a window a storey elsewhere), a roof slope to a ridge over the middle, a flat roof behind it, a sign beside an inn's or shop's door |
| Drawing | The ground and walls merged into one mesh a kit page, the props into another: the room draws in **20** calls with the effects on, the town in **4** with battery saver |

## Light and the look

- **Sky and key light:** a hemisphere light and a directional light from the top front-left, as the sprites and kits are
  lit (format.md §10).
- **Live lights:** every frame, the four lights nearest the party (from props with a `light`) are lit; a lantern flickers.
- **Fog:** coloured per scene, from about 4 tiles beyond the party.
- **Tilt-shift and bloom** (HD4): the far and near bands blur and bright lights glow softly. **Off under battery saver**
  (DN27), which draws straight to the screen.

## Walking

- She steps between tiles at the same level, and **up or down a level only by stairs** (from their foot, off their top);
  she can't walk off a flight's side, a ledge or into a drop.
- Walls, blocking props and town buildings stop her; she slides along them.
- On stairs her height follows the slope.
- **Auto-walk** walks each scene's loop: round the room, up the stairs and back; round the town square, up to the terrace
  and back.

## The test scenes

Both are in the formats the generator and the town builder read, parsed by the domain's parsers in tests:
`apps/web/src/stage/world/designs.ts`. The pause menu's **Scene** switches between them; a measured play records which
(`test-room` or `test-town`).

## For development

`/test-room?debug` adds the scene, the live lights and whether the effects are on to the readout, and puts the engine on
`window.questStage`, so a check can step frames by hand (`questStage.step()`) where no animation frames run.
