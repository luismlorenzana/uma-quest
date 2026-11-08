# Q6 — Sprites in the engine

**uma-quest · Claude · M · Needs: Q4; uma-platform's UA5 (a stand-in until it publishes) · Unblocks: Q9, Q12, the
owner's second measured play**

> **Batch 1 is published (uma-platform UA5, 2026-11-08, its P100).** Master data's `latest` is release
> **`4757517816a0`**; its art index's `sprites` map holds all five: 106701 r2, 106801 r4, 111501 r3, 112901 r4 and
> 113401 r2. Each set is the whole traveler profile, 27 actions, 118 frames and 7 face patches, checked by reading the
> release back with the client. What the loader meets:
> - **One page a set**, lossy WebP (quality 90, alpha exact), about 1,730–1,830 × 1,900–1,960 px and 1.34–1.66 MB. As an
>   RGBA texture that's about 14 MB of GPU memory a set while she's on screen.
> - **Frames are trimmed** to their visible pixels: draw the rectangle at `dx`, `dy` inside the 256 cell. `bounds` is
>   still the opaque rectangle (alpha ≥ 128), for the shadow's size. Identical frames share one rectangle.
> - **A face patch's** `place` is its face box in the cell, and its `dx`, `dy` are the trim inside that box.
> - Pin `4757517816a0` to test, or follow `latest`. Later batches publish the same way (uma-platform's pipeline.md §7).
>
> Step 4's switch from the stand-in can happen now.

## Why

The travelers are the game. This packet draws them in the engine from the sets uma-platform's pipeline publishes
(P91, D5): the format's atlas, the face layer and its blinks, four facings in the field, five walking in single file, lit
by the scene with a soft shadow. Until batch 1 is published (UA5), it runs on a stand-in made to the format's cell and
anchors, so nothing waits.

## Context (read first)

- [first-slice.md](../../design/first-slice.md): Q6, R3, R8, N2, N5, SL3.
- uma-platform's [format.md](https://github.com/luismlorenzana/uma-platform/blob/main/docs/sprites/format.md): §2 the
  cell, §3 facings, §4 layers, §5 faces and blinks, §6 per-frame fields and events, §7 the catalog, §13 the release
  family. Calls CR2–CR10, CR18.
- uma-data 1.4.0 (uma-platform P94): `client.spriteSet(manifest, art, outfitId)`, `parseSpriteSet`, the `SpriteSet`
  types in `dist/esm/sprites.d.ts`, and `syntheticSpriteSet()` from `@luismlorenzana/uma-data/testing` for tests.
- uma-platform's UA5, done: [format.md §13](https://github.com/luismlorenzana/uma-platform/blob/main/docs/sprites/format.md#13-the-release-family)
  (the encoding and how sets are packed) and [pipeline.md §7](https://github.com/luismlorenzana/uma-platform/blob/main/docs/sprites/pipeline.md#publishing-a-batch)
  (how a batch is published).
- [plan.md](../../design/plan.md): DN24 (single file), DN25 (no mirroring); [hd2d.md](../../design/hd2d.md): HD10.
- Q4's stage and Q5's builder as built: [docs/game/stage.md](../../game/stage.md), [docs/game/world.md](../../game/world.md).
- How Q14 reaches master data: uma-kit's content loader and `uma-server`'s proxy (`/api/master/...`).

## Decisions made

- **Requirements covered:**
  - **R3:** sprites at whole device pixels, one texel per device pixel at DPR 3 (HD4, CR3).
  - **R8:** loads each Uma's sprite set from master data's `outfit-sprites` family by outfit id, plays its atlas with the
    face layer and blinks, and walks the five in single file in the leader's steps, tinted by the scene's light, with a
    soft shadow (D5, CR28, DN24, HD10).
  - **N2:** 60 fps targeted, 30 the floor; the second measured play recorded.
  - **N5:** Uma sprites come only from master data's private release, loaded while that Uma is on screen and cached.
- **Calls it rests on:** SL3 (the party is batch 1: 106801, 106701, 112901, 111501, 113401, a stand-in until UA5),
  CR3, CR4 (four facings, never mirrored), CR6 and CR7 (face-only lock, game-run blinks in the battle facing only),
  CR10 (the field set; standing uses the turnaround stills), CR18 (the release family).
- **The loader:** `spriteSet` by outfit id through the content proxy, hash-checked by uma-data. Pages are WebP: each
  becomes a `THREE.Texture` from an `ImageBitmap`, `NearestFilter`, no mipmaps, premultiplied alpha handled. A set
  loads when its Uma enters the scene and its textures are disposed a minute after she leaves (R8, N5). The service
  worker caches `/api/master/files/` CacheFirst, as uma-rpg does, so a set downloads once.
- **The atlas player** (pure, tested without WebGL): plays an action's frames at their `ms` (1×, with a speed factor
  for Q9's 2× and 4×), loops or holds per the catalog, and emits the format's events: `impact`, `release`, `hold`
  [from, to] and `repeat` [from, to]. Q9 drives fights through it.
- **The face layer:** on a locked frame, the active patch draws over the body at the frame's `headOffset`, inside the
  face box. **Blinks** follow format.md §5: every 2.4–5 s at random, half 60 ms, closed 100 ms, half 60 ms, one blink in
  seven doubled; only on locked frames with no other patch, in the battle facing.
- **Facings in the field (CR4, CR10):** walking left plays the battle `walk`/`run`; front, back and right play the field
  set; standing shows the turnaround still for the facing (left: the battle `idle`), with a one-texel breathing bob.
  Dash plays `run-*`. A facing is picked from the walking direction's dominant axis.
- **Single file (DN24):** followers walk the leader's recorded path, about 0.8 tile apart, each facing her own motion,
  stopping when the leader stops.
- **Layers (format.md §4):** shadow, body, face patch; held items and the hand crop are Q9's.
- **Tint and shadow (HD10):** each sprite's colour is the scene's light at her foot point (the hemisphere and
  directional light plus the live lights within range), computed per frame on the CPU and set on her material. The
  shadow is a soft blob on the floor under her foot point, scaled to her `bounds`.
- **The pixel snap:** each frame, a sprite's projected foot point lands on a whole device pixel; the quad is the
  frame's trimmed rectangle placed by its `dx`, `dy` inside the 256 cell (§13).
- **The stand-in set:** until UA5, five stand-ins made to the format: 256 cells, foot (128, 240), a face box, every
  action and facing of the traveler profile, drawn in code as simple tinted shapes (no Uma art), shaped as a `SpriteSet`
  so the same player runs both. Switching to the published sets is a config change.
- **No Uma art in git or in screenshots in git (N4, N5).** Checks on the phone are the owner's.

## Do

1. The loader and texture cache, with tests against a memory release (`buildMemoryRelease`, `syntheticSpriteSet`).
2. The atlas player and its events, the face layer and blinks, with tests (frame timing, loops, holds, repeats, blink
   timing with a seeded clock).
3. Facings, single file, tint and shadow, and the pixel snap, in the test room.
4. The stand-in set; then, once UA5 publishes, batch 1's five from master data (pin the release the handoff names).
5. The manual: `docs/game/sprites.md` (how a traveler is drawn, faces and blinks, single file, loading).
6. Push, watch the deploy, and ask the owner in one line for the second ten-minute measured play, with the link.

## Done when

- Batch 1's five walk the test room from the published sets, blinking, in single file (after UA5; on the stand-in
  before, and the packet stays open until they do).
- **The second measured play is recorded**, and the Done row lists its fps (mean, 1 % low), load times, a set's size and
  battery per ten minutes.
- `pnpm lint`, `pnpm test` and `pnpm build` pass; main JS ≤ 180 KB gzip; no Uma art in git.

## Deliver

Commit to `main` (`feat(sprites): …`), delete this packet, add a Done row in [the handoff](../README.md) with the workflow
link and the measured numbers, and log the packet's D-decision (fetch `main` first).
