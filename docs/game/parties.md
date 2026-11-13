# Parties and the roster

> **Status: 2026-11-12, Q27 (D68).** The roster and the party menu as they run. The spec is
> [part 6](../design/spec/06-save-and-screens.md) (SP63, SP64, SP70) and [part 2](../design/spec/02-growth.md) (SP23);
> the campaign's CM1, CM3–CM5 and DN1. The code is [roster/roster.ts](../../packages/domain/src/roster/roster.ts),
> [roster/parties.ts](../../packages/domain/src/roster/parties.ts), the web's [roster/](../../apps/web/src/roster/) and
> [party/PartyMenu.tsx](../../apps/web/src/party/PartyMenu.tsx). Visual page: [previews/parties.html](previews/parties.html).

## The roster

A traveler is an outfit (CM1), and **she joins the roster as soon as her art is done** (DN1). The game reads who that is
at run time, never from git:

| Source | Who | Today |
|---|---|---|
| Batch 1 and wave 2 (the owner's board, ids in git) | The slice's five and Q46's second batch | 10 |
| The private key pack's index (`traveler-keys/index.json`) | Every outfit with an approved adult key set: only travelers get one | the same 10 |
| The save's travelers | Anyone the save already holds | — |

Field sprites alone don't count: townsfolk have them too. A traveler without field sprites (wave 2 today) walks as a
stand-in until her set is published (UA9); her fights use her adult keys.

**Her Way** (CM3) is the owner's board where the game has it (batch 1, wave 2), else Classes v3's **calling by running
style** (uma-rpg CV19, copied at c91d000): from her best running styles in master data,

| Best styles | Row | Way |
|---|---|---|
| Front among them | 1 | Warrior |
| Pace alone | 2 | Spellblade |
| Pace with Late or End | 3 | Mage |
| End among them (no Front, no Pace) | 4 | Summoner |
| Late alone | 5 | Healer |

**Her character** is master data's `characterId`, read at run time and never stored; until it loads, the one-character
rule waits. Names and busts come from master data too.

## The rules

Pure functions over the save (`roster/parties.ts`), each returning the new save or a refusal the menu shows in one line.

| Action | What it does | Refused when |
|---|---|---|
| **New party** | The lowest free id `p1`…`p20`, standing at this inn's town; one of each Way filled in the slice's order (Warrior, Healer, Mage, Summoner, Spellblade), each the first of that Way in no party that the party can take; the first filled leads | 20 parties stand; nobody is free |
| **Add** (or **Move**) | She joins the chosen party, last in its order; from another party she moves; joining makes her save entry (SP63) | The party is on a run; it has five; another outfit of her character is in it (CM4); her class heals and it already has a healer class (SP23); her own party is on a run; she's its last member |
| **×** (to the lodge) | She rests at the Hub's lodge (SP6); a leader hands the lead to the next in field order | Her party is on a run; she's its last member |
| **Lead** | She leads the field and the chapter | Her party is on a run |
| **Disband** | Its travelers go to the lodge with their growth; its chests, Springs and clears go with it; a dungeon it claimed keeps its claim and register under its id (DN4); the active party moves to the first left | It's on a run; it's the last party |
| **Play this party** | It becomes the active party and its screen opens: its town, or its run's dungeon (SP71) | — |

- **Healer classes** are the Paladin and the Cleric. A party with none shows **No healer class** in the menu (CM4): a warning, never a refusal.
- **Any inn changes any party not on a run** (CM5): only a run is fixed, since it's a party in a dungeon (SP36).
- **The lodge** lists every roster traveler in no party, with her level and class.
- Nothing here changes save v4's shape.

## The screen

The inn's **Parties** opens a full panel over the stage (the turned stage is too short for a sheet with three columns):

- **Left:** the parties, ★ on the active one, each with its size and where it stands; **+ New**.
- **Middle:** the chosen party's five (bust, name, level, class), **Lead** and **×** on each, empty places dashed, the
  warning, **Play this party** and **Disband**.
- **Right:** the roster in five Way tabs with counts, each traveler with her level, class and party (or Lodge) and
  **Add**, **Move** or **In**.
- **Done** returns to the inn. Who leads at the inn and the lodge show names.

A party under five still walks five on the field: the stage draws five walkers, the empty places as stand-ins, until
uma-stage takes a party size (a "Both apps" request). Fights take only the members.
