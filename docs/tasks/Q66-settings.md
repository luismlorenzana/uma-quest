# Q66 — Settings

**M1 · uma-quest · Claude · S · Needs: nothing (the title is built) · Unblocks: Home's retirement**

## Why

Options live in three pause menus and Home holds the sync details. One Settings screen, from the title and every pause
menu, puts them in one place.

## Decisions made

- **One screen, four groups:** **Play** (Encounters, Sweeps, text speed), **Sound** (mute, music, effects; from Q65),
  **Display** (battery saver, reduced motion), **Account** (who's signed in, the save's sync state and revision, Sync
  now, the build and master data's release, the farm link, Sign out, the art credits).
- **All kept on the phone**, never in the save, as today's prefs are.
- **Home retires:** its sync details are Account; `/` is the title.

## Do

1. The Settings screen (a kit sheet or full panel), reachable from the title and each pause menu; the prefs moved.
2. Preview: each toggle takes effect; Sync now works; Sign out.
3. Docs: [game.md](../game.md#the-save-and-the-app), [technical/architecture.md](../technical/architecture.md) pages.
   Delete this packet and remove its row from the roadmap.

## Checks

`pnpm lint`, `pnpm test`, `pnpm build`; main JS under 180 KB.
