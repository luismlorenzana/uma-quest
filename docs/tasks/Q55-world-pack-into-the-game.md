# Q55 — The world pack into the game

**Content lane (names) · uma-quest · Claude · M (game data and copy) · Needs: the owner's approval of the world pack's names (ST10) ·
Before: towns and dungeons built past band 1 (M3) · Unblocks: real names on the world map, the towns and the dungeons**

> Written from [the Story Sandbox design](../design/story-sandbox.md), step ST10.

## Why

Every town and dungeon has an id (`warrior-1`, `warrior-1a`, …; [game.md](../game.md#the-world)) but only working names:
band 1's read "the Warrior town" or "the forest", and bands 2–5 "Mage 3, Lv 21". The world pack, written in the Story
Sandbox, proposes a name, an epithet and a short description for all 26 places and all 50 dungeons, and a circuit of 48
tourneys with the towns that hold them. The owner asked for the world building to feed the game. This packet moves the
approved parts in.

## Context (read first)

- The World page in the Story Sandbox (`pnpm stories`), from the private `content/stories/world.json`: the town cards
  and the circuit. [story-sandbox.md](../design/story-sandbox.md)'s SB22–SB23.
- **The proposal (2026-11-13):** `content/stories/game/world.proposed.json`, all 76 places (the Hub, 25 towns, 50
  dungeons) with a name and an about each, from the world pack's town names (`setting.json`) and dungeons (`world.json`).
  The export skips it; once the owner approves, apply any renames and rename it `game/world.json`, then
  `pnpm stories:export-game` and `stories:publish-game` put the names in the game as data (`parseWorldNames`, no app
  release). The notice boards' tourneys are the game-side part left.
- The owner's approval and any renames: `content/stories/reviews.json` or the request itself.
- [game.md](../game.md#the-world)'s world and [towns](../game.md#towns), and wherever the game's map, town and dungeon
  data live today (find them before writing: the world map, the Hub and towns, band 1's dungeons; the 76 places and
  band 1's working names are in `packages/domain/src/world/places.ts`).

## Do

1. Take only what the owner approved; apply every rename.
2. Put the names, epithets and one-line descriptions into the game's data for the Hub, the 25 towns and the 50 dungeons,
   keyed by their existing ids (no id changes; saves stay valid).
3. Show them where the game shows places: the world map, the town's arrival card, a dungeon's entry. No new screens.
4. Put the tourneys a town holds on its notice board as flavour (name, month, one line), from the circuit.
5. Tests for the data's shape (every id has a name; nothing outside the id list); band 1 still plays.

## Done when

- The world map, towns and dungeons show the approved names in the game; `pnpm test` and the e2e pass.
- The names in git are the world's own; no character name or story text comes with them.

## Deliver

To `main` (`feat(world): …`), watching the deploy; in the same commit delete this packet, remove its row from
[the roadmap](../roadmap.md#content-landing-all-along) and update [game.md](../game.md#the-world) (and its page) with
the names. Ask the owner in one line to look at the map in the game.
