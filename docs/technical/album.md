# Character Art

Quest's **Wardrobes** gallery shows the approved standard outfit cohort by franchise and name. The broader Platform Album remains available from the gallery.

## In the game

| Where | What it does |
|---|---|
| **Settings → Character Art** or `/album` | Opens Quest's Wardrobes gallery |
| **Platform Album** | Opens the full Uma Platform Character Art app with the same sign-in |
| `/album?o=<outfitId>` | Keeps the legacy link to that outfit on Platform |

Wardrobes is read-only. Its actors and ten looks come from the standard Quest catalog. The gallery loads the selected plate on demand, verifies its digest and dimensions, and gives no roster, recruitment, formation or expression permissions.

## What stays here

| What | Where | Why |
|---|---|---|
| **The adult key pack** (each traveler's twelve keys, faces, weapons) | `gs://uma-quest-content/traveler-keys/`, built by `tools/traveler-keys/pack.mjs`, published by `publish.mjs` | The fights play it ([fights.md](fights.md#the-screen)); Character Art reads the same pack, read only |
| **The baseline stills** (`stand`, `head`, `face`) | In the pack, `traveler-keys/stills/` | For this game's menus; Character Art shows them too |
| **The source-art archives** of the approved adult sets | `gs://uma-platform-master-data/source-art/adult-travelers/` (batch 1 archived by `tools/traveler-keys/archive.py`) | The pack is rebuilt from them; nothing approved lives only on this Mac |

Where every kind of art lives is in [infrastructure.md](infrastructure.md#where-the-static-resources-live).

Quest's standard Base Art consumer bindings, exact Concord outfit ownership checks, and pinned Elarion wardrobe are documented in [Quest standard Base Art](quest-standard-art.md).
