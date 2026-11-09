# Q21 — Menus onto `KitStage`

**uma-quest · Claude · M · Phase 5, B1 · Needs: uma-kit 0.18.0 (uma-platform P103, released) · Unblocks: Q27, Q28, Q29;
every later menu**

## Why

The slice draws its few menus itself over the canvas (SL10): the pause menu, the Party sheet, the inn and the shop, each
a hand-made overlay. Band 1 adds many more screens (the party menu, the traveler sheet, the quest log, the smith), and
they should be uma-kit's screens like every other game's (NG5, NG6). uma-kit 0.18.0 brought the landscape layout
uma-quest asked for (KL1): `KitStage` inside the turned stage, sheets from the right edge. This packet pins it and moves
the slice's menus onto it, so Phase 5's new screens are built on the kit from the start.

## Context (read first)

- The spec's [part 6](../../design/spec/06-save-and-screens.md) §2 (SP69) and [its page](../../design/spec/previews/06-save-and-screens.html).
- uma-platform's **P103** (the release: `KitStage`, `useKitStage`, `toStageDelta`, the `*-safe` utilities reading
  `--inset-*`, sheets on a landscape stage from the right edge at `min(26rem, 62cqw)`, `AppFrame` as rails) and its
  review page `docs/kit/previews/landscape.html` in uma-platform; uma-quest's own request,
  [kl1-request.md](../../design/kl1-request.md).
- The game as built: [stage.md](../../game/stage.md) (the turned stage, its insets, touches through the turn),
  [dungeons.md](../../game/dungeons.md) and [town.md](../../game/town.md) (the menus as they are).
- The code: `apps/web/src/stage/controls.tsx` (`MenuButton`, `ToggleRow`, `capture`), `stage/useFieldInput.tsx`, the
  overlays in `dungeon/DungeonScreen.tsx`, `town/TownScreen.tsx`, `map/WorldMap.tsx` and `stage/TestRoom.tsx`, and
  `app/Root.tsx` and `router.tsx`.

## Decisions made

- **Requirements covered:** SP69.
- **Pin `@luismlorenzana/uma-kit` 0.18.0** exactly (P103: uma-quest pins it in its Phase 5 adoption). uma-rpg and
  uma-racer aren't touched.
- **One `KitStage` a field screen,** inside the turned stage box, with `layout="landscape"` and the stage's `turn`, so the
  kit's sheets portal into it and turn with it. The canvas stays underneath; the field's stick keeps the left half.
- **What moves onto the kit:**
  - the **pause menu** (II) in the town, the dungeon and the test room becomes a kit `Sheet` of the kit's rows;
  - the dungeon's **Party sheet** (HP and MP, field casts, items) becomes a `Sheet`;
  - the town's **inn** (Rest, Who leads) and **shop** become `Sheet`s;
  - the **world map**'s place panel uses the kit's rows.
- **What stays the game's own:** the fight screen and its pause (Q9, D21), the scene text box and its bubbles (Q12), the
  field's HUD (stick, Dash, A, Explore, II, the danger meter and the party strip). They're drawn for the stage, not menus.
- **`controls.tsx`'s `MenuButton` and `ToggleRow`** give way to the kit's components where a kit one exists; the
  Encounters toggle and the battery-saver toggle become kit rows.
- **Input:** while a sheet is open the field's controls are off (`useFieldInput`'s `enabled`), as with the overlays today;
  a sheet's drag to close goes through the kit's own turn mapping (`toStageDelta`), so it works upright and turned.
- **The size budget holds:** main JS stays under 180 KB (132.4 KB today). The kit's sheet uses a CSS settle, not Motion
  (P103), so the cost should be small; record the new size.
- **If the kit lacks something** a screen needs, it goes to uma-platform as a request under the change protocol, never a
  fork; the screen keeps its overlay until the kit has it.

## Do

1. Pin uma-kit 0.18.0 (`NODE_AUTH_TOKEN=$(gh auth token) pnpm install`); check the kit's theme and source lines in the
   web's CSS still apply.
2. Wrap the town, dungeon and test-room screens' overlays in a `KitStage`; move the pause menu, the Party sheet, the inn,
   the shop and the map's panel onto kit sheets and rows.
3. Remove what the kit replaces from `controls.tsx`; keep `capture` and `standalone`.
4. Check in the preview at 844 × 390 (landscape) and 390 × 844 (portrait, turned): every sheet opens from the stage's
   right edge, lists scroll, buttons work, a drag closes it, the field's controls stop while it's open and come back after,
   and the safe areas are respected. Check the fight still opens over the field and its own pause still works.
5. The manual: [stage.md](../../game/stage.md) (menus on `KitStage`), [town.md](../../game/town.md) and
   [dungeons.md](../../game/dungeons.md) where they describe the menus, and their pages.

## Done when

- `pnpm lint`, `pnpm test` and `pnpm build` pass; main JS under 180 KB, the new size written down.
- Every slice menu opens on the kit, upright and turned, in the preview; the fight, the scenes and the field HUD are
  unchanged.
- The owner's phone check is the next routine one (no extra step asked for this packet).

## Deliver

Commit to `main` (`feat(ui): …`), watch the deploy, then delete this packet, add a Done row in [the handoff](../README.md),
and log the packet's D-decision (fetch `main` first).
