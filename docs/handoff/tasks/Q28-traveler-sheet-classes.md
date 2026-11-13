# Q28 — The traveler sheet and classes

**uma-quest · Claude · M · Phase 5, B3 · Needs: Q19 (growth's rules) ✓, Q21 (the kit's sheets) ✓, Q27 (the roster, her
Way) · Unblocks: Q36's play (growth spent), Phase 6's branches**

## Why

Every win pays JP into each traveler's pool (Q20), but nothing spends it: she fights at Class Rank 10 in her first class
forever, with the skills the build picks for her. The spec's traveler sheet (SP72) is where growth is spent: Class Rank,
a new class of her Way, her equipped skills, her gear at a glance; class changes wait for an inn (SP23).

## Context (read first)

- The spec: [part 2](../../design/spec/02-growth.md) (SP20–SP25, the ladder table), [part 6](../../design/spec/06-save-and-screens.md)
  (SP72, the screens table).
- The code: `packages/domain/src/growth/jp.ts` (`raiseRank`, `rankCost`), `growth/ways.ts` (`wayClasses`, `openClass`,
  `depthsOpen`), `growth/build.ts` (`travelerAlly`, `travelerBuild`), `rpg/rules.ts` (`rpgHeldSkills`, `rpgActiveSlots`,
  `rpgAutoLoadout`), `growth/earn.ts` (the win's gains), and the dungeon's Party sheet and level-up toast.

## Decisions made

- **Requirements covered:** SP20 (spent anywhere outside a fight), SP21–SP24 as far as Phase 5 goes, SP72; SP25 leaves
  the branches to Phase 6.
- **The rules, pure, in the domain** (`growth/sheet.ts`), each returning the new save or why not:
  - **Raise a rank:** one Class Rank in a class she holds, 120 + 16 × rank JP, to 50.
  - **Open a class:** another of her Way's classes at Rank 10 for 3,600 JP.
  - **Equip skills:** for one class she holds, up to her slots (3, then +1 at Lv 10, 20, 30, 40) of the skills her rank
    opens in that class's three weapons, each once. **An empty list is Auto** (the build's pick, as now); a set list is
    exactly her loadout, so a new slot stays free until she fills it.
  - **Change class (at an inn):** to a class she holds; refused while her party is on a run, or when it would give her
    party a second healer class (SP23).
- **The build reads them:** her current class's rank and equipped skills go to the fight (skills she no longer holds are
  dropped, never an error).
- **Branches stay Phase 6's** (SP25): ranks climb to 50, depths open at 20, 30 and 40, and the sheet says the branch
  comes later.
- **The sheet** opens from a member anywhere: the party menu, the inn's **Classes**, the lodge, the dungeon's Party
  sheet. One full panel with five tabs:
  - **Status:** level, EXP to the next, JP, her six numbers in her current build;
  - **Classes:** her Way's classes, each held one's rank and its next rank's cost, **Raise** and **Open**, and **Fight as
    this** only at an inn;
  - **Skills:** her class's skills by weapon and depth, the equipped ones marked, tap to equip or drop, **Auto**;
  - **Gear:** the ten kinds' grades (her class's three first) and her armor;
  - **Path:** her cleared dungeons in order and her chapters done.
- **The level-up toast** names her (master data at run time) and her new level, and says when a skill slot opens.
- **No save change:** v4's `classes`, `jp` and `equipped` hold all of it.

## Do

1. Domain: the sheet's rules and the build's equipped loadout; tests (rank costs to 50, open at 3,600, Way-only, slots by
   level, Auto, a dropped skill, class change refusals, the build reading her rank and loadout).
2. Web: the traveler panel and its five tabs, opened from every place above; the toast.
3. Preview: raise a rank, open a class, equip skills and see them in a fight's skill list, change class at an inn and
   be refused a second healer; reload keeps it.
4. Docs: [docs/game/growth.md](../../game/growth.md) (or a new page if none), a traveler-sheet page in
   `docs/game/previews/`, the README index, the Done row, D69.

## Checks

- `pnpm lint`, `pnpm test`, `pnpm build` and the privacy check pass; main JS stays under its budget.
- The balance bar still holds (an untouched traveler fights exactly as before).
