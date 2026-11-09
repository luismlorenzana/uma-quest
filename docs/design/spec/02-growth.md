# The design spec, part 2: growth

> **Status: 2026-11-08, Q17, drafted (D26).** How a traveler grows from Lv 1 to 50 in one climb (NG4): EXP, Job Points
> (DN11), her classes and their ladder (Classes v3 and uma-rpg's Tier 2 and 3 work, folded into one climb), her stats
> replacing the slice's frozen table (D20), and what a run levels. The EXP per fight's divisor is a **stand-in** until
> Q13. Calls SP17–SP30. Visual page: [previews/02-growth.html](previews/02-growth.html).

## The short answer

- **One climb, Lv 1 to 50, on uma-rpg's curve:** Lv *L* → *L* + 1 takes 120 + 16*L* EXP, 25,480 in all. No tiers, no
  Ascend.
- **A random fight pays about a tenth of a level** at its foes' level, so a run of a dungeon at your level is about two
  levels, and a band's five chapters are its ten levels (CM30).
- **Job Points are 1.5× her EXP,** into her own pool. They buy Class Rank in any class she holds, and open the other
  classes of her Way.
- **She starts as her Way's Tier 1 class at Class Rank 10,** as the slice does: Brawler, Arms Spellblade, Sorcerer, Tome
  Summoner or Cleric. All-in, that class reaches Rank 20 at Lv 12, 30 at Lv 21, 40 at Lv 30 and 50 at Lv 39; by Lv 50 she
  has a second class at about Rank 30.
- **A class's ladder:** its trees deepen every ten ranks; at Rank 20 she picks its branch, with a skill at 20, 30 and 40;
  at Rank 50 its capstone and mastery.
- **Stats come from her own outfit:** uma-rpg's formula on her base stats and growth rates from master data, her class's
  leans, her weapons and her armor. uma-rpg's Extra Stats fold into level growth and its accessories into the armor suit,
  so there's nothing extra to manage.

<!-- figure: exp-curve -->

## 1. Levels and EXP (SP17–SP19)

| Lv | EXP to the next | EXP from Lv 1 | A random fight at this level pays |
|---|---|---|---|
| 1 | 136 | 0 | 14 |
| 5 | 200 | 640 | 20 |
| 10 | 280 | 1,800 | 28 |
| 15 | 360 | 3,360 | 36 |
| 20 | 440 | 5,320 | 44 |
| 25 | 520 | 7,680 | 52 |
| 30 | 600 | 10,440 | 60 |
| 35 | 680 | 13,600 | 68 |
| 40 | 760 | 17,160 | 76 |
| 45 | 840 | 21,120 | 84 |
| 49 | 904 | 24,576 | 90 |
| 50 | — | 25,480 | 92 |

**A fight's EXP,** for each Uma standing at its end: E = round(base × gap × catch-up), where
- **base** is (120 + 16*f*) ÷ **10** for a random fight at foe level *f* (the divisor 10 is the stand-in; Q13's fights a
  run sets it so a run at the dungeon's level is two levels), × 1.5 for a mini-boss and × 2.5 for a boss;
- **gap** is 1 + 0.1 × (*f* − her level), between 0.2 and 1.5: foes above her pay more, foes far below her almost
  nothing, so a party out-levels a band and moves on (CM30);
- **catch-up** is 2 while she is below her party's average level (rounded down), else 1 (CM6).

A downed Uma earns nothing from that fight; a lost fight pays nothing.

**One run at the dungeon's level** (stand-in, 16 random fights): 16 tenths from the fights, plus 0.15 and 0.25 from the
mini-boss and boss, about **2 levels**. Five chapter runs and a few extra dungeons take a party through its band.

| Id | Call |
|---|---|
| SP17 | **One climb** (settles NG4): Lv 1–50, 120 + 16*L* EXP to the next level (uma-rpg's curve, 25,480 in all), no tiers or Ascend. Past Lv 50 EXP stops |
| SP18 | **A fight's EXP** is the rule above: a tenth of the foes' level's step for a random fight (×1.5 a mini-boss, ×2.5 a boss), the level gap between 0.2 and 1.5, ×2 below the party's average (CM6). Each standing Uma earns her own; the downed earn nothing. The divisor 10 is a stand-in for Q13 |
| SP19 | **Levels arrive mid-run:** EXP and JP are kept the moment a fight ends, a wipe keeps them, and a level gained raises her current HP and MP by the gain in their maximums (no free heal, no loss) |

## 2. Job Points (SP20)

DN11's pool, sized to uma-rpg's Class EXP so its class ladder keeps its pace:

- **Earning:** each win pays every Uma who earns EXP **1.5 × her EXP** as JP (catch-up included), into her own pool, with
  no cap.
- **Spending,** anywhere outside a fight:
  - **Class Rank** in a class she holds: Rank *r* → *r* + 1 costs 120 + 16*r* JP, Ranks 10–50, 23,680 in all;
  - **opening** another class of her Way: 3,600 JP (uma-rpg's Tier 0 ladder to Rank 10), and it opens at Rank 10.
- **Over the climb** she earns 38,220 JP: one class to Rank 50 and a second opened and raised to about Rank 30, or three
  classes nearer Rank 30 each. It's her choice; no class is ever closed again.

<!-- figure: class-ladder -->

| All JP into her first class | Class Rank 20 | 30 | 40 | 50 |
|---|---|---|---|---|
| JP from Rank 10 | 3,520 | 8,640 | 15,360 | 23,680 |
| **uma-quest:** reached at | **Lv 12** | **Lv 21** | **Lv 30** | **Lv 39** |
| uma-rpg's Classes v3, on curve | Lv 16 | Lv 22 | Lv 29 | Lv 36 |

The copied foe builder was balanced on uma-rpg's on-curve party, so keeping the depths within about three levels of its
curve keeps the foes right without retuning them.

| Id | Call |
|---|---|
| SP20 | **Job Points** (settles DN11): 1.5× her EXP a win, her own pool; Class Rank at 120 + 16*r* JP a rank (Ranks 10–50), another class of her Way opened at Rank 10 for 3,600 JP; spent anywhere outside a fight |

## 3. Classes (SP21–SP25)

### 3.1 The Ways and their classes

Classes v3's Tier 0 classes are the five callings, the Ways themselves (CM3). uma-quest keeps the Ways as who she is and
skips Tier 0 as a class: she starts in her Way's Tier 1 class.

| Way | Starts as | Can open (reclass's map, D290 and D291) |
|---|---|---|
| Warrior | **Brawler** (3 Arms: greatsword, axe, lance) | Arms Spellblade, Arms Summoner |
| Spellblade | **Arms Spellblade** (katana, lance + lightning tome) | Tome Spellblade, Arms Summoner, Paladin |
| Mage | **Sorcerer** (fire, ice, lightning tomes) | Tome Spellblade, Tome Summoner |
| Summoner | **Tome Summoner** (dark, ice tomes + axe) | Arms Summoner, Tome Spellblade, Cleric |
| Healer | **Cleric** (light, ice tomes + bow) | Paladin, Arms Spellblade, Tome Summoner |

The eight classes are uma-rpg's Tier 1 as built (engine v21, copied by Q8): the Brawler and the Sorcerer one full act a
turn; the two Spellblades multi-hit pairs; the two Summoners area pairs whose summon lingers; the Paladin and the Cleric
healers at half hand, one a party.

### 3.2 A class's ladder

<!-- figure: rank-ladder -->

| Class Rank | What opens | From |
|---|---|---|
| 10 | The class, its trees' depths 1 and 2 | Classes v3 (a Tier 1 class opens at Rank 10) |
| 20 | Depth 3; **the branch**: one of the class's two, its focus (+15% on its weapon group's kinds), its weapon set, and its first class skill | uma-rpg's Tier 2 class branches |
| 30 | Depth 4; the branch's second class skill | Tier 2 |
| 40 | Depth 5; the branch's third class skill | Tier 2 |
| 50 | The branch's **capstone** and the class's **mastery** | Tier 3 |

Skill Ranks rise by themselves every two Class Ranks (×0.95 → ×1.05), as in uma-rpg. Equipped skill slots go from 3 to
7 at Lv 10, 20, 30 and 40 (uma-rpg's Tier 1). The trees are Tier 1's, eight nodes a weapon tree, from the copied catalog.

| Id | Call |
|---|---|
| SP21 | **No Tier 0:** a traveler starts at Lv 1 as her Way's Tier 1 class at Class Rank 10 (the table above), as the slice does. Tier 0's Healer can't heal, so a band-1 party would have no healer and no field heals (DN13); the slice was proved on these five; and one climb wants one ladder |
| SP22 | **Her Way's classes only:** she can open the classes reclass's map gives her Way (the table above), each for 3,600 JP. The Way stays her identity and her party-menu tab (CM3) |
| SP23 | **Classes change at an inn,** with the party (CM5); each keeps its own rank, branch and equipped skills; weapon grades are hers by kind and serve every class. **One healer class a party:** the engine refuses a second Paladin or Cleric (v15), so the party menu refuses it at once; a party with none gets CM4's warning |
| SP24 | **The ladder** is the table above: the Tier 2 work's branches at Class Rank 20 (swapped free at an inn) with skills at 20, 30 and 40, and Tier 3's capstone and mastery at 50, all inside the one climb |
| SP25 | **What's still to write:** the branches, skills, capstones and masteries are uma-rpg's drafts for the old six classes; the Tome Spellblade and the Arms Summoner have none yet, and the draft branch named Sorcerer clashes with the class. Phase 6 writes them (a class reaches Rank 20 at about Lv 12, after band 1), so Phase 5 needs only depths 1 and 2 |

## 4. Stats (SP26–SP29)

**Her six numbers** come from uma-rpg's formulas (copied with the engine, `projectRpgStats`), at tier 1:

- racing stats = round(base ÷ 5 + Lv × 1.5 × (1 + growth)), her **base** stats at her outfit's starting stars and her
  **growth** rates, both from master data's `outfits` set by her outfit id;
- HP = (100 + 5 Stamina + 2 Power + Guts) × lean; MP = (20 + 1.5 Wit) × lean; ATK and M.ATK from Speed, DEF from Power,
  M.DEF from Power and Wit, each × her class's lean.

**Then her build adds:**

| Source | What it adds | uma-rpg's version |
|---|---|---|
| **Level growth** (folded) | Extra Stats' Tier 1 nodes, each opening at the level uma-rpg's jewel did (the Planet's at Lv 1, 11, 21, 31, 41; each moon's at Lv 6, 16, 26, 36, 46), to the same totals at Lv 50; and her class's own Limit Break from Lv 5, its Bond growing with her level | The Planet and its moons, bought with jewels; a Limit Break inherited from a Hero |
| **Weapons** | Might by grade on each slotted kind (G1 1 … G10 68) | The same (Tier 1's row) |
| **Armor** | One suit, G0–G10: per grade +15 HP, +4 DEF, +4 M.DEF, +3 MP, +1.2% evasion; 5 × ⌈grade ÷ 2⌉ + 2 × grade offense to her class's channel, and 2 × grade flat offense on her lead kind | Five slots and three preset accessories (two stat ones and an Orb) |

Templates, accessories and Heroes aren't in uma-quest: what makes each traveler herself is her outfit's base and growth,
her Way and her story. At Lv 1–10 this build is exactly uma-rpg's balance member, the slice's frozen table, Class Rank aside
(Q19 tests it).

| Id | Call |
|---|---|
| SP26 | **Stats replace the slice's frozen table** (D20): uma-rpg's formulas at tier 1 on her outfit's own base stats and growth rates from master data, her class's leans, and the build above |
| SP27 | **Extra Stats fold into level growth** on uma-rpg's own opening levels, to the same totals, with no jewels, map or slots; her class's Limit Break is hers from Lv 5. That keeps her exactly on the curve the foes were built for, with nothing to manage (revised by D28 from "reached evenly" and "the signature accessory", which the balance member never wore) |
| SP28 | **Weapons:** all ten kinds hers from Lv 1 at G0; a kind's grade serves every class that slots it; might by grade as uma-rpg's Tier 1; one straight line a kind (weak ×1.3), without uma-rpg's Tier 2 and 3 weapon branches; raised at the smith with dungeon materials ([part 4](04-economy.md)) |
| SP29 | **Armor:** one suit a traveler, G0–G10, a grade worth uma-rpg's five armor pieces and its preset's three accessories at that grade, bought at shops ([part 4](04-economy.md)) |

## 5. The yardstick (SP30)

uma-quest's **balance member** is the average outfit (base 110 in each stat, +10% growth on Speed, Stamina and Power)
**on curve:** at her level, one class all-in, weapons and armor at her band's grades (the lower grade from the band's
middle, the higher by its end). A party of the five starting classes on curve is the foes' yardstick.

| Id | Call |
|---|---|
| SP30 | **The balance bar** (D20 and D22's, kept): with the foe builder as copied, an on-curve party at a dungeon's level wins at least 80% of its random fights on Auto, and beats its mini-boss and boss, in bands 1, 3 and 5. Q19's tests hold it; if it fails, the build's constants move, never the foe builder |

## 6. The starting calls, settled

| Call | Now |
|---|---|
| NG4 | Settled by SP17 |
| DN10 | Revised by CM30; settled by SP18 |
| DN11 | Settled by SP20 |
| CM6 | Settled by SP18 (the catch-up) |
| CM30 | Settled with [part 1](01-campaign.md)'s SP16 and SP18 |
| D20 (2) | The frozen table is replaced by SP26 when Q19 lands |
| D13 (8) | Tiers, Class Ranks and the balance: settled by SP17, SP20 and SP30; Heroes aren't in uma-quest |
