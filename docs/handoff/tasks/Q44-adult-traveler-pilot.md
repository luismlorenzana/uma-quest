# Q44 — Art: one adult traveler for fights, the pilot

**uma-platform's private authoring · ChatGPT · M · Needs: nothing (the owner's references are in place) · Unblocks:
Q45 (adult travelers in fights: the format, master data and the game), Q46 (every traveler's keys, in batches)**

> Written 2026-11-09 (D38) at the owner's word: the chibi Umas stay outside fights; in fights each Uma is drawn as an
> adult, at a Key enemy's size, standing on the right facing left, with full combat animation, a damaged pose, and
> standard faces that every Uma's personality drives. This packet draws **one Uma, outfit 106801**, for the owner to
> review. Its findings become Q45's format and Q46's batches.

## Why

Fights today play each traveler's chibi sprite frames at 69 px (Q9, Q18). The owner found that the image tools can
draw the Umas as adults, and approved an adult master of this Uma (the first reference below). The owner's direction:

- **Two scales:** the chibi sprites stay for everything outside fights (towns, dungeons, the world map, scenes). In
  fights, each traveler is an adult at a Key enemy's size (figure about 140 px at 844 × 390, EN3), facing left.
- **Full combat animation,** with a more complete set of poses than the enemies', a damaged pose among them.
- **Standard faces,** so expressions can animate on every Uma the same way, with **a default face and idle manner of
  her own, from her personality** (timid, cheery, serious and so on).

One Uma first, so the owner judges the look, the motion and the faces before anything is built or drawn at scale. This
follows Q16's approach for enemies: prove it once, then make it a pipeline.

## Context (read first)

- **The references** (private, copied there by Claude): uma-platform's `content/authoring/traveler-keys/references/`:
  - `106801-adult-master.webp`, the owner's approved adult master of this Uma: her identity, costume and style;
  - `style-reference-2.webp`, a second master from the same study, for style only.

  Both are 1086 × 1448 and face **right**. The owner's earlier adult study is in `content/authoring/style-studies/`
  (2026-11-09, its `pixel-refined-adult` pass), with its prompts and manifest.
- **The enemy study and its review app,** `content/authoring/azurlane-boss-study/2026-11-06/`: its method (image
  generation for the composition, a local edit model for corrections), its receipts, and its 844 × 390 stage mock.
  [The enemy art review](../../design/enemy-art-review.md) (EN1–EN13) and [Q16](Q16-baseline-enemies.md): the key-pose
  contract this pilot extends to travelers.
- **uma-platform's sprite format,** [format.md](https://github.com/luismlorenzana/uma-platform/blob/main/docs/sprites/format.md):
  - §4 and §9: grips, `hold` and the fist drawn again over the handle;
  - §5: face patches on locked frames, the model for this pilot's faces;
  - §7.3: `weary`.
- **The fight as built:** [fights.md](../../game/fights.md) (the layout, the cues, commands, held weapons, weary) and
  [hd2d.md](../../design/hd2d.md) §3.2 (the turned landscape stage).

## Decisions made

### What's drawn

- **One Uma: outfit 106801,** wave 1's Warrior and the party's lead in every view. Her first weapon is the greatsword.
- **Style: the references'.** Match the approved master's "Illustrative Pixel" rendering, her face, hair, costume and
  colours exactly. Keep adult proportions, the outfit's original cut, and no background. The study's rules hold: no silent
  substitution of costume, pose or character, and every refusal reported as it happened.
- **Facing left, drawn that way, never mirrored.** The references face right. A mirror would flip her one-sided
  details (ear ornament, hair streak, sash, sleeve patterns), so every pose is drawn facing left. Her `ready` pose comes
  first; every other pose is drawn from it, so her face and costume hold.
- **Canvas:**
  - every pose's master is a 1448 × 1448 square, with the figure at the approved master's scale (about 1290 px head to
    heel) and her feet on one baseline in every pose;
  - the review copies are 768 × 768 lossless WebP, shown at a figure of about 140 px on the 844 × 390 mock, with linear
    filtering;
  - the canvas holds a full swing, with at least 16 px of clear border.

### The poses (12)

| Pose | The fight plays it for | Layers | Face | Weapon |
|---|---|---|---|---|
| `ready` | Her battle stance, between acts | `tail`, `body`, `hand` | Locked | Held low, two hands |
| `weary` | **The damaged pose:** her stance under a quarter of her HP (fights.md's Weary) | `tail`, `body`, `hand` | Locked | Point dragging |
| `windup` | An attack's anticipation | `body`, `hand` | Locked | Raised back |
| `strike` | The hit, on the cue's `impact` | `body`, `hand` | Free | Mid-swing |
| `follow` | The follow-through, before she settles back | `body`, `hand` | Free | Swung through |
| `cast-charge` | A skill gathering, before `release` | `body`, `hand` | Locked | Held aside, a free hand raised |
| `cast-release` | A skill on its `release` | `body`, `hand` | Free | As charge, the free hand thrust out |
| `guard` | Guard: she stands before the most hurt friend | `body`, `hand` | Locked | Blade across her body |
| `limit` | Her Limit Break, her signature moment | `body`, `hand` | Free | Her own flourish |
| `hurt` | Taking a hit | `body`, `hand` | Free | Thrown back |
| `down` | Down (held); a revive plays it backwards | `body` | Free | Dropped beside her |
| `victory` | The win | `body`, `hand` | Locked | Resting on her shoulder or planted |

- **The damaged pose is `weary`: she's scuffed and dusty, hair out of place, breathing hard, her stance sagging. Her
  costume stays intact,** with no torn clothing, blood or wounds (CM13: no traveler is maimed). `hurt` and `down` follow
  the same rule.
- **Layers** cut a pose into named PNGs that re-composite exactly to the whole pose, pixel for pixel (Q16's boss rule):
  - `tail` is the tail alone, on a pivot at its root, so it sways in idle and lags on a hit;
  - `hand` is the gripping fingers alone, drawn over the handle, so the weapon passes between palm and fingers;
  - other poses draw the tail into `body`.
- **Weapons stay separate** (format.md §4 and §9): her class can change her weapon, so no pose bakes one in.
  - Each pose's hands are shaped to hold the greatsword. Its manifest records `grip` (x, y, angle) and `hold` (`before`
    or `behind`).
  - ChatGPT draws one **stand-in greatsword** at her scale for the review mock only; it isn't released. Adult-scale
    weapons for every kind are Q46's art.
  - The swing family (`windup`, `strike`, `follow`) is a two-handed heavy blade. A lance's thrust and a bow's shot come
    with their Ways' Umas in Q46.
- **Anchors per pose:** `foot`, `hit`, `face`, `cast` (the free hand), and `pivot` per layer.

### Standard faces, personal defaults

- **One face box, ten expressions, the same ids for every Uma** (format.md §5's patches, at adult scale).
  - The face box is a rectangle around her eyes, brows and mouth at her standard three-quarter head facing left.
  - Each expression is a full copy of that box drawn in **her own face**: her eyes, her brows, her mouth.
  - A **locked** pose keeps her head at that angle (a tilt up to 10° is allowed), and its manifest records where the box
    goes (`face`: x, y, angle). A **free** pose keeps the face drawn into it, and the game never stamps one there.

  | Expression | Looks like | Shown for |
  |---|---|---|
  | `default` | **Her resting face, from her personality** (below) | Idle |
  | `blink-half`, `blink-closed` | The blink's two steps | Idle blinks, by her personality's cadence |
  | `focus` | Set jaw, narrowed eyes | `windup`, `cast-charge`, `guard` |
  | `shout` | Mouth open, brows hard | Locked poses during an act's hit |
  | `hurt` | Eyes squeezed, teeth set | A hit while locked; the moment before `hurt` swaps in |
  | `weary` | Heavy lids, mouth open, breathing | `weary` |
  | `smile` | Her happy face | `victory`, a heal received, a Break she landed |
  | `surprise` | Wide eyes | A friend falls; a foe's charged move is announced |
  | `worried` | Brows up, small mouth | A friend under a quarter of her HP |

- **Ears, four states,** as one overlay box over both ears with her ornament, on locked poses: `rest`, `perk` (happy,
  alert), `flat` (pinned back: focus, anger, a hit), `droop` (tired, sad).
- **Personality archetypes: eight,** each giving an Uma her `default` face, her idle manner and her victory flavour:

  | Archetype | `default` face | Idle manner | Ears at rest | Victory |
  |---|---|---|---|---|
  | `cheery` | Open smile | Quick blinks, a little bounce, glances toward friends | `perk` | A big gesture, a grin |
  | `timid` | Small mouth, eyes a little down | Slow blinks, glances away, small steps in place | `droop` | Relief, a shy smile |
  | `serious` | Level, mouth closed | Rare blinks, steady, eyes on the foe | `rest` | A nod, a composed stance |
  | `proud` | A confident half smile, chin up | Slow blinks, a hair toss now and then | `perk` | A pose for the crowd |
  | `laid-back` | Relaxed, lids low | Long blinks, a yawn now and then, slow sway | `rest` | An easy wave |
  | `fiery` | A grin with teeth, brows set | Bouncing on her feet, fist clench | `flat` | A fist pump, a shout |
  | `gentle` | A soft smile | Soft blinks, looks over friends | `rest` | A warm smile to her friends |
  | `mischievous` | A sly smile | Side glances, a wink | `perk` | A playful pose, a wink |

  - The list and each archetype's manner are public format (Q45 writes them in).
  - **Who has which is private,** in each Uma's manifest, since it's drawn from her character. ChatGPT proposes this
    Uma's archetype at the key review, and the owner confirms or changes it.
  - Her `default`, idle tics and `victory` pose follow it.

### The motion (code on keys), shown as an animatic

The game will move these keys by code, as Q16 moves the enemies'. The pilot shows that motion in its animatic, so the
owner can judge the full combat animation before Q45 builds it. Suggested timings at 1× (Q45 settles them):

| Moment | What plays |
|---|---|
| Idle | `ready`, a breathing bob (about 2.4 s), the tail swaying on its pivot, blinks and idle tics by her archetype |
| Attack | `windup` with `focus` and ears `flat` (about 180 ms), a lunge toward the target, `strike` on `impact` with a flash, `follow` (about 160 ms), back to `ready` |
| Skill | `cast-charge` with a glow at `cast` (about 300 ms), `cast-release` on `release` with a burst, back to `ready` |
| Guard | A step toward the friend, `guard` with `focus` |
| Limit | `limit` with a held beat and a flash |
| Hit | `hurt` with a recoil, the tail lagging; back to `ready` or `weary` |
| Weary | Under a quarter of her HP: `weary`, the `weary` face, ears `droop`, a slower, heavier bob |
| Down | `down` sinks in and holds; a revive plays it backwards |
| Win | `victory` with `smile`, ears `perk`, her archetype's flourish |

Speeds 1× and 2× and reduced motion (no shakes or flashes) are shown too.

### Where things live

- **Everything is private,** in uma-platform's ignored `content/authoring/traveler-keys/106801/`: masters, layers, the
  face and ear sheets, review copies, the manifest, receipts and the boards. Nothing goes in git, uma-art or a URL.
  Nothing is published: the format and a master-data family are Q45's, after approval.
- **Receipts** for every generation and edit job, as the enemy study keeps them: prompt, settings, seed, inputs, output
  hash, time. A job's output is never overwritten.
- **A manifest** (`manifest.json`) records each pose's file and hash, layers, anchors, `grip` and `hold`, locked or free,
  `face` placement, the face and ear sheets, the proposed archetype, and each gate's state.

## Do

1. Set up the folder. Read the references, the study's prompts and the format's §4, §5, §7.3 and §9.
2. Draw `ready` facing left with her `default` face, split into its layers. Propose her archetype.
3. **Key review (the owner):** `ready` at 140 px at 1×, 2× and 3× device pixels and enlarged, beside the approved
   master, with the proposed archetype. Record the owner's word, and redraw until approved.
4. Draw the other eleven poses from `ready`, then the face sheet (ten expressions), the ear sheet (four states) and the
   stand-in greatsword.
5. **Checks** (a script, kept for Q46):
   - canvases, borders and alpha bounds against the 140 px target;
   - the foot baseline equal across poses (±2 px);
   - anchors inside the figure;
   - layers re-composite exactly;
   - every locked pose has a `face` placement, and every face and ear box matches its sheet's size;
   - hashes match the manifest.
6. **The boards** (local HTML, like the enemy study's):
   - **the set board:** every pose, the face and ear sheets, each pose with its face swapped through all ten expressions;
   - **the animatic:** every moment in the table above;
   - **the layout mock:**
     - the 844 × 390 stage with five copies of her `ready` in the fight's two staggered columns on the right (two in
       front, three behind), at 140 px;
     - on the left, a Boss at 180 px with two Keys at 140, then three Regulars at 112 (the enemy study's drafts or
       silhouettes);
     - the fight's controls where they sit today: **II** top left, speeds top right, the party strip bottom left, and the
       224 px command panel bottom right;
     - shown landscape and turned, as the phone shows it.
7. **Set review (the owner):** the three boards. Record the owner's word, and fix and re-check until approved.
8. Write the findings in the folder's README: what read well at 140 px, how many poses the motion needs, whether
   overlays held on locked poses, the ears, the archetype loop, the grips, the layout's crowding and the command panel.
   They are Q45's and Q46's brief.

## Done when

- The owner has approved the key review and the set review, or their notes for Q45 are recorded.
- All twelve poses, both sheets, the manifest, the receipts and the boards are in the private folder, and the checks pass.
- Nothing from this packet is in any git repo, uma-art or a public URL.

## Deliver

A uma-quest pull request you merge yourself: delete this packet, add a Done row in [the handoff](../README.md) with the
findings in one paragraph (no names or images), and log the D-decision (fetch `main` first). Claude then writes Q45 and
Q46 from the findings.
