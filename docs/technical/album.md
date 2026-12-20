# Character Art

> As built, 2026-11-13. The game's album is the Uma Platform app's **Character Art**, https://uma-platform.web.app/art,
> laid out by the owner's ranking on the Uma Ranker. The game opens it; the art it shows that belongs to this game stays
> here. Visual page: [previews/album.html](previews/album.html).

## In the game

| Where | What it does |
|---|---|
| Home's **Character Art** button | Opens https://uma-platform.web.app/art, with the same sign-in |
| `/album` (an old link or a bookmark) | Redirects there; `/album?o=<outfitId>` opens that outfit's page (`/art?o=<outfitId>`) |

The game has no album screen of its own, so two albums never drift (`apps/web/src/app/characterArt.ts`).

## What stays here

| What | Where | Why |
|---|---|---|
| **The adult key pack** (each traveler's twelve keys, faces, weapons) | `gs://uma-quest-content/traveler-keys/`, built by `tools/traveler-keys/pack.mjs`, published by `publish.mjs` | The fights play it ([fights.md](fights.md#the-screen)); Character Art reads the same pack, read only |
| **The baseline stills** (`stand`, `head`, `face`) | In the pack, `traveler-keys/stills/` | For this game's menus; Character Art shows them too |
| **The source-art archives** of the approved adult sets | `gs://uma-platform-master-data/source-art/adult-travelers/` (batch 1 archived by `tools/traveler-keys/archive.py`) | The pack is rebuilt from them; nothing approved lives only on this Mac |

Where every kind of art lives is in [infrastructure.md](infrastructure.md#where-the-static-resources-live).

Quest's standard Base Art consumer bindings, exact Concord outfit ownership checks, and pinned Elarion wardrobe are documented in [Quest standard Base Art](quest-standard-art.md).
