# Q15 — Art (uma-art): the Warrior region's town kit

**uma-platform `packages/art` · ChatGPT · M · Needs: uma-quest's Q5 (the kit spec) ✓ · Unblocks: uma-quest's town with real
art (Q12); a code-drawn stand-in town kit works until then**

> **Ready (2026-11-08):** the kit spec is [kits.md](https://github.com/luismlorenzana/uma-quest/blob/main/docs/design/kits.md)
> ([page](https://github.com/luismlorenzana/uma-quest/blob/main/docs/design/previews/kits.html)). uma-quest's stand-in town
> kit (`apps/web/src/stage/world/standInKit.ts`) shows every frame's role and size, and its test town uses them.

## Why

The slice's chapter starts in the Warrior region's inner town, since its lead is the Warrior (SL4, CM23): an inn, a shop,
townsfolk on its streets (CM21, CM22). The world builder (Q5) assembles towns from a town kit's flat modules the same way
it builds dungeons from a biome kit, so the town's look is this kit. It's original art, so it's uma-art, drawn and
published by ChatGPT (the change protocol, SL6, NA3).

## Context (read first)

- **uma-quest's kit spec:** [kits.md](https://github.com/luismlorenzana/uma-quest/blob/main/docs/design/kits.md): the grid,
  what the camera sees (tops and south faces only), `atlas.json`, every role's size and tiling rule (§3), what a town kit
  must hold (§4), the style (§5), the town format (§7) and delivery (§8).
- uma-platform's [format.md](https://github.com/luismlorenzana/uma-platform/blob/main/docs/sprites/format.md) §10 (the
  sprites' style; the kit must match it).
- Your Q7 (the forest kit) and UA8 packets: the same family layout, masters, export and release.
- uma-quest's [first-slice.md](https://github.com/luismlorenzana/uma-quest/blob/main/docs/design/first-slice.md): Q15, SL4,
  SL6, SL7, R13.

## Decisions made

- **Requirements covered:** **R13** (a town built from its kit, with an inn, a shop and townsfolk walking), SL4, SL6, SL7.
- **A new uma-art family, `kit-town-warrior/`,** `kind: "town"`, to kits.md §2: one 2048 px page plus `atlas.json`, masters
  and a deterministic export script (uma-platform P97 amends P35 for kits; cite it).
- **The Warrior region's look** (uma-quest D15; Phase 4 may refine it): **a sturdy market town of stone and timber.**
  Stone bases and grey cobbles, half-timbered plaster upper storeys, red-brown tiled roofs, iron fittings, and banners and
  awnings in deep red and gold, under warm daylight. Lit from the top front-left like the sprites, clean antialiased edges,
  no glow, no painted cast shadows of props.
- **What to draw** (kits.md §3 and §4):

  | Group | Frames | Size (texels) |
  |---|---|---|
  | Streets | `floor-1` … `floor-4`: cobbles and flagstones with weights, all tiling together | 128 × 128 |
  | Town walls | `wall-1`, `wall-2`: a stone town wall, two levels; `wall-top`: its walkway top | 128 × 256; 128 × 128 |
  | Terraces | `riser-1`, `riser-2`: a stone retaining wall a level high, the top 16 texels a kerb | 128 × 128 |
  | Stairs | `stairs`: four stone steps' tops, the lowest at the bottom | 128 × 128 |
  | Buildings | `building-wall-1` … `-3` (a level of plain front: stone for a ground floor, timber and plaster above), `window-1`, `window-2` (the upper level of a storey), `door` (the ground storey's door column), `roof-1`, `roof-2` (tiles, top edge toward the ridge) | 128 × 128; door 128 × 256 |
  | Signs | `sign-inn` (a hanging board with a tankard or a bed), `sign-shop` (a board with a pouch or scales); a short word allowed | Free, with `foot` |
  | Props | `well`, `stall-1`, `stall-2` (market stalls with red-and-gold awnings), `fence`, `barrel`, `crate`, `bench`, `flower-box`, `noticeboard`, `banner` (red and gold), a street `tree-1`, and `lantern` with its warm, flickering `light` | Free, with `foot` and `blocks` |

- **Review sheets** (tiles and props only, so they can go in git): the kit on dark and light, a sample building assembled
  from modules (one and two storeys, its door and sign), and one with the stand-in sprite for scale. Sheets with real Uma
  art stay local.
- **Release:** a uma-art minor (the next free one), published by you. uma-quest's Q12 pins it.
- **The owner approves the look** when you ask, with the review sheets.

## Do

1. Draw and export the frames to kits.md's sizes and rules. Write `atlas.json`; add the family to uma-art's README.
2. Make the review sheets.
3. Release uma-art. Tell uma-quest's handoff the version (a one-line pull request there, or say so in your reply).

## Done when

- The uma-art release lists `kit-town-warrior/`, published, and its `atlas.json` passes uma-quest's `parseKitAtlas`
  (`kind: "town"`, nothing missing).
- uma-quest's builder draws the town from it (checked when Q12 pins it).
- The owner approved its look. No Uma art is in uma-art.

## Deliver

A pull request in uma-platform, merged and published by you (`feat(art): …`); a P-decision there (fetch `main` first). In
uma-quest: delete this packet and add a Done row in [the handoff](../README.md) with the release, as a one-line pull
request you merge yourself.
