# uma-quest: the story cast — the Ranker's top 100, three tag sets, eras and relationships

> The story cast: every one of the Uma Ranker's top 100 in the Story Sandbox, with full placeholders for everything not
> yet written, so no story is deleted and the written ones are picked up when their batch comes. Three tag sets for every
> Uma (a story class, a personality, a story type), from her real career, not her running style. The Umas clustered by
> era and then by circle, their relationships, and everything counted before anything is balanced. Bosses wait. Calls
> **SC1–SC25**. No character name, tag assignment or story text is in git: they live in the private `content/stories/`.
> Visual page: [previews/story-cast.html](previews/story-cast.html).
>
> **Local first:** the owner authors and reviews in this sandbox, and every page is built here. uma-platform's Uma Story
> site is parked after its first piece ([story.md](https://github.com/luismlorenzana/uma-platform/blob/main/docs/platform-app/story.md)).
> What the two games share stays as local files: the cast list is the Ranker's plan, and uma-farm's story session reads
> the personalities (`tags.json`) and the real relationships (`relationships.json`, each with an `id`) from this folder
> in place.
>
> **The cast is in** (SC1–SC4): the sandbox holds the 100 Umas by batch from the Ranker's `ranker-2026-11-11` pack, the
> twenty written stories and 80 placeholders (story-sandbox's SB25–SB27). **The tags are in** (SC5–SC10): all 100 tagged
> with reasons (Ways after the balancing: Healer 26, Spellblade 24, Warrior 20, Mage 17, Summoner 13; all forty classes in
> use), her Way from her class, and the Tags page (story-sandbox's SB28, SB29). **The relationships are in** (SC11–SC16,
> SC23): nine eras by classic year, 23 circles of three to seven (each era's Ranker sisters in one circle that mirrors
> their siblings'), and 271 relationships (79 from the record, 82 major, four to twelve an Uma and a major tie for every
> one; every great rivalry inside one circle, the sisters' ties mirroring their siblings' level by level), every
> written crossing pointing at its relationship, and the Relationships page (story-sandbox's SB30). **The counts are in**
> (SC17): the Counts page (story-sandbox's SB31, SB32). **The balancing is done** (SC24) from your answers: 13 class
> retags, ten personality and ten story-type moves, 30 ties made major and 21 new ones, and the old guard split in two.
> **The cast is in the game** (SC25): every Uma's intro and recruit line, and the opening, in the live story pack.
>
> Builds on [story-sandbox.md](story-sandbox.md) (SB1–SB30) and its world pack.

## The short answer

- **The cast is the Ranker's ten tiers: 100 Umas, one outfit each.** 76 characters and 24 sisters, so 100 stories, one
  per Uma (the five characters that had two outfits in the tiers have a sister each). Twenty already have a
  written story; the other 80 start as full placeholders. Nothing is deleted.
- **Three tags for every Uma, chosen from her real career and her known character:** a **story class** (40 flavour
  classes, each mapped to one of the game's five Ways, its starting class and a Tier 2 branch), a **personality** (43,
  each mapped to one of the game's eight face types), and a **story type** (the 13 themes). Her Way comes from
  her class, not from her running style.
- **Relationships by era, then circle:** nine eras by classic year; inside each, circles (a house, a rival crop, a
  stable, a specialist field, an Uma and her sisters). Relationships are written inside circles first, then across
  them for family and famous rivalries. Loose: Umas move to fill holes.
- **Then the counts:** classes, Ways, personalities, faces, story types, eras, circles, and every Uma ranked by her
  number of relationships. Balancing happens after you read them, not before.

## 1. The cast: 100 Umas, one outfit each (SC1–SC4)

The Uma Ranker (uma-platform) ranks Playable Umas per outfit on ten tiers of ten, T1 to T10, each tier one art
batch. On 2026-11-11 (board revision 337) the ten tiers hold **100 outfits**. Five characters had two of them (ids
1004, 1018, 1031, 1078 and 1093); each one's alternate outfit is a sister and her base outfit stays the real Uma (the
Ranker's profiles revision 6), so the 100 outfits are **100 Umas**: 76 characters and 24 sisters (the Ranker's
sisters, keyed `s<outfitId>`, with profiles of their own). All twenty written stories' heroes are among them, with the
same ids.

| What | Count |
|---|---|
| Outfits in the ten tiers | 100 (10 a tier) |
| Umas, so stories | 100: 76 characters + 24 sisters |
| Stories already written | 20 (19 racing drafts, 1 on the tournament shape) |
| Placeholders | 80 |

| Id | Call |
|---|---|
| SC1 | **The story is per Uma, not per outfit:** 100 stories, each Uma with one outfit in the ten tiers; her tier and batch are that outfit's. Her outfits outside the tiers are listed on her card |
| SC2 | **The cast comes from the live Ranker:** a read-only pull of its plan and profiles (`gs://uma-platform-content/ranker/`, scoped to `CLOUDSDK_ACTIVE_CONFIG_NAME=default` and the `uma-rpg` project, as `pnpm ranker:pull` does) builds a new private pack `ranker-<date>` with every cast outfit's face and art (from GameTora, as the SS import does) and the sisters' profiles, and records the Ranker's board revision. The 100 bosses of the `ss-2026-11-09` pack carry over until the boss approach is decided. A new Ranker pass is a new pull |
| SC3 | **Placeholders, the first layer** below skeleton: every section of a bundle is present and marked to write (logline, bible, five chapters on the tournament shape, bosses "to be decided"), so the sandbox renders all 100 in full. The boss checks (SB3–SB5) don't apply to a placeholder |
| SC4 | **Batches are the tiers.** The Stories page groups the 100 by batch, T1 to T10, with filters for batch, tag and circle. The twenty written stories are kept as they are and picked up when their batch comes |

## 2. Three tag sets (SC5–SC10)

| Id | Call |
|---|---|
| SC5 | **One tag per set for every Uma** (a second only where a set clearly needs it), chosen from her real career (her races, rivals, family, how she ran and won) and her known character, each with a one-line reason. A sister's tags come from her Ranker profile and her sibling's career. Nothing is forced to a quota; the counts come after |
| SC6 | **The story class is flavour, and every one maps to the game:** a Way, its starting class ([game.md](../game.md#growth)) and, where one fits, a Tier 2 branch (uma-rpg's class-progression §7.2). All forty below are kept because each maps |
| SC7 | **Her Way comes from her class,** not her running style: chapter 1 starts in her class's Way's band-1 town (SB16), and the sandbox's running-style rule is retired. The world pack's custom "How Umas fight" is rewritten: the Ways are callings, and a running style is only how she moves in a fight |
| SC8 | **Every personality maps to one of the game's eight face types** (cheery, timid, serious, proud, laid-back, fiery, gentle, mischievous). A personality the research finds meaningful that no face carries is marked as a candidate for a new face set, for a later art request |
| SC9 | **Story types are the 13 themes** (SB7). A new one is added only if a career clearly needs it, and flagged in the counts |
| SC10 | **Tags live in one private file,** `content/stories/tags.json`: the three vocabularies with their mappings, and each Uma's three tags with their reasons. The sandbox checks it (every cast Uma tagged, every tag in its vocabulary) and shows the tags on cards, on a story's overview and on a Tags page |

### 2.1 Story classes: forty, each mapped to the game

The game's classes ([game.md](../game.md#growth), uma-rpg's class-progression): five Ways; eight starting classes; each
class splits into two Tier 2 branches. The flavour class names who she is in the story; the mapping says what she would play as.

| Way · home region | Starting class · branches | Story classes (branch they map to) |
|---|---|---|
| **Warrior** · the soldier's road | Brawler (greatsword, axe, lance) · Berserker, Warlord | **Warrior** (either), **Berserker** (Berserker), **Gladiator** (Berserker), **Warlord** (Warlord), **Ranger** (Warlord: bow, katana), **Archer** (Warlord), **Hunter** (Warlord) |
| **Spellblade** · the knight's road | Arms Spellblade (katana, lance + lightning tome) · Rune Knight, Blademaster; Tome Spellblade | **Knight** (Rune Knight), **Lancer** (Rune Knight), **Valkyrie** (Rune Knight), **Duelist** (Blademaster), **Samurai** (Blademaster), **Swashbuckler** (Blademaster), **Assassin** (Blademaster: katana, bow, dark tome), **Ninja** (Blademaster), **Thief** (Blademaster), **Spellsword** (Tome Spellblade) |
| **Mage** · the scholar's road | Sorcerer (fire, ice, lightning tomes) · Sage, Sorcerer | **Mage** (Sage), **Sage** (Sage), **Artificer** (Sage: magic through devices), **Alchemist** (Sage), **Astrologer** (Sage), **Witch** (Sorcerer: light and dark), **Sorceress** (Sorcerer) |
| **Summoner** · the beasts' wilds | Tome Summoner (dark, ice + axe); Arms Summoner · Warlock, Conjurer | **Summoner** (Conjurer), **Conjurer** (Conjurer), **Beastmaster** (Arms Summoner, Conjurer: her summon is her beast), **Druid** (Conjurer), **Warlock** (Warlock), **Shaman** (Warlock) |
| **Healer** · the pilgrim's road | Cleric (light, ice + bow) · Bishop, Oracle; Paladin (2 arms + light tome) · Guardian, Templar | **Cleric** (Bishop), **Priestess** (Bishop), **Bard** (Bishop: songs that mend and rally), **Idol** (Bishop), **Oracle** (Oracle), **Dancer** (Oracle), **Paladin** (Guardian), **Guardian** (Guardian), **Monk** (Guardian: heals from strength), **Templar** (Templar) |

Forty classes: seven Warrior, ten Spellblade, seven Mage, six Summoner, ten Healer. The counts per Way come from the
Umas, not from this list.

### 2.2 Personalities: forty-three, each mapped to a face

| Face type | Personalities |
|---|---|
| **Cheery** | cheery, energetic, bubbly, friendly, sunny |
| **Timid** | timid, shy, anxious, lonely\* |
| **Serious** | serious, earnest, stoic, disciplined, bookish, quiet, mysterious\* |
| **Proud** | proud, haughty, elegant, regal, cool, theatrical |
| **Laid-back** | laid-back, dreamy, airheaded, sleepy, carefree |
| **Fiery** | fiery, competitive, hot-blooded, rebellious, wild, stubborn |
| **Gentle** | gentle, kind, motherly, caring, graceful |
| **Mischievous** | mischievous, playful, sly, eccentric\*, prankster |

Forty-three personalities. \* A candidate for a face set of its own if several Umas carry it (SC8); melancholy joins the
candidates if the research needs it.

### 2.3 Story types

The 13 themes (SB7): revenge, adventure, duty, ambition, legacy, mystery, dream, justice, freedom, fate, devotion,
intrigue, redemption. The twenty written stories keep theirs.

## 3. Eras, circles and relationships (SC11–SC16)

| Id | Call |
|---|---|
| SC11 | **Nine eras by an Uma's classic year** (her second season, as the circuit counts it): the table below. A sister takes her sibling's era; her own "Age" stays flavour |
| SC12 | **Circles inside an era,** each Uma in one home circle of three to eight: a **house** (a family name), a **crop** (a classic year's rivals), a **stable** (a trainer or owner), a **field** (dirt, sprint, mile, stayers), or **sisters** (an era's Ranker sisters, mirroring their siblings' circles: SC23) |
| SC13 | **Loose on purpose:** where an era or circle is too thin or too crowded, borderline Umas (careers across two eras, two houses) move to fill the hole. Every move is logged with its reason |
| SC14 | **A relationship** joins two cast Umas: a kind (rival, nemesis, friend, family: mother, daughter, sister, twin; stablemate, mentor and student, admirer, shared race), one line, a weight (major or minor), and a source: **real** (the race or fact, checked against public records) or **story** (ours). A real tie that runs through a non-cast Uma (the NPC board) is noted on the relationship, not drawn as a node |
| SC15 | **Inside the circle first,** then across circles for family and famous rivalries; about four to six an Uma, some 250–300 in all. The 25 crossings already written move into the same file |
| SC16 | **Relationships live in one private file,** `content/stories/relationships.json`: the eras, the circles and the relationships. The sandbox's Relationships page shows era boards, a graph per circle and each Uma's ties, and checks every Uma has one era and one circle and every relationship joins two cast Umas once |
| SC23 | **Sisters mirror their siblings** (the owner, after Q59: the sisters are made up, so their main ties are not with each other but mirror their siblings'). A character and her Ranker sisters form a line. A tie between two characters who both have lines is mirrored down them: the paired sisters (by colour or relation: s106803 with s110802 and s106703, s106802 with s106702) take the same kind of tie in their own Ages, naming the tie they mirror; a sister with no counterpart has no tie to that line (s106802 has none to 1108's). Her other ties fill the gaps, to characters with no sisters, each sister of a line to different ones. Family ties between Ranker sisters stay, minor. Each era's sisters form one circle beside their siblings' circles, so a rivalry sits inside one circle on both levels |

| Era | Classic years | |
|---|---|---|
| E1 | to 1987 | The old guard |
| E2 | 1988–1990 | The turn of the age (split from the old guard, SC24) |
| E3 | 1991–1994 | The early nineties |
| E4 | 1995–1999 | The late nineties |
| E5 | 2000–2004 | The early two-thousands |
| E6 | 2005–2008 | The late two-thousands |
| E7 | 2009–2013 | The golden years |
| E8 | 2014–2017 | The late tens |
| E9 | 2018 on | The new generation |

## 4. Counts (SC17–SC18)

| Id | Call |
|---|---|
| SC17 | **A Counts page:** Umas per class, per Way, per personality and face type, per story type, per era and per circle; every Uma ranked by her number of relationships (major and minor), the least connected flagged; candidates for new face sets listed |
| SC18 | **Balancing waits for your read** of the counts: new relationships, moves between circles, retags. No quotas before |
| SC24 | **The balancing pass** (the owner, 2026-11-13: "we don't need to adhere fully to real life races … we can make up new relationships that would make sense and enhance the actual Game"). Ties serve the story and the world first: 30 ties made major and 21 new ones of our own, so every Uma has four to twelve ties and at least one major, the sisters' new majors mirrored down their lines (SC23). Multiple retags where a career allows: 13 classes (Ways now Healer 26, Spellblade 24, Warrior 20, Mage 17, Summoner 13; all forty classes in use), ten personalities (timid now five) and ten story types (justice, intrigue and redemption three or four each); the twenty written stories keep their theme. No new face set (two or three each is thin). The old guard splits at 1988: E1 to 1987 and E2 the turn of the age, 1988–1990, each with its own circles and sisters' circle: nine eras, 23 circles. The Counts page shows each recommendation with the owner's answer and what was done |

## 5. What stays and what waits (SC19–SC22)

| Id | Call |
|---|---|
| SC19 | **Nothing is deleted:** the twenty written stories stay as they are; the racing drafts stay archived; every story is rewritten on the tournament shape when its batch comes |
| SC20 | **Bosses wait** (discussion only): the owner's idea is three unique bosses a story with shared fill-in bosses between, such as a small pool for chapter 1 that many Umas fight. Placeholders say "to be decided" |
| SC21 | **The game reads the class tags** (was: the game waits): since the story pack (Q62), the cast the game offers takes each Uma's Way and starting class from her class tag |
| SC25 | **The cast in the game** (the owner, 2026-11-13: the world building and the first story beats first, to launch the game). `content/stories/game/cast.json` gives all 100 an intro (one or two lines for her card in Choose five and on the map) and a recruit line (what she says when she joins), in the world's voice: the Ways as callings, the tourneys as passes of arms, no modern things; she waits in her Way's band-1 town. With the opening at Concord, it is exported and published as the game's story pack (story-sandbox's SB33). Each line is rewritten when her story is |
| SC22 | **Backups:** after each packet, `content/stories/` is copied to `gs://uma-platform-authoring/stories/` (the existing private authoring bucket, project `uma-platform-lm`; additive, nothing deleted). No new cloud resource; the cost is below |

| Piece | Size | Free tier | A month |
|---|---|---|---|
| Storage, `gs://uma-platform-authoring/stories/` | about 0.3 GB (two packs' images, the bundles and files) | 5 GB-months of Standard storage in some US regions; the bucket's own class and region decide | under $0.01 |
| Writes | a few hundred objects a backup | 5,000 Class A operations a month | $0 |

## 6. Open work

| Step | Packet | What | Who | Needs |
|---|---|---|---|---|
| SC-E | Your play | The opening and the cast's intros and recruit lines in the game: a New game (the preview saves nothing), Choose five and the map's Recruit panel (SC25) | You | — |
| SC-F | ~~Your approval~~ **Done 2026-11-13** | The place names: you approved all 76 as proposed. They're live in the story pack (`game/world.json`), with the circuit's tourneys; the game session puts them on screen ([Q55](../tasks/Q55-world-pack-into-the-game.md), game code) | You | — |

[Q54](../tasks/Q54-wave-1-tournament-shape.md) (wave 1 on the tournament shape) is unblocked now that the counts are
balanced: a story's home region comes from her class tag. [Q55](../tasks/Q55-world-pack-into-the-game.md) (the names and tourneys on screen) is the
game session's: the data is live, and only the game's screens are left. This session writes no game code (the owner,
2026-11-13).
