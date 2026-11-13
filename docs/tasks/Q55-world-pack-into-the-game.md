# Q55 — The place names and the tourneys on screen

**Game code · uma-quest · the game session · S–M (one helper, a parser, a dozen call sites, two small additions) ·
Needs: nothing (the data is live since 2026-11-13) · Pick up: whenever the game wants its real names on screen, before
a launch at the latest · Unblocks: Concord, Oakhollow and The Old Wood on the map, in the towns and in the dungeons**

> The content half is done: the owner approved all 76 names as proposed (2026-11-13), and the story session published
> them, with the circuit's 48 tourneys, in the private story pack. This packet is the game's code only. The story
> session doesn't change the game's code (the owner, 2026-11-13); it only edits and republishes the data.

## Why

Every screen still shows the working names: band 1's "Warrior town" and "The forest", and "Mage 3 town" and "Mage 3,
Lv 21" past it. The story pack already carries the approved names, and the app already reads them:
`readStoryPack` puts them in `StoryPackState.world`, and the test room's Story page counts "76 places". But no screen
reads them. `placeNameOf` in `apps/web/src/story/pack.ts` exists and nothing calls it, and every screen calls the
domain's `placeName`. So the names are in the game's data, and none shows.

## What is live

`story/world.<hash>.json` in the private pack (`gs://uma-quest-content/story/`, served at `/api/content/story/…` to a
signed-in player), listed as `index.world`, with the cast and opening already in. Written by the story session as
`content/stories/game/world.json` and exported as is.

```jsonc
{
  "approved": "Q55: …",                       // a note for people; ignore it
  "places": {
    "hub":        { "name": "Concord", "epithet": "The free city at the centre", "about": "…", "tourneys": [ /* 7 */ ] },
    "warrior-1":  { "name": "Oakhollow", "epithet": "The home wood's river town", "about": "…", "tourneys": [ /* 3 */ ] },
    "warrior-1a": { "name": "The Old Wood", "about": "…" },
    "…": "all 76 ids, keyed exactly as packages/domain/src/world/places.ts"
  }
}
```

| Field | On | Limit (longest today) | What it is |
|---|---|---|---|
| `name` | all 76 | 48 (21) | The place's name: Concord, the 25 towns, the 50 dungeons |
| `epithet` | the Hub and the 25 towns | 60 (37) | A short tag line ("The storm stronghold") |
| `about` | all 76 | 400 (255) | A town's epithet then its look; a dungeon's blurb |
| `tourneys` | 11 places | — | The circuit's tourneys the place holds, by month |

The `tourneys` are on the ten band 1 and band 2 towns (41) and the Hub (the 7 held beyond the realm, each with
`"beyond": true`). Towns past band 2 hold none yet. Each tourney:

| Field | Limit (longest today) | What it is |
|---|---|---|
| `id` | kebab-case, stable | The circuit's id |
| `name` | 40 (36) | The tourney's name |
| `grade` | one of `G1`, `G2`, `G3`, `Listed`, `JpnI` | Its grade |
| `month` | 1–12 | When it's held; the list is sorted by it |
| `format` | 24 (16) | One of eight: the pass of arms, the long road, the charge, the mile mêlée, the mire lists, the Grand Prix, the invitation, the trial |
| `line` | 240 (222) | One line of flavour |
| `beyond` | `true` or absent | Held beyond the realm (only on the Hub) |

**Privacy:** the tourney names are real race names. They stay in the private pack: never in git, in a log line or
in a test fixture (tests use invented names). The place names are the world's own, but read them from the pack too,
so the story session can rename a place without a release.

## Do

1. **The parser** (`packages/domain/src/story/pack.ts`, `parseWorldNames` and `WorldNames`):
   - Keep `name` and `about` as they are.
   - Add `epithet` (≤60) and `tourneys`, each tourney checked against the table above. A bad tourney is skipped with an
     issue, and the rest of the place still reads. Sort a place's tourneys by month.
   - Tests in `pack.test.ts`, with invented names.
2. **One name for a place, app-wide.** Every screen asks one helper in `apps/web/src/story/pack.ts` for the pack's name,
   falling back to the domain's `placeName`. Two places read it outside React: `where.ts` and `director.ts`. The
   recommendation: a plain `placeTitle(id)` that reads the module's `state`, beside the existing `placeNameOf(s, id)`.
   Components already re-render through `useStoryPack` (the roster hook subscribes). The ids don't change, so saves
   stay valid. The call sites today (`grep -rn "placeName(" apps/web/src`):

   | File | What shows the name |
   |---|---|
   | `map/WorldMap.tsx` | The zone sheet's row name; "Run open in …" |
   | `town/TownScreen.tsx` | The top chip; the register board's dungeon names (they use `BAND_1_DUNGEONS[].name`) |
   | `dungeon/director.ts` (`dungeonWords`, `leaveWords`) | The cleared card, the claim line, "Leave …" |
   | `home/Home.tsx` | "Continue … · floor n" |
   | `map/where.ts` | Where a party is |
   | `party/PartyMenu.tsx` | A party's place, "made at …", "on a run in …" |
   | `map/RecruitPanel.tsx` | "Waits in …" |
   | `party/TravelerSheet.tsx` | A traveler's path |

3. **The descriptions,** where places already show (no new screens):
   - **The world map's zone sheet:** under a row's facts, a town's epithet, or a dungeon's `about` clamped to two
     lines.
   - **Arriving in a town:** a short card at the top, the name over the epithet, for about three seconds, then the
     usual chip. In the home town the chip keeps the chapter's title.
   - **Entering a dungeon:** the same card, the name over the first sentence of its `about`, then the floor and danger
     chip (`data-testid="danger"`).
4. **The tourneys, as flavour only** (no entry, no rewards, no calendar):
   - **The Hub's register board** (`TownScreen.tsx`, the `register` sheet), already the board where "every cartel is
     nailed first": under the claimed dungeons, a section called "The circuit". It lists every tourney in the pack by
     month: the name, the grade, the host town's pack name ("abroad" for `beyond`), and its line under it.
   - **The world map's town row:** one line, "Holds: <name> (<month>), …", truncated.
   - The region towns have no board yet. A board marker in band 1's towns is a town-design change; it isn't in this
     packet.
5. **Tests:**
   - The parser: the shape, the limits, an unknown id skipped, a bad tourney skipped.
   - The helper: the pack's name, else the working name.
   - The screens with a stub pack (invented names): the map row, the town chip, the register board's circuit.
   - The e2e: band 1 still plays, with no pack and with the stub.

## Done when

- With the live pack, the map, the towns' chips and arrival cards, the dungeons' cards, and the party, run and recruit
  labels read Concord, Oakhollow, The Old Wood and the rest. With no pack, they read the working names, and nothing
  breaks.
- The Hub's register board lists the circuit, and the map's town rows say what each town holds.
- `pnpm test` and the e2e pass, and no name from the pack is in git.

## Deliver

To `main` as `feat(world): …`, watching the deploy. In the same commit:
- delete this packet;
- remove its rows from [the tasks list](README.md) and [the roadmap](../roadmap.md#content-landing-all-along);
- add a line to [game.md](../game.md#the-world) (and [its page](../game.html)): the names come from the story pack, and
  the working names stand in without it.

Then ask the owner in one line to look at the map in the game.

## Not in this packet

- **Renaming a place:** the story session edits `content/stories/game/world.json` and runs `stories:export-game` and
  `stories:publish-game`. No code, no release.
- **A real tourney mode** (entering one, its rules and rewards) is the game's later design, not flavour.
