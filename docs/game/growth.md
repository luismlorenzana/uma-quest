# Growth and the traveler sheet

> **Status: 2026-11-12, Q28 (D69).** How a traveler's growth is spent, as it runs. Growth's earning (EXP and JP after
> every win, Q19, Q20) is in [fights.md](fights.md) and [dungeons.md](dungeons.md); this page is the spending. The spec
> is [part 2](../design/spec/02-growth.md) (SP20–SP25) and [part 6](../design/spec/06-save-and-screens.md) (SP72). The
> code is [growth/sheet.ts](../../packages/domain/src/growth/sheet.ts), [growth/build.ts](../../packages/domain/src/growth/build.ts)
> and [party/TravelerSheet.tsx](../../apps/web/src/party/TravelerSheet.tsx). Visual page: [previews/growth.html](previews/growth.html).

## What JP buys

Each win pays an Uma 1.5× her EXP as JP, into her own pool (SP20). She spends it **anywhere outside a fight**:

| Buy | Cost | Rule |
|---|---|---|
| **One Class Rank** in a class she holds | 120 + 16 × rank (Rank 10 → 11 is 280; 49 → 50 is 904) | Ranks 10–50; 23,680 JP from 10 to 50 |
| **Another class of her Way**, at Rank 10 | 3,600 | Only her Way's classes (SP22) |

| Way | Starts as | Can open |
|---|---|---|
| Warrior | Brawler | Arms Spellblade, Arms Summoner |
| Spellblade | Arms Spellblade | Tome Spellblade, Arms Summoner, Paladin |
| Mage | Sorcerer | Tome Spellblade, Tome Summoner |
| Summoner | Tome Summoner | Arms Summoner, Tome Spellblade, Cleric |
| Healer | Cleric | Paladin, Arms Spellblade, Tome Summoner |

**A class's ladder** opens its trees' depths: 1 and 2 at Rank 10, 3 at 20, 4 at 30, 5 at 40. The branch at Rank 20, its
skills and the capstone and mastery at 50 are Phase 6's (SP25), so the sheet says "branch in Phase 6" from Rank 20.

## Skills

A class's skills are one node a weapon at each open depth, on its three preset weapons: **six at Rank 10**, nine at 20,
fifteen at 40. **Slots** are 3 at Lv 1 and one more at Lv 10, 20, 30 and 40 (seven at most).

- **Auto** (her equipped list empty, every traveler's start): the build picks each weapon's deepest skill in turn, as
  before Q28.
- **Her pick:** once you equip one, her loadout is exactly the list, up to her slots, each skill once; a new slot stays free
  until you fill it. **Auto** on the sheet goes back.
- Each class keeps its own list; a skill she no longer holds is dropped at the fight, never an error.

## Changing class

Only **at an inn** (SP23): the inn's **Classes** and the party menu open her sheet with **Fight as this** on each class she
holds. Refused while her party is on a run, and when it would give her party **a second healer class** (the Paladin or
the Cleric). Each class keeps its own rank and equipped skills; **weapon grades are hers by kind** and serve every class.

## In the fight

Her build (`travelerBuild`) reads her current class, that class's rank and her equipped skills, her weapons' grades and
her armor; an untouched traveler fights exactly as before.

## The sheet

Opened from a member anywhere: the party menu, the inn's **Classes**, the lodge, and the dungeon's Party sheet
(**Sheet**). A full panel with her bust, Way, level, class and JP, and five tabs:

| Tab | Holds |
|---|---|
| **Status** | Level, EXP to the next, JP, her class and rank, HP, MP, ATK, M.ATK, DEF, M.DEF, Speed, skill slots |
| **Classes** | Her Way's classes: each held one's rank and next rank's cost (**Raise**), the others' 3,600 (**Open**), **Fight as this** at an inn |
| **Skills** | Her held classes to pick from, the slots used, **Auto**; each weapon's skills by depth with MP, tap to equip or drop |
| **Gear** | Her armor's grade and the ten kinds' grades and might, her class's three highlighted |
| **Path** | Her chapters done and the dungeons she has cleared, in order |

**The level-up toast** names her and her new level, and adds "a new skill slot" at Lv 10, 20, 30 and 40.
