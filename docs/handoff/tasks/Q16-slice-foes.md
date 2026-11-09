# Q16 — Art (uma-art): the slice's foes and their contract

**uma-platform `packages/art` · ChatGPT · M · Needs: uma-quest's Q8 ✓ (the fight events) and Q5 ✓ (the style) ·
Unblocks: uma-quest's fights with real foes (Q9, Q11) and the chapter's boss (Q12); code-drawn stand-in foes work until
then**

> **On hold (2026-11-09, D33): don't start this packet.** The owner's enemies are NIKKE and Azur Lane characters in three
> tiers (Boss, Key, Regular), not original monsters, so this packet will be rewritten as a private-pipeline packet. See
> [the enemy art review](https://github.com/luismlorenzana/uma-quest/blob/main/docs/design/enemy-art-review.md).

> **Ready (2026-11-08).** This packet holds the foe family's contract (SL8): uma-quest wrote it from its fight engine's
> events ([fights.md](https://github.com/luismlorenzana/uma-quest/blob/main/docs/game/fights.md)) and the sprite format's
> conventions. The bestiary's full format is uma-quest's Phase 4.

## Why

The slice's fights need foes: the forest's common foes, its mini-boss, and the stand-in chapter's boss, a monster (SL5,
so no rival add-on is needed). Foes are original art, so they're uma-art, drawn and published by ChatGPT (SL6, NA3). Their
contract says what a foe body must hold so the fight screen can play every event the engine emits on the foes' side.

## Context (read first)

- uma-platform's [format.md](https://github.com/luismlorenzana/uma-platform/blob/main/docs/sprites/format.md): §2 (the
  cell, the foot, the density), §6 (per-frame fields and events), §7 (actions and timings), §10 (style), §12 (the atlas).
  A foe follows the same conventions as a traveler, scaled to its rank.
- uma-quest's [fights.md](https://github.com/luismlorenzana/uma-quest/blob/main/docs/game/fights.md): the events, and
  which play on a foe: `intent`, `move`, `hit` (taken), `shield`, `break`, `recover`, `ko`, `phase`, `skip`, `guard`.
- uma-quest's [kits.md](https://github.com/luismlorenzana/uma-quest/blob/main/docs/design/kits.md) §5 (the slice's style)
  and your forest kit (Q7), which these foes live beside.

## Decisions made

- **Requirements covered:** **R10** (fights against foes), **R12** (a visible mini-boss and boss), **R16** (the chapter's
  boss), SL5, SL6, SL8.
- **The contract (SL8):**

  | | Regular foe | Mini-boss | Boss |
  |---|---|---|---|
  | Cell (texels) | 256 × 256 | 384 × 384 | 512 × 512 |
  | Foot | (128, 240) | (192, 368) | (256, 496) |
  | Facing | **Right** (toward the party, which stands on the right facing left); nothing mirrored | | |
  | Density | One texel a device pixel on the iPhone, like the travelers: a regular foe about a traveler's size, a boss about twice | | |

  **Per-frame fields** (format.md §6): `ms`, `bounds`, `hit` (where blows aimed at her land), and on frames that cast
  `cast` (where a spell starts). **Events:** `impact` (her hit lands), `release` (her spell leaves), `hold` [from, to].

  **Actions** (frames and times at 1×, like the battle set's):

  | Action | Frames | Plays | Events | The engine's cue |
  |---|---|---|---|---|
  | `idle` | 4 | Loop | — | Standing; also under `intent` |
  | `attack` | 5–6 | Once | `impact` | `move` with a physical move |
  | `cast` | 5–6 | Once | `hold` on the wind-up, `release` | `move` with a magical move; a charged move holds while it charges |
  | `guard` | 3 | Once | `hold` [1, 1] | `guard`, and a foe's `ward` |
  | `hurt` | 2 | Once | — | `hit` taken |
  | `break` | 2 | Loop | — | `break` (staggered, shield gone) until `recover` |
  | `down` | 3 | Once | `hold` on the last | `ko` |
  | `phase` | 3 | Once | — | `phase` (a boss's second phase: a roar or a burst); boss only |

- **The atlas:** one uma-art family `foes/` with an `atlas.json` per body in format.md §12's shape (frames with their page
  rectangle and trim offsets, `ms`, events, anchors), plus `formatVersion`, `id` (`foe-<name>`), `rank` (`regular`,
  `mini-boss`, `boss`), `cell`, `foot`, `hit`. No names from any franchise; the bodies are original.
- **What to draw:** three regular forest foes, one mini-boss and one boss, original designs that suit a sunlit Lv 1 forest
  and read clearly beside the travelers (for example a horned beetle, a mossy wolf and a mushroom sprite; a great boar of
  bark for the mini-boss; an old forest guardian for the boss). Full colour, lit from the top front-left, clean
  antialiased edges, no glow, no shadows (the game draws them).
- **Masters and a deterministic export** (SL7, NA4), review sheets on dark, light and the forest kit's battle backdrop
  (foes only, so they can go in git), and a uma-art minor published by you. uma-quest's Q9 pins it.
- **The owner approves the look** when you ask.

## Do

1. Draw the five bodies to the contract, every action and event; export the atlases with the script.
2. Review sheets; add the family to uma-art's README.
3. Release uma-art; tell uma-quest's handoff the version.

## Done when

- The uma-art release lists `foes/` with the five bodies, published; every body holds every action of its rank with its
  events.
- uma-quest's Q9 plays a fight against each (checked when it pins the release).
- The owner approved their look. No Uma art is in uma-art.

## Deliver

A pull request in uma-platform, merged and published by you (`feat(art): …`); a P-decision there (fetch `main` first). In
uma-quest: delete this packet and add a Done row in [the handoff](../README.md) with the release, as a one-line pull
request you merge yourself.
