# Q59 — The story cast's eras, circles and relationships

**uma-quest · Claude · L (private content, sandbox code) · Needs: Q57 · Before: Q60 · Unblocks: the relationship
counts, the dual and party stories**

> Written 2026-11-11 (D50) from [story-cast.md](../../design/story-cast.md), step SC-C, calls SC11–SC16.
>
> **Amended 2026-11-12 (D58, which withdraws D52's note): local first.** This packet stands as written, in this
> sandbox. One addition: **every relationship carries a stable `id`** (kebab-case, never reused), because uma-farm's
> ties are drawn from the same real careers and point at the real ones here (`from`), read in place from
> `relationships.json`. It needs only Q57 again.

## Why

The owner wants the whole set of relationships among the 100 Umas authored, kept manageable by clustering: by era first,
then by circle inside the era, loosely, moving Umas to fill holes. Then the Umas are ranked by their number of
relationships, to decide whether to balance.

## Context (read first)

- [story-cast.md](../../design/story-cast.md) §3: the eight eras, the circle kinds, a relationship's fields.
- The Q57 pack (the 100 Umas, the sisters with their siblings); the 25 crossings in the written bundles; the Ranker's
  NPC board, for real ties that run through a non-cast Uma.

## Do

1. **Eras:** each Uma's classic year from public records; a sister takes her sibling's era.
2. **Circles** inside each era (a house, a crop, a stable, a field, sisters), three to eight Umas, each Uma in one home
   circle; log every move made to fill a hole.
3. **Relationships** in `content/stories/relationships.json` (private): inside circles first, then across them for
   family and famous rivalries; each with its kind, one line, weight, and source (real, with the fact checked; or
   story). The 25 written crossings move in; the bundles point to them.
4. **The model and the sandbox:** parse and check (one era and one home circle an Uma; every relationship between two
   cast Umas, once); a Relationships page with era boards, a graph per circle and each Uma's ties; a story's
   Relationships tab shows her cast ties beside her bosses.
5. Back up `content/stories/` as Q57 does.

## Done when

- Every Uma has an era and a circle; some 250–300 relationships; the sandbox shows no checks.
- No name or story text in git; `pnpm test` passes.

## Deliver

Code to `main`; content private. Delete this packet, add a Done row, log the D-decision (fetch `main` first), and go on
to Q60.
