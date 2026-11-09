# Q40 — Careers: the campaign revised for the owner's tier boards

**uma-quest · Claude · M (design, docs only) · Needs: the owner's tier boards as they stand (uma-platform P113–P116);
best after the owner ranks the two new boss boards · Before: Q35 (wave 1's chapter 1s and their bosses) · Unblocks: Q35's
boss picks, Phase 6's chapters 2–5, Q34's chapter-boss rule**

> Written 2026-11-09 (D35) from uma-platform's TA3. Wave 1 doesn't change: its five travelers, their bibles and
> batch 1's sprites stay as they are.

## Why

uma-platform's tier authoring (its P113–P116, [tiers.md](https://github.com/luismlorenzana/uma-platform/blob/main/docs/authoring/tiers.md),
calls TS1–TS14) ranks the owner's cast on seven boards. Umas are ranked **per character**: 65 in the playable cast
(40 SS, 19 S, 6 A) with 133 outfits between them, and the other 70 on the NPC board. Bosses come from three boards:
Azur Lane, Genshin Impact and Wuthering Waves. The owner's direction (P116, TS10): **every playable Uma gets a career, a
story that fights at least three bosses**, more where her tier has bosses to spare. A career takes
max(3, ceil(bosses ÷ Umas)) bosses from its own tier first. At the boards' first state that's 195 boss fights against
52 bosses.

uma-quest's campaign was written before the boards. Its calls (CM1–CM36) treat 100 selected outfits as the travelers,
plan 325 chapter bosses (half rival Umas, half monsters) and set its waves by outfit tiers. This packet revises those
calls in uma-quest's own docs, with tiers.md as the brief.

## Context (read first)

- uma-platform's [tiers.md](https://github.com/luismlorenzana/uma-platform/blob/main/docs/authoring/tiers.md) and its
  page: the boards, the careers rule, TA2 (the sprite queue follows Playable Umas) and TA3 (this packet).
- The private `content/authoring/tiers/plan.json` in uma-platform: the boards in authoring order and the career numbers.
  **Only counts are copied into git, never a name.**
- [campaign.md](../../design/campaign.md) (CM1–CM36) and [its page](../../design/previews/campaign.html); the spec's
  [part 1](../../design/spec/01-campaign.md) (SP10–SP16: residents, chapters, chapter bosses, rivals) and
  [part 7](../../design/spec/07-phase-5-queue.md) (B4's Q35).
- [The enemy art review](../../design/enemy-art-review.md) (EN1 as D35 revised it), [Q34](Q34-band-1-enemies.md)'s
  chapter-boss rule, and the save as built ([architecture.md](../../game/architecture.md#the-save): travelers keyed by
  outfit id, Q20).

## What to settle, and where to start

Each row is a call to make, with the recommendation to start from. The packet confirms or changes each one, and logs it.

| Topic | Today | Recommended |
|---|---|---|
| **The cast** | The 100 selected outfits are the travelers (CM1); 65 characters | The Playable Umas board's cast: its characters and all their outfits (65 and 133 at P113's seed). **A traveler stays an outfit** (her own Way, level and gear), so save v4 and the party rules (CM4) don't change; a character's outfits join as TA2 draws them |
| **A career** | A character's outfits share one story of five chapters (CM2, CM7) | **A career is that story,** one a character, still five chapters, one a band. Any of her outfits plays it on her own progress, as now |
| **A career's bosses** | Each chapter has its own boss, 325 in all: about half rival Umas, half monsters (CM27, SP14, SP15) | **At least three of a career's five chapter bosses come from the boss boards,** max(3, ceil(bosses ÷ Umas)) in her tier, her own tier first. Her other chapters fight rivals (SP15) or the dungeon's resident. A boss-board character can be the boss in several careers, so one authored set serves them all |
| **Residents** | One Boss-tier character a dungeon (SP10, D34) | Unchanged; residents also come from the boss boards, so the boards' first bosses serve as both |
| **Waves** | 20 waves of five travelers by outfit tiers (CM32) | **Waves of five careers in the Playable Umas board's order,** one a Way where the tier allows: 13 at P113's seed. Wave 1 stays (CM33, D5) |
| **Volume** | 325 chapters written, 325 chapter bosses (the campaign's volume table) | Chapters written stay 65 × 5 = 325. Boss-board fights: the boards' number (195 at P113's seed), with the bosses to author counted from plan.json at the time |
| **Wave 1's chapter 1 bosses** | The resident Boss of her chapter's dungeon (SP14, Q34) | Unchanged for wave 1. Q35 picks each from her tier's boss boards within that rule |

## Do

1. Read the boards' counts from `plan.json` (counts only) and recompute the career table by tier.
2. Revise campaign.md: each call this touches gets a "*Revised by D-n*" note in place (as the spec's revisions read),
   the numbers and volume tables recomputed, and its page.
3. Revise the spec's part 1 (SP10, SP14, SP15 and the chapter rules they touch) and part 7's B4 rows, then rebuild the
   pages (`node docs/design/spec/pages.mjs`).
4. Update Q34's chapter-boss rule and Q35's line to the settled calls.
5. Log the packet's D-decision; ask the owner, in one line with the page's link, to read the revised calls.

## Done when

- Every CM and SP call the careers touch carries its revision note, and the numbers match plan.json's counts on the day.
- No name from the boards or master data is in git (`scripts/check-private-content.test.mjs` passes).

## Deliver

Commit to `main` (`docs(design): …`, docs only, so nothing deploys), then delete this packet, add a Done row in
[the handoff](../README.md), and log the D-decision (fetch `main` first).
