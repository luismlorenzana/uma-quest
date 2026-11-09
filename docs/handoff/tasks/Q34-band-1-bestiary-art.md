# Q34 — Art (uma-art): band 1's bestiary

**uma-platform `packages/art` · ChatGPT · L · Phase 5, art beside B2 · Needs: Q16 (the forest's foes and their contract,
approved: the style and the contract this follows) · Unblocks: uma-quest's band-1 fights on real foes (Q25 fields them on
code stand-ins until then)**

> **On hold (2026-11-09, D33): don't start this packet.** The owner's enemies are NIKKE and Azur Lane characters in three
> tiers (Boss, Key, Regular), not original monsters, so this packet will be rewritten as a private-pipeline packet. See
> [the enemy art review](https://github.com/luismlorenzana/uma-quest/blob/main/docs/design/enemy-art-review.md).

## Why

Band 1's ten dungeons fight five biomes' families and ten resident bosses (uma-quest's SP10, SP43). Your Q16 draws the
forest's five. This packet draws the other four families (sixteen bodies) and the five large bodies the residents stand
on, and exports each body's colour variants, so one body serves two dungeons without new art (SP44). uma-quest's Q25
writes the bestiary as data by these body ids; the art drops in when uma-quest pins the release.

## Context (read first)

- Q16's packet in uma-quest ([Q16-slice-foes.md](Q16-slice-foes.md)): **the contract** (cells, foot and facing by rank,
  per-frame fields, events, actions by rank, the `foes/` family's `atlas.json`). Everything here follows it.
- uma-quest's [Q25 packet](Q25-band-1-bestiary.md): the bestiary's names, roles, ranks and variants.
- uma-quest's spec, [part 3](https://github.com/luismlorenzana/uma-quest/blob/main/docs/design/spec/03-dungeons.md) §5
  (SP43, SP44) and [part 1](https://github.com/luismlorenzana/uma-quest/blob/main/docs/design/spec/01-campaign.md) §4.4
  (SP10).
- Your Q16 and Q33 deliveries: the forest's foes (the style), the four biome kits (each family lives in its biome's
  battle set).

## Decisions made

- **Requirements covered:** SP10, SP43, SP44 for band 1.
- **Into `foes/`, by Q16's contract**, one `atlas.json` a body, `id` `foe-<body>`:

  | Biome | Regulars (256 × 256): guard · skirmisher · caster | Mini-boss (384 × 384) |
  |---|---|---|
  | meadow | `meadow-ram` (a horned ram) · `meadow-hare` (a field hare) · `meadow-wisp` (a dandelion wisp) | `meadow-bull` (a hedge bull) |
  | ruins | `ruins-sentry` (a small stone sentry) · `ruins-rat` (a ruin rat) · `ruins-ghost` (a lantern ghost) | `ruins-gargoyle` (a gargoyle) |
  | marsh | `marsh-turtle` (a bog turtle) · `marsh-lizard` (a marsh lizard) · `marsh-wisp` (a will-o'-wisp) | `marsh-crocodile` (a reed crocodile) |
  | coast | `coast-turtle` (a barnacle turtle) · `coast-gull` (a sand gull) · `coast-jelly` (a drift jelly) | `coast-seal` (a tide seal) |

  | Large body (boss, 512 × 512) | Residents on it (uma-quest's names) |
  |---|---|
  | `great-boar` | The thicket boar |
  | `horned-stag` | The meadow stag, the storm stag |
  | `stone-golem` | The cinder golem, the rime golem |
  | `giant-toad` | The bog toad, the gloom toad |
  | `giant-crab` | The shell crab, the pearl crab |

  The forest's five and its treant guardian are Q16's. Original designs, each with a clear silhouette apart from the
  others of its biome; a regular about a traveler's size, a boss about twice (Q16's density).
- **Every action of its rank** with its events, as Q16's table: `idle`, `attack`, `cast`, `guard`, `hurt`, `break`,
  `down`, and `phase` for the large bodies.
- **Colour variants, exported, not drawn** (SP44): the export script renders each variant from the same masters through a
  palette map (each key colour to its variant colour) and writes it as its own page and `atlas.json` entry, `variant`
  named. uma-quest loads the variant's page, so no runtime recolouring is needed. The variants:

  | Body or family | Variants |
  |---|---|
  | the forest family (Q16's five bodies) | `base` (Q16's), `thicket` (darker, autumn bark and moss) |
  | the meadow family | `base`, `storm` (slate and electric yellow) |
  | the ruins family | `base`, `rime` (frosted, pale blue) |
  | the marsh family | `base`, `gloom` (dusk violet) |
  | the coast family | `base`, `pearl` (nacre and pale gold) |
  | `great-boar` | `base` |
  | `horned-stag` | `base` (the meadow stag), `storm` |
  | `stone-golem` | `cinder` (ember-cracked), `rime` (ice-crusted) |
  | `giant-toad` | `base` (the bog toad), `gloom` |
  | `giant-crab` | `base` (the shell crab), `pearl` |

- **Pages under 3 MB each** (quantized PNG is fine), several bodies a page as the export packs them (uma-quest's D30).
- **Review sheets** (foes only, so they can go in git): each family on dark, light and its biome's battle backdrop (Q33's,
  or the stand-in until it lands), every variant beside its base, and a large body beside a regular and the stand-in
  traveler for scale.
- **Release:** a uma-art minor (or one a biome as each is approved), published by you. The uma-quest packet that first
  fields them pins it (Q25, or a pin packet after it).
- **The owner approves the looks** when you ask.

## Do

1. Draw the 21 bodies to the contract, every action and event; the palette maps; export every body and variant with the
   script.
2. Review sheets; add the bodies to uma-art's README.
3. Release uma-art; tell uma-quest's handoff the version.

## Done when

- The uma-art release lists the 21 bodies and every variant above in `foes/`, published, each holding every action of its
  rank with its events.
- The owner approved their looks. No Uma art is in uma-art.

## Deliver

A pull request in uma-platform, merged and published by you (`feat(art): …`); a P-decision there (fetch `main` first). In
uma-quest: delete this packet and add a Done row in [the handoff](../README.md) with the release, as a one-line pull
request you merge yourself.
