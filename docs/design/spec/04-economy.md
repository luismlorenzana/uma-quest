# The design spec, part 4: economy and crafting

> **Status: 2026-11-08, Q17, drafted (D26).** Gold, what it buys and what pays it, replacing D22's and D23's stand-ins;
> the consumables (DN14) and their strengths; weapon materials and their gates (DN20, DN21); the smith in place of a
> workbench; and jobs, which moved to uma-farm (D4). **Every price and payout here is a stand-in** until Q13's runs, but
> the shape is the design: gear takes about nine tenths of a party's gold at the expected pace. Calls SP46–SP56. Visual
> page: [previews/04-economy.html](previews/04-economy.html).

## The short answer

- **One purse** (the save's gold), filled by fights, bosses and chests, and spent on armor, weapon raises and field
  items. No selling, no other currency.
- **Fights pay by foe level** (8 + 2 × level a random fight); bosses pay more; chests and a party's first clear pay once.
- **Weapons are raised at the smith,** a grade at a time, for gold and one material of that grade and kind. Materials
  come only from dungeons: band *b*'s give grades 2*b* − 1 and 2*b*, so no level gate is needed (DN20).
- **Armor is one suit,** raised a grade at a time at any shop of that grade's band.
- **Field items stay the three** (tonic, party meal, revive), by percentages, at the slice's prices.
- **No workbench and no jobs here:** the smith is the only crafting, and travelers in no party rest at the Hub (D4).

<!-- figure: economy-flow -->

## 1. Gold coming in (SP46–SP48)

*g* is a random fight's gold at its foes' level *f*: **g = 8 + 2f** (10 at Lv 1, 28 at Lv 10, 108 at Lv 50).

| Source | Pays | How often |
|---|---|---|
| A random fight | *g* (a Sweep pays the same) | Every fight won |
| The mini-boss | 5*g* | Every run |
| The boss | 10*g* | Every run |
| A chest | 2.5*g*, with its find ([§3](#3-materials-and-the-smith-sp51sp53)) | Once a party (SP38) |
| A party's first clear | +10*g* at the boss, and its materials doubled | Once a party a dungeon |

Gold doesn't use the level gap: DN23 pays by foe level, and an out-levelled fight's gold is already small next to the
gear its party now needs.

| Id | Call |
|---|---|
| SP46 | **One purse:** the save's `gold`, shared by every party; no selling and no second currency. Losing a fight costs nothing (a wipe keeps what was earned, SP35) |
| SP47 | **Fight gold:** 8 + 2 × foe level a random fight; ×5 the mini-boss, ×10 the boss (stand-ins until Q13) |
| SP48 | **Once-only gold:** a chest's 2.5 fights' gold, once a party; a first clear's +10 fights' gold and double materials. They replace D22's "20–60 × the floor" chests |

## 2. Gold going out (SP49–SP50)

| What | Price | Where |
|---|---|---|
| Tonic | 30 | Any shop |
| Party meal | 80 | Any shop |
| Revive | 120 | Any shop |
| Armor, raised to grade *g* | 150 × *g* (G1 150 … G10 1,500) | A shop in band ⌈*g* ÷ 2⌉ or beyond; the Hub sells G1–G2 |
| A weapon raised to grade *g* | 100 × *g* and one material of grade *g* of its kind | The smith, at any shop |
| Resting at an inn | Free | Any inn |

| Id | Call |
|---|---|
| SP49 | **Gear prices grow with the grade** (150 × *g* armor, 100 × *g* plus a material a weapon raise), one grade at a time, so a band's gear costs about 90% of the gold its play pays (the table below). Stand-ins until Q13 |
| SP50 | **Field items keep D23's prices** (30, 80, 120): their worth is a share of HP, the same at every level, so their price stays flat; late in the climb they're cheap, and the gold goes into gear. The shop sells without limit, up to 99 of each in the bag (999 in the save) |

### 2.1 A band's budget, for one party at the expected pace

The expected pace is seven first runs a band (its five chapters' dungeons and two more for materials) at the band's
middle level, with about 150 gold of items a run. Gear is five Umas raising three weapons and one suit by the band's two
grades.

<!-- figure: band-budget -->

| Band | *g* at its middle | A first run pays | A replay pays | Seven first runs | Gear for five | Items | Left |
|---|---|---|---|---|---|---|---|
| 1 | 18 | 1,233 | 558 | 8,631 | 6,750 | 1,050 | 831 (gear and items 90%) |
| 2 | 38 | 2,603 | 1,178 | 18,221 | 15,750 | 1,050 | 1,421 (92%) |
| 3 | 58 | 3,973 | 1,798 | 27,811 | 24,750 | 1,050 | 2,011 (93%) |
| 4 | 78 | 5,343 | 2,418 | 37,401 | 33,750 | 1,050 | 2,601 (93%) |
| 5 | 98 | 6,713 | 3,038 | 46,991 | 42,750 | 1,050 | 3,191 (93%) |

A first run is 16 fights, the two bosses, eleven chests and the first-clear bonus: 68.5*g*. A replay is 31*g*.

## 3. Materials and the smith (SP51–SP53)

A **material** is one kind at one grade (`greatsword.3`), counted in the save; there is nothing else to store.

| Where | What drops |
|---|---|
| A dungeon's **mini-boss** | 3 of its kind at the band's lower grade (2*b* − 1); 6 on a first clear |
| A dungeon's **boss** (resident or chapter) | 3 of its kind at the band's higher grade (2*b*); 6 on a first clear |
| A **chest** | Half the chests also hold one material: a kind from the band's ten by the dungeon's seed, the lower grade on floors 1–3 and the higher on 4–5 |

<!-- figure: weapon-grades -->

**The smith** is a counter in every shop:
- **Raise:** a weapon kind one grade, from *g* − 1 to *g*, for 100 × *g* gold and one material of grade *g* of that kind.
- **Exchange:** three materials of one kind for one of another kind, the same grade, free. No party is ever stuck waiting
  on one dungeon.

A band's ten kinds come from its ten dungeons (part 1's SP8). Five chapter runs bring their own kinds from the bosses and
about 25 chest finds of the others; the exchange covers the rest, and the other dungeons are always open.

| Id | Call |
|---|---|
| SP51 | **Materials gate weapons, not levels** (settles DN20): grade *g* needs a material of grade *g*, which only band ⌈*g* ÷ 2⌉'s dungeons drop. Band *b*'s grades 2*b* − 1 and 2*b* match uma-rpg's level-worn grades (5*g* − 4), so a party on its band is on curve |
| SP52 | **Drops** (settles DN21): the mini-boss 3 of its kind at the lower grade, the boss 3 at the higher, doubled on a first clear; half the chests a random kind of the band. Ids are `<kind>.<grade>` |
| SP53 | **The smith is uma-quest's crafting:** raise a kind a grade for gold and its material; exchange three of one kind for one of another at the same grade. There is no workbench (D4) |

## 4. Field items (SP54)

DN14's three, the farm's surplus and the shop's stock. They're used from the Party sheet between fights, never in one,
and nothing is spent when an item would do nothing (as built, D23).

| Item | Strength | Price | From the farm (part 5) |
|---|---|---|---|
| **Tonic** | One standing Uma: +50% of her max HP | 30 | Up to 10 a day |
| **Party meal** | Everyone standing: +30% of max HP | 80 | Up to 5 a day |
| **Revive** | One fallen Uma: back up at 50% of her max HP | 120 | Up to 3 a day |

There is no MP item (DN14): MP comes back at Springs, inns, and from the copied engine's regeneration in fights.

| Id | Call |
|---|---|
| SP54 | **The field items are final** (settles DN14): tonic +50% one standing Uma, party meal +30% everyone standing, revive at 50%; by percentage, so they need no ranks by band; no MP item. D23's stand-ins become the design |

## 5. Jobs and the farm (SP55–SP56)

| Id | Call |
|---|---|
| SP55 | **No jobs in uma-quest** (D4 holds): travelers in no party rest at the Hub's lodge and earn nothing. uma-farm is the profession game, and its parcels are uma-quest's only link to it |
| SP56 | **Parcels supplement the shop,** never replace it: the accept list is [part 5](05-accept-list.md); uma-quest builds its receiver only when uma-farm builds the sender (parked, uma-farm D22) |

## 6. Numbers (from Q13)

| Number | Stand-in now | Q13 |
|---|---|---|
| Gold a random fight | 8 + 2 × level | Waiting: with fights a run, it sets every payout |
| Runs a band at the expected pace | 7 | Waiting: chapters' runs plus what a party plays besides |
| Items a run | about 150 gold | Waiting: what the play actually drinks |

## 7. The starting calls, settled

| Call | Now |
|---|---|
| NG7 | Revised by CM10 and D4: town → chapter → dungeon → the lead's boss; consumables stay; jobs went to uma-farm. Settled by SP53–SP55 |
| DN14 | Settled by SP54 |
| DN20 | Settled by SP51 |
| DN21 | Settled by SP52 and part 1's SP8 |
| DN23 | Settled by SP47–SP48 and [part 3](03-dungeons.md)'s SP40 |
| D22 (7), D23 (2) and (3) | The stand-in chests, the shop without limit and the stand-in items are replaced by SP48–SP50 and SP54 |
