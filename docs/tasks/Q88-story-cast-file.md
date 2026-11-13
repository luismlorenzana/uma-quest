# Q88 — For the story session: the cast file the game reads

**Content lane · the story session · S · Needs: nothing on the game side (the game reads it when it lands) · Unblocks: the whole
cast in Choose five and on the world map's Recruit panel**

> **This is the game's side only.** It says what file the game reads and the least it needs. Who is in the cast, their
> Ways, classes, intros, where they wait and what they say are the story session's call. Add any field you want; the
> game keeps what it doesn't use, and asks before it relies on a new one.

## Why

The game offers the whole cast in Choose five and on the world map's Recruit panel. Until a cast file lands, it offers
the ten travelers it already knows. One file from the story session fills the rest.

## What the game reads

`cast.json` in the story pack (built by `pnpm stories:export-game` from the sandbox's cast pack and `tags.json`, or written
by hand). A list, one entry per traveler:

| Field | Needed? | What the game does with it |
|---|---|---|
| `outfitId` | **Needed** | Who she is: her name, bust, stats and art come from master data by this id |
| `way` | **Needed** | Her Way (`warrior`, `spellblade`, `mage`, `summoner`, `healer`): her tab, her colour, her classes |
| `name` | Optional | Her name when it isn't master data's (a sister); the export fills it from the cast pack |
| `startClass` | Optional | Her first class, one of her Way's classes (the game lists them in [game.md#growth](../game.md#growth)); else her Way's first |
| `intro` | Optional | One or two lines on her card in Choose five and on the map |
| `waitsAt` | Optional | Where she waits to be recruited: `hub` or any town id (`<region>-<band>`); else her Way's band-1 town |
| `recruit` | Optional | What plays when she's recruited: one line, or a short scene in the script format |
| `sameAs` | Optional | Another `outfitId` she is the same person as (they never share a party); by default every entry is her own Uma |

- **Any number of entries;** order is the order Choose five shows them in when sorted by Way.
- **Lines** in the text box are up to 160 characters each; longer text is split into several boxes.
- **Nothing here is checked against a story:** the game only checks ids exist in master data and Ways and classes are
  valid; a bad entry is skipped, never the whole file.

## When it lands

Run `pnpm stories:export-game` and `pnpm stories:publish-game` ([the story pack](../technical/story.md#the-story-pack)), or ask the uma-quest session to. The game picks it
up the next time it opens.
