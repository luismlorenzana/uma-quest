# Q60 — The story cast's counts

**Story groundwork, beside M1–M2 · uma-quest · Claude, then the owner · M (sandbox code) · Needs: the tags and the
relationships, both in · Before: Q54, Q55 and any balancing · Unblocks: the owner's read and the balancing pass**

> Written from [story-cast.md](../design/story-cast.md), step SC-D, calls SC17–SC18.
>
> **Local first:** the Counts page is built in this sandbox. No report file is needed for uma-platform.

## Why

Once every tag and relationship is authored, the owner wants the counts, to see whether to balance by authoring new
relationships, moving Umas between circles or retagging.

## Context (read first)

- [story-cast.md](../design/story-cast.md) §4. The tags (`content/stories/tags.json`) and relationships
  (`content/stories/relationships.json`: eras, 22 circles and 250 relationships, the sisters' mirroring their siblings') files.

## Do

1. **A Counts page** in the sandbox: Umas per class, per Way, per personality and per face type, per story type, per era
   and per circle; every Uma ranked by her relationships (major and minor), the least connected flagged; personalities
   no face carries, with their counts. Each count links to the Umas behind it.
2. A short private summary of what looks unbalanced, with a recommendation each, for the owner's read.

## Done when

- The Counts page shows every count and links to its Umas; the owner has read it.
- `pnpm test` passes; nothing private in git.

## Deliver

Code to `main`. In the same commit delete this packet and remove it from the roadmap's
[story groundwork](../roadmap.md#m2-band-1-complete-and-tuned) line; ask the owner in one line to read the Counts page,
and write the balancing packet from the answer (the next free id).
