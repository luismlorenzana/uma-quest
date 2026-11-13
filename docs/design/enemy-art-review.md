# Enemy art: the three tiers

> The enemy art contract: the owner's three enemy tiers, **Bosses** (big right-facing images in an Octopath-like HD-2D
> style), **Key enemies** (right-facing, escorting bosses and leading regular groups) and **Regulars**; a contract per
> tier (sizes, keys, animation, anchors); and how the tiers fill a fight. Calls EN1–EN13. The enemy-key format is
> uma-platform's [enemy-keys.md](https://github.com/luismlorenzana/uma-platform/blob/main/docs/sprites/enemy-keys.md).
> The foe packets carry it out: [Q16](../tasks/Q16-baseline-enemies.md) takes the forest's baseline cast through master
> data, the art and the game; [Q39](../tasks/Q39-enemy-pipeline.md) makes it a pipeline;
> [Q34](../tasks/Q34-band-1-enemies.md) draws band 1's batches; [Q25](../tasks/Q25-band-1-encounters.md) fields them.
> Until they land, fights use code-drawn stand-ins. Visual page: [previews/enemy-art-review.html](previews/enemy-art-review.html).

## The short answer

- **Enemies are franchise characters in three tiers,** picked from the owner's tier boards in uma-platform (`plan.json`):
  Azur Lane, NIKKE, Genshin Impact and Wuthering Waves, with the boss boards adding Honkai: Star Rail, Zenless Zone Zero,
  Honkai Impact 3rd and Punishing: Gray Raven. Derived from franchise art, the keys are private, like the Uma sprites.
- **Big against the party:** a Regular 1.6× a chibi traveler, a Key 2×, a Boss 2.6× (4–5× with its rigging), the
  targets the private enemy study set. In fights the travelers are adults at a Key's size, facing left; the chibi
  sprites stay in the field.
- **A few authored keys a character, brought to life by code:** a Regular one key, a Key two, a Boss four with her
  battle key split into layers. Effects are separate, and anchors replace per-frame fields. About 110 images for band 1,
  against about 900 had every body been drawn frame by frame.

## 1. The three tiers, and what's already drawn

The owner's enemy work lives in two places, both outside uma-quest:

- **uma-rpg's roster** (its [enemy-roster.md](https://github.com/luismlorenzana/uma-rpg/blob/main/docs/design/enemy-roster.md)):
  754 franchise units the owner sorted into Regular, Key enemy, Sub-boss and Boss, published privately as portraits and
  splashes for uma-rpg.
- **The private enemy study** in uma-platform's ignored `content/authoring/` (rounds 1–7): new HD-2D battle keys
  authored with image tools for 30 characters in five encounters. Each encounter has one Azur Lane boss, two Azur Lane
  regulars and three NIKKE regulars. Every key faces right, drawn that way and never mirrored. Round 4 tried NIKKE's
  former bosses as elites. Round 7 is the latest: right-facing battle keys for every character, a normal and a damaged
  key each.

| Tier | What it is in a fight | Study's display size (844 × 390) | Against a chibi traveler (69) |
|---|---|---|---|
| **Regular** | Two or three make a random fight | Figure 112 px | 1.6× |
| **Key enemy** | Leads a regular group; escorts a boss; the floor-3 visible foe | Figure about 140 px | 2× |
| **Boss** | The floor-5 boss, a dungeon's resident or a chapter's boss | Figure about 180 px, rigging up to 300 in a 360 px frame | 2.6× (4–5× with rigging) |

## 2. Why keys, not frames

| Topic | The rule | Why | Call |
|---|---|---|---|
| Subjects | Franchise characters from the tier boards | The owner's enemies, already drafted in the private study | EN1 |
| Where the art lives | Master data's private release; names at run time | Derived from franchise art, so it's private, like the Uma sprites (CLAUDE.md) | EN2 |
| Size | Regular 112, Key about 140, Boss about 180 | A regular the party's size is too small for the Octopath contrast the study set | EN3 |
| Texture density | The study's authored sizes, linear filtering | The keys are authored at 512 × 768 (regulars) and 768 × 768 (bosses) and were judged at display scale, about two texels a device pixel. Redrawing them on the field's one-texel grid degrades them, which is why the owner rejected the pixel conversion | EN4 |
| Animation | One to four keys a character, motion by code | Image tools don't keep a face and costume through 27 poses (the study's round 2), and the roster runs to dozens of characters a band. In this style a foe reads from one strong pose, motion and effects | EN5–EN8 |
| Facing | Right, never mirrored | As the study draws them | EN10 |
| Ranks | Tier and engine rank apart | A Key fills more than one slot | EN9 |
| Detail | The study's direction | Full colour, lit front-left, no glow, with adult figures (regulars about 6 heads, bosses 6.5–7), stepped highlights, selective outlines, warm and cool light | EN11 |

## 3. A contract per tier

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
That's about 110 keys, plus about 60 damaged keys if Break uses them, against about 900 frames had each of 26 bodies been
drawn as about 27 frames, with colour variants. The study has already drafted 5 Boss and 25 Regular keys.

## 4. Fights

A Key is an art tier, not an engine rank; the slot sets her rank:

| Fight | Foes | Engine ranks |
|---|---|---|
| A random fight, floors 1–2 | 2–3 Regulars | regular |
| A random fight, floors 3–5 | 2–3 Regulars, one fight in three led by a Key | regular; the Key as a captain-role regular |
| The floor-3 visible foe | A Key leading two Regulars | the Key sub-boss, the Regulars regular |
| The floor-5 boss | A Boss with two Keys | boss; the Keys as guard-role regulars (as uma-rpg's D141 measured) |

uma-rpg's fourth tier, the Sub-boss, folds into the Key here: both escort bosses and lead groups.
[Q25](../tasks/Q25-band-1-encounters.md) re-runs the balance bar on these slots.

## 5. Calls

| Id | Call |
|---|---|
| EN1 | **Enemies are franchise characters in three tiers** (Boss, Key, Regular), each tier picked from the owner's tier boards (Bosses from the boss boards, Keys from the Key enemies board, Regulars from the Regular enemies board), with no franchise split: Azur Lane, NIKKE, Genshin Impact and Wuthering Waves (female characters to start), and the boss boards' Honkai: Star Rail, Zenless Zone Zero, Honkai Impact 3rd and Punishing: Gray Raven. No original monsters |
| EN2 | **Private, like the Uma sprites:** enemy keys derive from franchise art, so they live in master data's private release (the `enemy-keys` family), never in uma-art or git. uma-quest loads them by enemy id, and names come from master data at run time. The enemy roster (id, franchise, tier) is master data, published by uma-platform |
| EN3 | **Display sizes** at 844 × 390, the study's: Regular figure 112 px, Key about 140, Boss figure about 180 with rigging up to 300 in a 360 px frame. **The travelers in fights are adult key sets at a Key's size** (figure about 140), facing left, drawn with linear filtering like the enemies; the chibi sprites (69 px) stay outside fights |
| EN4 | **Textures at the study's authored size,** drawn with linear filtering and mipmaps at those display sizes: Regular 512 × 768, Key 640 × 768, Boss 768 × 768 (up to 1024 × 1024). One texel a device pixel stays the rule for the field's sprites and the kits; enemies are authored HD keys, shown as the owner judged them |
| EN5 | **Regulars: one battle key** (+ the damaged key for Break), animated by code |
| EN6 | **Keys: two keys,** battle and action (+ damaged), animated by code. The slot gives the variation, not new art |
| EN7 | **Bosses: four keys** (battle, attack, skill, break; a fifth for phase two), the battle key split into 3–5 layers for rigid layer motion; effects separate |
| EN8 | **Anchors per key replace per-frame fields:** foot (or hover), hit, face, cast or muzzle; a pivot per layer. Events are timed by code from the fight's cues |
| EN9 | **Tier isn't rank:** a Key is regular, captain or sub-boss by her slot (§4); uma-rpg's Sub-boss folds into the Key |
| EN10 | **Right-facing authored keys only,** never mirrored; the battle key also serves as the field's visible foe card. The study's front and rear views aren't needed here |
| EN11 | **Detail is the study's direction:** HD-2D pixel-cluster drawing, adult proportions (regulars about 6 heads, bosses 6.5–7), stepped highlights, selective outlines, warm and cool light |
| EN12 | **Until the keys land, fights keep their code stand-ins:** the forest's beetle, wolf, sprout, boar and guardian, in every dungeon. The kits are unaffected |
| EN13 | **The packets:** [Q16](../tasks/Q16-baseline-enemies.md) carries the forest's baseline cast end to end (the format, the roster and `enemy-keys` in master data, the cast's keys, the key-pose player and the forest's slots); [Q39](../tasks/Q39-enemy-pipeline.md) turns it into a pipeline for adding Regulars, Keys and Bosses; [Q34](../tasks/Q34-band-1-enemies.md) draws band 1's keys batch by batch; [Q25](../tasks/Q25-band-1-encounters.md) fields them in band 1's encounters |

## 6. Notes

- **The study's authoring tools** (image generation for the composition, a local model for edits) are research and
  evaluation under their licences, as the study records. That suits a private game; nothing here is published.
- **Splash cut-ins:** uma-rpg's private splashes (1280 × 720) could open a boss fight or mark her Break. uma-quest never
  reads uma-rpg's pieces at run time, so they'd come through master data too. That's optional, after the keys.
- **Chapter bosses** are Boss-tier characters, not monsters. Rivals don't fight before chapter 2.
