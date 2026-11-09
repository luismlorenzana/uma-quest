# Enemy art: a review of the foe packets against the three tiers

> **Status: 2026-11-09, D33.** A review of the foe contract in [Q16](../handoff/tasks/Q16-baseline-enemies.md) (and its band-1
> follow-ups [Q25](../handoff/tasks/Q25-band-1-encounters.md) and [Q34](../handoff/tasks/Q34-band-1-enemies.md))
> against the owner's three enemy tiers: **Bosses**, big right-facing images in an Octopath-like HD-2D style; **Key
> enemies**, right-facing, escorting bosses and leading regular groups; and **Regulars**, drawn from NIKKE and Azur Lane.
> It recommends a contract per tier (sizes, poses, animation, anchors) and holds Q16 and Q34 until they're rewritten.
> Calls EN1–EN13. Visual page: [previews/enemy-art-review.html](previews/enemy-art-review.html).
>
> **Done by D34 (2026-11-09):** the packets are rewritten end to end. [Q16](../handoff/tasks/Q16-baseline-enemies.md)
> carries the forest's baseline cast through the format, master data, the art and the game; [Q39](../handoff/tasks/Q39-enemy-pipeline.md)
> makes it a pipeline; [Q34](../handoff/tasks/Q34-band-1-enemies.md) runs band 1's batches; [Q25](../handoff/tasks/Q25-band-1-encounters.md)
> fields them. The holds (EN12) are lifted.
>
> **Revised by D35 (2026-11-09):** the owner's tier boards (uma-platform P113–P116, its TA4) now say who is a Boss, a Key
> or a Regular, in four franchises: Azur Lane, NIKKE, Genshin Impact and Wuthering Waves. EN1 carries the change; Q16,
> Q39 and Q34 read the boards.
>
> **Revised by D38 (2026-11-09):** fights draw the travelers as adults at a Key's size, facing left, and keep the chibi
> sprites for the field. EN3 and EN4 carry the change, and [Q44](../handoff/tasks/Q44-adult-traveler-pilot.md) draws one
> Uma for the owner's review. The boss boards are seven now (uma-platform added Honkai: Star Rail, Zenless Zone Zero,
> Honkai Impact 3rd and Punishing: Gray Raven); the enemy packets read whatever boards `plan.json` holds.

## The short answer

- **The packets ask for the wrong subjects.** Q16, Q25 and Q34 plan original monsters (beetles, wolves, golems) drawn
  in public uma-art. The owner's enemies are NIKKE and Azur Lane characters in three tiers, which the private enemy study
  in uma-platform has already drafted. Q16 and Q34 go on hold before ChatGPT draws monsters nobody wants.
- **They ask for too little size and too much animation.** Q16 has a regular foe about a traveler's size and a boss about
  twice, each body drawn as about 27 frames over eight actions. The study's targets are a regular 1.6× the party, a Key
  2×, a boss 2.6× (4–5× with its rigging). Its keys are single authored poses that generative tools can't redraw
  frame by frame with the same face and costume.
- **Recommended:** a few authored **keys** a character, brought to life by code: a Regular one key, a Key two, a Boss
  four with her battle key split into layers. Effects are separate, and anchors replace per-frame fields. About 110
  images for band 1 instead of about 900 frames.

## 1. What the packets ask today

| | Q16's contract (Q34 extends it) |
|---|---|
| **Subjects** | Original monsters by biome: three regulars and a mini-boss a biome, a large body a zone's two residents |
| **Where** | uma-art (`foes/`), a public package; names in git |
| **Cells** | Regular 256 × 256, mini-boss 384 × 384, boss 512 × 512, at one texel a device pixel like the travelers |
| **Size on screen** | "A regular foe about a traveler's size, a boss about twice" |
| **Animation** | Eight actions as drawn frames: `idle` 4, `attack` 5–6, `cast` 5–6, `guard` 3, `hurt` 2, `break` 2, `down` 3, `phase` 3 (boss): about 27–30 frames a body |
| **Per frame** | `ms`, `bounds`, `hit`, `cast`; events `impact`, `release`, `hold` |
| **Variants** | Colour variants exported from palette maps (Q34) |

## 2. The owner's three tiers, and what's already drawn

The owner's enemy work lives in two places, both outside uma-quest:

- **uma-rpg's roster** (its [enemy-roster.md](https://github.com/luismlorenzana/uma-rpg/blob/main/docs/design/enemy-roster.md),
  D135): 754 franchise units the owner sorted into Regular, Key enemy, Sub-boss and Boss, published privately as
  portraits and splashes for uma-rpg.
- **The private enemy study** in uma-platform's ignored `content/authoring/` (2026-11-06, rounds 1–7): new HD-2D battle
  keys authored with image tools for 30 characters in five encounters. Each encounter has one Azur Lane boss, two Azur
  Lane regulars and three NIKKE regulars. Every key faces right, drawn that way and never mirrored. Round 4 tried NIKKE's
  former bosses as elites. Round 7 is the latest: right-facing battle keys for every character, a normal and a damaged
  key each.

| Tier | What it is in a fight | Study's display size (844 × 390) | Against the party (69) |
|---|---|---|---|
| **Regular** | Two or three make a random fight | Figure 112 px | 1.6× |
| **Key enemy** | Leads a regular group; escorts a boss; the floor-3 visible foe | Figure about 140 px | 2× |
| **Boss** | The floor-5 boss, a dungeon's resident or a chapter's boss | Figure about 180 px, rigging up to 300 in a 360 px frame | 2.6× (4–5× with rigging) |

## 3. The review

| Topic | Q16 says | Against the tiers | Recommendation |
|---|---|---|---|
| Subjects | Original monsters | Wrong: the enemies are NIKKE and Azur Lane characters | EN1 |
| Where the art lives | Public uma-art, names in git | Derived from franchise art, so it's private, like the Uma sprites (CLAUDE.md) | EN2 |
| Size | Regular ≈ a traveler, boss ≈ 2× | Too small for the Octopath contrast the study set | EN3 |
| Texture density | 256 / 384 / 512 cells at one texel a device pixel | The study's keys are authored at 512 × 768 (regulars) and 768 × 768 (bosses) and were judged at display scale, about two texels a device pixel. Redrawing them on the travelers' grid would degrade them, which is why the owner rejected the pixel conversion | EN4 |
| Animation | About 27 drawn frames a body | Not achievable: image tools don't keep a face and costume through 27 poses (the study's round 2), and the roster runs to dozens of characters a band. Not needed either: in this style a foe reads from one strong pose, motion and effects | EN5–EN8 |
| Facing | Right, never mirrored | Matches the study | EN10 |
| Ranks | Regular, mini-boss, boss | Three tiers, but a Key is a role in more than one slot, so tier and engine rank are separate | EN9 |
| Detail | Full colour, lit front-left, no glow | Holds, with the study's direction added: adult figures (regulars about 6 heads, bosses 6.5–7), stepped highlights, selective outlines, warm and cool light | EN11 |

## 4. A contract per tier

| | Regular | Key enemy | Boss |
|---|---|---|---|
| **Authored keys** | 1: the battle key (+ the damaged key the study draws, for Break) | 2: the battle key and an action key (her attack or cast pose, whichever her weapon reads as) (+ damaged) | 4: battle, attack, skill (cast or rigging fire), break or damaged; a 5th for phase two if she has one |
| **Layers** | One image | One image | The battle key split into 3–5 layers: rear rigging; behind (cape, tails, sleeves); body and face; front weapon or rigging. Effects separate |
| **Texture** | 512 × 768 | 640 × 768 | 768 × 768, up to 1024 × 1024 for wide rigging |
| **Idle** | A slow breathe-bob of 1–2 px | The same | Layers drift on their own pivots (rigging sway, cape drift); the body bobs; no stretching of the whole picture |
| **Attack** | Lunge toward the party, white flash on `impact` | Swap to the action key, lunge, flash on `impact`, back | Anticipation (a slight pull back), swap to the attack key, screen flash on `impact`, settle |
| **Cast** | Glow and a burst at the cast anchor on `release` | Swap to the action key, glow, `release` | Swap to the skill key, rigging lights, burst at the muzzle or cast anchor |
| **Hurt** | Recoil and a red-white flash | The same | The body layer recoils, the rigging lags |
| **Break** | Tint and shake; the damaged key if drawn | The same | Swap to the break key, stagger, then hold |
| **Down** | Sink and fade | The same | Dissolve layer by layer, slowly |
| **Phase two** | — | — | A flash, then the phase key |
| **Anchors** | Foot, hit, cast or muzzle | Per key: foot, hit, cast or muzzle | Per key: foot or hover, hit, face, cast or muzzle; a pivot per layer |

Every motion follows the fight's existing cues (`move`, `hit`, `break`, `ko`, `phase`), timed by code instead of
frames, so the engine and its replays don't change. Speed (1×, 2×, 4×) and reduced motion apply as they do now.

**Images for band 1** (ten dungeons): ten Bosses × 4 = 40, about twenty Keys × 2 = 40, about thirty Regulars × 1 = 30.
That's about 110 keys, plus about 60 damaged keys if Break uses them, against Q16 and Q34's 26 bodies × about 27 frames
plus variants (about 900). The study has already drafted 5 Boss and 25 Regular keys.

## 5. Fights

A Key is an art tier, not an engine rank; the slot sets her rank:

| Fight | Foes | Engine ranks |
|---|---|---|
| A random fight, floors 1–2 | 2–3 Regulars | regular |
| A random fight, floors 3–5 | 2–3 Regulars, one fight in three led by a Key | regular; the Key as a captain-role regular |
| The floor-3 visible foe | A Key leading two Regulars | the Key sub-boss, the Regulars regular |
| The floor-5 boss | A Boss with two Keys | boss; the Keys as guard-role regulars (as uma-rpg's D141 measured) |

uma-rpg's fourth tier, the Sub-boss, folds into the Key here: both escort bosses and lead groups. The balance bar (Q19's)
is re-run on these slots when Q25 is rewritten.

## 6. Calls

| Id | Call |
|---|---|
| EN1 | *Revised by D35 (uma-platform's TA4): **four franchises** (Azur Lane, NIKKE, Genshin Impact, Wuthering Waves; female characters to start), each tier drawn from the owner's tier boards (Bosses from the three boss boards, Keys from Key enemies, Regulars from Regular enemies), not by a franchise split.* **Enemies are NIKKE and Azur Lane characters in three tiers** (Boss, Key, Regular), replacing the original-monster bestiary (SP10, SP14, SP43 and SP44 are revised by the rewrite). Recommended split, as the study's encounters: Bosses from Azur Lane (their rigging gives the monumental silhouette); Keys from both (NIKKE's former bosses among them, as round 4 tried); Regulars from both, mixed in each encounter |
| EN2 | **Private, like the Uma sprites:** enemy keys derive from franchise art, so they live in master data's private release (a new family, `enemy-keys`), never in uma-art or git. uma-quest loads them by enemy id, and names come from master data at run time. The enemy roster (id, franchise, tier) becomes master data, published by uma-platform |
| EN3 | *Revised by D38 for travelers: in fights each Uma is an adult key set at a Key's size (figure about 140), facing left, drawn with linear filtering like the enemies; the chibi sprites stay outside fights ([Q44](../handoff/tasks/Q44-adult-traveler-pilot.md) pilots it).* **Display sizes** at 844 × 390, the study's: Regular figure 112 px, Key about 140, Boss figure about 180 with rigging up to 300 in a 360 px frame; the party stays 69 |
| EN4 | *Revised by D38 for travelers: in fights each Uma is an adult key set at a Key's size (figure about 140), facing left, drawn with linear filtering like the enemies; the chibi sprites stay outside fights ([Q44](../handoff/tasks/Q44-adult-traveler-pilot.md) pilots it).* **Textures at the study's authored size,** drawn with linear filtering and mipmaps at those display sizes: Regular 512 × 768, Key 640 × 768, Boss 768 × 768 (up to 1024 × 1024). HD4's one texel a device pixel stays the rule for travelers and kits; enemies are authored HD keys, shown as the owner judged them |
| EN5 | **Regulars: one battle key** (+ the damaged key for Break), animated by code |
| EN6 | **Keys: two keys,** battle and action (+ damaged), animated by code. The slot gives the variation, not new art |
| EN7 | **Bosses: four keys** (battle, attack, skill, break; a fifth for phase two), the battle key split into 3–5 layers for rigid layer motion; effects separate |
| EN8 | **Anchors per key replace per-frame fields:** foot (or hover), hit, face, cast or muzzle; a pivot per layer. Events are timed by code from the fight's cues |
| EN9 | **Tier isn't rank:** a Key is regular, captain or sub-boss by her slot (§5); uma-rpg's Sub-boss folds into the Key |
| EN10 | **Right-facing authored keys only,** never mirrored; the battle key also serves as the field's visible foe card. The study's front and rear views aren't needed here |
| EN11 | **Detail is the study's direction:** HD-2D pixel-cluster drawing, adult proportions (regulars about 6 heads, bosses 6.5–7), stepped highlights, selective outlines, warm and cool light. Q16's "a regular about a traveler's size" is retired |
| EN12 | **Q16 and Q34 are on hold** from now, so no monsters get drawn. Q25 waits for its rewrite; Q32 and Q33 (the kits) are unaffected. The fights keep their code stand-ins meanwhile |
| EN13 | **The rewrite, on the owner's go:** Q16 becomes the private pipeline packet (the roster and `enemy-keys` in master data, and the first encounters' keys from the study); Q34 band 1's keys; Q25 the slots, the roster picks and a key-pose player for the fight; the spec's SP10, SP14, SP43 and SP44 revised |

## 7. Notes

- **The study's authoring tools** (image generation for the composition, a local model for edits) are research and
  evaluation under their licences, as the study records. That suits a private game; nothing here is published.
- **Splash cut-ins:** uma-rpg's private splashes (1280 × 720) could open a boss fight or mark her Break. uma-quest never
  reads uma-rpg's pieces at run time, so they'd come through master data too. That's optional, after the keys.
- **Chapter bosses:** wave 1's chapter 1 bosses become Boss-tier characters instead of monsters (SP14). Rivals still don't
  fight before chapter 2 (SP15).
