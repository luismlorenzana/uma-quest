# Q34 — Band 1's enemies, batch by batch

**uma-platform's private authoring · ChatGPT · L · Phase 5, art beside B2 · Needs: Q39 (the pipeline and its two
templates); Q24 (band 1's ten dungeons) · Unblocks: Q25 (band 1's encounters on real foes), Q35 (the chapter 1 bosses)**

> **Rewritten 2026-11-09 (D34)** from original monster bodies to the owner's three tiers. This packet is a plan of
> batches: each row becomes its own copy of Q39's templates in uma-platform's handoff when it starts.

## Why

Q16 casts the forest. Band 1's other nine dungeons, Lv 2 to 10, need their own: a Boss in each boss room, two Keys to
escort her and lead groups, and four Regulars for random fights. That's 63 characters, about 108 poses, drawn through
Q39's pipeline in eight batches, so they can land a few at a time while B2 and B3 are built on stand-ins.

## Context (read first)

- [Q39](Q39-enemy-pipeline.md): the stages and gates, the tools, the two templates (an enemy batch of up to 12
  Regulars and Keys; a boss batch of 1–3 Bosses), and placing a batch in uma-quest's `encounters.ts`.
- [Q16](Q16-baseline-enemies.md): the baseline cast, its picks and its reviews, the standard every batch matches.
- Q24 ([dungeons.md](../../game/dungeons.md)): band 1's dungeons, their levels, biomes and kinds; the spec's
  [part 1](../../design/spec/01-campaign.md) §4 (levels; SP10 as D34 revised it).

## Decisions made

- **Requirements covered:** EN1 for band 1; SP10 and SP14 as D34 revised them.
- **Each dungeon's cast, as the forest's:** 1 Boss from the boss boards, 2 Keys from Key enemies and 4 Regulars
  from Regular enemies, each offered in its board's order (D35, uma-platform's TA4), whatever her franchise. Pools may
  share a Regular or a Key between dungeons, which leaves later batches smaller.
- **The batches:**

  | Batch | Template | Dungeons (Lv) | Characters |
  |---|---|---|---|
  | E1 | Enemy batch | `spellblade-1a` (2), `mage-1a` (3) | 4 Keys, 8 Regulars |
  | K1 | Boss batch | `spellblade-1a`, `mage-1a`, `summoner-1a` | 3 Bosses |
  | E2 | Enemy batch | `summoner-1a` (4), `healer-1a` (5) | 4 Keys, 8 Regulars |
  | K2 | Boss batch | `healer-1a`, `warrior-1b`, `spellblade-1b` | 3 Bosses |
  | E3 | Enemy batch | `warrior-1b` (6), `spellblade-1b` (7) | 4 Keys, 8 Regulars |
  | E4 | Enemy batch | `mage-1b` (8), `summoner-1b` (9) | 4 Keys, 8 Regulars |
  | K3 | Boss batch | `mage-1b`, `summoner-1b`, `healer-1b` | 3 Bosses |
  | E5 | Enemy batch | `healer-1b` (10) | 2 Keys, 4 Regulars |

  In level order, so the dungeons the party reaches first get real foes first. Each batch ends placed in
  `encounters.ts` (Q39), and the game fields it on its next deploy.
- **The chapter 1 bosses** (SP13, SP14 revised): a chapter's boss is by default the resident Boss of her chapter's
  dungeon, so wave 1's five need no extra art. If Q35's scripts call for a different Boss, a boss batch adds her and Q35
  places her as the chapter's boss. [Q40](Q40-careers.md) (TA3's careers) may change how careers draw their bosses from
  the boss boards; this default holds for wave 1 until it does.
- **The owner's steps** are each batch's picks, key review and set review (and a boss batch's layer review), when ChatGPT
  asks.
- **Not in this packet:** bands 2–5 (Phase 6 copies Q39's templates the same way); splash cut-ins.

## Do

For each batch in order: copy its template in uma-platform's handoff as the next free id, run it through Q39's stages to
Placed, and record it in the table below.

| Batch | uma-platform packet | Placed in uma-quest |
|---|---|---|
| E1 | | |
| K1 | | |
| E2 | | |
| K2 | | |
| E3 | | |
| E4 | | |
| K3 | | |
| E5 | | |

## Done when

- Band 1's ten dungeons each have a Boss, two Keys and four Regulars in master data's `latest`, approved by the owner and
  placed in uma-quest's `encounters.ts`. No name or image is in any git repo.

## Deliver

Each batch: its uma-platform packet's own delivery (a P-decision there) and the one-line uma-quest pull request placing
it, which fills its row above. After the last batch: delete this packet and add a Done row in [the handoff](../README.md),
as a one-line pull request you merge yourself.
