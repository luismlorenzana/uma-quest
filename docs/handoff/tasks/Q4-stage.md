# Q4 — The stage

**uma-quest · Claude · L · Needs: Q14 · Unblocks: Q5, Q6, and the owner's first measured play**

## Why

Everything uma-quest draws stands on this: three.js loaded on demand, a landscape stage that turns itself on an upright
phone, a camera that follows the leader, a stick and two buttons, battery saver, React drawn over the canvas, and a
recorder that measures the app on the owner's iPhone. M2's risk table puts the turned stage first ("tested on the
phone before anything is built on it"), and HD5 gates the whole engine on frame rate and battery, so this packet also
brings the first measured play.

## Context (read first)

- [first-slice.md](../../design/first-slice.md): Q4, R2–R5, R17, N1–N3, SL10, SL12, SL13, SL16, SL17, and the risks.
- [hd2d.md](../../design/hd2d.md) (after Q3; until then uma-rpg's `docs/design/sprites/hd2d.md`): HD3 the turned stage
  and its reasoning, HD4 the camera.
- [plan.md](../../design/plan.md): NG5, NG6, NG13, NG17; DN26 (stick, Interact, Dash) and DN27 (battery saver).
- uma-platform's [format.md](https://github.com/luismlorenzana/uma-platform/blob/main/docs/sprites/format.md) §2: the
  256 cell, the foot point (128, 240), CR3's one texel per device pixel at DPR 3.
- Q14's app as built: [docs/game/architecture.md](../../game/architecture.md), the save, sync and Home.
- `scripts/check-size.mjs`: `LAZY_MODULES` and the 180 KB check.
- uma-rpg's freeze (NG13, its D308) and its `CLAUDE.md`, `README.md` and `docs/handoff/README.md`, which this packet
  edits.

## Decisions made

- **Requirements covered** (from the brief):
  - **R2:** draws with three.js, loaded on demand, on the turned stage: always landscape, turning itself when the phone
    is upright, with touches mapped through the turn and the safe areas kept (NG5, NG6, HD3).
  - **R3:** an orthographic camera tilted down that follows the leader; sprites at whole device pixels (HD4, CR3).
  - **R4:** a floating stick on the left half, Interact and Dash on the right; the keyboard on a desktop (DN26).
  - **R5:** battery saver on by default on a phone: 30 fps, no blur or glow; a setting turns it off (DN27).
  - **R17:** the app records its own measurements and syncs them; it asks for the battery percentage at the start and
    end of a measured play.
  - **N1** main JS ≤ 180 KB gzip, three.js and every scene in `LAZY_MODULES`; **N2** 60 fps targeted, 30 the floor,
    battery per ten minutes recorded; **N3** landscape, 44 pt targets, safe areas, `h-dvh`, reduced motion.
- **Calls it rests on:** SL10 (the slice draws its own few menus over the canvas; KL1 requested from here), SL12
  (measurements on the phone, in `quest-api`'s `measurements` collection, never the save), SL13 (uma-rpg freezes now),
  SL16 (no new cloud resources), SL17 (built for the iPhone; the keyboard is for development).
- **three.js `0.187.0`, pinned exact,** the newest release on 2026-11-08 (with `@types/three` to match). If a newer one
  is out when the packet starts, pin that instead and record it. It's imported only from the lazy stage module, and
  `three` plus the stage's own files go into `LAZY_MODULES`.
- **The turned stage:**
  - The stage is a fixed landscape box of `max(w, h) × min(w, h)` CSS px. When the viewport is taller than wide, it's
    rotated **90° clockwise** about the viewport's centre, so the phone turned to its left (notch on the left) shows it
    upright. When iOS rotates the page itself, the stage simply isn't turned.
  - **Touches:** one pure function maps a viewport point into stage coordinates through the turn, and its inverse; both
    tested at 0° and 90°, including the corners.
  - **Safe areas:** the four `env(safe-area-inset-*)` values are read once per resize (from a probe element) and turned
    with the stage, so the stage's own left inset is the viewport's top inset when turned. Tested.
  - React overlays render inside the turned box, so they turn with it.
- **The camera:** a `THREE.OrthographicCamera` pitched **35° down** from the horizontal (a constant to tune on the
  phone), looking along the stage's depth. It follows the leader with a short ease and no lag at rest. The frustum is
  sized so **one sprite texel is one device pixel** at the sprite's plane: a sprite's quad is 256 world-texels wide, and
  the camera's scale is `devicePixelRatio`-aware. Sprites are billboards facing the camera; each frame their projected
  foot point snaps to a whole device pixel (R3).
- **World units:** 1 world unit = 1 tile = **128 texels** (Q5's kit spec confirms it), so a standing Uma (≈ 208 texels)
  is about 1.6 tiles tall.
- **Input:**
  - a floating stick that appears where a thumb lands on the stage's left half, with a dead zone and full speed at
    40 pt; Interact and Dash on the right half, 56 pt circles (above the 44 pt minimum);
  - the keyboard on a desktop: WASD or arrows, Space or Enter to interact, Shift to dash.
- **Battery saver:** on by default when the device is a touch phone (`pointer: coarse`), off on a desktop. It caps
  rendering at 30 fps (every other animation frame), uses DPR as is (never above 3), and turns off post effects (Q5's
  tilt-shift and bloom). A toggle in the stage's pause menu turns it off; it's stored per device under the kit's
  storage prefix (`quest.`), never in the save.
- **The overlay:** uma-kit's React pieces (buttons, panels, the help button) drawn over the canvas. The stage brings a
  pause button, the pause menu (battery saver, measure, leave), and the stick and buttons. Player-facing text is short
  (N11).
- **The measurement recorder (R17, SL12):**
  - `@quest/domain` gains `Measurement` and its parser: `{ id, build, kind: 'play', scene, startedAt, endedAt, device:
    { dpr, width, height, saver }, fps: { mean, low1, min, samples }, loads: Record<string, ms>, chunks: Record<string,
    bytes>, battery: { start, end } | null }`. `low1` is the 1 % low over the play. Tests.
  - The web records frame times with a ring buffer, loads with `performance.mark`/`measure` (the stage chunk, three.js,
    the first frame), and chunk sizes from `performance.getEntriesByType('resource')` (`encodedBodySize`).
  - **A measured play:** "Measure" in the pause menu asks for the battery percentage (a number field), runs ten minutes
    with a small timer, then asks again. A play ended early is recorded with its real length.
  - It's queued in Dexie and sent to `POST /api/measurements` when online. `quest-api` writes `measurements/{id}` in the
    `quest` database (the dev JSON store locally), owner-guarded. `GET /api/measurements` lists the latest 50 for Q13's
    page. **Never part of the save.** `quest-api-runtime` already holds `datastore.user` on `quest`, so there is no IAM
    change and no new resource (SL16).
- **The test room:** route `/test-room`, linked from Home's menu (production too, since the owner measures in the
  installed app). A floor of stand-in blocks with a few walls and steps, and one stand-in Uma: a code-drawn quad at the
  format's cell and foot point (no Uma art). The leader walks with the stick; the camera follows.
- **Checking in the preview pane:** it can't screenshot WebGL, so check the stage with `read_page` and
  `javascript_tool` (scene state, `renderer.info`, the recorder's numbers) plus a `?debug` 2D overlay that draws the
  leader's position and the stage's insets. The look is the owner's phone check.
- **KL1, the landscape kit layout:** write the request from what this overlay needed, as a "Both apps:" request
  (the [change protocol](https://github.com/luismlorenzana/uma-platform/blob/main/docs/change-protocol.md)), in
  `docs/design/kl1-request.md` here. Hand it to uma-platform: point its handoff's KL1 row at the request (a docs change
  there, following its CLAUDE.md), and message its session if one is running. It's needed by Phase 5, not the slice
  (SL10, NA6).
- **uma-rpg's freeze (SL13, NG13):** write it into uma-rpg's `CLAUDE.md`, `README.md` and `docs/handoff/README.md`:
  frozen from 2026-11-08 (or the day this packet starts), still live, bug fixes only, new work in uma-quest. The owner
  approved this change on 2026-11-08. Nothing else in uma-rpg changes.

## Do

1. Add three.js; the lazy stage module (`apps/web/src/stage/`); `LAZY_MODULES` updated; the size check passing.
2. The turned stage, the touch and inset maps with tests, and the overlay layer.
3. The camera, the pixel snap, the stand-in Uma and the test room.
4. The stick, the buttons and the keyboard; battery saver and its toggle.
5. The recorder: the domain type and parser, the web's recorder and queue, the API's `measurements` controller and its
   Firestore and local stores, all with tests.
6. The manual: `docs/game/stage.md` (the turned stage, the controls, battery saver, measured plays), linked from the
   manual's README.
7. KL1's request, handed to uma-platform. uma-rpg's freeze notes.
8. Push, watch the deploy, and ask the owner in one line for the ten-minute measured play, with the link.

## Done when

- `pnpm lint`, `pnpm test` and `pnpm build` pass; main JS stays ≤ 180 KB gzip with three.js lazy, and the size check
  refuses three.js in the initial JS.
- Locally: `/test-room` runs on 5184; the leader walks with the keyboard; the recorder's numbers read back from the API.
- In production: the test room runs in the installed app; **the owner's measured play is recorded**, and the Done row
  lists its fps (mean, 1 % low), load times, chunk sizes and battery per ten minutes.
- KL1's request is in uma-platform's hands; uma-rpg's freeze is written in its CLAUDE.md, README and handoff.
- uma-rpg's and uma-farm's sites are unchanged.

## Deliver

Commit to `main` (`feat(stage): …`), delete this packet, add a Done row in [the handoff](../README.md) with the workflow
link and the measured numbers, and log the packet's D-decision (fetch `main` first). Revise Q5's and Q6's packets if
anything here changes their inputs.
