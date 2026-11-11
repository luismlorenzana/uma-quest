# Q56 — The Album moves to the Uma Platform app

**uma-quest's `apps/web` and docs · Claude · S · Needs: uma-platform's CA1 ✓ (its P135) · Requested by uma-platform's
session on 2026-11-11 (its AP23)**

## Why

The owner moved the Album (Q52, Q53; D46, D47) into the Uma Platform app as **Uma Character Art**,
https://uma-platform.web.app/art, laid out by the owner's ranking on the Uma Ranker (ten art batches, sisters ranked as
Umas of their own). It shows everything this game's Album showed, from the same sources: master data and this game's
adult key pack, which the platform reads read only (uma-platform AP11). Two albums would drift, so this one becomes a
link.

## Context (read first)

- uma-platform's [platform-app/README.md](https://github.com/luismlorenzana/uma-platform/blob/main/docs/platform-app/README.md)
  AP20–AP23 and AP41–AP44, and its decision P135.
- [docs/game/album.md](../../game/album.md), `apps/web/src/album/`, `apps/web/src/app/router.tsx`, `apps/web/src/home/Home.tsx`.

## Decisions made

- **`/album` opens the platform's Character Art**: Home's Album button and the `/album` route send the owner to
  `https://uma-platform.web.app/art` (the same sign-in). A deep link `/album?o=<outfitId>` goes to `/art?o=<outfitId>`.
- **The Album's screen and data go** (`album/AlbumScreen.tsx`, `album/data.ts` and its test, `album/keyCanvas.ts` if
  nothing else uses it). **The key pack, its stills and `sprites/keys.ts` stay:** the fights play them, and the platform
  reads the same pack.
- **Docs:** album.md becomes a short page saying where the Album went and what stays here (the pack, its stills,
  `tools/traveler-keys/`); infrastructure.md's "See it all" row points at the platform; the owner's step "Open the
  Album" in the handoff points at https://uma-platform.web.app/art.

## Done when

- Home's Album opens the platform's Character Art; `/album` redirects; nothing else in the game changes.
- `pnpm lint`, `pnpm test` and `pnpm build` pass; the deploy is green.
- A D-decision, the Done row, and this packet deleted.
