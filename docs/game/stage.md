# The stage

> **Status: 2026-11-08, Q4 (D14); menus on uma-kit's `KitStage` (Q21, D29).** The 3D stage as built: three.js on demand, the turned stage, the camera, the controls,
> battery saver and measured plays, in the **test room** (`/test-room`, the **Test room** button on Home). Stand-in blocks
> and a stand-in Uma for now: Q5 builds rooms from kits, Q6 brings the real sprites. Visual page:
> [previews/stage.html](previews/stage.html).

## The short answer

- **Landscape always.** Held upright, the stage turns itself; turn the phone to the left (notch on the left) to see it
  upright. With the rotation lock off, iOS turns the page and the stage simply isn't turned.
- **Pixel-exact:** an orthographic camera tilted 35° down; one sprite texel is one device pixel; the camera and the Uma
  move in whole device pixels.
- **Controls:** a floating stick on the left half, **A** (Interact) and **Dash** on the right; the keyboard on a desktop.
- **Battery saver** is on by default on a phone: 30 frames a second, no blur or glow. The pause menu turns it off.
- **Measured plays:** the app records its own frame rate, load times and chunk sizes, and asks you for the battery
  percentage at the start and end. They sync to `quest-api`, never into the save.

## The turned stage

| | |
|---|---|
| Its size | `max(w, h) × min(w, h)` CSS px: 852 × 393 on an iPhone 15 Pro |
| Upright phone | Turned 90° clockwise about its top left, then moved right by the viewport's width |
| Touches | Mapped through the turn: viewport (x, y) is stage (y, viewport width − x) |
| Safe areas | Read from `env(safe-area-inset-*)` and turned with it: upright, the notch's inset is the stage's left and the home bar's its right. Set on the stage as `--inset-top`, `--inset-right`, `--inset-bottom`, `--inset-left` |
| Overlays | Drawn inside the stage, so they turn with it |

**Menus are uma-kit's sheets on its `KitStage`** (uma-kit 0.18.0, KL1, uma-platform P103; Q21, D29). `TurnedStage` puts a
`KitStage` inside the stage box (landscape, turned 90 on an upright phone), so the kit's `Sheet`s portal into the stage,
size by it, slide in from its right edge (the phone's bottom when upright) at `min(26rem, 62cqw)`, read the stage's
`--inset-*` safe areas and close on a drag through the turn, the ✕, a tap on the scrim or Escape. The pause menu, the
dungeon's Party sheet and the town's inn and shop are sheets of the kit's buttons, with the game's own switch and cycle
rows (the kit has none). The fight screen, the scene text box and the field HUD stay the game's own.

## The camera and pixels

- **One world unit is one tile of 128 texels.** A sprite cell (256 texels) is two units wide; a standing Uma
  (≈ 208 texels) is about 1.6 tiles tall.
- **The camera** is orthographic, pitched **35°** down, looking into the room, sized so 128 device pixels show one unit.
  It follows the leader with a short ease and stops dead when she does.
- **Sprites stand upright**, stretched by 1 / cos 35°, so the tilt draws each texel row on exactly one device row.
- **Whole device pixels:** the camera moves by whole pixels along its own axes, and each sprite's foot is placed on a pixel
  edge, so nothing shimmers. The drawing buffer is the stage's size × the device pixel ratio (at most 3).
- **Light:** a sky-and-ground light and a key light from the top front-left, as the sprites are drawn (format.md §10).

## The controls

| Control | Phone | Desktop |
|---|---|---|
| Walk | The floating stick: touch anywhere on the left half; full speed 40 pt from where the thumb landed, nothing inside 6 pt | WASD or the arrows |
| Dash | Hold **Dash** (56 pt) | Shift |
| Interact | **A** (56 pt) | Space or Enter |
| Pause | **II**, top left | Escape |

Walking is 3 tiles a second, dashing 5.4. Walls stop her, and the dais's sides are a ledge: up and down by its steps only.

## The pause menu

| Item | What |
|---|---|
| Battery saver | On or off; remembered on this device (never in the save). On by default on a touch phone |
| Auto-walk | She walks a loop round the room by herself, for a measured play you don't have to steer |
| Scene | Room, Town or Dungeon (with its floor) |
| Next floor | The dungeon scene's next floor |
| Measure 10 min / Stop and save | Starts a measured play, or ends one early |
| Fight · Start fight | Forest foes, Mini-boss or Boss, then the fight (Q9) |
| Leave | Back to Home |
| Resume | The sheet's footer |

## A measured play

The owner skips the ten-minute plays (D21): a dungeon run records each floor as it's played instead
([dungeons.md](dungeons.md#playing-a-run-q11)), with no prompt. The measured play stays in the test room for a battery
reading when one is wanted.

1. **Measure 10 min** asks for the battery percentage (iOS doesn't let a web app read it). **Without battery** skips it.
2. Ten minutes of play count down at the top (**Measuring · 9:41**). Time with the app hidden isn't counted, and the
   screen is kept awake.
3. At the end (or **Stop and save**) it asks for the percentage again, then saves.
4. The play is kept on the phone first, then sent to `POST /api/measurements`; offline, it syncs next time.

**What it records:** the frame rate (the mean, the 1 % low, the slowest frame and a mean every 10 s), the time played,
the load times (the app, the stage's chunk, the first frame, from the tap), the gzip sizes of the chunks it loaded, the
device (pixel ratio, stage size, battery saver, installed or not) and the two battery percentages. Stored in
`measurements/{id}` in the `quest` database with your uid; `GET /api/measurements` lists the latest 50. **Never part of
the save.** Q13 writes them up.

## Loading on demand

three.js and the stage load only when the test room opens (N1): the main JS stays **131.1 KB** gzip of the 180 KB budget,
and the stage's chunk is **139.3 KB** gzip. `LAZY_MODULES` lists three.js, the stage and the fight engine, so the build
fails if any of them reaches the first screen. The build writes every chunk's gzip size to `/build-sizes.json`, which a
measured play reads.

## For development

`/test-room?debug` shows a readout: her position and height, frames a second, draw calls and triangles, the drawing
buffer and pixel ratio, battery saver, and the stage's size, turn and insets (the preview pane can't capture WebGL). The
test room is 7 draw calls.
