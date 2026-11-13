# Q68 — The field party at its size

**M1 · A: a uma-platform session (uma-stage) · B: Claude here · S · Needs: nothing**

## Why

The stage always draws five walkers, so a party of one to four shows stand-in figures in the empty places. With hand
recruiting and parties of any size, the field should show exactly the party.

## Decisions made

- **Part A (uma-stage, a "Both apps" request):** the engine takes the party's size, `setParty(sources)` with one to five
  sources draws that many walkers and hides the rest, and `partySources()` returns that many. Default five, so other
  games are unchanged. Released as an exact-pinned minor.
- **Part B (here):** pin it; the town and dungeon screens pass the party's members; scenes place only them; fights are
  already by member.

## Do

1. A: the change with its tests, released; reply with the version.
2. B: the pin and the screens; preview a party of two walking a town and a dungeon.
3. Docs: [technical/sprites.md](../technical/sprites.md) (single file), [game.md](../game.md#parties). Delete this packet
   and remove its row from the roadmap.

## Checks

`pnpm lint`, `pnpm test`, `pnpm build`; main JS under 180 KB.
