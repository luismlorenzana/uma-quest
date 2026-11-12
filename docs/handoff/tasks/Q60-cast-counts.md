# Q60 — The story cast's counts

**uma-quest · Claude, then the owner · M (sandbox code) · Needs: Q58, Q59 · Before: Q54, Q55 and any balancing ·
Unblocks: the owner's read and the balancing pass**

> Written 2026-11-11 (D50) from [story-cast.md](../../design/story-cast.md), step SC-D, calls SC17–SC18.
>
> **Amended 2026-11-12 (D52, uma-platform P141, [Uma Story](https://github.com/luismlorenzana/uma-platform/blob/main/docs/platform-app/story.md)):** the Counts page is Uma Story's.
> - **Here:** `pnpm story:check`, the checks of `lib/model.mjs` run from the command line, writing the private
>   `content/stories/checks.json` in uma-platform's report shape (its story.md, "The check report") with this game's counts: Umas
>   per class, Way and story type. Step 2's private summary stays.
> - **In uma-platform:** the cast's counts (personality, face, era, circle, relationships an Uma; US2) and the page
>   that shows this game's (US3).

## Why

Once every tag and relationship is authored, the owner wants the counts, to see whether to balance by authoring new
relationships, moving Umas between circles or retagging.

## Context (read first)

- [story-cast.md](../../design/story-cast.md) §4. The tags (Q58) and relationships (Q59) files.

## Do

1. **A Counts page** in the sandbox: Umas per class, per Way, per personality and per face type, per story type, per era
   and per circle; every Uma ranked by her relationships (major and minor), the least connected flagged; personalities
   no face carries, with their counts. Each count links to the Umas behind it.
2. A short private summary of what looks unbalanced, with a recommendation each, for the owner's read.

## Done when

- The Counts page shows every count and links to its Umas; the owner has read it.
- `pnpm test` passes; nothing private in git.

## Deliver

Code to `main`. Delete this packet, add a Done row, log the D-decision (fetch `main` first), ask the owner in one line to
read the Counts page, and write the balancing packet from the answer.
