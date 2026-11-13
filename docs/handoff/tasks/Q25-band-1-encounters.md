# Q25 — Band 1's encounters

**uma-quest · Claude · M · Phase 5, B2 · Needs: Q24 (band 1's ten dungeons), Q16 part C (the key-pose player, slots and
`encounters.ts`) · Unblocks: Q26 (pay by slot), Q35 (the chapter bosses), Q36's play**

> **Rewritten 2026-11-09 (D34)** from a monster bestiary to the owner's three tiers: the characters come from master
> data (Q16, Q34); this packet gives every band-1 dungeon its fights.

## Why

Q16 makes the forest fight its baseline cast: a Boss with two Keys, Key-led groups and Regulars, each slot setting its
rank. Band 1's other nine dungeons still fight the forest's way with stand-ins. This packet gives all ten their
encounters: their slots, their weaknesses dealt by uma-rpg's weaknesses v2 rule so neighbouring dungeons differ, their
balance at each level, and their pools in `encounters.ts`, which Q34's batches fill as they publish.

## Context (read first)

- [Q16](Q16-baseline-enemies.md) part C (the slots and ranks, `encounters.ts`, the key-pose player, the fallback to
  stand-ins) and [the enemy art review](../../design/enemy-art-review.md) (EN9: tier isn't rank).
- [Q34](Q34-band-1-enemies.md) (the batches that fill the pools) and Q24 ([dungeons.md](../../game/dungeons.md)) (the dungeons).
- The spec's [part 3](../../design/spec/03-dungeons.md) (SP31, SP32, SP43 as D34 revised them) and
  [part 1](../../design/spec/01-campaign.md) (SP10, SP13, SP14 as revised).
- The code: `packages/domain/src/slice/foes.ts` (`forestFoes`, `forestFight`, `foeReach`), `rpg/campaign/enemies.ts`
  (`rpgFoe`, roles, shields); uma-rpg's `packages/domain/src/rpg/campaign/weaknesses.ts` and its tests at **35b4477**
  (weaknesses v2, its D235), not yet copied.

## Decisions made

- **Requirements covered:** SP31, SP32, SP43 and SP10 for band 1, as D34 revised them; EN9.
- **The copy:** uma-rpg's `rpg/campaign/weaknesses.ts` (`rpgStageWeaknesses`, `rpgWeakCounts`) and its tests at 35b4477,
  under the same path (Q8's rule, N6).
- **Every dungeon's encounters** (`dungeonFoes(dungeon, kind, level, seed)` replaces `forestFoes`; `dungeonFight`
  replaces `forestFight`), the slots of Q16:

  | Fight | Foes | Engine |
  |---|---|---|
  | Random, floors 1–2 | 2–3 from the Regular pool, by the fight's seed (DN7) | regular |
  | Random, floors 3–5 | The same; one fight in three led by a Key from the Key pool | the Key a captain-role regular |
  | Floor 3's visible foe | A Key leading two Regulars | the Key sub-boss |
  | Floor 5's boss | The dungeon's Boss with two Keys (the chapter's boss when a lead's chapter is open there, SP13) | boss; the Keys guard-role regulars |

  At SP32's levels (*L* − 1, *L*, *L* + 1 by floor), bosses' reach as Q19's. A Regular's role (guard, skirmisher,
  caster) is her place in the pool, so three roles mix in every fight.
- **Weaknesses dealt per dungeon** (SP43): each dungeon is one weaknesses v2 stage keyed by its id and seed, dealt once
  in a fixed order of slots (the three regular roles, the Key as captain, the Key as escort, the Boss). So a dungeon's
  slot is always weak to the same kinds (learnable), and neighbouring dungeons differ. Regulars four kinds (two Arms, two
  elements), Keys and Bosses three; shields as the builder gives them. **The forest's hand-set weaknesses give way to the
  dealt ones.** A weakness belongs to the slot, so a face drawn later never changes a fight.
- **Elements by slot** from the dungeon's kind and biome (each a fixed table in the domain), so foes match their place
  whoever's face they wear.
- **Pools:** `encounters.ts` keeps every dungeon's Boss, Keys and Regulars by numeric id, filled by Q34's batches; an
  empty or unpublished slot draws Q9's stand-in, so every dungeon plays from this packet on.
- **The balance bar** (Q19's), at each dungeon's level on its own slots: a party on curve wins random fights at least
  80% of 200, and the floor-3 fight and the boss on three seeds; new travelers at Lv 1 still clear the forest (Q20's
  check).

## Do

1. Domain: copy `weaknesses.ts` with its tests; `dungeonFoes`, `dungeonFight`, the per-dungeon dealer, the element
   tables; tests (every dungeon's slots, Key-led fights one in three from floor 3, weaknesses dealt and stable per slot,
   neighbours differ, ranks' counts and shields, the balance bar at Lv 1–10).
2. Web: every dungeon's fights through `dungeonFight`; the visible foes from its pools; stand-ins where a pool is empty.
3. Check in the preview: a random fight, the floor-3 fight and the boss in three dungeons (one with real art, two on
   stand-ins); no console errors.
4. The manual: [fights.md](../../game/fights.md) (encounters, weaknesses v2, the copy) and its page;
   [dungeons.md](../../game/dungeons.md)'s fights row.

## Done when

- `pnpm lint`, `pnpm test` and `pnpm build` pass; main JS under 180 KB.
- In the preview every band-1 dungeon fights its own slots, with real faces where Q34 has published them.

## Deliver

Commit to `main` (`feat(fight): …`), watch the deploy, then delete this packet, add a Done row in
[the handoff](../README.md), and log the packet's D-decision (fetch `main` first).
