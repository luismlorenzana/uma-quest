# Q27 — The party menu

**uma-quest · Claude · M · Phase 5, B3 · Needs: Q20 (save v4's parties) ✓, Q21 (the kit's sheets) ✓, Q23 (the inns, the
lodge) ✓ · Unblocks: Q28's class change at the inn, Q31's quest log, Q36's play with more than one party**

## Why

Save v4 holds up to 20 parties, but the game still plays the one party the v3 migration made. The spec's party menu
(SP70) lets the player make, change and play parties at any inn: one of each Way by default, never two outfits of one
character, one healer class a party. It's the screen every later band builds on.

## Context (read first)

- The spec: [part 6](../../design/spec/06-save-and-screens.md) (SP63, SP64, SP70, SP71), [part 2](../../design/spec/02-growth.md)
  (SP22, SP23), [part 1](../../design/spec/01-campaign.md) (SP6, the lodge); the campaign's CM1, CM3–CM5 and DN1.
- The code: `packages/domain/src/save/save.ts` (`Party`, `PARTIES_MAX`, `PARTY_SIZE`, `newTraveler`, `travelerOf`),
  `save/party.ts` (`withLeader`, `withPartyAt`, `fieldOrderOf`), `roster/batch1.ts`, `apps/web/src/fight/waves.ts`
  (wave 2), `apps/web/src/town/TownScreen.tsx` (the inn and the lodge), `apps/web/src/map/where.ts` (`routeOf`).
- uma-rpg's `packages/domain/src/roster/template.ts` at **c91d000**: `umaCallingRowV3` (Classes v3's calling by running
  style, CV19).

## Decisions made

- **Requirements covered:** SP70 whole, SP23's one-healer rule in the menu, SP6's lodge, CM4, CM5, DN1.
- **The roster (DN1: she joins as soon as her art is done):** every traveler whose art is approved and published, read
  at run time: an outfit with a field sprite set in master data's art index (`sprites`) or an adult key set in the
  private key pack (`traveler-keys/index.json`), plus any traveler the save already holds. Today that's batch 1 (both)
  and wave 2 (keys): **ten, two a Way.** A traveler without field sprites walks as a stand-in until her set lands (UA9).
- **Her Way:** the owner's board where this game already has it (batch 1 and wave 2, both in git as ids), else uma-rpg's
  Classes v3 calling rule on master data's running-style aptitudes (copied at c91d000 with its tests). **Her character**
  is master data's `characterId`, read at run time, never stored.
- **The rules, pure, in the domain** (`roster/parties.ts`), each returning the new save or why not:
  - **New party** at this town: the lowest free id `p1`…`p20`; one of each Way filled by default (the slice's order:
    Warrior, Healer, Mage, Summoner, Spellblade), each the first traveler of that Way in no party whose character isn't
    already in it; the Warrior (or the first filled) leads. Refused when 20 parties stand or nobody is free.
  - **Add** a traveler to a party: refused when the party has a run (it's in a dungeon, CM5), it has five, another
    outfit of her character is in it, or her class is a healer class (Paladin, Cleric) and it already has one. A traveler
    in another party moves, unless that party is on a run or she's its last member. Joining makes her save entry (SP63).
  - **Remove** to the lodge: refused for a party's last member or a party on a run; a leader removed hands the lead to
    the next member.
  - **Disband** a party not on a run, not the only one: its travelers go to the lodge, its chests, Springs and clears
    with it; a dungeon it claimed keeps its claim and register under its id (DN4); the active party moves to another.
  - **No healer warns** (CM4), never refuses.
- **Which parties change:** any party not on a run, from any inn (a party standing in another town changes too; only
  runs are fixed, SP36). **Play this party** makes it active and opens where it stands, as the map's picker does.
- **The screen:** the inn's **Parties** opens a full panel over the stage (the turned stage is too short for a sheet with
  three columns): the parties on the left, the chosen party's five in the middle (lead, remove, open her sheet once Q28
  lands), the roster on the right in five Way tabs, each traveler with her name, level, class and party (or Lodge). A
  refusal is one line; the warning stays while it holds. Names come from master data at run time.
- **Who leads** at the inn and the lodge show names instead of Ways once the roster has more than one of a Way.
- **No save change:** v4 holds all of it.

## Do

1. Domain: the roster's Way and character rules, the calling rule copied with its tests, the party rules; tests (the
   default fill, both refusals, moving between parties, the last member, disbanding with claims, 20 parties, the lodge).
2. Web: the roster loader (art index, key index, outfits), the party panel at every inn, names in Who leads and the
   lodge.
3. Preview: make a second party, refuse a second healer and a second outfit (in tests if the roster has none), move a
   traveler, play the new party, disband it; reload keeps it.
4. Docs: [docs/game/town.md](../../game/town.md)'s inn, a party-menu page in `docs/game/previews/`, the README index,
   the Done row, D68.

## Checks

- `pnpm lint`, `pnpm test`, `pnpm build` and the privacy check pass; main JS stays under its budget.
- The save parses after every action (each party one to five, each traveler in one party, the active one exists).
