# Q40 — Careers: the story plan revised for the owner's tier boards

**Story groundwork, beside M1–M2 · uma-quest · Claude · M (design, docs only) · Needs: the owner's tier boards as they
stand (uma-platform P113–P116); best after the owner ranks the new boss boards · Before: Q69 (wave 1's chapter 1s and
their bosses) · Unblocks: Q69's boss picks, M3's chapters 2–5 (Q78), Q34's chapter-boss rule**

> **The story session's own.** Written before the owner gave the story session full autonomy (2026-11-13): it's that
> session's note to keep, change or drop, not a requirement from the game. What the game reads is
> the story pack's cast file and opening ([story.md](../technical/story.md#the-story-pack); both landed 2026-11-13) and
> [Q89](Q89-story-chapters.md).

> From uma-platform's TA3. Wave 1 doesn't change: its five travelers, their bibles and batch 1's sprites stay as they
> are.

## Why

uma-platform's tier authoring (its P113–P116, [tiers.md](https://github.com/luismlorenzana/uma-platform/blob/main/docs/authoring/tiers.md),
calls TS1–TS14) ranks the owner's cast on its boards. Umas are ranked **per character**: at P113's seed, 65 in the
playable cast (40 SS, 19 S, 6 A) with 133 outfits between them, and the other 70 on the NPC board. Bosses come from the
seven boss boards (Azur Lane, Genshin Impact, Wuthering Waves, Honkai: Star Rail, Zenless Zone Zero, Honkai Impact 3rd
and Punishing: Gray Raven). The owner's direction (P116, TS10): **every playable Uma gets a career, a story that fights
at least three bosses**, more where her tier has bosses to spare. A career takes max(3, ceil(bosses ÷ Umas)) bosses from
its own tier first. At the boards' first state that's 195 boss fights against 52 bosses.

uma-quest's story plan was written before the boards: it treats 100 selected outfits as the travelers, plans 325 chapter
bosses (half rival Umas, half monsters) and sets its waves by outfit tiers. This packet revises that plan in uma-quest's
own docs (the roadmap), with tiers.md as the brief.

## Context (read first)

- uma-platform's [tiers.md](https://github.com/luismlorenzana/uma-platform/blob/main/docs/authoring/tiers.md) and its
  page: the boards, the careers rule, TA2 (the sprite queue follows Playable Umas) and TA3 (this packet).
- The private `content/authoring/tiers/plan.json` in uma-platform: the boards in authoring order and the career numbers.
  **Only counts are copied into git, never a name.**
- The story plan as it stands: the roadmap's [design still to build](../roadmap.md#the-design-still-to-build) (stories,
  chapter bosses, the quest log), its [M2](../roadmap.md#the-story-sessions-own) row for Q69 (wave 1's chapter 1s)
  and [M5](../roadmap.md#content-landing-all-along) (the waves and the roster); [game.md](../game.md#the-story) (chapters as
  built); and the story cast planned in the sandbox, [story-cast.md](../design/story-cast.md).
- [The enemy art review](../design/enemy-art-review.md) (EN1: enemies from the tier boards), [Q34](Q34-band-1-enemies.md)'s
  chapter-boss rule, and the save as built ([architecture.md](../technical/architecture.md#the-save): travelers keyed by
  outfit id).

## What to settle, and where to start

Each row is a call to make, with the recommendation to start from. The packet confirms or changes each one, and writes
it into the roadmap.

| Topic | Today | Recommended |
|---|---|---|
| **The cast** | 100 selected outfits are the travelers; 65 characters | The Playable Umas board's cast: its characters and all their outfits (65 and 133 at P113's seed). **A traveler stays an outfit** (her own Way, level and gear), so save v4 and the party rules (never two outfits of one character in a party) don't change; a character's outfits join as TA2 draws them |
| **A career** | A character's outfits share one story of five chapters, chapter *n* suggested for band *n* | **A career is that story,** one a character, still five chapters, one a band. Any of her outfits plays it on her own progress, as now |
| **A career's bosses** | Each chapter has its own boss, 325 in all: about half rival Umas, half monsters; rivals fight only from chapter 2 on | **At least three of a career's five chapter bosses come from the boss boards,** max(3, ceil(bosses ÷ Umas)) in her tier, her own tier first. Her other chapters fight rivals (from chapter 2 on) or the dungeon's resident. A boss-board character can be the boss in several careers, so one authored set serves them all |
| **Residents** | One Boss-tier character a dungeon | Unchanged; residents also come from the boss boards, so the boards' first bosses serve as both |
| **Waves** | 20 waves of five travelers, one a Way, by outfit tiers | **Waves of five careers in the Playable Umas board's order,** one a Way where the tier allows: 13 at P113's seed. Wave 1 stays (batch 1's five: 106801, 106701, 112901, 111501, 113401) |
| **Volume** | 325 chapters written, 325 chapter bosses | Chapters written stay 65 × 5 = 325. Boss-board fights: the boards' number (195 at P113's seed), with the bosses to author counted from plan.json at the time |
| **Wave 1's chapter 1 bosses** | The resident Boss of her chapter's dungeon ([Q34](Q34-band-1-enemies.md)) | Unchanged for wave 1. Q69 picks each from her tier's boss boards within that rule |

## Do

1. Read the boards' counts from `plan.json` (counts only) and recompute the career table by tier.
2. Revise the roadmap's story plan: each rule this touches in
   [the design still to build](../roadmap.md#the-design-still-to-build) and [M5](../roadmap.md#content-landing-all-along)
   rewritten in place to the settled call, the numbers and volume recomputed, and its page (`roadmap.html`) with it.
3. Revise the chapter rules the careers touch (residents, chapter 1 bosses, rival bosses, and the chapter rules they
   touch) in the same section, and the milestone rows that carry them (M2's Q69, M3's Q78).
4. Update Q34's chapter-boss rule and Q69's line to the settled calls.
5. Ask the owner, in one line with the roadmap page's link, to read the revised calls.

## Done when

- Every roadmap rule the careers touch states the settled call, and the numbers match plan.json's counts on the day.
- No name from the boards or master data is in git (`scripts/check-private-content.test.mjs` passes).

## Deliver

Commit to `main` (`docs(design): …`, docs only, so nothing deploys); in the same commit delete this packet and remove it
from the roadmap's story groundwork line.
