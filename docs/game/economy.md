# The economy

> **Status: 2026-11-12, Q26 (D66) and Q29 (D70).** What a run pays and what the shop and the smith take, as running: gold
> by the foes' level, weapon materials from bosses and chests, a party's first clear, claims and registers, Sweeps; armor
> by grade, weapon raises, the exchange. The spec is [part 4](../design/spec/04-economy.md)
> (SP46–SP48, SP52) and [part 3](../design/spec/03-dungeons.md) (SP35, SP39–SP41); the code is
> [economy/pay.ts](../../packages/domain/src/economy/pay.ts) and [slice/sweep.ts](../../packages/domain/src/slice/sweep.ts).
> The spending is [economy/smith.ts](../../packages/domain/src/economy/smith.ts) and the town's
> [ShopPanel.tsx](../../apps/web/src/town/ShopPanel.tsx) (SP49–SP53). Visual page: [previews/economy.html](previews/economy.html).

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

## Gold going out (Q29)

| What | Price | Where |
|---|---|---|
| Tonic, Party meal, Revive | 30, 80, 120 | Any shop, up to 99 each in the bag |
| **Armor**, one grade up to *g* | 150 × *g* (G1 150 … G10 1,500) | A shop in band ⌈*g* ÷ 2⌉ or beyond: a band-*b* town sells to G2*b*, **the Hub G1–G2** |
| **A weapon kind**, one grade up to *g* | 100 × *g* and **one material of that kind at grade *g*** | The smith, at any shop |
| **The exchange** | Free: 3 of one kind for 1 of another kind at the same grade | The smith, at any shop |
| Resting at an inn | Free | Any inn |

- **One grade at a time,** one tap a grade, so the purse always shows what's left; refused past G10, past what this shop
  sells, short of gold or of the material.
- **Any of the ten kinds** can be raised for any traveler: her grades are hers by kind and serve every class (SP23); the
  Smith tab puts her class's three first.
- **Who shops:** the active party's members, picked by name at the counter.
- **SP49's budget holds:** gear for five (three weapons and a suit raised by the band's two grades) is 6,750 in band 1 and
  42,750 in band 5, about 90% of a band's seven first runs, held by a test. The prices are stand-ins until Q13's numbers,
  all in one table.

## The shop's tabs

| Tab | Holds |
|---|---|
| **Buy** | The three field items; each member's armor and its next grade's price (or "further out", or Top) |
| **Smith** | A member picked by name; the ten kinds' grades, each raise's price and the material it needs (and how many you hold); the materials held |
| **Exchange** | The materials held as chips: pick one you hold three of, then the kind you want |

**Materials shown in the menu:** the town's pause menu has **Bag** (the items and every material, by grade), and the
dungeon's Party sheet lists the materials under the items.

