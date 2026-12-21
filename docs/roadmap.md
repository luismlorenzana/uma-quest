# The roadmap: from sandbox to a full game

> **2026-11-13.** Where uma-quest stands, what "a full game" means for it, and the work in order. The game as it plays today is
> [game.md](game.md); each piece of work becomes a packet in [tasks/](tasks/README.md) before it starts. Visual page:
> [roadmap.html](roadmap.html).

## Elarion edition

The canon cutover starts at Mirrorgate with a new Crownbearer save and Aldenmark’s Two Banks chapter lineage. [Q99](tasks/Q99-elarion-canon-cutover.md) tracks the independent opening, media, save, and hosted gates. [Q100](tasks/Q100-elarion-first-two-parties.md) covers the first two Aldenmark parties from personal openings through daily dates and personal endings.

The previous Elarion development route began in Flintmere. It tests the whole route from a fixed five’s personal openings through four acts, including castle projects, company orders, defense and an attack on the source. The title opens both the Flintmere fixture and selected authored releases through the [versioned campaign reader](technical/elarion-release.md).

The Two Banks fixture plays two independent sister districts, their shared mission, and Crownwheel dates that feed Vow into combat. The Juniper fixture covers [district recruitment, earned courtship, and reserve formation](technical/elarion-contacts.md). The next step is the accepted QS1 content and standard Art cutover ([Q97](tasks/Q97-elarion-authored-cutover.md)). The [Quest standard art cutover and retirement](tasks/Q98-quest-standard-art-retirement.md) coordinates the shared art handoff separately. Follow with one kingdom, then the five kingdom campaigns and the First Hall. The remainder of this roadmap describes the Concord edition.

## Where it stands

uma-quest is past the engine and the slice. **Band 1's world is built and every system a player touches works**: travel,
towns, ten dungeons, fights, growth, parties, classes, skills, the shop and the smith, the save and its sync. What makes it
a sandbox is what still stands in for content and polish:

| Sandbox today | Why it's a sandbox |
|---|---|
| A new account starts with batch 1 already in a party | There's no opening, no choice of party and no way to grow the roster |
| Stand-in foes in every dungeon | No dungeon has its own cast, art or weaknesses yet |
| One stand-in chapter | The story isn't in the game, and there's no path for it to arrive |
| No title, no sound, no settings | It opens on Home with sync details, and it's silent |
| The test room, `?debug`, the measured play | Development tools sit beside the game |
| Band 1 only | Bands 2–5 (Lv 11–50) are on the map, closed |
| Unmeasured numbers | Prices, pay and EXP come from the design and have never been tuned on real play |

## What "a full game" means here

**A complete, polished private game, not a public release.** The cast, names and art derive from the original game's
master data, which stays private (the repo, the content bucket and the owner-only sign-in exist for that). A public
release would need an original cast, original art and names, and a legal read, which is a different project; it's listed
as an option at the end, not planned.

So "full" means **complete** (five bands to Lv 50, all 25 towns and 50 dungeons, the whole cast of 100 recruitable),
**a game, not a tool** (a title, a lean opening, sound, settings, no developer surfaces in the way), **tuned** (numbers
from measured play), **dependable** (saves that never lose progress, error reports, backups, release notes), and
**playable by invited players** if the owner wants, still private.

## The principle: the game is complete, and content lands into it

Story is written long-form and enemy art takes a while, so **the game is built whole first, on plain placeholders, and
content lands into it as data while it's played**. Nothing waits on content, and no content waits on a release.

| Content | Who makes it | What stands in until it lands | How it lands |
|---|---|---|---|
| **The cast** (the 100 travelers, their Ways, starting classes, intros, where they wait) | The story session | The ten travelers the game knows | `cast.json` in the story pack |
| **The opening** | The story session | Three plain narrated lines | `opening.json` in the story pack |
| **Chapters, scenes, recruit lines** | The story session | "Not written yet" in the quest log; one plain line on recruiting | Files in the story pack, one a chapter |
| **Place names** | The story session, the owner's approval | "Mage 3 town", "Mage 3, Lv 21" and band 1's working names | `world.json` in the story pack: all 76 approved and live since 2026-11-13, with the circuit's tourneys; on screen once the game session builds [Q55](tasks/Q55-world-pack-into-the-game.md) |
| **Enemies** (each dungeon's cast and its art) | uma-platform session · ChatGPT | Stand-in foe cards on every slot, fighting at full strength | Pools and enemy keys as published data ([Q86](tasks/Q86-enemies-land-as-data.md)) |
| **Traveler art** (field sprites, adult keys) | ChatGPT | A stand-in figure on the field; master data's bust in menus | Master data's sprites and the private key pack, by outfit id |

**Landing rules,** the same for every lane:
- **Read at run time and checked.** A file that doesn't parse is skipped and named in the dev log; it never breaks the
  game or a save. What landed shows the next time the app opens.
- **Stable ids carry progress.** The save keeps only ids (a chapter's id, an outfit, a place, a flag), so content can be
  rewritten without touching a save. A chapter changed after it was played stays played.
- **Story unlocks story, never mechanics.** Chapters, scenes, intros, lines and names arrive; levels, travel, the
  roster, fights and growth never wait on them.

## The milestones

```
M1 A new game, start to finish ──► M2 The whole world ──► M3 Tuned ──► M4 Release quality
   opening, Choose five, recruiting,    bands 2–5 on           measured play,   budgets, ops, invited
   story packs, enemies as data,        placeholders,          balance to       players, accessibility,
   chapters, title, sound, settings     the ladder's top       Lv 50            releases

Content lands all along: the cast, the opening, chapters, names, enemies, traveler art
```

Each milestone ends with a phone play by the owner. Its packets are written before it starts; when a piece lands, its row
leaves this page and [game.md](game.md) describes it.

### M1: a new game, start to finish, ready for content

The goal: a new save opens on a title, plays a lean opening, chooses five of the whole cast, recruits the rest from the
map, and every story and enemy slot is in place to fill. **Built:** the story pack (its index, cast, opening and names,
checked as they load, each slot with its placeholder, and the sandbox's export and publish) a new game's title,
opening and Choose five, and recruiting the cast from the world map ([game.md](game.md#starting-out),
[recruiting](game.md#travelers-and-the-roster), [the story pack](technical/story.md#the-story-pack)).

| Id | Work | Who | Needs |
|---|---|---|---|
| [Q86](tasks/Q86-enemies-land-as-data.md) | **Enemies land as data:** every dungeon's encounter slots and pools read at run time, stand-in cards until each enemy's keys are published, no app release per batch | Claude | — |
| [Q63](tasks/Q63-chapters-and-quest-log.md) | **Chapters and the quest log:** the game plays any chapter in the story pack (its lead, its places, its boss), flags per lead, the quest log with "not written yet" | Claude | — |
| [Q65](tasks/Q65-sound.md) | **Sound:** a music bed per place type and effects, cheap, original or freely licensed; a volume setting | Claude (code), the owner (picks) | — |
| [Q66](tasks/Q66-settings.md) | **Settings:** sound, encounters, sweeps, battery saver, reduced motion, text speed, account and sync, in one screen | Claude | — |
| [Q67](tasks/Q67-dev-surfaces.md) | **Dev surfaces out of the way:** the test room and `?debug` only for development builds or behind an owner switch | Claude | — |
| [Q68](tasks/Q68-field-party-size.md) | **The field party at its size:** the stage draws as many walkers as the party has (a "Both apps" request to uma-stage) | uma-platform session, then Claude | — |

### M2: the whole world, on placeholders

The goal: Lv 1–50 playable end to end, every town and dungeon present, filled as content lands.

| Id | Work | Who |
|---|---|---|
| Q73 | **Six biome kits** the outer zones need (cavern, highlands, snowfield, desert, volcano, sky), code-drawn | Claude in a uma-platform session |
| Q74 | **Room designs** for the six biomes, each generator sound on 500 seeds | Claude |
| Q75 | **Twenty towns** on the region kits: designs, townsfolk, generic lines | Claude |
| Q76 | **Forty dungeons:** their data and encounter slots, on stand-in foes until their casts land | Claude |
| Q77 | **The class ladder's top:** branches at Rank 20 (swapped free at an inn) with skills at 20, 30 and 40, capstones and masteries at 50, for all eight classes | Claude |

### M3: tuned

| Id | Work | Who |
|---|---|---|
| Q70 | **Measured play:** the owner's play recorded (runs already record themselves), the numbers written up | Claude, the owner |
| Q71 | **Band 1's balance set** from those numbers: pay, prices, EXP, foe strength; the balance bar re-held | Claude |
| Q79 | **Balance to Lv 50:** the bar held at every band, prices and pay re-measured | Claude, the owner |

### M4: release quality

| Id | Work |
|---|---|
| Q80 | **On-device budgets:** frame rate, load times, battery per ten minutes and memory on the owner's phone, held in CI where it can be |
| Q81 | **Errors and alerts:** client error reports, API alerts, a weekly backup of every save, a restore drill |
| Q82 | **Invited players** (if wanted): an allowlist beside the owner, each with their own save, private content still behind sign-in, a free-tier cost table first |
| Q83 | **Accessibility:** text size, contrast, reduced motion everywhere, touch targets of 44 pt |
| Q84 | **Releases:** a version on the title, release notes per deploy, a rollback path |
| Q72 | **Parcels from uma-farm:** the accept list below, applied to the bag once a day, through uma-post when uma-farm ships it |

## Content, landing all along

| Lane | Who | Packets |
|---|---|---|
| **The story pack:** the cast, the opening, chapters, recruit lines | The story session, entirely its own call | What the game reads: the cast file and the opening (**landed 2026-11-13:** all 100 travelers, each with an intro, a recruit line and her starting class, and the opening at Concord), [Q89](tasks/Q89-story-chapters.md) chapters. Q69 marks the first chapters playing in the game, Q78 the climb's chapters through Lv 50 |
| **Names** | The story session writes them, the owner approves (all 76 approved, 2026-11-13); the game session shows them | [Q55](tasks/Q55-world-pack-into-the-game.md) (game code) |
| **Enemies** | uma-platform session · ChatGPT · Claude | [Q16](tasks/Q16-baseline-enemies.md), [Q39](tasks/Q39-enemy-pipeline.md), [Q34](tasks/Q34-band-1-enemies.md), [Q25](tasks/Q25-band-1-encounters.md) |
| **Traveler art** | ChatGPT; a uma-platform session | [Q46](tasks/Q46-adult-keys-batch-3.md), [Q61](tasks/Q61-adult-weapons.md), and uma-platform's sprite batches |

### The story session's own

**World building, backgrounds and the stories themselves belong to the story session.** The game sets no requirements on
how a story is built: much of what it writes may never appear in the game, and it informs the lines that do. The game
asks only for the few files it reads, and each of those packets says what's needed at a minimum and that everything else
is the story's call. The story session's earlier notes ([Q40](tasks/Q40-careers.md) careers, [Q54](tasks/Q54-wave-1-tournament-shape.md)
the tournament shape) are its own to keep, change or drop. Q89's story side is built: a chapter the story session marks
`scripted` goes to the game as Q89's file (the Story Sandbox's SB34), and [Q91](tasks/Q91-wave-1-chapter-1s.md) writes
wave 1's chapter 1s first, 1068's before the rest. The cast, its tags, eras, circles and relationships are already
in the Story Sandbox ([story-cast.md](design/story-cast.md)).

## The design still to build

The game's defaults, so nothing waits on the retired spec. Where a story pack sets otherwise, the pack wins.

- **Chapters:** a chapter belongs to one traveler and plays only while she leads the active party; levels are suggested,
  never locked; a traveler's next chapter waits only for her previous one. When the lead's chapter is set in a dungeon,
  its boss replaces the dungeon's resident boss. Other party members stay silent unless the chapter gives them lines.
- **The quest log** is worked out, never stored: each member's next chapter, where it is and its suggested level, or
  "not written yet", and why it waits (another member leads, the previous chapter isn't done).
- **Bands 2–5** follow the world's rules already in the game: levels, kinds and biomes by zone; materials of grade 2*b* − 1
  and 2*b*; armor to G2*b* in band *b*'s towns.
- **The ladder's top:** the branch at Rank 20 is one of the class's two, with +15% on its weapon group's kinds, its weapon
  set and its first class skill; skills at 30 and 40; the capstone and mastery at 50.
- **Parcels from uma-farm, the accept list (final):** uma-quest takes only `tonic` (10 a day), `party-meal` (5 a day) and
  `revive` (3 a day), each its own cap group, with uma-quest's own effects. Never weapon materials, gold or gear. About
  1,060 gold of items a day at shop prices: help for a new player, never a replacement for play.

## What the owner does

Only what needs hands: a phone play at the end of each milestone, reading what the story session asks to be read,
approving art looks, and the sound picks (Q65).

## An option, not planned: a public release

Possible only with an original cast: original characters and outfits in place of master data's, original art for every
traveler and townsperson, the game's own name and look, no franchise terms, and a legal read before anything is public.
The engine, the world, the rules and the tools carry over; the cast, the art and the stories don't.
