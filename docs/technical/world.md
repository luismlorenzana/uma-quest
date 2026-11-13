# The world

> As built, 2026-11-13. How rooms, towns and dungeon floors are built from a design and a kit, lit and walked. The
> builder is uma-stage's (pinned at 0.3.0); the kits are uma-art **2.28.0**'s: the painted forest and Warrior town kits,
> the four band-1 biome kits (meadow, ruins, marsh, coast) and the four other region towns' kits, drawn in code.
> `apps/web/src/stage/world/kits.ts` parses each atlas with `parseKitAtlas`, refuses it if `kitMissing` finds a gap
> (`checkedKit`), and hands it to uma-stage, which loads its page once as a texture. A room or dungeon builds on the
> stand-in kit until its page arrives, then rebuilds on it; a town waits up to 2.5 s for its kit (in the install, so it
> usually arrives at once), then builds once. The kit and design formats are uma-stage's
> ([its README](https://github.com/luismlorenzana/uma-platform/blob/main/packages/stage/README.md): `parseKitAtlas`,
> `parseRoomDesign`, `parseTownDesign`). Visual page: [previews/world.html](previews/world.html).

## The short answer

- **A scene is a design plus a kit.** The design is a grid of tiles with heights; the kit is a 2D atlas. Code builds the
  3D.
- **Which kit:** each dungeon builds on its biome's kit (`BIOME_KITS`), each town on its region's (`TOWN_KITS`; the Hub
  on the Warrior's), and a fight's battle set comes from the dungeon's biome kit.
- **Two test scenes** in the test room: a forest hall (a raised back up a flight of stairs, a drop, two pillars, a
  Spring, a waystone, a chest, the stairs down) and a town corner (an inn, a house, a shop, a square with a well, a
  terrace up a flight).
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
| Front walls | A wall at the south edge of walkable ground is cut down to a kerb (a quarter level) so it can't hide the party; pillars and back walls stay full ([dungeons.md](dungeons.md#front-walls)) |
| Props | Upright cards at a tile's middle, stretched like the sprites; the dungeon's pieces on their spots, decorations on `prop` spots; a blocking prop closes its tile |
| Town buildings | A front of modules a level per column (a door on the ground storey, a wall and a window a storey elsewhere), a roof slope to a ridge over the middle, a flat roof behind it, a sign beside an inn's or shop's door |
| Drawing | The ground and walls merged into one mesh a kit page, the props into another: the test room draws in **20** calls with the effects on, the test town in **4** with battery saver |

## Light and the look

- **Sky and key light:** a hemisphere light and a directional light from the top front-left, as the sprites and kits are
  lit (format.md §10).
- **Live lights:** every frame, the four lights nearest the party (from props with a `light`) are lit; a lantern flickers.
- **Fog:** coloured per scene, from about 4 tiles beyond the party.
- **Tilt-shift and bloom:** the far and near bands blur and bright lights glow softly. **Off under battery saver**,
  which draws straight to the screen.

## Walking

- She steps between tiles at the same level, and **up or down a level only by stairs** (from their foot, off their top);
  she can't walk off a flight's side, a ledge or into a drop.
- Walls, blocking props and town buildings stop her; she slides along them.
- On stairs her height follows the slope.
- **Auto-walk** (the test room) walks each scene's loop: round the room, up the stairs and back; round the town square,
  up to the terrace and back.

## The test scenes

Both come with uma-stage (`TEST_ROOM` and `TEST_TOWN`, with their loops), in the formats the generator and the town
builder read, and are parsed by the formats' parsers in tests. The pause menu's **Scene** switches between them; a
measured play records which (`test-room` or `test-town`).

## For development

`/test-room?debug` adds the scene, the live lights and whether the effects are on to the readout, and puts the engine on
`window.questStage`, so a check can step frames by hand (`questStage.step()`) where no animation frames run. A town
(`/town/<id>?debug`) and a dungeon ([dungeons.md](dungeons.md#for-development)) put their engine there too.
