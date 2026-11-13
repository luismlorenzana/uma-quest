# Q67 — Dev surfaces out of the way

**M1 · uma-quest · Claude · S · Needs: nothing**

## Why

The test room, `?debug` hooks and the measured play sit beside the game. They stay useful for development and for
checking landed content, but a player should never meet them.

## Decisions made

- **The test room** (`/test-room`) and its pages (scenes, fights, Story, Enemies, the measured play) open only in
  development builds or behind an **owner switch** in Settings → Account (off by default, kept on the phone).
- **`?debug` hooks** (`window.questStage`, `window.questRun`) attach only in development builds or with the switch on.
- **Runs keep recording measurements** quietly (they cost nothing visible); the measured play stays in the test room.
- Nothing is deleted: the switch hides, it doesn't remove.

## Do

1. The switch, the guards on the route and hooks, the test room's link moved to Settings when on.
2. Preview: a production build hides them; the switch shows them.
3. Docs: [technical/stage.md](../technical/stage.md) (For development). Delete this packet and remove its row from the
   roadmap.

## Checks

`pnpm lint`, `pnpm test`, `pnpm build`.
