# Q32 — Art (uma-art): four town kits

**uma-platform `scripts/pixel-art` and `packages/art` · a uma-platform Claude session (code-drawn pixel art, D56) · L · Phase 5, art beside B2 · Needs: Q15 ✓ (the Warrior town kit, approved; its
frame list is the contract) · Unblocks: uma-quest's four region towns on real art (Q23 builds them on stand-ins until
then)**


> **Revised by D56 (2026-11-12): Claude draws these kits in code, in a uma-platform session.** The owner: ChatGPT does
> no art work any more beyond characters. uma-platform's P126 kept the kits with ChatGPT as painted, image-generated art;
> the remaining path is uma-platform's code-drawn pixel art (`scripts/pixel-art`), which Claude already draws and
> publishes as uma-art minors. So:
> - **The contract doesn't change:** every frame name, size and rule below, `parseKitAtlas` passing with nothing missing,
>   the review sheets, the owner's look approval.
> - **The look:** full colour in the travelers' light (kits.md §5), matched as closely as code allows to Q15's approved
>   painted kit beside it (its palette, light direction, outline weight and scale), read off Q15's exported frames.
> - **One kit first:** draw the Spellblade kit alone, ask the owner to approve its look, then the other three. If code-drawn
>   kits can't sit beside Q15's painted one, say so at that review with a side-by-side sheet, and the owner decides
>   (redraw Q15's in code too, or keep them apart).
> - **The session amends P126 (4)** in uma-platform's decisions and handoff (the kits move from ChatGPT to Claude).

## Why

Band 1 is played across the Hub and the five inner towns. Every town is built by uma-quest's builder from its region's
town kit (CM21, SP5): the Warrior region's is your Q15 (uma-art 2.24.0), and the Hub uses it too. The other four regions
need theirs. uma-quest's Q23 writes the four towns as designs that name only the frames the Warrior kit has, so a kit
drawn to the same names drops in with no design changes.

## Context (read first)

- uma-quest's kit spec: [kits.md](https://github.com/luismlorenzana/uma-quest/blob/main/docs/design/kits.md) §2–§5, §7 and
  §8 (the atlas, roles and sizes, what a town kit must hold, the style, the town format, delivery).
- Your Q15 delivery: `packages/art/kit-town-warrior/` (32 frames, masters, export, review sheets) and uma-platform P111.
  **It is the template:** the same frames, sizes, roles and anchors, in each region's look.
- uma-quest's spec, [part 1](https://github.com/luismlorenzana/uma-quest/blob/main/docs/design/spec/01-campaign.md) §2
  (each region's biomes and path) and SP5.
- uma-platform's [format.md](https://github.com/luismlorenzana/uma-platform/blob/main/docs/sprites/format.md) §10 (the
  sprites' style; the kits match it).

## Decisions made

- **Requirements covered:** SP5 (five town kits, one a region's style), CM21.
- **Four new uma-art families**, `kind: "town"`, each one 2048 px page plus `atlas.json`, masters and a deterministic
  export (P97): `kit-town-spellblade/`, `kit-town-mage/`, `kit-town-summoner/`, `kit-town-healer/`.
- **The same 32 frames as `kit-town-warrior`, by name:** `floor-1` … `floor-4`, `wall-1`, `wall-2`, `wall-top`,
  `riser-1`, `riser-2`, `stairs`, `building-wall-1` … `-3`, `window-1`, `window-2`, `door`, `roof-1`, `roof-2`,
  `sign-inn`, `sign-shop`, and the props `tree-1`, `well`, `stall-1`, `stall-2`, `fence`, `barrel`, `crate`, `bench`,
  `flower-box`, `noticeboard`, `banner`, `lantern` (with its `light`). Sizes, `foot`, `blocks` and roles as Q15's. A prop
  keeps its name and its role in the town even where its look is the region's (a coast `tree-1` is a palm; a marsh
  `well` a rain barrel on a post).
- **Each region's look** (uma-quest's spec, the region's path; refine freely, keep it readable on a phone):
  - **Spellblade** (the knight's road, a meadow town): pale limestone and white plaster, slate-blue roofs, blue and
    silver pennants and awnings, trimmed hedges as fences, iron lanterns; bright open daylight.
  - **Mage** (the scholar's road, ruins): warm sandstone with worn carving, teal and violet glazed roof tiles, arched
    windows, scroll banners, lanterns with a cool blue-white light; an old academy's courtyard.
  - **Summoner** (the wilds, a marsh town): dark timber on stilts, reed-thatched roofs, moss green and amber cloth, rope
    and carved wood, boardwalk planks as streets, lanterns of amber glass; misty light.
  - **Healer** (the pilgrim's road, a coast town): whitewashed walls, terracotta and sea-blue roofs, shell and wave
    motifs, pale gold cloth, sandy flagstones, lanterns like small shrine lamps; sea light.
- **Each page under 3 MB** (a quantized PNG is fine): uma-quest keeps pages under 3 MB in the install and caches larger
  ones on first use (its D30), so a smaller page loads with the app.
- **Review sheets** (tiles and props only, so they can go in git), for each kit: the kit on dark and light, a sample
  building of one and two storeys with its door and sign, and the stand-in sprite for scale. Sheets with Uma art stay
  local.
- **Release:** one uma-art minor per kit as each is approved, or one for all four, versioned and published by the
  uma-platform session (P126 (2)). The uma-quest packet
  that first draws them pins it (Q23, or a pin packet after it).
- **The owner approves each look** when you ask, with its review sheets.

## Do

1. Draw and export each kit's 32 frames to Q15's sizes and rules; write its `atlas.json`; add the family to uma-art's
   README.
2. Make each kit's review sheets.
3. Release uma-art; tell uma-quest's handoff the version.

## Done when

- The uma-art release lists the four `kit-town-*` families, published, each passing uma-quest's `parseKitAtlas`
  (`kind: "town"`, nothing missing) with every prop name the Warrior kit has.
- The owner approved each look. No Uma art is in uma-art.

## Deliver

Commits to uma-platform's `main` by its Claude session (`feat(art): …`), each kit's uma-art minor published there, with
a P-decision (fetch `main` first) that also amends P126 (4). In uma-quest (that session, or the next uma-quest session):
delete this packet, add a Done row in [the handoff](../README.md) with the release, and log the D-decision.
