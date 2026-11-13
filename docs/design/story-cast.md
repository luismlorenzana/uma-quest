# uma-quest: the story cast — the Ranker's top 100, three tag sets, eras and relationships

> **Status: 2026-11-11, the owner's direction (D50).** Wire every one of the Uma Ranker's top 100 into the Story
> Sandbox, with full placeholders for everything not yet written, so no story is deleted and the written ones are
> picked up when their batch comes. Author three tag sets for every Uma (a story class, a personality, a story type)
> from her real career, not her running style. Cluster the Umas by era and then by circle, author their relationships,
> and count everything before deciding what to balance. Bosses wait. This page records the plan (calls **SC1–SC22**)
> and its four packets, Q57–Q60. No character name, tag assignment or story text is in git: they live in the private
> `content/stories/`. Visual page: [previews/story-cast.html](previews/story-cast.html).
>
> **Amended 2026-11-12 (D58, replacing D52's note): local first.** The owner authors and reviews in this sandbox, so
> SC1–SC22 stand as written and every page is built here. uma-platform's Uma Story site is parked after its first
> piece ([story.md](https://github.com/luismlorenzana/uma-platform/blob/main/docs/platform-app/story.md), its P150). What the two games share stays as local files: the cast list is the
> Ranker's plan, and uma-farm's story session reads the personalities (`tags.json`) and the real relationships
> (`relationships.json`, each with an `id`) from this folder in place.
> **Q57 is done (D71, 2026-11-12):** the sandbox holds the 100 Umas by batch from the Ranker's `ranker-2026-11-11` pack, the
> twenty written stories and 80 placeholders (SB25–SB27). **Q58 is done (D72):** all 100 tagged with reasons (Ways: Healer 33,
> Spellblade 26, Warrior 20, Mage 15, Summoner 6), her Way from her class, and the Tags page (SB28, SB29). Q59 is next.
>
> Builds on [story-sandbox.md](story-sandbox.md) (SB1–SB27) and the world pack (D48).

## The short answer

- **The cast is the Ranker's ten tiers: 100 Umas, one outfit each.** 76 characters and 24 sisters, so 100 stories, one
  per Uma (D51: the five characters that had two outfits in the tiers now have a sister each). Twenty already have a
  written story; the other 80 start as full placeholders. Nothing is deleted.
- **Three tags for every Uma, chosen from her real career and her known character:** a **story class** (40 flavour
  classes, each mapped to one of the game's five Ways, its starting class and a Tier 2 branch), a **personality** (43,
  each mapped to one of the game's eight face types, D38), and a **story type** (the 13 themes). Her Way comes from
  her class, no longer from her running style.
- **Relationships by era, then circle:** eight eras by classic year; inside each, circles (a house, a rival crop, a
  stable, a specialist field, an Uma and her sisters). Relationships are written inside circles first, then across
  them for family and famous rivalries. Loose: Umas move to fill holes.
- **Then the counts:** classes, Ways, personalities, faces, story types, eras, circles, and every Uma ranked by her
  number of relationships. Balancing happens after you read them, not before.

## 1. The cast: 100 Umas, one outfit each (SC1–SC4)

The Uma Ranker (uma-platform, RK1) ranks Playable Umas per outfit on ten tiers of ten, T1 to T10, each tier one art
batch. On 2026-11-11 (board revision 337) the ten tiers hold **100 outfits**. Five characters had two of them (ids
1004, 1018, 1031, 1078 and 1093); on the owner's call each one's alternate outfit became a sister and her base outfit stays
the real Uma (uma-platform P138, P139, profiles revision 6), so the 100 outfits are **100 Umas**: 76 characters
and 24 sisters (the Ranker's sisters, keyed `s<outfitId>`, with profiles of their own). All twenty written stories'
heroes are among them, with the same ids.

| What | Count |
|---|---|
| Outfits in the ten tiers | 100 (10 a tier) |
| Umas, so stories | 100: 76 characters + 24 sisters |
| Stories already written | 20 (19 racing drafts, 1 on the tournament shape) |
| New placeholders | 80 |

| Id | Call |
|---|---|
| SC1 | **The story is per Uma, not per outfit:** 100 stories, each Uma with one outfit in the ten tiers; her tier and batch are that outfit's. Her outfits outside the tiers are listed on her card |
| SC2 | **The cast comes from the live Ranker:** a read-only pull of its plan and profiles (`gs://uma-platform-content/ranker/`, scoped to `CLOUDSDK_ACTIVE_CONFIG_NAME=default` and the `uma-rpg` project, as `pnpm ranker:pull` does) builds a new private pack `ranker-<date>` with every cast outfit's face and art (from GameTora, as the SS import does) and the sisters' profiles, and records the Ranker's board revision. The 100 bosses of the `ss-2026-11-09` pack carry over until the boss approach is decided. A new Ranker pass is a new pull |
| SC3 | **Placeholders, a new first layer** below skeleton: every section of a bundle is present and marked to write (logline, bible, five chapters on the tournament shape, bosses "to be decided"), so the sandbox renders all 100 in full. The boss checks (SB3–SB5) don't apply to a placeholder |
| SC4 | **Batches are the tiers.** The Stories page groups the 100 by batch, T1 to T10, with filters for batch, tag and circle. The twenty written stories are kept as they are and picked up when their batch comes |

## 2. Three tag sets (SC5–SC10)

| Id | Call |
|---|---|
| SC5 | **One tag per set for every Uma** (a second only where a set clearly needs it), chosen from her real career (her races, rivals, family, how she ran and won) and her known character, each with a one-line reason. A sister's tags come from her Ranker profile and her sibling's career. Nothing is forced to a quota; the counts come after |
| SC6 | **The story class is flavour, and every one maps to the game:** a Way, its starting class (spec SP21, SP22) and, where one fits, a Tier 2 branch (uma-rpg's class-progression §7.2). All forty below are kept because each maps |
| SC7 | **Her Way comes from her class,** not her running style: chapter 1 starts in her class's Way's band-1 town (CM23, SB16), and the sandbox's running-style rule retires. The world pack's custom "How Umas fight" is rewritten: the Ways are callings, and a running style is only how she moves in a fight |
| SC8 | **Every personality maps to one of the game's eight face types** (D38: cheery, timid, serious, proud, laid-back, fiery, gentle, mischievous). A personality the research finds meaningful that no face carries is marked as a candidate for a new face set, for a later art request |
| SC9 | **Story types are the 13 themes** (SB7). A new one is added only if a career clearly needs it, and flagged in the counts |
| SC10 | **Tags live in one private file,** `content/stories/tags.json`: the three vocabularies with their mappings, and each Uma's three tags with their reasons. The sandbox checks it (every cast Uma tagged, every tag in its vocabulary) and shows the tags on cards, on a story's overview and on a Tags page |

### 2.1 Story classes: forty, each mapped to the game

The game's classes (spec §3, uma-rpg's class-progression): five Ways; eight starting classes; each class splits into
two Tier 2 branches. The flavour class names who she is in the story; the mapping says what she would play as.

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

| Face type (D38) | Personalities |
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
| SC11 | **Eight eras by an Uma's classic year** (her second season, as the circuit counts it, D48): the table below. A sister takes her sibling's era; her own "Age" stays flavour |
| SC12 | **Circles inside an era,** each Uma in one home circle of three to eight: a **house** (a family name), a **crop** (a classic year's rivals), a **stable** (a trainer or owner), a **field** (dirt, sprint, mile, stayers), or **sisters** (an Uma and her Ranker sisters) |
| SC13 | **Loose on purpose:** where an era or circle is too thin or too crowded, borderline Umas (careers across two eras, two houses) move to fill the hole. Every move is logged with its reason |
| SC14 | **A relationship** joins two cast Umas: a kind (rival, nemesis, friend, family: mother, daughter, sister, twin; stablemate, mentor and student, admirer, shared race), one line, a weight (major or minor), and a source: **real** (the race or fact, checked against public records, CM15) or **story** (ours). A real tie that runs through a non-cast Uma (the NPC board) is noted on the relationship, not drawn as a node |
| SC15 | **Inside the circle first,** then across circles for family and famous rivalries; about four to six an Uma, some 250–300 in all. The 25 crossings already written move into the same file |
| SC16 | **Relationships live in one private file,** `content/stories/relationships.json`: the eras, the circles and the relationships. The sandbox's Relationships page shows era boards, a graph per circle and each Uma's ties, and checks every Uma has one era and one circle and every relationship joins two cast Umas once |

| Era | Classic years | |
|---|---|---|
| E1 | to 1990 | The old guard |
| E2 | 1991–1994 | The early nineties |
| E3 | 1995–1999 | The late nineties |
| E4 | 2000–2004 | The early two-thousands |
| E5 | 2005–2008 | The late two-thousands |
| E6 | 2009–2013 | The golden years |
| E7 | 2014–2017 | The late tens |
| E8 | 2018 on | The new generation |

## 4. Counts (SC17–SC18)

| Id | Call |
|---|---|
| SC17 | **A Counts page:** Umas per class, per Way, per personality and face type, per story type, per era and per circle; every Uma ranked by her number of relationships (major and minor), the least connected flagged; candidates for new face sets listed |
| SC18 | **Balancing waits for your read** of the counts: new relationships, moves between circles, retags. No quotas before |

## 5. What stays and what waits (SC19–SC22)

| Id | Call |
|---|---|
| SC19 | **Nothing is deleted:** the twenty written stories stay as they are; the racing drafts stay archived (D48); every story is rewritten on the tournament shape when its batch comes |
| SC20 | **Bosses wait** (discussion only): the owner's idea is three unique bosses a story with shared fill-in bosses between, such as a small pool for chapter 1 that many Umas fight. Placeholders say "to be decided" |
| SC21 | **The game waits:** the game's Ways still come from running styles (CM3); adopting the class tags there is a later game packet, after the counts |
| SC22 | **Backups:** after each packet, `content/stories/` is copied to `gs://uma-platform-authoring/stories/` (the existing private authoring bucket, project `uma-platform-lm`; additive, nothing deleted). No new cloud resource; the cost is below |

| Piece | Size | Free tier | A month |
|---|---|---|---|
| Storage, `gs://uma-platform-authoring/stories/` | about 0.3 GB (two packs' images, the bundles and files) | 5 GB-months of Standard storage in some US regions; the bucket's own class and region decide | under $0.01 |
| Writes | a few hundred objects a backup | 5,000 Class A operations a month | $0 |

## 6. The steps

| Step | Packet | What | Who | Needs |
|---|---|---|---|---|
| SC-A | Q57 ✓ (D71) | The cast: the Ranker pull, the `ranker-<date>` pack, 80 placeholders, the batch view, the placeholder layer and its checks (SC1–SC4) | Claude | — ✓ |
| SC-B | Q58 ✓ (D72) | The three tag sets: the vocabularies with their mappings, 100 Umas tagged with reasons, the Ways from the classes, the Tags page (SC5–SC10) | Claude | — ✓ |
| SC-C | [Q59](../handoff/tasks/Q59-eras-circles-relationships.md) | Eras, circles and relationships, the Relationships page (SC11–SC16) | Claude | SC-A |
| SC-D | [Q60](../handoff/tasks/Q60-cast-counts.md) | The Counts page, then your read (SC17–SC18) | Claude, then you | SC-B, SC-C |

Q54 (wave 1 on the tournament shape) and Q55 (the world pack into the game) follow Q60, because a story's home region
now comes from her class tag.
