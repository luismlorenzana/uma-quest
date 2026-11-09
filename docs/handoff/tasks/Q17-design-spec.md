# Q17 — The design spec (Phase 4)

**uma-quest · Claude · L · Needs: Q13 (to finish; start now) · Unblocks: Phase 5's queue; uma-farm's parcels (the accept
list)**

> **Progress, 2026-11-08 (D26):** step 1 is done: all seven parts are drafted in [docs/design/spec/](../../design/spec/README.md)
> (SP1–SP79), the accept list is final and on uma-farm's handoff (step 4), and wave 1's five bibles are in `content/bibles/`.
> Left: step 2 (parts 1, 3 and 4's numbers from Q13) and step 3 (the owner's read).

## Why

The slice proves the engine and the loop on stand-ins. Before band 1 is built (Phase 5), the whole game needs its numbers
and rules written once, at uma-rpg's
[class-progression.md](https://github.com/luismlorenzana/uma-rpg/blob/main/docs/design/tier-rework/class-progression.md)
standard: the campaign settled, growth to Lv 50, dungeons, the economy and crafting, the save's shape onward and the
screens, plus wave 1's five story bibles for the owner to read, and the queue of packets Phase 5 works through.

## Context (read first)

- [first-slice.md](../../design/first-slice.md): Q17, SL15, the M4 exit.
- [plan.md](../../design/plan.md): Phase 4, Phases 5–7, NG1–NG18, DN1–DN28; [campaign.md](../../design/campaign.md):
  CM1–CM36; [hd2d.md](../../design/hd2d.md); [kits.md](../../design/kits.md).
- The game as built: [docs/game/](../../game/README.md) (the manual), [decisions.md](../../decisions.md) (D1–D23).
- uma-rpg (read only, frozen): its tier-rework docs (`docs/design/tier-rework/`: class-progression, weapon-progression,
  stat-balance, weaknesses-v2) and Classes v3, which the copied engine and the slice's party table come from (D13, D20).
- uma-platform: master data's sets, the sprite format and pipeline, uma-kit 0.18's landscape layout (KL1, P103), the
  `uma-post` parcel format (PO1, parked: uma-farm D22).
- Q13's numbers, when they land.

## Decisions made

- **Requirements covered:** **SL15** (the spec is Q17, started beside the slice and finished with Q13's numbers; it
  writes the Phase 5 queue and uma-quest's accept list for `uma-post`).
- **Where:** `docs/design/spec/`, one doc a part with a desktop HTML page each, linked from a README; every call with an
  id (`SP1` on), and the open DN, CM and NG calls closed or carried with a reason.
- **The parts:**
  1. **The campaign:** campaign.md settled with the slice's numbers (minutes a chapter, fights a floor); the world map's
     25 zones and their biomes (CM19, CM20); the Hub; the 50 dungeons' levels (CM25) and resident bosses (CM26, CM27).
  2. **Growth:** the EXP curve from Lv 1 to 50 (NG4, one climb), Job Points (DN11), the classes and their tiers from
     Classes v3 and the Tier 2 work, the party's stats replacing the slice's frozen table (D20), and what a run levels.
  3. **Dungeons:** the DN calls settled with the slice's play (the danger meter's rate, Springs, waystones, chests,
     Auto-explore's stops); the generator's rules for every biome; the five hand-made capitals.
  4. **Economy and crafting:** gold, prices and rewards replacing D22's and D23's stand-ins; consumables (DN14) and
     their strengths; weapon materials and gates (DN20, DN21); the workbench; jobs moved to uma-farm (D4).
  5. **The accept list for `uma-post`:** the items uma-quest takes from uma-farm's parcels and their daily caps,
     confirming or replacing D19's interim list (tonic 10, party meal 5, revive 3).
  6. **The save and the screens:** the save's shape from v4 on (parties, the Hub, the quest log, storage); the screens on
     uma-kit's landscape layout (town, menus, the party, the quest log, the shop, the inn).
  7. **Phase 5's queue:** every packet band 1 needs, with its needs, size and owner (Claude or ChatGPT for art).
- **Wave 1's five story bibles (CM18):** batch 1's five (106801, 106701, 112901, 111501, 113401), each with her tale,
  career beats, home town, five chapter goals, rival and bosses. **Private content:** written in the ignored `content/`
  (`content/bibles/`), with a local HTML page to read them, never in git; they go to `gs://uma-quest-content` with
  Phase 5 (SL16 keeps the bucket empty until then). The owner reads them before any chapter is written.
- **Measured numbers in, not guesses:** the parts that depend on play (1, 3, 4) carry a "numbers" section filled from
  Q13; until then they hold the slice's stand-ins, marked as such.

## Do

1. Draft parts 2, 4 (minus prices), 5, 6 and 7 now; the campaign's zones and biomes; the bibles.
2. Finish parts 1, 3 and 4 with Q13's numbers.
3. Ask the owner to read the spec and the five bibles (one line, the links).
4. When the accept list is final, add it to uma-farm's handoff (the owner's brief), and log it.
5. Push (docs only; no deploy runs), and log the packet's D-decision.

## Done when

- The owner has read and answered the spec and the five bibles.
- uma-farm's handoff has uma-quest's accept list for `uma-post`.
- Phase 5's packets are listed with their needs.

## Deliver

Commit to `main` (`docs(spec): …`), never the bibles; delete this packet, add a Done row in [the handoff](../README.md),
and log the packet's D-decision (fetch `main` first).
