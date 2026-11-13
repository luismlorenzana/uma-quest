# Q16 — The baseline enemies, end to end

**Content lane (enemies) · Three parts, in order · A: the uma-platform session · B: ChatGPT · C: uma-quest (Claude) · L · Needs: the enemy art
review ✓ · Unblocks: Q39 (the pipeline, from what this proves), Q34 (band 1's enemies), Q25 (band 1's encounters), M1's
phone play on real foes**

> One packet carries the baseline cast all the way: picked, drawn, published privately, and fought in the forest on the
> owner's phone. Each part's worker marks the part done in the table below; the last part closes the packet.
>
> | Part | What | Who | State |
> |---|---|---|---|
> | A | The enemy-key format, the `enemies` roster and the `enemy-keys` family in master data | uma-platform session | **Done** 2026-11-12: [enemy-keys.md](https://github.com/luismlorenzana/uma-platform/blob/main/docs/sprites/enemy-keys.md), uma-data 1.6.0, `enemies:pack` and `release:publish -- --enemies-only`, a dry run read back (uma-platform P152, [#85](https://github.com/luismlorenzana/uma-platform/pull/85)) |
> | B | The baseline cast: picked, drawn, checked, approved, published | ChatGPT | **Ready** (A is done) |
> | C | The baseline cast in the game: the key-pose player, the forest's slots | uma-quest, Claude | **Ready** (A is done); stand-ins until B publishes real art |
>
> **The picks come from the owner's tier boards** (uma-platform's TA4, P113–P116), read from the private
> `content/authoring/tiers/plan.json`: Bosses from the boss boards, Keys from Key enemies, Regulars from Regular enemies.
> The franchises are the boards' (Azur Lane, NIKKE, Genshin Impact, Wuthering Waves, Honkai: Star Rail, Zenless Zone
> Zero, Honkai Impact 3rd and Punishing: Gray Raven; seven boss boards), with no franchise quota a slot. The `enemies`
> set is generated from those boards.

## Why

The owner's enemies are characters from the franchises on the tier boards, in three tiers: **Bosses**, big right-facing
HD-2D images; **Key enemies**, who escort bosses and lead regular groups; and **Regulars**
([the enemy art review](../design/enemy-art-review.md)). Part A has built the format, the `enemies` roster and the
master-data family; there's still no drawn cast and no fight that plays them, and every dungeon, the forest included,
fights code-drawn stand-ins. This packet carries one complete cast, the forest's, through every step once, so the
pipeline that adds the rest (Q39) is built on something proven.

## Context (read first)

- [The enemy art review](../design/enemy-art-review.md) and [its page](../design/previews/enemy-art-review.html):
  EN1–EN13, the contract per tier this packet builds.
- The owner's private enemy study in uma-platform's ignored `content/authoring/` (2026-11-06, rounds 1–7): the method
  (image generation for the composition, a local edit model for corrections), its display targets, its costume rules,
  its review boards. Its 30 drafted characters may be picked, but nothing here requires them.
- The owner's tier boards: uma-platform's [tiers.md](https://github.com/luismlorenzana/uma-platform/blob/main/docs/authoring/tiers.md)
  (TS1–TS14; TA4 is this packet's) and the private `content/authoring/tiers/plan.json` it writes: the enemy boards
  (seven boss boards; Key enemies; Regular enemies), each in authoring order, ranked
  SS, S, A as its cast. The units' faces, figures and splashes are in `content/authoring/enemies/assets/`; uma-rpg's
  private `enemies.json` holds the Azur Lane and NIKKE units' source data.
- uma-platform's Uma sprite pipeline: [pipeline.md](https://github.com/luismlorenzana/uma-platform/blob/main/docs/sprites/pipeline.md)
  §3–§7 (where things live, gates, tools, publishing a batch to the private release) and
  [format.md](https://github.com/luismlorenzana/uma-platform/blob/main/docs/sprites/format.md). The enemy pipeline
  mirrors it.
- uma-quest's fight: [fights.md](../technical/fights.md) (the cues, the stand-in foes, the layout, the travelers' adult
  keys), `apps/web/src/fight/` (`FightScreen.tsx`, `stage.ts`, `playback.ts`, `foeSets.ts`, and `keyActor.ts` and
  `keyMotion.ts`, the travelers' key player), `packages/domain/src/slice/foes.ts`, `apps/web/src/story/cast.ts` (how
  names load from master data).

## Decisions made

- **Requirements covered:** EN1–EN11 for the forest; and on real foes, the fight screen drawing every fight event, the
  forest's random fights and its two visible foes, and the stand-in chapter, whose boss is the forest's Boss.
- **The baseline cast is the forest's** (`warrior-1a`), every slot it fights:

  | Slot | How many | Tier and franchise | Drawn poses |
  |---|---|---|---|
  | The boss (the forest's resident, and the stand-in chapter's boss) | 1 | Boss, from the boss boards | battle, attack, skill, break; the battle pose in 3–5 layers |
  | Her escorts; the floor-3 group's leader; Key-led random fights | 2 | Key, from Key enemies | battle, action |
  | Random fights | 4 | Regular, from Regular enemies | battle |

  Seven characters, 13 poses. A regular's or a Key's break pose and a boss's phase-two pose stay optional in the
  format; the baseline doesn't draw them.
- **The picks are the owner's, from the tier boards.** Part B prepares a private candidate board from `plan.json`'s
  casts (SS, S, A): a Boss slot offers the three highest-ranked unplaced Bosses across the boss boards, no two from one
  board; a Key or Regular slot offers the next three on its board, in authoring order. Whatever the franchise, no quota.
  The study's drafted characters may be picked but aren't required. The owner picks at that first review, or says "you
  pick", which takes the highest-ranked (ChatGPT's recommendation breaks a tie). Picks are recorded privately, by id. A
  board's ranks never ship (TS14).

### Part A — the format and master data (the uma-platform session)

- **The enemy-key format** in uma-platform's `docs/sprites/enemy-keys.md` (beside format.md, shared by any game):
  - **tiers and poses:** a Regular `battle` (+ `break`); a Key `battle`, `action` (+ `break`); a Boss `battle`, `attack`,
    `skill`, `break` (+ `phase`);
  - **a Boss's layers:** her `battle` pose split into 3–5 named layers (`rear`, `behind`, `body`, `front`, and one more
    if needed), which re-composite exactly to the whole pose; effects are never baked in;
  - **canvases:** Regular 512 × 768, Key 640 × 768, Boss 768 × 768 (up to 1024 × 1024 for wide rigging), every pose of a
    character on her tier's canvas, a clear transparent border of at least 8 px;
  - **display targets** in each enemy's manifest: Regular figure 112, Key about 140, Boss figure about 180 with an
    envelope up to 300, at 844 × 390 (EN3);
  - **anchors per pose:** `foot` (or `hover` for a floating figure), `hit`, `face`, and `cast` or `muzzle` where she
    attacks from; a `pivot` per layer;
  - **facing:** right, drawn that way, never mirrored;
  - masters as PNG, the release as lossless WebP.
- **The `enemies` set in master data:** each unit's id, franchise (one code a franchise on the boards: `azurlane`,
  `nikke`, `genshin`, `wuwa` and one for each of the other boss boards' franchises), tier
  (`regular`, `key`, `boss`: the board group she's on when the set is generated) and name, generated from `plan.json`'s
  enemy boards. Every unit on them is in the set, whatever her rank, so an id never depends on a ranking.
  uma-rpg (frozen) keeps its own roster, so its PriConne units stay out. **Ids are numeric, opaque and stable** (from
  700001 up, never reused, clear of outfit ids), kept in a private id ledger beside the boards so a unit keeps her id when
  she moves boards. A game can then keep ids in git while every name stays in master data's private release. A published
  enemy's tier is the one her `enemy-keys` manifest was drawn to.
- **The `enemy-keys` family** in master data's private release, by enemy id: each published enemy's manifest (tier,
  poses, layers, anchors, display targets) and her images. uma-data parses both (a uma-data minor), and
  `pnpm release:check` reads them back like a game.
- **Tools, as the sprites':** `pnpm enemies:pack` builds the family from approved enemies; `pnpm release:publish --
  --enemies-only` publishes it to the candidate channel, carrying every other file byte for byte; `--promote` moves
  `latest`. A Part A dry run publishes nothing.

### Part B — the baseline cast (ChatGPT)

- **The candidate board** (private, local, like the study's): three candidates a slot from the tier boards, as above, at
  display scale on the forest's battle backdrop, with board, rank and franchise; the owner picks. A Genshin Impact or
  Wuthering Waves unit is drawn from her imported figure and splash.
- **Authoring by the study's method:** image generation for each pose's composition, the local edit route for
  corrections, the battle pose first and every other pose made from it so the face and costume hold. The study's rules
  apply: original costume cuts kept, adult proportions (regulars about 6 heads, bosses 6.5–7), no silent substitution of
  an outfit, pose or character, and a refusal reported as it happened.
- **Checks** (a script, kept for Q39): canvas sizes, clear borders, alpha bounds against the display targets, anchors
  present and inside the figure, a boss's layers re-compositing to her battle pose pixel for pixel.
- **Two owner reviews:**
  1. **key review:** each character's battle pose, at display scale and enlarged;
  2. **set review:** every pose and the boss's layers on the 844 × 390 stage mock beside the party.
- **Publish** through Part A's tools: candidate, `release:check`, then promote to `latest`. Everything else in the
  release is carried unchanged.

### Part C — the cast in the game (uma-quest, Claude)

- **Loading:** the `enemies` set and the `enemy-keys` family through the content client by id (as `story/cast.ts` loads
  names; uma-quest pins uma-data 1.4.0, and Part A's `client.enemies` and `enemy-keys` parsers need 1.6.0), once a
  session, cached; textures with linear filtering and mipmaps at their display sizes (EN4). An id not yet published, or
  offline before the first load, falls back to the code-drawn stand-in for its slot (`fight/foeSets.ts`).
- **The key-pose player** (`fight/keys.ts`), replacing frame playback for real foes (stand-ins keep their frame
  playback; travelers already fight on their adult keys through `keyActor.ts` and `keyMotion.ts`, whose code motion it
  can follow): every motion is timed by code from the fight's existing cues, as the review's contract table gives it.
  Idle is a breathe-bob, or for a boss her layers drifting on their pivots. An attack or cast swaps to the `attack`,
  `action` or `skill` pose with a lunge or a pull-back, a flash on `impact` and a burst at the `cast` or `muzzle` anchor
  on `release`. Hurt is a recoil (a boss's rigging lags). Break swaps to the `break` pose if drawn, else a tint and
  shake. Down is a sink and fade (a boss dissolves layer by layer). Speed and reduced motion apply as now; the engine and
  its replays don't change.
- **Layout:** foes on the left at their display targets: up to three regulars (one may be a Key); a Key with two
  regulars; a Boss with her two Keys staggered before her. Checked at 844 × 390 and turned.
- **Slots set ranks (EN9),** in the forest:

  | Fight | Foes | Engine |
  |---|---|---|
  | Random, floors 1–2 | 2–3 Regulars | regular |
  | Random, floors 3–5 | 2–3 Regulars, one fight in three led by a Key | the Key a captain-role regular |
  | Floor 3's visible foe | A Key leading two Regulars | the Key sub-boss |
  | Floor 5's boss | The Boss with her two Keys | boss; the Keys guard-role regulars |

  Stats come from the slot and its role (`rpgFoe`), never from the character; a regular's role (guard, skirmisher,
  caster) is her place in the pool. The forest keeps today's weaknesses by role until Q25 deals them per dungeon. The
  visible foes on the field are their battle poses as cards.
- **Encounters as data** (`dungeon/encounters.ts`): each dungeon's boss id, Key pool and Regular pool, by numeric id.
  The forest's are filled with the baseline cast; every other dungeon's are empty, so they keep the stand-ins until
  Q34's batches fill them.
- **Names** on the fight's panels and the boss's scene come from the `enemies` set (as the text box reads outfits').
- **The balance bar** (`packages/domain/src/dungeon/dungeons.test.ts`) is re-run on the new slots: random fights won at
  least 80% of 200, the Key-led floor-3 fight and the boss with her escorts on three seeds, by new travelers and by a
  party on curve.

## Do

- **A:** the format doc; the `enemies` set and `enemy-keys` family in uma-data with parsers and tests; the tools; a dry
  run; a P-decision; uma-data released.
- **B:** the candidate board and the owner's picks; the 13 poses; the checks; both reviews; the publish; a P-decision.
- **C:** loading, the key-pose player, the layout, the slots and `encounters.ts`, names; tests (slots and ranks, the
  fallback, the player's motions from cues, the balance bar); the preview on the canvas fallback (the preview can't
  screenshot WebGL); the docs ([fights.md](../technical/fights.md) and its page, [dungeons.md](../technical/dungeons.md),
  and [game.md](../game.md#fights)'s fights and stand-ins, with its page).

## Done when

- **A:** uma-data's release parses `enemies` and `enemy-keys`; `release:check` reads a dry-run family back.
- **B:** the seven characters' poses are in master data's `latest`, approved by the owner. No name or image is in any git
  repo.
- **C:** `pnpm lint`, `pnpm test` and `pnpm build` pass with main JS under 180 KB; the forest fights the baseline cast in
  the preview; and the owner's phone shows it (a play of the forest, which M1's closing phone play can share).

## Deliver

- **A:** a pull request in uma-platform, merged, uma-data released; a P-decision there (fetch `main` first). Mark part A
  done in the table above with a one-line uma-quest pull request.
- **B:** the publish, a P-decision; mark part B done the same way.
- **C:** commit to `main` (`feat(fight): …`) and watch the deploy. As the last part, delete this packet in the same
  commit and remove its row from [the roadmap](../roadmap.md#content-landing-all-along), with
  [game.md](../game.md#stand-ins) (and its page) updated.
