# uma-quest: the design spec

> **Status: 2026-11-08, Q17, drafted (D26).** Phase 4's spec (plan.md, SL15): the whole game's numbers and rules,
> written once before band 1 is built. Seven parts, each with its own page. The parts that need play (1, 3 and 4) carry
> a **Numbers** section holding the slice's stand-ins until Q13 measures them; part 5, the accept list, is final. Wave 1's
> five story bibles are private and live in the ignored `content/bibles/`, never here. Calls **SP1–SP79**. Visual page:
> [previews/index.html](previews/index.html).

## The short answer

- **The world:** a Hub and five regions of five zones, 25 towns and 50 dungeons on 11 biomes, every dungeon at one level
  from 1 to 50, each region giving two weapon kinds; the five hardest dungeons made by hand ([part 1](01-campaign.md)).
- **Growth:** one climb on uma-rpg's EXP curve; a random fight is about a tenth of a level; Job Points at 1.5× EXP buy
  Class Rank; she starts as her Way's Tier 1 class, and a class's ladder runs from Rank 10 to its capstone at 50
  ([part 2](02-growth.md)).
- **Dungeons:** the slice's forest is the pattern for all 45 generated ones, each on one fixed seed; foes at the
  dungeon's level; out-levelled fights sweep themselves on Auto; one foe family a biome ([part 3](03-dungeons.md)).
- **Economy:** one purse; fights pay by foe level; weapons raised at the smith with dungeon materials, armor raised at
  shops, gear taking about 90% of the gold; the three field items final; no workbench, no jobs ([part 4](04-economy.md)).
- **The accept list:** tonic 10, party meal 5, revive 3 a day, final, on uma-farm's handoff ([part 5](05-accept-list.md)).
- **The save and screens:** save v4 with travelers, 20 parties, materials and shared dungeons; every menu on uma-kit's
  landscape layout ([part 6](06-save-and-screens.md)).
- **Phase 5:** eighteen packets, Q19–Q36, in four milestones, to wave 1's five chapter 1s ([part 7](07-phase-5-queue.md)).

## The parts

| Part | What it settles | Calls | Page | State |
|---|---|---|---|---|
| [1. The campaign and the world](01-campaign.md) | The map, zones and biomes, towns and the Hub, the 50 dungeons' levels, kinds and resident bosses, chapters in the world | SP1–SP16 | [page](previews/01-campaign.html) | Drafted; numbers from Q13 |
| [2. Growth](02-growth.md) | EXP, Job Points, classes and their ladder, stats, the yardstick | SP17–SP30 | [page](previews/02-growth.html) | Drafted; the EXP divisor from Q13 |
| [3. Dungeons](03-dungeons.md) | A run, seeds and chests, claims, Sweeps, the generator for every biome, the bestiary, the hand-made five | SP31–SP45 | [page](previews/03-dungeons.html) | Drafted; numbers from Q13 |
| [4. Economy and crafting](04-economy.md) | Gold in and out, materials and the smith, field items, jobs | SP46–SP56 | [page](previews/04-economy.html) | Drafted; prices from Q13 |
| [5. The accept list](05-accept-list.md) | What uma-quest takes from uma-farm's parcels, and its caps | SP57–SP61 | [page](previews/05-accept-list.html) | **Final** |
| [6. The save and the screens](06-save-and-screens.md) | Save v4 and its migration; band 1's screens on `KitStage` | SP62–SP73 | [page](previews/06-save-and-screens.html) | Drafted |
| [7. Phase 5's queue](07-phase-5-queue.md) | Q19–Q36 with needs, sizes and owners | SP74–SP79 | [page](previews/07-phase-5-queue.html) | Drafted |

**Wave 1's bibles** (CM18): five, for 106801, 106701, 112901, 111501 and 113401, each with her tale, career beats, home
town, five chapter goals, rival and bosses. Private: `content/bibles/` on this machine, with a page to read them at
`content/bibles/index.html`; they go to `gs://uma-quest-content` with Phase 5 (Q30), and never into git.

## What waits on Q13

| Number | Stand-in | Part |
|---|---|---|
| Fights a floor, minutes a floor, a run, a chapter | 4, 6, 30, 35 | [1](01-campaign.md#6-numbers-from-q13) |
| The EXP divisor (a random fight is a tenth of a level) | 10 | [2](02-growth.md#1-levels-and-exp-sp17sp19) |
| Tiles a fight; rooms a floor | 28; 6, 7, 8, 8, 5 | [3](03-dungeons.md#7-numbers-from-q13) |
| Gold a fight; runs a band; items a run | 8 + 2 × level; 7; 150 | [4](04-economy.md#6-numbers-from-q13) |

## Every call

### Part 1: the campaign and the world

| Id | Call |
|---|---|
| SP1 | The map: the Hub at the centre, five regions as wedges (Warrior, Spellblade, Mage, Summoner, Healer, clockwise from the top), five zones each going outward |
| SP2 | Ids: towns `<region>-<band>`, the Hub `hub`, dungeons `<town>a` and `<town>b`; the slice's town and forest become `warrior-1` and `warrior-1a` |
| SP3 | Travel: reached places and their links are a tap; the Hub links the five inner towns, so every chapter 1 can start from the first hour |
| SP4 | The 25 zones' biomes: eleven, five different a band, gentle inside and harsh at the rim; reuse by colour grade |
| SP5 | Five town kits, one a region; the Hub is built from the Warrior kit; towns about the slice's size with 3–6 townsfolk |
| SP6 | The Hub: an inn and a shop, the lodge for travelers in no party, the register board; no jobs or workbench (D4) |
| SP7 | Dungeon levels: CM25's band 1, each later band turned one region round, every level 1–50 one dungeon's |
| SP8 | Weapon kinds by region, the same every band; mini-boss the lower grade, boss the higher |
| SP9 | The five hand-made dungeons are each region's last, Lv 46–50 |
| SP10 | Resident bosses: one Boss-tier character a dungeon (revised by D34) |
| SP11 | A chapter's id is `<characterId>-<n>`; progress and flags are each traveler's own |
| SP12 | Chapter 1 starts in her Way's inner town and ends in a band-1 dungeon; later chapters anywhere in their band |
| SP13 | The boss room swap: the lead's open chapter boss replaces the resident; drops are the dungeon's |
| SP14 | Wave 1's chapter 1 bosses are Boss-tier characters, by default the dungeon's resident; no rival art in Phase 5 (revised by D34) |
| SP15 | Rival bosses from chapter 2 on, on the rival's set plus D5's add-on; CM28 holds; Phase 6 |
| SP16 | Pacing: a chapter 20–40 minutes, its run about two levels; numbers from Q13 |

### Part 2: growth

| Id | Call |
|---|---|
| SP17 | One climb, Lv 1–50, 120 + 16*L* EXP a level (25,480), no tiers or Ascend |
| SP18 | A fight's EXP: a tenth of the foes' level's step (×1.5 mini-boss, ×2.5 boss), the level gap, ×2 below the party's average; the downed earn nothing |
| SP19 | Levels arrive mid-run; EXP and JP kept at once; a level raises current HP and MP by the gain |
| SP20 | Job Points: 1.5× EXP, her own pool; Class Rank at 120 + 16*r*; another class of her Way for 3,600 |
| SP21 | No Tier 0: she starts as her Way's Tier 1 class at Class Rank 10 |
| SP22 | She can open only her Way's classes (reclass's map) |
| SP23 | Classes change at an inn; one healer class a party, refused at once |
| SP24 | A class's ladder: depths every ten ranks, the branch at 20 with skills at 20, 30 and 40, capstone and mastery at 50 |
| SP25 | Branches, skills, capstones and masteries are written in Phase 6; Phase 5 needs depths 1 and 2 only |
| SP26 | Stats from her outfit's own base and growth (master data), her class's leans and her build, replacing the frozen table |
| SP27 | Extra Stats fold into level growth on uma-rpg's opening levels; her class's Limit Break from Lv 5 |
| SP28 | Weapons: ten kinds at G0, grades serve every class, uma-rpg's Tier 1 might, one line a kind |
| SP29 | Armor: one suit, G0–G10, worth uma-rpg's armor and preset accessories, bought at shops |
| SP30 | The balance bar: on-curve party wins 80% on Auto and beats both bosses at bands 1, 3 and 5; the build moves, never the foe builder |

### Part 3: dungeons

| Id | Call |
|---|---|
| SP31 | Every generated dungeon is five floors in the slice's shape |
| SP32 | Foes' levels: *L* − 1, *L*, *L* + 1 by floors; mini-boss *L*, boss *L* + 1 |
| SP33 | The danger meter at 28 tiles (stand-in), Encounters Normal or Half |
| SP34 | Springs on floors 1 and 3, recharging 2 h for the party, not the run |
| SP35 | Waystones and wipes as built; a wipe keeps EXP, JP and gold |
| SP36 | Any party, any dungeon; one open run a party; one open fight in the world |
| SP37 | Auto-explore and the controls as built |
| SP38 | One seed a dungeon for good; rooms seen are the dungeon's, chests each party's once |
| SP39 | The first clear claims; every clearing Uma joins the register; her sheet shows her path |
| SP40 | Pay by foe level; first clears and chests pay once; later clears the normal drops |
| SP41 | Sweeps: out-levelled fights in a cleared dungeon run headless on Auto; a losing one opens instead |
| SP42 | Biomes are 16–18 designs plus a kit; the generator stays the slice's |
| SP43 | Encounters as slots filled from pools of character ids; weaknesses v2 per dungeon by slot (revised by D34) |
| SP44 | Colour variants: retired by D34 |
| SP45 | The hand-made five: six floors drawn by hand, two mini-bosses, Springs on 1 and 4; Phase 6 |

### Part 4: economy and crafting

| Id | Call |
|---|---|
| SP46 | One purse, no selling, no second currency; a loss costs nothing |
| SP47 | Fight gold 8 + 2 × foe level; ×5 mini-boss, ×10 boss |
| SP48 | Chests 2.5 fights' gold once a party; a first clear +10 fights' gold and double materials |
| SP49 | Gear prices grow by grade, one grade at a time; a band's gear is about 90% of its gold |
| SP50 | Field items keep D23's prices; up to 99 bought, 999 in the save |
| SP51 | Materials gate weapons, not levels: grade *g* from band ⌈*g* ÷ 2⌉ |
| SP52 | Drops: mini-boss 3 lower, boss 3 higher, doubled first; half the chests a random kind |
| SP53 | The smith is the only crafting: raise and exchange; no workbench |
| SP54 | The field items are final: +50% one, +30% all standing, revive at 50%; no MP item |
| SP55 | No jobs: travelers in no party rest at the Hub |
| SP56 | Parcels supplement the shop; the receiver waits for uma-farm's sender |

### Part 5: the accept list

| Id | Call |
|---|---|
| SP57 | Final: tonic 10, party meal 5, revive 3 a day, each its own group (D19 confirmed) |
| SP58 | The effects are uma-quest's (part 4), replacing uma-farm's proposal |
| SP59 | Only the three field items; never materials, gold, gear or MP items |
| SP60 | `uma-post` 0.1.0 carries it as list version 1, final |
| SP61 | The receiver comes after uma-farm's sender, not in Phase 5's queue while parcels are parked |

### Part 6: the save and the screens

| Id | Call |
|---|---|
| SP62 | Save v4's shape, strict like v1–v3 |
| SP63 | Travelers stored once touched; a whole game maxed about 255 KB, far under 1 MB (measured, D31) |
| SP64 | Parties own runs, Springs and chests; dungeons own claims, registers and rooms seen |
| SP65 | Story flags kept per lead; places one list |
| SP66 | The quest log worked out, never stored |
| SP67 | v3 → v4 into party 1, keeping gold, bag, places and an open run; `updatedAt` never moves; the server backs up v3 |
| SP68 | The production-save rules hold; every older version's migration tested |
| SP69 | Every menu on uma-kit 0.18's `KitStage` from Phase 5 |
| SP70 | The party menu at any inn: 20 parties, one of each Way by default, one-character and one-healer rules |
| SP71 | The party picker on the world map; only the active party moves |
| SP72 | The traveler sheet spends growth; class changes wait for an inn |
| SP73 | The quest log: each member's next chapter, its town and level, and why it waits |

### Part 7: Phase 5's queue

| Id | Call |
|---|---|
| SP74 | Phase 5 is eighteen packets in four milestones, B1–B4, with the art beside B2 |
| SP75 | Ids Q19–Q36 are this queue's; Q13's fix packets take numbers after Q36 |
| SP76 | uma-platform: about 20 townsfolk for band 1, asked by Q23; no rival add-ons |
| SP77 | uma-farm: the accept list on its handoff; no receiver while parcels are parked |
| SP78 | Your steps: read the bibles, approve the art, play the chapter 1s |
| SP79 | Phase 6 is planned the same way before it starts |

## The starting calls, settled

Every DN call is settled or carried in [part 3](03-dungeons.md#8-the-dungeon-calls-settled), every CM call in
[part 1](01-campaign.md#7-the-campaigns-calls-settled). The plan's NG calls:

| Call | Now |
|---|---|
| NG1 | Done (D1); the repo stayed private on the owner's word (D6) |
| NG2 | Revised by CM1–CM13 and CM32; holds as revised |
| NG3 | Revised by CM16; holds: stories are private content |
| NG4 | Settled by SP17 |
| NG5 | Holds; SP69 |
| NG6 | Holds; uma-kit's layout came as a kit release (P103) |
| NG7 | Revised by CM10 and D4; settled by SP53–SP55 |
| NG8 | Holds; settled onward by SP62–SP68 |
| NG9 | Done (Q2, D7) |
| NG10 | Settled by part 3 |
| NG11 | Done (uma-platform P88–P90) |
| NG12 | Holds: the spec now, Phase 5 next |
| NG13 | Done: uma-rpg frozen from Q4 (D14) |
| NG14 | Revised by D5; numbering continues (SP75) |
| NG15, NG16 | Done (Q2, Q1) |
| NG17 | Holds: main JS 132 KB of 180 |
| NG18 | Done: every push to `main` checks and deploys |

## The pages

Each part's page is built from its Markdown by [pages.mjs](pages.mjs), with figures drawn from the same numbers by
[figures.mjs](figures.mjs). After editing a part, run `node docs/design/spec/pages.mjs`; `--check` says whether every
page is up to date.
