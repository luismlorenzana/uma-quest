# Q58 — The story cast's three tag sets

**uma-quest · Claude · L (private content, sandbox code) · Needs: Q57 · Before: Q60 · Unblocks: the Ways from the
class tags, the counts**

> Written 2026-11-11 (D50) from [story-cast.md](../../design/story-cast.md), step SC-B, calls SC5–SC10.
>
> **Amended 2026-11-12 (D52, uma-platform P141, [Uma Story](https://github.com/luismlorenzana/uma-platform/blob/main/docs/platform-app/story.md)):** the personalities are shared with
> uma-farm, so they move to uma-platform's Cast book.
> - **Stays here:** the story class (with its Way, starting class and branch) and the story type for all 100, in
>   `tags.json`; the model's checks; step 4, the world pack's "How Umas fight".
> - **Moves to uma-platform's US2:** the 43 personalities, their faces, and each Uma's personality with its reason
>   (SC8, step 5's face-set candidates). Read them from the Cast book for a story's voice.
> - **Moves to uma-platform's US3:** step 3's Tags page and the tags on cards.
> - The class and the story type still need only Q57.

## Why

The owner wants every Uma's story class authored from her real career instead of her running style, plus a
personality and a story type, all without forcing, then counted. Every flavour class maps to the game (a Way, its
starting class, a Tier 2 branch) and every personality to one of the eight face types, so the tags can feed gameplay
and the battle faces later.

## Context (read first)

- [story-cast.md](../../design/story-cast.md) §2: the forty classes with their mappings, the forty-three personalities with
  their faces, the thirteen story types.
- The spec's §3 classes ([02-growth.md](../../design/spec/02-growth.md), SP21–SP25) and uma-rpg's
  [class-progression.md](https://github.com/luismlorenzana/uma-rpg/blob/main/docs/design/tier-rework/class-progression.md)
  §7.2 (the Tier 2 branches); D38's eight face types.
- The Q57 pack: the 100 Umas, the sisters' profiles. The twenty written bibles (their voices and careers).

## Do

1. **`content/stories/tags.json`** (private): the three vocabularies exactly as story-cast.md gives them, with their
   mappings (class → Way, starting class, branch; personality → face), and each Uma's class, personality and story
   type, each with a one-line reason from her real career and character (checked against public records where a fact
   is claimed, CM15). Sisters from their profile and their sibling's career. The twenty written stories keep their theme
   as their story type.
2. **The model:** parse and check the tags (every cast Uma tagged once per set, every tag in its vocabulary); the Way
   comes from the class tag; the running-style rule (`WAYS`) retires; chapter 1's home check reads the class's Way.
3. **The sandbox:** tags on each story card and overview; a Tags page listing each vocabulary with its mapping and the
   Umas under each tag.
4. **The world pack:** rewrite the custom "How Umas fight": the Ways are callings; a running style is only how she moves.
5. Mark the personalities that are candidates for new face sets (SC8). Back up `content/stories/` as Q57 does.

## Done when

- All 100 Umas have three tags with reasons, and the sandbox shows no checks.
- No name or tag assignment in git; `pnpm test` passes.

## Deliver

Code to `main`; content private. Delete this packet, add a Done row, log the D-decision (fetch `main` first), and go on
to Q59.
