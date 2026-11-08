# Q7 — Art (uma-art): the forest kit

**uma-platform `packages/art` · ChatGPT · M · Needs: uma-quest's Q5 (the kit spec, `docs/design/kits.md`) · Unblocks:
uma-quest's dungeon and fights with real art (Q9, Q11); a code-drawn stand-in kit works until then**

> **Waiting on Q5.** This packet is written ahead (the owner, 2026-11-08). Q5 writes the kit spec and revises the draw
> list below from it; start when the handoff marks Q7 **Ready**.

## Why

uma-quest's slice is one biome, the forest (SL4): its five-floor dungeon and its fights. The world builder (Q5) turns a
kit of flat 2D tiles and props into the 3D scene, so the HD-2D look depends on this kit matching the travelers' sprites:
full colour, lit from the top front-left (SL7). It's original art, so it's uma-art, in git, drawn and published by
ChatGPT ([the change protocol](https://github.com/luismlorenzana/uma-platform/blob/main/docs/change-protocol.md), SL6,
NA3).

## Context (read first)

- **uma-quest's kit spec:** [kits.md](https://github.com/luismlorenzana/uma-quest/blob/main/docs/design/kits.md) (Q5):
  the grid (1 tile = 128 texels, walls two tiles tall), the atlas and its metadata (`role`, `variant`, `foot`, `blocks`,
  `light`, the autotile masks), the battle set, and the export.
- uma-platform's [format.md](https://github.com/luismlorenzana/uma-platform/blob/main/docs/sprites/format.md) §10 (style)
  and §2 (the sprites' density: a kit is drawn at the same texel size, so they sit together).
- Your [UA8 packet](https://github.com/luismlorenzana/uma-platform/blob/main/docs/handoff/tasks/UA8-held-items-and-bubbles.md)
  and `packages/art/README.md`: authored families, masters and a deterministic export, releases and review sheets.
- uma-quest's [first-slice.md](https://github.com/luismlorenzana/uma-quest/blob/main/docs/design/first-slice.md): Q7, SL4,
  SL6, SL7, R6.

## Decisions made

- **Requirements covered:** **R6** (the world built from a biome kit's tiles plus flat props, light painted into the
  kit) and SL4, SL6, SL7.
- **A new uma-art family, `kit-forest/`,** with its atlas PNG (pages ≤ 2048 px) and `atlas.json`, its metadata as
  kits.md says. Authored, not generated from code: masters and a deterministic export script are committed with it, as
  in UA8 (uma-platform P97 amends P35 for kits; cite it in your P-decision).
- **The style matches the sprites:** full colour, lit from the top front-left with moderate shading, clean antialiased
  edges, no glow, no baked shadows of props on the floor (the game casts them). A temperate, sunlit forest for a Lv 1
  dungeon (CM25): greens and warm browns, readable paths, nothing gloomy.
- **What to draw** (kits.md is final; Q5 revises this list when it lands):

  | Group | Pieces |
  |---|---|
  | Floors | Grass (3–4 variants), dirt path, moss stone, with weights |
  | Walls | Rock and root wall face (3 variants), wall top, outer and inner corners |
  | Edges | Grass lip over a drop: 4 sides and 4 corners |
  | Height | Stone steps up one storey; a grassy ramp |
  | Props | Trees (3), bushes (2), rocks (3), a stump, flowers and grass tufts, a fallen log, mushrooms, a lantern post (with its `light`) |
  | Dungeon pieces | A chest (closed, open), a Spring, a waystone, stairs down, stairs up |
  | Battle set | A ground strip, a back layer of trees, and 2–3 mid props, for the fight backdrop |

- **Review sheets** (props and tiles only, so they can go in git): the kit on dark and light, a sample room assembled
  from it at 1× and 2×, and one with the stand-in sprite for scale. Keep any sheet showing a real Uma local.
- **Release:** a uma-art minor (the next free one), published by you as usual. uma-quest's first packet that draws it
  (Q9 or Q11) pins it.
- **The owner approves the look** when you ask, with the review sheets.

## Do

1. Draw and export the pieces in the table to kits.md's cells and anchors. Write the atlas and add the family to
   uma-art's README.
2. Make the review sheets.
3. Release uma-art. Tell uma-quest's handoff the version (a one-line pull request there, or say so in your reply).

## Done when

- The uma-art release lists `kit-forest/`, published.
- uma-quest's builder draws a room from it (uma-quest checks this when it pins the release).
- The owner approved its look.
- No Uma art is in uma-art.

## Deliver

A pull request in uma-platform, merged and published by you (`feat(art): …`). Log a P-decision there (fetch `main`
first). In uma-quest: delete this packet, add a Done row in [the handoff](../README.md) with the release, as a one-line
pull request you merge yourself.
