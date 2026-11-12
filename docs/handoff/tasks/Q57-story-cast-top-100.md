# Q57 — The story cast: the Ranker's top 100 in the sandbox

**uma-quest · Claude · L (sandbox code, private content) · Needs: the owner's go · Before: Q58, Q59 ·
Unblocks: every Uma visible in the sandbox; the tags and relationships work**

> Written 2026-11-11 (D50) from [story-cast.md](../../design/story-cast.md), step SC-A, calls SC1–SC4.
>
> **Amended 2026-11-12 (D52, uma-platform P141, [Uma Story](https://github.com/luismlorenzana/uma-platform/blob/main/docs/platform-app/story.md)):** the sandbox's pages move to
> uma-platform.
> - **Stays here:** step 1 (the pull), step 3 (the placeholder layer in the model's checks), step 4 (the 80
>   placeholder bundles) and step 6 (the backup).
> - **Dropped:** step 2's downloads. No new pack: Uma Story shows the cast from the Ranker with pictures from master
>   data (its AP63, AP64). Keep a small private `cast.json` instead: the 100 Umas' ids, tiers and batches at the
>   pulled revision, for the checks. The `ss-2026-11-09` pack stays for the bosses.
> - **Moves to uma-platform:** step 5, the Stories page by batch (its US1 and US3). Until its Quest book is live, the
>   sandbox shows the 100 as it can, ungrouped; don't build the batch view here.

## Why

The owner's direction: wire every one of the Uma Ranker's top 100 into the Story Sandbox, with full placeholders for
everything not yet written, so no story is deleted and the written ones are picked up when their batch comes. The
Ranker's ten tiers hold 100 outfits, which are 100 Umas (76 characters, 24 sisters; D51); twenty already have a story.

## Context (read first)

- [story-cast.md](../../design/story-cast.md) §1 and [story-sandbox.md](../../design/story-sandbox.md) (SB1–SB24).
- The Ranker's files: `gs://uma-platform-content/ranker/plan.json` and `profiles.json` (uma-platform's
  [platform-app](https://github.com/luismlorenzana/uma-platform/blob/main/docs/platform-app/README.md), RK1). Read them
  with gcloud scoped to `CLOUDSDK_ACTIVE_CONFIG_NAME=default` and `CLOUDSDK_CORE_PROJECT=uma-rpg`; never `config set`.
- `tools/story-sandbox/import-pack.mjs` (how faces and art come from GameTora) and `lib/model.mjs` (`buildPack`,
  `parseBundle`, `STATUSES`, the boss checks).

## Do

1. **Pull** the Ranker's plan and profiles read-only into a working folder; record the board revision.
2. **A new pack** `ranker-<date>`: the 100 cast outfits as 100 Umas (id, name, sister and her profile, tier,
   batch, outfits with titles), each outfit's face and art downloaded and checked as the SS import does; the 100 bosses
   of `ss-2026-11-09` copied in unchanged. The sandbox shows the newest pack; the old one stays on disk.
3. **The placeholder layer** in the model: a new first status, below skeleton; a placeholder bundle needs only its
   hero and its sections present; the boss checks (SB3–SB5) and the outline checks skip it; tests on invented records.
4. **80 placeholder bundles** for the Umas without a story: every section present and marked to write (logline,
   bible, five chapters on the tournament shape, bosses "to be decided"). The twenty written bundles are untouched.
5. **The Stories page by batch** (T1 to T10), each card with its tier; filters for batch and status; counts in the
   header. Played through in the browser with no errors.
6. **Back up** `content/stories/` to `gs://uma-platform-authoring/stories/` (scoped to `uma-platform-lm`; additive).

## Done when

- The sandbox shows 100 stories in ten batches, the twenty written ones unchanged, with no checks.
- No name or story text in git (`scripts/check-private-content.test.mjs` passes); `pnpm test` passes.

## Deliver

Code to `main` (`feat(stories): …`); content private. Delete this packet, add a Done row in [the handoff](../README.md),
log the D-decision (fetch `main` first), and go on to Q58.
