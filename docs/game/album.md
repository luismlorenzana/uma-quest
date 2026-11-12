# The Album moved to Character Art

> **Status: 2026-11-12 (Q56, D55).** The Album (Q52, Q53; D46, D47) moved into the Uma Platform app as **Character
> Art**, https://uma-platform.web.app/art (uma-platform's CA1, P135), laid out by the owner's ranking on the Uma Ranker.
> Visual page: [previews/album.html](previews/album.html).

## In the game

| Where | What it does now |
|---|---|
| Home's **Character Art** button | Opens https://uma-platform.web.app/art, with the same sign-in |
| `/album` (an old link or a bookmark) | Redirects there; `/album?o=<outfitId>` opens that outfit's page (`/art?o=<outfitId>`) |

The game's own Album screen is gone, so two albums never drift. Nothing else in the game changed.

## What stays here

| What | Where | Why |
|---|---|---|
| **The adult key pack** (each traveler's twelve keys, faces, weapons) | `gs://uma-quest-content/traveler-keys/`, built by `tools/traveler-keys/pack.mjs`, published by `publish.mjs` | The fights play it ([fights.md](fights.md), Q45); Character Art reads the same pack, read only (uma-platform AP11) |
| **The baseline stills** (`stand`, `head`, `face`) | In the pack, `traveler-keys/stills/` (Q53, D47) | For this game's menus; Character Art shows them too |
| **The source-art archives** of the approved adult sets | `gs://uma-platform-master-data/source-art/adult-travelers/` (batch 1 by `tools/traveler-keys/archive.py`, D46; batch 2 by ChatGPT) | The pack is rebuilt from them; nothing approved lives only on this Mac |

Where every kind of art lives is in [infrastructure.md](../technical/infrastructure.md#where-the-static-resources-live).
