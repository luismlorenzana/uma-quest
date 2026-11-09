# Q25 — Band 1's bestiary

**uma-quest · Claude · M · Phase 5, B2 · Needs: Q24 (band 1's ten dungeons) · Unblocks: Q26 (pay by foe), Q35 (the chapter
bosses' bodies), Q34's pin (the art drops in by body id)**

> **Waits for its rewrite (2026-11-09, D33).** The foes become NIKKE and Azur Lane characters in three tiers, so this
> packet's monster bestiary is replaced: the slots, roster picks and a key-pose player instead. See
> [the enemy art review](../../design/enemy-art-review.md).

## Why

Every band-1 dungeon fights the forest's beetle, wolf and sprout until this packet. Band 1 needs its five biomes'
families (three regulars and a mini-boss each) and its ten resident bosses on six large bodies (SP10, SP43), each foe
with its weaknesses dealt so neighbouring dungeons differ. This packet writes the bestiary as data in the domain, deals
weaknesses by uma-rpg's weaknesses v2 rule, fields each dungeon's own foes, and draws them as code stand-ins tinted by
their colour variants until ChatGPT's Q34 delivers the art.

## Context (read first)

- The spec's [part 3](../../design/spec/03-dungeons.md) §5 (SP43, SP44: the bestiary's format, colour variants) and
  [part 1](../../design/spec/01-campaign.md) §4.4 (SP10: the residents and their bodies); their pages.
- The game as built: [fights.md](../../game/fights.md) (the foe builder, the forest's bestiary, stand-in bodies),
  Q16's foe contract ([Q16](Q16-slice-foes.md): cells, foot, facing, actions and events by rank).
- The code: `packages/domain/src/slice/foes.ts` (`FOREST_BODIES`, `forestFoes`, `forestFight`, `foeReach`),
  `rpg/campaign/enemies.ts` (`rpgFoe`, `RpgFoeRole`, shields), `apps/web/src/fight/foeSets.ts` (`standInFoe`),
  `dungeon/DungeonScreen.tsx` (the visible foes' bodies).
- uma-rpg's weaknesses v2: `packages/domain/src/rpg/campaign/weaknesses.ts` and its tests at **35b4477** (Q8's copy commit;
  its D235, WK1–WK4, WK8). Not yet copied.

## Decisions made

- **Requirements covered:** SP10, SP43, SP44 for band 1.
- **The copy:** uma-rpg's `rpg/campaign/weaknesses.ts` (`rpgStageWeaknesses`, `rpgWeakCounts`) and its tests, copied at
  35b4477 under the same path, as Q8's rule says (N6); uma-quest owns it from the copy on. [fights.md](../../game/fights.md)'s
  copy section lists it.
- **The bestiary** (`bestiary/` in the domain, on the fight subpath), original working names:

  | Biome | Guard | Skirmisher | Caster | Mini-boss (captain) |
  |---|---|---|---|---|
  | forest (the slice's, Q16) | horned beetle | mossy wolf | mushroom sprout | bark boar |
  | meadow | horned ram | field hare | dandelion wisp | hedge bull |
  | ruins | stone sentry | ruin rat | lantern ghost | gargoyle |
  | marsh | bog turtle | marsh lizard | will-o'-wisp | reed crocodile |
  | coast | barnacle turtle | sand gull | drift jelly | tide seal |

  | Dungeon | Resident (SP10) | Large body | Variant | Element |
  |---|---|---|---|---|
  | `warrior-1a` | The forest guardian | treant (the slice's, Q16) | base | dark |
  | `warrior-1b` | The thicket boar | great boar | base | fire |
  | `spellblade-1a` · `-1b` | The meadow stag · the storm stag | horned stag | base · storm | light · lightning |
  | `mage-1a` · `-1b` | The cinder golem · the rime golem | stone golem | cinder · rime | fire · ice |
  | `summoner-1a` · `-1b` | The bog toad · the gloom toad | giant toad | base · gloom | ice · dark |
  | `healer-1a` · `-1b` | The shell crab · the pearl crab | giant crab | base · pearl | lightning · light |

  A zone's two dungeons share their biome's family, the harder one on its own colour variant (SP44): the thicket's family
  on `thicket`, the storm fields' on `storm`, the cold cloister's on `rime`, the gloom fen's on `gloom`, the pearl
  strand's on `pearl`. **Body ids and variants are [Q34](Q34-band-1-bestiary-art.md)'s table** (`meadow-ram` …
  `coast-seal`, `great-boar` … `giant-crab`); the forest's five and the treant are Q16's.
- **A foe's data (SP43):** its id and working name, its body (the uma-art foe family id it's drawn with, `foe-<body>`),
  its colour variant (a palette row), its rank and role, its element, its moves (the foe builder's, by role), and a
  boss's escorts (the mini-boss one of its biome's regulars, a resident two). In git: the names are original.
- **Weaknesses dealt per dungeon** (SP43): each dungeon is one weaknesses v2 stage keyed by its id and seed, dealt once in
  a fixed order (its three regulars, its mini-boss, its resident), so a dungeon's wolf is always weak to the same kinds
  (learnable) and the two dungeons of a zone, and any two neighbours, differ. Regulars four kinds (two Arms, two elements),
  the mini-boss and the resident three; shields as the builder gives them (2–3, 6, 8). **The forest's hand-set weaknesses
  from Q9 give way to the dealt ones** too, so every dungeon follows one rule.
- **Each dungeon's fights:** `dungeonFoes(dungeon, kind, level, seed)` replaces `forestFoes`: a random fight two or three
  of its biome's regulars from the fight's seed (DN7), the mini-boss with one escort, the resident with two, at SP32's
  levels, bosses' reach as Q19's. `forestFight` becomes `dungeonFight`; the test room keeps the forest.
- **The chapter's boss (SP13):** a lead with her chapter open in the dungeon meets her chapter's boss instead of the
  resident; the stand-in chapter's boss stays the forest guardian.
- **Stand-in art until Q34:** code-drawn bodies by rank and role (as Q9's), tinted by the variant's palette, with each
  body's silhouette told apart by a simple shape mark; the forest's five take Q16's art when it lands; the visible
  mini-boss and boss cards on the field use the same bodies. `foeSets.ts` picks a body's uma-art atlas when the pinned
  release has it, else the stand-in, so Q34 drops in by pinning.
- **The balance bar** (Q19's), on each biome's own family at each dungeon's level: random fights won at least 80% of 200,
  the mini-boss and the resident on three seeds, by a party on curve. A body whose numbers miss gets its role changed,
  not the builder.

## Do

1. Domain: copy `weaknesses.ts` with its tests; the bestiary data; the dealer per dungeon; `dungeonFoes`, `dungeonFight`;
   tests (every dungeon's family complete, each foe's weaknesses dealt and stable, neighbours differ, ranks' counts and
   shields, escorts, the balance bar at Lv 1–10).
2. Web: the fight and the field's visible foes by body and variant; the stand-in bodies and their tints.
3. Check in the preview: one random fight and the resident in each biome, the weak hits and shields shown; no console
   errors.
4. The manual: [fights.md](../../game/fights.md) (the bestiary, weaknesses v2, the copy) and its page with band 1's
   bestiary as a table of stand-in cards; [dungeons.md](../../game/dungeons.md)'s fights row.

## Done when

- `pnpm lint`, `pnpm test` and `pnpm build` pass; main JS under 180 KB.
- In the preview every band-1 dungeon fights its own foes.

## Deliver

Commit to `main` (`feat(fight): …`), watch the deploy, then delete this packet, add a Done row in
[the handoff](../README.md), and log the packet's D-decision (fetch `main` first).
