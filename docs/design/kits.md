# The kit spec

> **Status: 2026-11-08, Q5 (D15).** The contract a **kit** is drawn to: the 2D art uma-quest's world builder turns into
> 3D towns and dungeons (DN28). ChatGPT draws the slice's two kits from it, the forest (Q7) and the Warrior region's
> town (Q15), as uma-art families; uma-quest's builder reads them. It also defines the **room-design format** the dungeon
> generator reads (Q10) and the **town format** (Q12). Visual page: [previews/kits.html](previews/kits.html).
>
> It rests on uma-platform's [format.md](https://github.com/luismlorenzana/uma-platform/blob/main/docs/sprites/format.md)
> (the sprites' cell and style), [hd2d.md](hd2d.md) (HD4, HD9 as revised) and SL7 (authored in full colour, NA4).
> The code is the final word: uma-platform's `@luismlorenzana/uma-stage` (its `formats`, re-exported by `@quest/domain`'s
> `world/kit.ts` and `world/design.ts`, and its world builder; uma-platform P142, D53).

## The short answer

- **A kit is one atlas** (a PNG page, 2048 px a side) plus `atlas.json` naming every frame, its role and its anchors.
- **Everything is drawn at the sprites' density:** a tile is **128 × 128 texels**, so a wall facing the camera shows one
  texel per device pixel on the iPhone, like a traveler standing in front of it.
- **The camera never turns.** It looks down at 35° from the south. Only **tops** and **south-facing faces** are ever
  seen, so a kit draws floors, wall faces, wall tops, risers and stairs, and nothing for east, west or north sides.
- **Props are upright cards**, like the travelers: trees, rocks, lanterns, chests, a Spring, a waystone.
- **Full colour, lit from the top front-left,** matching the sprites. Light and shading are painted into the kit; the game
  adds a few live lights and fog.

## 1. How the builder uses a kit

| Piece | The builder draws | From the frame |
|---|---|---|
| A floor tile | Its top, a 1 × 1 tile | A `floor` variant, picked per tile by weight |
| A raised floor's front | One face a level, down to the tile in front | A `riser` variant |
| A wall | Its front face, two levels tall, and its top | A `wall` variant (128 × 256) and `wall-top` |
| Stairs | Four steps climbing one level, each step's top and front | `stairs` (its four bands, bottom to top) and a `riser` |
| A drop (void) | Nothing, or a dark floor a level below | `void`, if the kit has it |
| A prop | An upright card at a tile's middle, its foot on the ground | A `prop`, its `foot` and `blocks`; a `light` adds a live light |
| A town building | Its front, a module a level per column, and a roof slope | `building-wall`, `window`, `door`, `roof`, and a `sign` beside the door |
| A fight's backdrop (Q9) | The ground, a far layer and a few mid props | `battle-ground`, `battle-back`, `battle-mid-*` |

**Units:** a **tile** is 1 × 1 on the ground; a **level** is one tile high; a **wall** is two levels (one storey); designs
use levels 0–2. The camera is pitched 35° down and never yaws, so a south face is seen at a slant and a top at 35°: a
floor's texels are foreshortened, a wall's are not.

## 2. The atlas

A kit ships as a uma-art family `kit-<name>/` (`kit-forest/`, `kit-town-warrior/`):

```
kit-forest/
  atlas.png        one page, 2048 × 2048 (more pages only if one won't hold it: atlas-1.png …)
  atlas.json       the frames, below
  masters/         the authored sources
  export.*         the deterministic export script: masters → atlas.png + atlas.json, byte for byte the same each run
  review/          review sheets (props and tiles only)
```

`atlas.json` (checked by `parseKitAtlas`):

```json
{
  "formatVersion": 1,
  "id": "kit-forest",
  "kind": "biome",
  "tile": 128,
  "pages": [{ "file": "atlas.png", "width": 2048, "height": 2048 }],
  "frames": {
    "floor-1": { "page": 0, "x": 0, "y": 0, "w": 128, "h": 128, "role": "floor", "weight": 4 },
    "wall-1": { "page": 0, "x": 0, "y": 130, "w": 128, "h": 256, "role": "wall" },
    "lantern": { "page": 0, "x": 520, "y": 400, "w": 64, "h": 192, "role": "prop", "foot": { "x": 32, "y": 186 },
      "blocks": true, "light": { "color": "#ffc46b", "radius": 4, "flicker": true } }
  }
}
```

| Field | What |
|---|---|
| `kind` | `biome` (a dungeon's kit) or `town` |
| Frame names | kebab-case; variants end in a number (`floor-1`, `floor-2` …); named pieces use the names in §4 |
| `page`, `x`, `y`, `w`, `h` | The frame's rectangle on its page, in texels; pages are at most 4096 px a side (2048 recommended) |
| `role` | What the builder does with it (§3) |
| `weight` | For variants: how often each is picked (1–100, default 1). The pick is a hash of the tile's position, so a room always looks the same |
| `foot` | Props, mid props and signs: the point that sits on the ground, in the frame's texels |
| `blocks` | Props: whether it stops walking (a tree, a rock: yes; flowers, the stairs down: no) |
| `light` | Props: a live light it casts: `color` (#rrggbb), `radius` in tiles (1–12), `flicker` for a flame. The four nearest the party are lit |

Leave 2 px of transparent space between frames.

## 3. Roles and sizes

| Role | Size (texels) | Drawn as | Rules |
|---|---|---|---|
| `floor` | 128 × 128 | A tile's top | **Tiles seamlessly** with every other floor variant, in any order and any orientation the kit allows (no rotation is applied) |
| `wall-top` | 128 × 128 | A wall's top | Tiles seamlessly with itself |
| `wall` | 128 × 256 | A wall's front, two levels | Tiles left to right; its bottom row meets the floor; its top row meets `wall-top` |
| `riser` | 128 × 128 | A level of a raised floor's front | Tiles left to right and stacked; its **top 16 texels are the lip**, the floor's edge hanging over (grass, a stone kerb) |
| `stairs` | 128 × 128 | Four steps' tops | Four bands of 32 texels, the **bottom band the lowest step**; each step's front is a `riser` slice |
| `void` | 128 × 128 | A drop's bottom, a level below | Optional; dark |
| `prop` | Free, ≤ 1024 × 1024 | An upright card | Needs `foot`; drawn at the sprites' density, so a tree ~320 texels tall stands about 2.5 tiles |
| `battle-ground` | 1024 × 256 | A fight's ground strip (Q9) | Tiles left to right |
| `battle-back` | 2048 × 512 | A fight's far layer (Q9) | Tiles left to right; the horizon about two thirds down |
| `battle-mid` | Free, ≤ 1024 × 1024 | A prop between the fighters and the back (Q9) | Needs `foot` |
| `building-wall` | 128 × 128 | A level of a building's front | Tiles left to right and stacked |
| `window` | 128 × 128 | The upper level of a storey | Lines up with `building-wall` |
| `door` | 128 × 256 | The ground storey's door column | Its bottom row on the street |
| `roof` | 128 × 128 | A roof slope, repeated up it | Its **top edge toward the ridge**; tiles left to right and up |
| `sign` | Free, ≤ 1024 × 1024 | Hung on a front beside the door | Needs `foot` (its bottom middle) |

## 4. What a kit must hold

`kitMissing` checks these; `*` means at least one frame of that role.

**A biome kit:** `floor*`, `wall*`, `wall-top`, `riser*`, `stairs`, and the dungeon's pieces as props: `chest-closed`,
`chest-open`, `spring`, `waystone`, `stairs-down`, `stairs-up`; and the fight set: `battle-ground`, `battle-back`,
`battle-mid*`. Every other prop (trees, rocks, flowers …) is a **decoration** the generator scatters on `prop` spots.

**A town kit:** `floor*`, `wall*`, `wall-top`, `riser*`, `stairs`, `building-wall*`, `door`, `window*`, `roof*`,
`sign-inn`, `sign-shop`, and the town's props by name (a well, stalls, barrels …) that town designs place.

## 5. Style

- **Full colour,** drawn to match the travelers ([format.md §10](https://github.com/luismlorenzana/uma-platform/blob/main/docs/sprites/format.md#10-style)):
  **lit from the top front-left** with moderate shading, clean antialiased edges into transparency, no glow.
- **Painted light:** darken where things meet the ground (ambient occlusion at a wall's foot, under a lip), lighten top
  edges facing the light. Don't paint cast shadows of props on floors: the game draws a soft shadow under each card.
- **Readable at a glance on a phone:** walkable floors calm and mid-toned; walls and risers clearly darker or lighter than
  the floor; props with a clear silhouette.
- **No text** except a sign's short word, and no Uma art (CR19).

## 6. The room-design format (for the generator, Q10)

A **room design** (`RoomDesign`, parsed by `parseRoomDesign`) is a grid up to 16 × 16 tiles:

| Field | What |
|---|---|
| `id`, `biome` | kebab-case |
| `cells` | One string a row from the back (z = 0) to the front; one character a tile: `#` wall, `.` floor, `_` void, `N` `E` `S` `W` stairs climbing toward that side |
| `heights` | The same shape, one digit (0–2) a tile; absent, all 0. A stairs tile's digit is its foot; the tile it climbs to must be one level up |
| `sockets` | Where corridors join: `{ side, at }`, `at` the column (n, s) or row (e, w) of a walkable edge tile |
| `spots` | `{ kind, x, z }` on reachable floor: `entrance`, `exit-down`, `spring`, `waystone`, `chest`, `miniboss`, `boss`, `prop` |
| `tags` | `start`, `end`, `boss-room`, `rest`, `corridor`, `small`, `large` |
| `weight` | 1–100: how often the generator picks it |

**Steps:** a tile steps to its neighbour at the same level; up or down a level only by stairs (onto their foot from the
low side, off their top onto the next level); never off a flight's side, but across a wide flight's own tiles. **Every
walkable tile must be reachable from the first socket.** The parser refuses anything else.

## 7. The town format (Q12)

A **town design** (`TownDesign`, parsed by `parseTownDesign`) uses the same grid, up to 40 × 30, plus:

| Field | What |
|---|---|
| `region` | Whose town kit: `warrior` in the slice |
| `buildings` | `{ id, kind, x, z, w, d, storeys, door }`: an inn, a shop or a house, one or two storeys, on level floor; its door on its front (south) face at column `x + door`; the tile in front must be reachable |
| `paths` | Where townsfolk walk: tile points and `loop` |
| `markers` | `spawn` (required), `inn`, `shop`, `chapter`, `world-map`, on walkable tiles |
| `props` | Kit props by name, on walkable tiles |

## 8. Delivering a kit

1. Draw every frame of §4 to §3's sizes, in §5's style.
2. Pack them with the export script into `atlas.png` and `atlas.json`, and commit the masters and the script (SL7, NA4).
3. Make review sheets: the kit on dark and light; a sample room built from it (uma-quest's builder can render one when it
   pins the release); a sheet with the stand-in traveler for scale. Sheets with real Uma art stay local.
4. Release uma-art as a minor; the owner approves the look. uma-quest's first packet that draws the kit pins it, parses
   it with `parseKitAtlas` and swaps out the stand-in.

## 9. The stand-in kits

`apps/web/src/stage/world/standInKit.ts` draws both kits in code to this spec (flat colours and simple marks, no art).
**The forest's is replaced by Q7's kit** (uma-art 2.23.0, pinned by Q37, D30) and stays only as the fallback while its
page loads or offline before it was ever fetched; **the town's is replaced by Q15's kit** (pinned by Q38, D60, at
uma-art 2.28.0) the same way, and **the meadow, ruins, marsh and coast by Q33's code-drawn kits** (Q24, D63). Both stand-ins now live in uma-stage (`standInKitAtlas`, ST1); they still name a town's
`stall` and `flowers`, so a town on the stand-in shows no market stall or flower boxes until its kit arrives. The test room and test town were built
from them: a forest hall with a raised back, stairs, a
drop, pillars and every dungeon piece; and a town corner with an inn, a house, a shop, a square, a well and a terrace.

## 10. Calls

| Id | Call |
|---|---|
| D15 (1) | A level is one tile high (revising D10's whole storeys): stairs climb one level in one tile, at 45°, as four steps; walls stay two levels |
| D15 (2) | Only tops and south faces are built: the camera never yaws, so east, west and north faces are never seen |
| D15 (3) | Edges and corners come from geometry (a riser wherever the tile in front is lower), not autotile masks (revising D10): a riser's top 16 texels carry the lip |
| D15 (4) | Kits are one 2048 px page in the slice, frames named and roled in `atlas.json`, variants picked by a position hash |
| D15 (5) | Props stand upright, stretched 1 / cos 35° like the sprites, snapped to the pixel grid |
