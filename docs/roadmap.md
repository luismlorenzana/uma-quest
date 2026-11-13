# The roadmap: from sandbox to a full game

> **2026-11-13.** Where uma-quest stands, what "a full game" means for it, and the work in order. The game as it plays today is
> [game.md](game.md); each piece of work becomes a packet in [tasks/](tasks/) before it starts. Visual page:
> [roadmap.html](roadmap.html).

## Where it stands

uma-quest is past the engine and the slice. **Band 1's world is built and every system a player touches works**: travel,
towns, ten dungeons, fights, growth, parties, classes, skills, the shop and the smith, the save and its sync. What makes it
a sandbox is what still stands in for content and polish:

| Sandbox today | Why it's a sandbox |
|---|---|
| Stand-in foes in every dungeon | No dungeon has its own cast, art or weaknesses yet |
| One stand-in chapter | The story, the game's reason to travel, isn't in the game |
| No title, no first-run, no sound | It opens on Home with sync details; nothing teaches it; it's silent |
| The test room, `?debug`, the measured play | Development tools sit beside the game |
| Unmeasured numbers | Prices, pay and EXP come from the design and have never been tuned on real play |
| Band 1 only | Bands 2–5 (Lv 11–50) are on the map, closed |
| Ten travelers | The roster is two a Way of the hundred planned |

## What "a full game" means here

**The call: a complete, polished private game, not a public release.** The cast, names and art derive from the original
game's master data, which stays private (the repo, the content bucket and the owner-only sign-in exist for that). A
public release would need an original cast, original art and names, and a legal read, which is a different project; it's
listed as an option at the end, not planned.

So "full" means:

1. **Complete:** five bands to Lv 50, all 25 towns and 50 dungeons with their own foes, the story's chapters, the roster
   filling to 100 as art lands.
2. **A game, not a tool:** a title, a first run that teaches by playing, sound, settings, and no developer surfaces in
   the player's way.
3. **Tuned:** numbers set from measured play, a balance bar held by tests at every band.
4. **Dependable:** saves that never lose progress, error reports, alerts, backups, a release process with notes.
5. **Playable by invited players** (an allowlist beside the owner) if the owner wants, each with their own save, still
   private.

## The milestones

```
M1 Out of the sandbox ──► M2 Band 1, complete and tuned ──► M3 Bands 2–5, to Lv 50 ──► M4 Release quality ──► M5 The cast (ongoing)
   foes, story, title,        wave 1's chapter 1s,             20 towns, 40 dungeons,       on-device budgets,        waves 2–20,
   sound, settings            measured play, balance           branches, chapters 2–5        ops, invited players      roster to 100
```

Each milestone ends with a phone play by the owner. Packets are written ahead, one milestone at a time; ids continue
from Q62. When a piece lands, its row leaves this page and [game.md](game.md) describes it.

### M1: out of the sandbox

The goal: a new save opens on a title, plays band 1 against real foes with sound, and nothing on screen is a tool.

| Id | Work | Who | Needs |
|---|---|---|---|
| [Q16](tasks/Q16-baseline-enemies.md) | The forest's cast end to end: format and master data (A), drawn (B), fought (C) | uma-platform session · ChatGPT · Claude | — |
| [Q39](tasks/Q39-enemy-pipeline.md) | The enemy pipeline: stages, gates, batch tools and templates | Claude in a uma-platform session | Q16 |
| [Q34](tasks/Q34-band-1-enemies.md) | Band 1's other nine casts, in batches through the pipeline | ChatGPT | Q39 |
| [Q25](tasks/Q25-band-1-encounters.md) | Every band-1 dungeon's encounters: slots, dealt weaknesses, pools | Claude | Q16 part C |
| Q62 | **Chapters as private content:** chapter files in the content bucket, served to the signed-in player, flags kept per lead | Claude | — |
| Q63 | **The quest log:** each member's next chapter, its town and suggested level, and why it waits | Claude | Q62 |
| Q64 | **Title and first run:** a title screen (Continue, New game, Settings), Home's sync details moved to Settings, a first run that walks the Warrior town and the forest with short prompts | Claude | — |
| Q65 | **Sound:** a music bed per place type (town, dungeon, fight, victory) and effects for steps, menus, hits, breaks and level-ups; cheap, original or freely licensed; a volume setting | Claude (code), the owner (picks) | — |
| Q66 | **Settings:** sound, encounters, sweeps, battery saver, reduced motion, text speed, account and sync, in one screen | Claude | Q64 |
| Q67 | **Dev surfaces out of the way:** the test room and `?debug` only in development builds or behind an owner switch; the measured play kept for battery checks | Claude | — |
| Q68 | **The field party at its size:** the stage draws as many walkers as the party has (a "Both apps" request to uma-platform's uma-stage) | uma-platform session, then Claude | — |
| [Q61](tasks/Q61-adult-weapons.md) | Every weapon kind on its own pose in fights | uma-platform session · Claude | [Q46](tasks/Q46-adult-keys-batch-3.md) |

### M2: band 1, complete and tuned

The goal: band 1 plays as the finished game will, with wave 1's chapter 1s and numbers set from real play.

| Id | Work | Who | Needs |
|---|---|---|---|
| [Q54](tasks/Q54-wave-1-tournament-shape.md) | Wave 1's stories on the tournament shape | Claude | The owner's read of the counts |
| [Q55](tasks/Q55-world-pack-into-the-game.md) | The world pack's town and dungeon names and descriptions into the game | Claude | The owner's approval of the names |
| Q69 | **Wave 1's five chapter 1s** in the game: private scripts, each opening and closing in its town with its dungeon's boss | Claude | Q62, Q25, Q54 |
| Q70 | **Band 1 measured:** the owner's play of the chapter 1s recorded (runs already record themselves), the numbers written up | Claude, the owner | Q69 |
| Q71 | **Band 1's balance set:** pay, prices, EXP and foe strength from Q70's numbers; the balance bar re-held | Claude | Q70 |
| Q72 | **Parcels from uma-farm:** the accept list below, applied to the bag once a day, through uma-post when uma-farm ships it | Claude | uma-farm's parcels |

**Story groundwork,** beside M1 and M2, in the Story Sandbox: the story cast (the Ranker's 100 Umas), its three tag sets
and its eras, circles and relationships are in ([story-cast.md](design/story-cast.md)); next are [Q40](tasks/Q40-careers.md)
careers, and the balancing pass once the owner has read the counts (the sandbox's Counts page, with a recommendation for each
imbalance). The cast gives each Uma her Way through her story class; when chapters reach the game (Q62), the roster
takes its Ways from there.

### M3: bands 2–5, to Lv 50

The goal: the whole climb for wave 1, Lv 1–50.

| Id | Work | Who |
|---|---|---|
| Q73 | **Six biome kits** the outer zones need (cavern, highlands, snowfield, desert, volcano, sky), code-drawn | Claude in a uma-platform session |
| Q74 | **Room designs** for the six biomes, each generator sound on 500 seeds | Claude |
| Q75 | **Twenty towns** on the region kits: designs, townsfolk, lines | Claude |
| Q76 | **Forty dungeons' data and encounters**, band by band, with their enemy batches | Claude · ChatGPT |
| Q77 | **The class ladder's top:** branches at Rank 20 (swapped free at an inn) with skills at 20, 30 and 40, capstones and masteries at 50, for all eight classes | Claude |
| Q78 | **Wave 1's chapters 2–5,** private, one band each | Claude |
| Q79 | **Balance to Lv 50:** the bar held at every band, prices and pay re-measured | Claude, the owner |

### M4: release quality

The goal: the game a player can trust, on the phone it's played on.

| Id | Work |
|---|---|
| Q80 | **On-device budgets:** frame rate, load times, battery per ten minutes and memory, measured on the owner's phone with a set bar, held in CI where it can be |
| Q81 | **Errors and alerts:** client error reports, API error alerts, a weekly backup of every save, a restore drill |
| Q82 | **Invited players** (if wanted): an allowlist beside the owner, each with their own save, private content still behind sign-in, a free-tier cost table first |
| Q83 | **Accessibility:** text size, contrast, reduced motion everywhere, every control reachable by touch targets of 44 pt |
| Q84 | **Releases:** a version on Home, release notes per deploy, a rollback path |

### M5: the cast (ongoing)

Waves 2–20: each wave five travelers (one a Way) drawn as sprites and adult keys, and each new character's five chapters
written, read by the owner before they're scripted. The roster grows to 100, 65 characters' stories in all. Art batches
continue through uma-platform's pipeline ([Q46](tasks/Q46-adult-keys-batch-3.md) is the current one).

## The design still to build

The rules the milestones carry, so nothing waits on the retired spec:

- **Stories:** every character has five chapters, chapter *n* suggested for band *n* (Lv 10*n* − 9 to 10*n*). A chapter runs
  only while its traveler leads; levels are suggested, never locked; chapter *n* + 1 waits only for chapter *n*. A
  character's outfits share her story, each on her own progress, and two of them never travel together. Scenes speak
  with the story's own cast; other party members stay silent. Every story is on the tournament shape: no racing, each
  real race a tourney under its name, fought through a dungeon.
- **Chapter bosses:** when the lead's chapter is set in a dungeon, its boss replaces the dungeon's resident boss.
- **The quest log** is worked out, never stored: each member's next chapter, its town and suggested level, and why it waits
  (another member leads, an outfit of her rival travels with the party, or the previous chapter isn't done).
- **Bands 2–5** follow the world's rules already in the game: levels, kinds and biomes by zone; materials of grade 2*b* − 1
  and 2*b*; armor to G2*b* in band *b*'s towns.
- **The ladder's top:** the branch at Rank 20 is one of the class's two, with +15% on its weapon group's kinds, its weapon
  set and its first class skill; skills at 30 and 40; the capstone and mastery at 50.
- **Parcels from uma-farm, the accept list (final):** uma-quest takes only `tonic` (10 a day), `party-meal` (5 a day) and
  `revive` (3 a day), each its own cap group, with uma-quest's own effects. Never weapon materials, gold or gear. About
  1,060 gold of items a day at shop prices: help for a new player, never a replacement for play.

## What the owner does

Only what needs hands: a phone play at the end of each milestone, reading each story layer before the next is written,
approving names (Q55) and art looks, and the sound picks (Q65).

## An option, not planned: a public release

Possible only with an original cast: original characters and outfits in place of master data's, original art for every
traveler and townsperson, the game's own name and look, no franchise terms, and a legal read before anything is public.
The engine, the world, the rules and the tools carry over; the cast, the art and the stories don't.
