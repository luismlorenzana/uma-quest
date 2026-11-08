# Q7 — Art (uma-art): the forest kit

**uma-platform `packages/art` · ChatGPT · M · Needs: uma-quest's Q5 (the kit spec, `docs/design/kits.md`) · Unblocks:
uma-quest's dungeon and fights with real art (Q9, Q11); a code-drawn stand-in kit works until then**

> **Ready (2026-11-08):** Q5's kit spec is in, [kits.md](https://github.com/luismlorenzana/uma-quest/blob/main/docs/design/kits.md)
> ([page](https://github.com/luismlorenzana/uma-quest/blob/main/docs/design/previews/kits.html)), and the draw list below is
> final. uma-quest's stand-in forest kit (`apps/web/src/stage/world/standInKit.ts`) shows every frame's role and size.

## Why

uma-quest's slice is one biome, the forest (SL4): its five-floor dungeon and its fights. The world builder (Q5) turns a
kit of flat 2D tiles and props into the 3D scene, so the HD-2D look depends on this kit matching the travelers' sprites:
full colour, lit from the top front-left (SL7). It's original art, so it's uma-art, in git, drawn and published by
ChatGPT ([the change protocol](https://github.com/luismlorenzana/uma-platform/blob/main/docs/change-protocol.md), SL6,
NA3).

## Context (read first)

- **uma-quest's kit spec:** [kits.md](https://github.com/luismlorenzana/uma-quest/blob/main/docs/design/kits.md) (Q5):
  the grid (a tile is 128 texels, a level one tile high, walls two levels), what the camera sees (tops and south faces
  only), the atlas and `atlas.json` (`role`, `weight`, `foot`, `blocks`, `light`), every role's size and tiling rule,
  what a biome kit must hold (§4), the style (§5) and how to deliver (§8).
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
- **What to draw** (kits.md §3 and §4; frame names as given):

  | Group | Frames | Size (texels) |
  |---|---|---|
  | Floors | `floor-1` … `floor-4`: grass and moss, with weights (a calm, mostly-grass mix), all tiling seamlessly together | 128 × 128 |
  | Walls | `wall-1` … `wall-3`: a rock-and-root face, two levels tall, tiling left to right; `wall-top`: its top | 128 × 256; 128 × 128 |
  | Risers | `riser-1`, `riser-2`: earth and rock under a raised floor, the top 16 texels a grass lip | 128 × 128 |
  | Stairs | `stairs`: four stone steps' tops, the lowest at the bottom | 128 × 128 |
  | Drop | `void`: a dark, misty bottom | 128 × 128 |
  | Decorations | Trees (3), bushes (2), rocks (3), a stump, flowers, grass tufts, a fallen log, mushrooms, and `lantern` with its `light` (warm, radius 4, flicker) | Free, with `foot` and `blocks` |
  | Dungeon pieces | `chest-closed`, `chest-open`, `spring` (with a cool `light`), `waystone` (with a soft `light`), `stairs-down`, `stairs-up` | Free, with `foot` |
  | Fight set | `battle-ground`, `battle-back`, `battle-mid-1` … `battle-mid-3` | 1024 × 256; 2048 × 512; free with `foot` |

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

- The uma-art release lists `kit-forest/`, published, and its `atlas.json` passes uma-quest's `parseKitAtlas` (`kind: "biome"`, nothing missing).
- uma-quest's builder draws a room from it (uma-quest checks this when it pins the release).
- The owner approved its look.
- No Uma art is in uma-art.

## Deliver

A pull request in uma-platform, merged and published by you (`feat(art): …`). Log a P-decision there (fetch `main`
first). In uma-quest: delete this packet, add a Done row in [the handoff](../README.md) with the release, as a one-line
pull request you merge yourself.
