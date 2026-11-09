# The design spec, part 1: the campaign and the world

> **Status: 2026-11-08, Q17, drafted (D26).** [campaign.md](../campaign.md) settled: the world map's 25 zones, their
> biomes and towns, the Hub, the 50 dungeons' levels, weapon kinds and resident bosses, and the chapters' place in it.
> The numbers that need play (minutes a chapter, fights a floor) hold the slice's stand-ins, marked **stand-in**, until
> Q13 measures them. Calls SP1–SP16. Visual page: [previews/01-campaign.html](previews/01-campaign.html).

## The short answer

- **The world is a Hub and five regions,** one a Way, each five zones running outward, one a band of ten levels. A zone
  is one town and two dungeons in one biome: **25 towns, 50 dungeons, 11 biomes.**
- **Every dungeon has one suggested level,** so a band's ten dungeons cover its ten levels. Band 1 runs Warrior zone
  (Lv 1 and 6) to Healer zone (Lv 5 and 10), as CM25 says; each later band turns the order one place, so every region
  takes a turn at the easy end.
- **Each region gives two weapon kinds** (DN21): its dungeons' mini-bosses and bosses drop those kinds' materials, the
  band's grades. The Warrior region gives greatsword and axe, and so on.
- **Each dungeon has a resident boss** on one of the band's large bodies; a lead's chapter boss takes the boss room when
  her chapter is set there (CM26). The five hardest dungeons, each region's last, are made by hand (CM29).
- **A chapter is a town's scenes, one dungeon run and the scenes back in town,** about two levels of growth (CM30).
  Wave 1's chapter 1 bosses are monsters, so band 1 needs no rival art.

<!-- figure: world-map -->

## 1. The world map (SP1–SP3)

The map is a screen, not a walked field (CM24): a disc with the Hub in the middle and five wedges, clockwise from the
top, **Warrior, Spellblade, Mage, Summoner, Healer** (SP1). Each wedge has five zones in rings: zone 1 next to the Hub
(band 1, Lv 1–10) out to zone 5 at the rim (band 5, Lv 41–50).

| Id | Call |
|---|---|
| SP1 | **The map's shape** (settles CM19): the Hub at the centre; the five regions as wedges, clockwise from the top in the order Warrior, Spellblade, Mage, Summoner, Healer; each region's five zones as rings going outward, zone *b* for band *b* |
| SP2 | **Ids:** a town is `<region>-<band>` (`warrior-1` … `healer-5`), the Hub is `hub`, a dungeon is its town's id plus `a` (the easier) or `b` (the harder): `warrior-1a`. The slice's `warrior-town` and `forest` become `warrior-1` and `warrior-1a` in save v4 ([part 6](06-save-and-screens.md)) |
| SP3 | **Travel** (settles CM24): a place you've reached is one tap away; so is one linked to a place you've reached. Links: the Hub to the five zone-1 towns; a town to its two dungeons; a town to the next town out in its region. A new save has reached the Hub and the Warrior zone-1 town (where the slice starts); every other zone-1 town is one tap from the Hub, so wave 1's chapter 1s can start in all five regions from the first hour (CM23) |

## 2. Zones and biomes (SP4)

Inner bands are gentle country and the rim is harsh. Each region has a path of its own, and the five zones of a band are
five different biomes (CM20). Eleven biome kits cover the 25 zones; a biome met again in a later band reuses its kit with
a colour grade of its own (a palette shift in the builder, no new art).

| Region | Band 1 (Lv 1–10) | Band 2 (11–20) | Band 3 (21–30) | Band 4 (31–40) | Band 5 (41–50) | Its path |
|---|---|---|---|---|---|---|
| **Warrior** | forest | cavern | highlands | desert | volcano | The soldier's road, from the home wood to a fortress in a caldera |
| **Spellblade** | meadow | coast | ruins | snowfield | sky | The knight's road, from the open fields to a citadel in the clouds |
| **Mage** | ruins | forest | snowfield | cavern | ruins | The scholar's road, from old schools to the deep archive |
| **Summoner** | marsh | meadow | cavern | highlands | desert | The wilds, where beasts are met and bargained with |
| **Healer** | coast | marsh | forest | meadow | snowfield | The pilgrim's road, from the shore shrines to a summit shrine |

| Biome | Zones | Kit needed by |
|---|---|---|
| forest | warrior-1, mage-2, healer-3 | Band 1 (Q7, drawn for the slice) |
| meadow | spellblade-1, summoner-2, healer-4 | Band 1 |
| ruins | mage-1, spellblade-3, mage-5 | Band 1 |
| marsh | summoner-1, healer-2 | Band 1 |
| coast | healer-1, spellblade-2 | Band 1 |
| cavern | warrior-2, summoner-3, mage-4 | Band 2 |
| highlands | warrior-3, summoner-4 | Band 3 |
| snowfield | mage-3, spellblade-4, healer-5 | Band 3 |
| desert | warrior-4, summoner-5 | Band 4 |
| volcano | warrior-5 | Band 5 |
| sky | spellblade-5 | Band 5 |

| Id | Call |
|---|---|
| SP4 | **The 25 zones' biomes** are the table above (settles CM20): eleven biomes, five different in every band, gentle inside and harsh at the rim. A biome reused in a later band keeps its kit and gets a colour grade (a tint and fog colour set in the zone's data), so the art stays at 11 biome kits (campaign.md's count) |

## 3. Towns and the Hub (SP5–SP6)

Every town is built by hand from its region's town kit (CM21) and holds what CM22 lists: an **inn** (rest, parties,
classes), a **shop** (items, armor, and the smith's counter for weapons), **townsfolk**, and the **chapter markers** of
the chapters that start there. The slice's Warrior town is `warrior-1`.

| Id | Call |
|---|---|
| SP5 | **Five town kits, one a region's style** (campaign.md's count), and **the Hub is built from the Warrior kit** (Q15), so it needs no sixth kit. A town is 24–36 tiles a side, about the slice's 30 × 22, with 3–6 townsfolk; zone-1 towns and the Hub come first (Phase 5) |
| SP6 | **The Hub** (settles CM22, with D4): a town with an inn and a shop like the others, plus **the lodge**, where travelers in no party rest (CM5), and **the register board**, every claimed dungeon with its party and the Umas who cleared it (DN4). D4 took the jobs and the workbench to uma-farm, so the Hub has neither. Materials need no storage room: they are counters in the save, shown in the menu ([part 4](04-economy.md)) |

## 4. The 50 dungeons (SP7–SP10)

### 4.1 Levels (SP7)

A band's ten dungeons are suggested at one level each (CM25). In band 1 the order is CM25's: the Warrior zone holds
Lv 1 and 6, the Spellblade zone 2 and 7, the Mage zone 3 and 8, the Summoner zone 4 and 9, the Healer zone 5 and 10.
Each later band moves the order one region on: band 2's first level is in the Spellblade zone, band 3's in the Mage
zone, band 4's in the Summoner zone and band 5's in the Healer zone, so every region takes a turn at the easy end.

**The rule:** for region *r* (Warrior 0 … Healer 4) in band *b*, its place is *p* = (*r* − (*b* − 1)) mod 5; its easier
dungeon is Lv 10(*b* − 1) + *p* + 1 and its harder one five levels more.

<!-- figure: dungeon-levels -->

| Region | Band 1 | Band 2 | Band 3 | Band 4 | Band 5 |
|---|---|---|---|---|---|
| Warrior | 1 · 6 | 15 · 20 | 24 · 29 | 33 · 38 | 42 · **47** |
| Spellblade | 2 · 7 | 11 · 16 | 25 · 30 | 34 · 39 | 43 · **48** |
| Mage | 3 · 8 | 12 · 17 | 21 · 26 | 35 · 40 | 44 · **49** |
| Summoner | 4 · 9 | 13 · 18 | 22 · 27 | 31 · 36 | 45 · **50** |
| Healer | 5 · 10 | 14 · 19 | 23 · 28 | 32 · 37 | 41 · **46** |

Bold: the five made by hand (SP9).

### 4.2 Weapon kinds (SP8)

DN21 pairs a band's ten dungeons with the ten weapon kinds. The pairing is the same in every band, by region, so a
kind's materials always come from one region, its Way's own weapons:

| Region | Its dungeons *a* | Its dungeons *b* |
|---|---|---|
| Warrior | greatsword | axe |
| Spellblade | katana | lightning tome |
| Mage | fire tome | ice tome |
| Summoner | bow | dark tome |
| Healer | lance | light tome |

A dungeon's mini-boss drops its kind's material at the band's lower grade and its boss at the higher one
([part 4](04-economy.md)): band *b* gives grades 2*b* − 1 and 2*b*. A party whose five slot all ten kinds raises them
by walking all ten of the band's dungeons, which is what sends it beyond its own leads' chapters.

### 4.3 Hand-made dungeons (SP9)

| Dungeon | Lv | Biome | Working name |
|---|---|---|---|
| `healer-5b` | 46 | snowfield | The summit shrine |
| `warrior-5b` | 47 | volcano | The caldera fortress |
| `spellblade-5b` | 48 | sky | The cloud citadel |
| `mage-5b` | 49 | ruins | The deep archive |
| `summoner-5b` | 50 | desert | The sunken tomb |

### 4.4 Resident bosses (SP10)

Every dungeon's boss room holds its **resident boss** on any run where the lead has no chapter there (CM26).

> *Revised by D34 (2026-11-09), and by D35 for the owner's three boss boards (Azur Lane, Genshin Impact, Wuthering
> Waves):* a resident is a **Boss-tier character** (NIKKE or Azur Lane, the owner's tiers,
> [the enemy art review](../enemy-art-review.md)), one a dungeon, picked at its batch's review and kept by id in
> uma-quest's `encounters.ts` ([Q16](../../handoff/tasks/Q16-baseline-enemies.md), [Q34](../../handoff/tasks/Q34-band-1-enemies.md)).
> The table below, written for monster bodies, survives only for each dungeon's level and kind; its names and bodies are
> retired.

A zone's two dungeons were to share one large body, recoloured and given different skills; band 1's forest zone has two
(the slice's guardian and the boar). That was 26 large bodies for the 50 residents.

| Dungeon | Lv | Kind | Resident boss (working name) | Body |
|---|---|---|---|---|
| `warrior-1a` | 1 | greatsword | The forest guardian (the slice's, Q16) | Treant |
| `spellblade-1a` | 2 | katana | The meadow stag | Horned stag |
| `mage-1a` | 3 | fire | The cinder golem | Stone golem |
| `summoner-1a` | 4 | bow | The bog toad | Giant toad |
| `healer-1a` | 5 | lance | The shell crab | Giant crab |
| `warrior-1b` | 6 | axe | The thicket boar | Great boar |
| `spellblade-1b` | 7 | lightning | The storm stag | Horned stag |
| `mage-1b` | 8 | ice | The rime golem | Stone golem |
| `summoner-1b` | 9 | dark | The gloom toad | Giant toad |
| `healer-1b` | 10 | light | The pearl crab | Giant crab |
| `spellblade-2a` | 11 | katana | The tide serpent | Sea serpent |
| `mage-2a` | 12 | fire | The ember wicker | Wicker giant |
| `summoner-2a` | 13 | bow | The reed mantis | Giant mantis |
| `healer-2a` | 14 | lance | The mire hydra | Hydra |
| `warrior-2a` | 15 | greatsword | The deep bear | Cave bear |
| `spellblade-2b` | 16 | lightning | The squall serpent | Sea serpent |
| `mage-2b` | 17 | ice | The hoarfrost wicker | Wicker giant |
| `summoner-2b` | 18 | dark | The dusk mantis | Giant mantis |
| `healer-2b` | 19 | light | The lantern hydra | Hydra |
| `warrior-2b` | 20 | axe | The ore bear | Cave bear |
| `mage-3a` | 21 | fire | The hearth wolf-king | Great wolf |
| `summoner-3a` | 22 | bow | The glass spider | Crystal spider |
| `healer-3a` | 23 | lance | The glade griffon | Griffon |
| `warrior-3a` | 24 | greatsword | The crag roc | Roc |
| `spellblade-3a` | 25 | katana | The empty armour | Living armour |
| `mage-3b` | 26 | ice | The blizzard wolf-king | Great wolf |
| `summoner-3b` | 27 | dark | The shadow spider | Crystal spider |
| `healer-3b` | 28 | light | The dawn griffon | Griffon |
| `warrior-3b` | 29 | axe | The gale roc | Roc |
| `spellblade-3b` | 30 | lightning | The thunder armour | Living armour |
| `summoner-4a` | 31 | bow | The cliff harpy | Harpy queen |
| `healer-4a` | 32 | lance | The grass behemoth | Behemoth |
| `warrior-4a` | 33 | greatsword | The dune wyrm | Sand wyrm |
| `spellblade-4a` | 34 | katana | The rime giant | Ice giant |
| `mage-4a` | 35 | fire | The forge chimera | Chimera |
| `summoner-4b` | 36 | dark | The night harpy | Harpy queen |
| `healer-4b` | 37 | light | The sun behemoth | Behemoth |
| `warrior-4b` | 38 | axe | The glass wyrm | Sand wyrm |
| `spellblade-4b` | 39 | lightning | The storm giant | Ice giant |
| `mage-4b` | 40 | ice | The frost chimera | Chimera |
| `healer-5a` | 41 | lance | The glacier titan | Titan |
| `warrior-5a` | 42 | greatsword | The magma drake | Drake |
| `spellblade-5a` | 43 | katana | The cloud phoenix | Phoenix |
| `mage-5a` | 44 | fire | The brass archon | Archon |
| `summoner-5a` | 45 | bow | The dune sphinx | Sphinx |
| `healer-5b` | 46 | light | The aurora titan | Titan |
| `warrior-5b` | 47 | axe | The ash drake-lord | Drake |
| `spellblade-5b` | 48 | lightning | The thunder phoenix | Phoenix |
| `mage-5b` | 49 | ice | The frost archon | Archon |
| `summoner-5b` | 50 | dark | The night sphinx | Sphinx |

| Id | Call |
|---|---|
| SP7 | **Dungeon levels** (settles CM25): band 1 as CM25 gives it, each later band turned one region round, by the rule above. Every level from 1 to 50 is one dungeon's |
| SP8 | **Weapon kinds by region** (settles DN21): the table in §4.2, the same in every band; the mini-boss drops the band's lower grade of its dungeon's kind and the boss the higher |
| SP9 | **The five hand-made dungeons** (settles CM29, DN5) are each region's band-5 harder dungeon, Lv 46–50: the last of every region's path. Built by hand in the room format with set pieces, six floors ([part 3](03-dungeons.md)) |
| SP10 | **Resident bosses** (settles CM26's resident half): the table above, a zone's two on one large body, 26 bodies in all. Names are working names until each band's foes are drawn. *Revised by D34:* each dungeon's resident is a Boss-tier character, one a dungeon, picked per batch; the bodies and names are retired |

## 5. Chapters in the world (SP11–SP16)

How a chapter plays is campaign.md's (its "How a chapter plays") and the slice proves it on the stand-in chapter
([story.md](../../game/story.md)): the opening at a town's chapter marker, the run, the boss scene and fight, the closing
back in town. What the spec adds:

| Id | Call |
|---|---|
| SP11 | **A chapter's id is its character and number,** `<characterId>-<n>` (`1068-1`), and its progress is each traveler's own (CM2): an outfit who leads plays her character's chapter on her own state. Flags a chapter sets are kept per lead ([part 6](06-save-and-screens.md)) |
| SP12 | **Where a chapter goes:** chapter 1 starts in her Way's zone-1 town (CM23) and its dungeon is one of band 1's ten, chosen by the story; chapters 2–5 start in any town of their band. Two of a party's five chapters may share a dungeon; the quest log says where each goes |
| SP13 | **The boss room swap** (settles CM26): a run whose lead has her chapter open in that dungeon meets her chapter's boss (and its scene) in floor 5's boss room; every other run meets the resident. The drops are the dungeon's either way. The slice does exactly this with the stand-in chapter |
| SP14 | **Wave 1's chapter 1 bosses are monsters** on band 1's bodies. Rivals may appear in chapter 1's scenes without fighting; the rival beat is chapter 3 (CM15). So Phase 5 needs no rival art (D5's add-on). *Revised by D34:* a chapter 1's boss is a Boss-tier character, by default the resident of her chapter's dungeon; rivals still don't fight before chapter 2 |
| SP15 | **Rival bosses from chapter 2 on** fight on the rival's own set plus the right-facing add-on uma-platform's pipeline draws when her chapter is written (D5); her escorts are bestiary foes. CM28 holds: while any outfit of the rival travels with the lead, the chapter waits and the quest log names her. Carried to Phase 6 |
| SP16 | **Pacing** (CM10, CM30): a chapter is 20–40 minutes, its run about two levels for a party at its dungeon's level; a party's five chapter *N*s take it through band *N*. The numbers below are the slice's stand-ins until Q13 |

## 6. Numbers (from Q13)

| Number | Stand-in now | Where it comes from | Q13 |
|---|---|---|---|
| Fights a floor | 4 (about 110 tiles walked at 28 tiles a fight) | D22's danger meter on the forest's floors | Waiting |
| Minutes a floor | 6 | Four fights of about a minute, plus walking | Waiting |
| Minutes a run (five floors, both bosses) | 30 | Five floors and two boss fights | Waiting |
| Minutes a chapter | 35 | The run plus about five minutes of scenes | Waiting |
| Levels a run, at the dungeon's level | 2 | [part 2](02-growth.md)'s EXP rule | Waiting |
| Words a chapter | about 2,000 | campaign.md's volume | The stand-in chapter is about 600 |

## 7. The campaign's calls, settled

| Call | Now |
|---|---|
| CM1–CM3, CM7, CM9, CM11, CM14, CM16–CM18, CM31, CM32, CM35, CM36 | **Hold as written**; CM17's runner is built (Q12) |
| CM4, CM5 | Settled by [part 6](06-save-and-screens.md)'s SP70 (the party menu) |
| CM6 | Settled by [part 2](02-growth.md)'s SP18 (the catch-up) |
| CM8 | Settled by part 6's SP73 (the quest log) |
| CM10 | Settled by SP16; minutes from Q13 |
| CM12 | Holds; the townsfolk come from uma-platform's townsfolk batches (UA10 drew the first three; SP76) |
| CM13, CM15 | Hold; wave 1's bibles follow them (private, `content/bibles/`) |
| CM19 | Settled by SP1 |
| CM20 | Settled by SP4 |
| CM21 | Settled by SP5 (the slice built the first town) |
| CM22 | Settled by SP5 and SP6 (the Hub, with D4) |
| CM23 | Settled by SP3 and SP12 |
| CM24 | Settled by SP3 (the slice built the map screen) |
| CM33, CM34 | Revised by D5 (wave 1 is batch 1); hold as revised |
| CM25 | Settled by SP7 |
| CM26 | Settled by SP10 and SP13 |
| CM27 | Settled by SP10 (residents) and SP14–SP15 (chapter bosses); the bestiary's format is [part 3](03-dungeons.md) |
| CM28 | Carried to Phase 6 by SP15 (the first rival bosses) |
| CM29 | Settled by SP9 |
| CM30 | Settled by SP16 and [part 2](02-growth.md) |
