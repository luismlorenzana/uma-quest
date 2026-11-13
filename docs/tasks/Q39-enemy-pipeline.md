# Q39 — The enemy pipeline: adding Regulars, Keys and Bosses

**Content lane (enemies) · uma-platform's private authoring and tools · Claude (a uma-platform session; uma-platform P126) · M · Needs: Q16
(the baseline proves every step once) · Unblocks: Q34 (band 1's enemies, batch by batch), every later band's enemies
(M3's Q76)**

> **Claude's:** ChatGPT draws only character art, and this packet is tools, docs and templates. ChatGPT still draws
> every batch the pipeline runs (Q16's part B, Q34). Candidates come from the owner's tier boards (uma-platform's TA4),
> whatever the franchise.

## Why

Q16 carries seven characters from the roster to the forest by hand, once. Band 1 needs about sixty more, and the whole
game several hundred. This packet turns Q16's steps into a pipeline anyone can run again: a batch is picked, drawn,
checked, reviewed, published, and placed in the game's dungeons. Each batch is a short copy of a template, as uma-platform's
townsfolk batches copy UA11. Adding enemies then needs no new code in uma-quest, only a data line placing them.

## Context (read first)

- [Q16](Q16-baseline-enemies.md) and everything it built: the enemy-key format (`docs/sprites/enemy-keys.md` in
  uma-platform), the `enemies` set and `enemy-keys` family, the tools, the baseline's checks script and review boards,
  and uma-quest's `dungeon/encounters.ts`.
- uma-platform's Uma sprite pipeline: [pipeline.md](https://github.com/luismlorenzana/uma-platform/blob/main/docs/sprites/pipeline.md)
  (stages and gates §4, tools §6, publishing a batch §7) and its townsfolk template,
  [UA11](https://github.com/luismlorenzana/uma-platform/blob/main/docs/handoff/tasks/UA11-townsfolk-batch.md).
- [The enemy art review](../design/enemy-art-review.md) (EN1–EN13), and the private enemy study's job runner and
  receipts in uma-platform's ignored `content/authoring/`.
- The owner's tier boards: uma-platform's [tiers.md](https://github.com/luismlorenzana/uma-platform/blob/main/docs/authoring/tiers.md)
  (TS1–TS14, TA4) and the private `content/authoring/tiers/plan.json`, the one file the tools read.

## Decisions made

- **Requirements covered:** EN2, EN5–EN8, EN11 made repeatable; a dungeon's encounters as slots (Regulars by role, a
  Key, a Boss) filled from pools of enemy ids, every enemy a character of her own, reused across dungeons only through
  the pools.
- **Where it lives:** the method in uma-platform's `docs/sprites/enemy-pipeline.md` (beside pipeline.md); the private
  work in `content/authoring/enemies/<batch>/` (ignored); the tools in uma-platform's repo. Names and images never enter
  any git repo.
- **A batch** is one of two kinds, each a template packet in uma-platform's handoff, copied for every batch as the next
  free id:

  | Template | Holds | Poses each | Reviews |
  |---|---|---|---|
  | **Enemy batch** (regulars and keys) | Up to 12 characters (two dungeons' Keys and Regulars), any mix, any franchise | Regular `battle`; Key `battle`, `action`; `break` when the batch says | Picks, key review, set review |
  | **Boss batch** | 1–3 Bosses | `battle` (in 3–5 layers), `attack`, `skill`, `break`; `phase` when the batch says | Picks, key review, layer review, set review |

- **A batch manifest** (`batch.json`, private): its kind, the slots it fills (tier, board, and the dungeons it's for),
  the candidates offered, the owner's picks (by enemy id), and each character's status through the gates.
- **The stages and gates**, the same for every batch, each recorded in the manifest with the files' hashes:

  | Stage | Gate | Who |
  |---|---|---|
  | **Picked** | The owner chooses from the candidate board (three a slot, from the tier boards), or says "you pick" | The owner |
  | **Keyed** | The battle pose passes the checks and the owner's key review | ChatGPT, then the owner |
  | **Set** | Every pose (and a boss's layers) passes the checks and the owner's set review on the stage mock | ChatGPT, then the owner |
  | **Published** | In master data's `latest` after candidate, `release:check` and promotion | ChatGPT |
  | **Placed** | The ids added to uma-quest's `encounters.ts` pools | ChatGPT, a one-line uma-quest pull request |

- **The tools,** generalised from the baseline's scripts:
  - `pnpm enemies:candidates <batch>` builds the candidate board from `plan.json` by the batch's slots (TA4): a Boss
    slot offers the three highest-ranked unplaced Bosses across the boss boards (seven today), no two from one board; a
    Key or Regular slot the next three on Key enemies or Regular enemies, in authoring order; casts only (SS, S, A),
    skipping anyone already published or in another open batch. It reads the boards and never ranks: they're the
    owner's (TS14);
  - `pnpm enemies:run <batch>` runs the authoring jobs, resumable, one receipt a job (its prompt, settings, seed, inputs,
    output hash, time), never overwriting an output;
  - `pnpm enemies:check <batch>` runs Q16's checks (canvases, borders, display targets, anchors, layers re-compositing
    exactly);
  - `pnpm enemies:board <batch>` builds the key, layer and set review boards (display scale and enlarged, on the stage
    mock at 844 × 390 beside the party);
  - `pnpm enemies:progress` counts characters at each stage by franchise and tier, and by band;
  - publishing stays Q16's `enemies:pack` and `release:publish -- --enemies-only`.
- **Placing in uma-quest is data only:** a batch's last step appends its ids to the dungeons' pools in
  `encounters.ts` (a boss id, Keys, Regulars). Pools may share Regulars and Keys across dungeons of one band; a Boss
  takes one dungeon's boss room. uma-quest's tests check the file's shape, and the game falls back to stand-ins for an id
  that isn't published yet, so a placement can't break a fight.
- **Rules that don't change from batch to batch:** the study's authoring rules (original costume cuts, adult
  proportions, no silent substitution, refusals reported); the battle pose first and every other pose from it; right
  facing, never mirrored; a character changed after approval becomes a new revision, and the old one stays.
- **Revisions and repairs:** an approved enemy can be redrawn as a new revision through the same gates; the game picks up
  `latest` with no pin, as it does for the Uma sprites.

## Do

1. The tools above in uma-platform, with tests on invented data (no names, no images in git).
2. `docs/sprites/enemy-pipeline.md`: the stages, gates, tools, the two templates and how to place a batch.
3. The two template packets in uma-platform's handoff (an enemy batch and a boss batch), written to be copied.
4. Re-run the baseline's records through the tools as a check: `enemies:progress` reports Q16's seven as Placed.

## Done when

- The tools run end to end on a dry batch of invented test images; `enemies:progress` reports the baseline.
- The two templates exist in uma-platform's handoff, and Q34 can copy them.

## Deliver

A pull request in uma-platform, merged (`feat(sprites): …`); a P-decision there (fetch `main` first). In uma-quest:
delete this packet and remove its row from [the roadmap](../roadmap.md#content-landing-all-along), as a one-line pull request
you merge yourself.
