# Q33 — Art (uma-art): four biome kits

**uma-platform `scripts/pixel-art` and `packages/art` · a uma-platform Claude session (code-drawn pixel art, D56) · L · Phase 5, art beside B2 · Needs: Q7 ✓ (the forest kit, approved; its roles are
the contract) · Unblocks: uma-quest's band-1 dungeons on real art (Q24 builds them on stand-ins until then)**


> **Revised by D56 (2026-11-12): Claude draws these kits in code, in a uma-platform session.** The owner: ChatGPT does
> no art work any more beyond characters. uma-platform's P126 kept the kits with ChatGPT as painted, image-generated art;
> the remaining path is uma-platform's code-drawn pixel art (`scripts/pixel-art`), which Claude already draws and
> publishes as uma-art minors. So:
> - **The contract doesn't change:** every frame name, size and rule below, `parseKitAtlas` passing with nothing missing,
>   the review sheets, the owner's look approval.
> - **The look:** full colour in the travelers' light (kits.md §5), matched as closely as code allows to Q7's approved
>   painted kit beside it (its palette, light direction, outline weight and scale), read off Q7's exported frames.
> - **One kit first:** draw the meadow kit alone, ask the owner to approve its look, then the other three. If code-drawn
>   kits can't sit beside Q7's painted one, say so at that review with a side-by-side sheet, and the owner decides
>   (redraw Q7's in code too, or keep them apart).
> - **The session amends P126 (4)** in uma-platform's decisions and handoff (the kits move from ChatGPT to Claude).

## Why

Band 1's ten dungeons stand on five biomes: the forest (your Q7, uma-art 2.23.0), meadow, ruins, marsh and coast (SP4).
uma-quest's generator builds every floor from a biome's room designs and its kit, and its fights draw the kit's battle
set behind the foes. Q24 writes the four new biomes' designs and draws them on code stand-ins; this packet draws their
kits.

## Context (read first)

- uma-quest's kit spec: [kits.md](https://github.com/luismlorenzana/uma-quest/blob/main/docs/design/kits.md) §2–§6 and
  §8 (the atlas, roles and sizes, what a biome kit must hold, the style, the room format, delivery).
- Your Q7 delivery: `packages/art/kit-forest/` (37 frames, masters, export, review sheets) and uma-platform P110. **It is
  the template** for roles, sizes and anchors.
- uma-quest's spec: [part 3](https://github.com/luismlorenzana/uma-quest/blob/main/docs/design/spec/03-dungeons.md) §4
  (SP42: each biome's rooms and what its `void` reads as) and [part 1](https://github.com/luismlorenzana/uma-quest/blob/main/docs/design/spec/01-campaign.md)
  §2 (SP4).

## Decisions made

- **Requirements covered:** SP4 and SP42 for band 1's four new biomes.
- **Four new uma-art families**, `kind: "biome"`, each one page plus `atlas.json`, masters and a deterministic export
  (P97): `kit-meadow/`, `kit-ruins/`, `kit-marsh/`, `kit-coast/`.
- **Every role a biome kit must hold** (kits.md §4), as Q7's: `floor-1` … `floor-4`, `wall-1` … `wall-3`, `wall-top`,
  `riser-1`, `riser-2`, `stairs`, `void`; the dungeon's pieces `chest-closed`, `chest-open`, `spring`, `waystone`,
  `stairs-down`, `stairs-up`, `lantern` (with its `light`); the fight set `battle-ground`, `battle-back`, `battle-mid-1` …
  `-3`.
- **Each biome's decorations**, by these names (the ones Q24's stand-ins scatter, so yours drop in):

  | Biome | Walls read as | `void` reads as | Decorations |
  |---|---|---|---|
  | **meadow** | hedge rows, low drystone walls | a stream (water, a reed edge) | `flowers`, `grass`, `bush-1`, `rock-1`, `fence` |
  | **ruins** | broken masonry, fallen columns | collapsed floor (a dark drop with broken edges) | `pillar-broken`, `rubble`, `urn`, `bookcase`, `grass` |
  | **marsh** | reed beds, twisted roots | open water (murky green) | `reeds`, `stump`, `lily`, `log`, `mushrooms` |
  | **coast** | rock shelves, a wreck's timbers | tide pools (clear blue over sand) | `rock-1`, `rock-2`, `shell`, `driftwood`, `seaweed` |

  Floors: meadow grass and a worn path; ruins flagstones with cracks and moss; marsh boardwalk planks and mud; coast
  sand and wet rock.
- **The look:** each a gentle inner-band place in sunlit daytime, like the forest (SP4: inner bands are gentle country),
  told apart at a glance by its palette: meadow fresh greens and wildflower colours; ruins warm sandstone and moss;
  marsh deep greens, browns and still water; coast pale sand, white rock and sea blue. Lit from the top front-left, clean
  antialiased edges, no glow, no painted cast shadows (kits.md §5).
- **Each page under 3 MB** (a quantized PNG is fine), so it ships in uma-quest's install (its D30). If convenient, re-export
  `kit-forest` the same way (5.4 MB today); nothing waits on it.
- **Review sheets** for each: the kit on dark and light, a sample room built from it (uma-quest's builder renders one when
  it pins the release), its battle set with the stand-in sprite for scale.
- **Release:** a uma-art minor per kit as each is approved, or one for all four, versioned and published by the
  uma-platform session (P126 (2)). The uma-quest packet
  that first draws them pins it.
- **The owner approves each look** when you ask.

## Do

1. Draw and export each kit's frames; write its `atlas.json`; add the family to uma-art's README.
2. Make each kit's review sheets.
3. Release uma-art; tell uma-quest's handoff the version.

## Done when

- The uma-art release lists the four kits, published, each passing uma-quest's `parseKitAtlas` (`kind: "biome"`,
  nothing missing) with its decorations named as above.
- The owner approved each look. No Uma art is in uma-art.

## Deliver

Commits to uma-platform's `main` by its Claude session (`feat(art): …`), each kit's uma-art minor published there, with
a P-decision (fetch `main` first) that also amends P126 (4). In uma-quest (that session, or the next uma-quest session):
delete this packet, add a Done row in [the handoff](../README.md) with the release, and log the D-decision.
