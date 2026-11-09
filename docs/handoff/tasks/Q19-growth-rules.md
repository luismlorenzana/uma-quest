# Q19 — Growth's rules

**uma-quest · Claude · L · Phase 5, B1 · Needs: Q17 (the spec, drafted) · Unblocks: Q20 (save v4), Q24, Q28**

## Why

The slice fights on a table frozen from uma-rpg's balance member (D20): five classes, Lv 1–10, the same stats for any
outfit. Band 1 needs the real thing: every traveler growing from Lv 1 to 50 on her own outfit's stats, earning EXP and
Job Points, raising Class Rank and opening her Way's other classes. This packet builds those rules in the domain, tests
the balance bar on them, and retires the frozen table. Earning goes live with save v4 (Q20), which has somewhere to keep
it.

## Context (read first)

- The spec's [part 2, growth](../../design/spec/02-growth.md) (SP17–SP30), with [its page](../../design/spec/previews/02-growth.html);
  [part 3](../../design/spec/03-dungeons.md)'s SP32 (foe levels by floor).
- The game as built: [fights.md](../../game/fights.md), [dungeons.md](../../game/dungeons.md); D13 (the copied engine),
  D20 (the frozen table), D22 (the balance tests on it).
- The code: `packages/domain/src/slice/party.ts` and `party-table.ts` (the frozen table, `sliceParty`, `actFor`,
  `skillChoices`); `slice/run.ts` (`floorLevel`, `fullParty`, `runStatus`); the copied `rpg/rules.ts`
  (`projectRpgStats`, `rpgDefaultWeapons`, `rpgPresetWeapons`), `rpg/class-tree.ts` (`RPG_CLASS_CHILDREN`),
  `rpg/catalog.ts`, `rpg/campaign/enemies.ts` (the foe builder).
- uma-rpg at **78235c6** (read only, frozen), the code that made the frozen table: `packages/domain/src/world/balance-party.ts`
  (`balanceMember`, `balanceClassRank`, `onCurveGrade`), `save/presets.ts` (`classPresetV3`, `weaponPreset`),
  `economy/grades.ts` (`gradeMight`, `gradePoints`, armor), `economy/planet.ts` (`PLANET_T1`, `MOON_T1`,
  `PROWESS_SPLIT`, `prowessSplit`), `economy/bonus.ts` (`applyPoints`), `economy/accessories.ts` (`signatureBonus`).
- Master data's `outfits` set: `rarity`, `stats.star<rarity>` (her base at her starting stars) and `growthRatePercents`.

## Decisions made

- **Requirements covered:** SP17–SP30.
- **Where:** a new `packages/domain/src/growth/`:
  - `exp.ts` (main entry): `expToNext(level)` = 120 + 16 × level; `fightExp({ foeLevel, kind, level, partyAverage })`
    with SP18's base (÷ `EXP_DIVISOR` = 10, the stand-in), gap (0.2–1.5) and catch-up (×2 below the party's average,
    rounded down), × 1.5 for a mini-boss and × 2.5 for a boss; `gainExp(traveler, exp)` returning the new level, EXP
    left and levels gained, stopping at 50.
  - `jp.ts` (main): `fightJp(exp)` = round(1.5 × exp); `rankCost(rank)` = 120 + 16 × rank (Ranks 10–49 → 50);
    `OPEN_CLASS_JP` = 3,600; `raiseRank(...)` and `openClass(...)` returning the new state or why not (`jp`, `max`,
    `not-her-way`, `held`).
  - `ways.ts` (main): the five Ways, each one's starting class (Brawler, Arms Spellblade, Sorcerer, Tome Summoner,
    Cleric) and her openable classes from the copied `RPG_CLASS_CHILDREN` of its Tier 0 (`recruit`, `duelist`,
    `apprentice`, `caller`, `acolyte`); `wayOf(calling)`; `depthsOpen(rank)` (1–2 at 10, 3 at 20, 4 at 30, 5 at 40);
    `skillSlots(level)` (3, then 4–7 at Lv 10, 20, 30, 40).
  - `stats.ts` and `ally.ts` (**the fight subpath**, since they read the engine): `travelerStats(outfit, level, classId,
    build)` = `projectRpgStats` at tier 1 on her base and growth, her class's leans, plus the build; `travelerAlly(...)`
    a `BattleAlly` with her weapons' might, her loadout and carried HP and MP (DN12).
- **The build** (SP26–SP29):
  - **Folded Extra Stats** (SP27): the Tier 1 totals at Lv 50, reached evenly (× (level − 1) ÷ 49, rounded half up):
    the Planet's 21 points to all six core stats, Prowess's 30 split by `PROWESS_SPLIT`, Vigor's 30 to HP and MP, Guard's
    30 to DEF and M.DEF, applied through a copy of `applyPoints` (HP 5 a point). No templates, no moon.
  - **The signature accessory, folded:** +0.2 ATK and M.ATK a level (uma-rpg's `signatureBonus` at tier 1).
  - **Weapons:** might by grade, uma-rpg's Tier 1 row (G1 1, G2 4, G3 8, G4 12, G5 19, G6 26, G7 35, G8 45, G9 57, G10 68).
  - **Armor:** one suit, a grade adding 15 HP, 4 DEF, 4 M.DEF, 3 MP and 1.2% evasion.
- **On curve** (SP30), for tests and for the slice's fights until save v4: the balance member's outfit (base 110 each,
  growth +10% on Speed, Stamina and Power); Class Rank from all JP into her first class
  (`onCurveRank(level)`: 10 at Lv 1, 20 at Lv 12, 30 at Lv 21, 40 at Lv 30, 50 at Lv 39); weapons and armor at grade
  2*b* − 1 in the first half of band *b* and 2*b* in the second; her loadout from the presets, as `balanceMember` builds it.
  Copy what's needed from uma-rpg at 78235c6 with its tests, paths under `packages/domain/src/`, marking every edit
  `uma-quest:` (D13's rule).
- **The ladder's depths** come from the copied Tier 1 trees (depths 1–5 exist); branches, branch skills, capstones and
  masteries are Phase 6 (SP25), so a class past Rank 20 has deeper trees but no branch yet.
- **The frozen table retires:** `sliceParty(level, carry)` keeps its signature for the slice and builds each of batch 1's
  five on curve at that level from **her own outfit's** base and growth, passed in by the web (the web already reads the
  `outfits` set for names). `SLICE_PARTY_TABLE` and `party-table.ts` are deleted.
- **Foe levels by floor** (SP32): `floorLevel` becomes the dungeon's level *L* (the forest is Lv 1) minus 1 on floors
  1–2, *L* on 3–4, *L* + 1 on floor 5 (at least 1); the mini-boss *L*, the boss *L* + 1. The party in the slice's fights
  stands at the same level as the floor until Q20 gives travelers their own.
- **If the balance bar fails,** the build's constants move, never the foe builder (SP30). The first lever: fold uma-rpg's
  on-curve accessories' offense into level growth too, since uma-quest has no accessories.
- **Test fixtures use invented outfits only** (never master data in git): ids like 990001 with made-up stats.

## Do

1. Copy the pieces from uma-rpg at 78235c6 with their tests, then write `growth/` as above, each with its tests.
2. Balance tests (the bar, SP30): an on-curve party of the five starting classes against the forest's bestiary (Q9's
   beetle, wolf, sprout, boar and guardian, the only foes yet, standing in for every biome) at dungeon levels 5, 25 and
   45, foes at SP32's levels: on Auto, ≥ 80% of 200 seeded random fights won on each band, and the mini-boss and boss
   beaten. Write the measured win rates and rounds a fight into the test's comment and the manual.
3. EXP tests: the table in part 2 (136 at Lv 1, 25,480 to Lv 50); a run at the dungeon's level (16 random fights, the
   mini-boss and boss) gives 1.8–2.2 levels from that level; the gap's ends; catch-up; the downed earn nothing.
4. JP tests: `onCurveRank` gives Rank 20, 30, 40 and 50 at Lv 12, 21, 30 and 39; opening a class costs 3,600 and opens at
   Rank 10; a class outside her Way is refused.
5. Swap the slice's fights to the new `sliceParty` (the dungeon, the test room's **Fight**), the web passing each
   outfit's base and growth from the `outfits` set. Check in the preview: a forest run's fights and the boss on Auto.
6. Update the manual: [fights.md](../../game/fights.md) (the party's stats), [dungeons.md](../../game/dungeons.md) (foe
   levels by floor), and their pages.

## Done when

- `pnpm lint`, `pnpm test` and `pnpm build` pass; main JS stays under 180 KB (the growth tables in the main entry are
  small; stats and allies ride the fight chunk).
- The balance tests pass at bands 1, 3 and 5, with their numbers written down.
- The slice plays as before in the preview, each Uma on her own outfit's stats; the frozen table is gone.

## Deliver

Commit to `main` (`feat(growth): …`), watch the deploy, then delete this packet, add a Done row in
[the handoff](../README.md), and log the packet's D-decision (fetch `main` first).
