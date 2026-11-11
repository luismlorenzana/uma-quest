# Q55 — The world pack into the game

**uma-quest · Claude · M (game data and copy) · Needs: the owner's approval of the world pack's names (ST10) ·
Before: towns and dungeons built past band 1 · Unblocks: real names on the world map, the towns and the dungeons**

> Written 2026-11-10 (D48) from [the Story Sandbox design](../../design/story-sandbox.md), step ST10.

## Why

The spec gives every town and dungeon an id (SP2: `warrior-1`, `warrior-1a`, …) but no names: the game shows working
names. D48's world pack, written in the Story Sandbox, proposes a name, an epithet and a short description for all 26
places and all 50 dungeons, and a circuit of 48 tourneys with the towns that hold them. The owner asked for the world
building to feed the game. This packet moves the approved parts in.

## Context (read first)

- The World page in the Story Sandbox (`pnpm stories`), from the private `content/stories/world.json`: the town cards
  and the circuit. [story-sandbox.md](../../design/story-sandbox.md)'s SB22–SB23.
- The owner's approval and any renames: `content/stories/reviews.json` or the request itself.
- The spec's part 1 ([01-campaign.md](../../design/spec/01-campaign.md), SP1–SP16) and wherever the game's map, town
  and dungeon data live today (find them before writing: the world map, the Hub and towns, band 1's dungeons).

## Do

1. Take only what the owner approved; apply every rename.
2. Put the names, epithets and one-line descriptions into the game's data for the Hub, the 25 towns and the 50 dungeons,
   keyed by their existing ids (no id changes; saves stay valid).
3. Show them where the game shows places: the world map, the town's arrival card, a dungeon's entry. No new screens.
4. Put the tourneys a town holds on its notice board as flavour (name, month, one line), from the circuit.
5. Tests for the data's shape (every id has a name; nothing outside the id list); the slice still plays.

## Done when

- The world map, towns and dungeons show the approved names in the game; `pnpm test` and the e2e pass.
- The names in git are the world's own; no character name or story text comes with them.

## Deliver

To `main` (`feat(world): …`). Delete this packet, add a Done row in [the handoff](../README.md), log the D-decision
(fetch `main` first), and ask the owner in one line to look at the map in the game.
