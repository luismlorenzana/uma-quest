# The economy

> **Status: 2026-11-12, Q26 (D66).** What a run pays, as running: gold by the foes' level, weapon materials from bosses and
> chests, a party's first clear, claims and registers, and Sweeps. The spec is [part 4](../design/spec/04-economy.md)
> (SP46–SP48, SP52) and [part 3](../design/spec/03-dungeons.md) (SP35, SP39–SP41); the code is
> [economy/pay.ts](../../packages/domain/src/economy/pay.ts) and [slice/sweep.ts](../../packages/domain/src/slice/sweep.ts).
> What's spent (the smith, armor, items) arrives with Q29. Visual page: [previews/economy.html](previews/economy.html).

## Gold coming in

*g* = 8 + 2 × the foes' level: 10 at Lv 1, 18 at Lv 5, 28 at Lv 10. One purse, the save's `gold`.

| Source | Pays | When |
|---|---|---|
| A random fight won (or swept) | *g* | Every fight won |
| The mini-boss | 5*g* | Every run |
| The boss | 10*g* | Every run |
| A chest | 2.5*g* at its floor's foe level, rounded | Once a party |
| A party's first clear | +10*g* at the boss's level | Once a party a dungeon |

Paid the moment a fight ends or a chest opens; **a wipe keeps it** (SP35). Fled and lost fights pay nothing; there's no
level gap on gold. **The band-1 check:** SP49's first run (16 random fights, the mini-boss, the boss, eleven chests, the first
clear) at Lv 5 comes to 68.5*g*, part 4's figure, and a test holds it there.

## Materials

| Source | Drops |
|---|---|
| The mini-boss | 3 of its dungeon's weapon kind at the band's lower grade (2*b* − 1: band 1's grade 1) |
| The boss | 3 at the band's higher grade (2*b*: band 1's grade 2) |
| **Before the party's first clear** | Both doubled: 6 each |
| Half the chests | One of a kind from the band's ten (by the seed), grade 2*b* − 1 on floors 1–3, 2*b* on floors 4–5 |

Ids are `<kind>.<grade>` (`greatsword.2`, `tome-fire.1`), counts capped at 999. A dungeon's kind is its region's (SP8):
the forest's greatsword, the thicket's axe, the meadow's katana and so on. Shown on the Victory, in the toast and in the
cleared dialog; the smith (Q29) spends them.

## Clears, claims and registers

Beating a dungeon's boss, on any run:
- adds it to the party's `cleared` (the first time pays the bonus once);
- **claims it** for the party if nobody has (`claimedBy`): its pennant flies on the map and the Hub's register board names
  the party;
- puts every member of the run's party on its `register` and the dungeon on each one's `path`, once each, standing or
  down.

## Sweeps

In a dungeon the party has cleared, a random fight whose foes stand at least five levels under the party's average level
**sweeps**: it plays headless on Auto from the same seed and input the fight screen would use, and its win pays exactly as
the screen's would (HP and MP carried, EXP, JP, gold), with one line: **Swept: 3 foes · +18 EXP · +24 gold** (EXP the
party's average gain). A sweep it wouldn't win opens the fight at its start instead. Mini-bosses and bosses never sweep.
**Sweeps** is a setting in the pause menu, on by default, kept on the phone.
