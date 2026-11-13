# The uma-quest manual

What the game **is**, as built and as it runs on https://uma-quest.web.app. Every packet that ships a rule writes or
updates its page in the same commit. The stage and the test room are in (Q4) and the fight engine's rules (Q8); rooms and towns from kits (Q5); batch 1's travelers walk them (Q6); fights draw (Q9); dungeons are generated (Q10) and played as runs (Q11); the town, the story and the world map, saved as save v3 (Q12); save v4 with travelers, parties and growth after every win (Q20).

| Page | What | Since |
|---|---|---|
| [architecture.md](architecture.md) ([page](previews/architecture.html)) | The app as built: pages, the save (v4: travelers, parties and their runs, the dungeons, gold, the bag, the story) and how it syncs, sign-in, updates, deploys, local setup | Q14, Q11, Q12, Q20 |
| [stage.md](stage.md) ([page](previews/stage.html)) | The 3D stage: the turned stage, the camera and pixels, the controls, battery saver, measured plays, the test room | Q4 |
| [world.md](world.md) ([page](previews/world.html)) | How rooms and towns are built from designs and kits, the light and effects, walking, the test room and test town | Q5 |
| [sprites.md](sprites.md) ([page](previews/sprites.html)) | The travelers on the stage: loading batch 1, the atlas player, faces and blinks, facings, single file, tint and shadow | Q6 |
| [dungeons.md](dungeons.md) ([page](previews/dungeons.html)) | Playing a run (the danger meter, Encounters, visible foes, growth after each win, Springs, waystones and wipes, chests, the Party sheet, Auto-explore, the run in save v4); how the five floors are generated from a dungeon's one seed, what each holds, the forest's designs, front walls; band 1's ten dungeons and each biome's designs | Q10, Q11, Q20, Q24 |
| [town.md](town.md) ([page](previews/town.html)) | The towns: the Warrior town (the inn, the shop, the townsfolk, the gate) and band 1's other five (the Hub's lodge and register board, each town's design and kit) | Q12, Q23 |
| [story.md](story.md) ([page](previews/story.html)) | Chapters as data: the script format, the scene runner, portraits, emotes and bubbles, the stand-in chapter, the world map, the story in save v4 | Q12, Q20 |
| [fights.md](fights.md) ([page](previews/fights.html)) | The fight engine: a round, carried HP (DN12), healing outside a fight (DN13), every event the screen draws, the screen and its pause, the adult travelers and their key pack, and what was copied from uma-rpg | Q8, Q9, Q45 |
| [economy.md](economy.md) ([page](previews/economy.html)) | What a run pays (gold by foe level, materials, first clears, claims and registers, Sweeps) and what's spent (armor by grade, weapon raises, the exchange, the shop's tabs, the Bag) | Q26, Q29 |
| [growth.md](growth.md) ([page](previews/growth.html)) | Growth spent: JP into Class Ranks and her Way's classes, equipped skills and slots, class change at an inn, the traveler sheet's five tabs, the level-up toast | Q28 |
| [parties.md](parties.md) ([page](previews/parties.html)) | The roster (who travels, her Way and character) and the party menu at every inn: up to 20 parties, the one-character and one-healer rules, the lodge, disbanding | Q27 |
| [map.md](map.md) ([page](previews/map.html)) | The world map: the 76 places (levels, biomes, weapon kinds), the disc, zone sheets, travel, the party picker, routes by place id | Q22 |
| [album.md](album.md) ([page](previews/album.html)) | The Album moved to the Uma Platform app's Character Art; what stays here (the key pack, its stills, the source-art archives) | Q52, Q56 |

Specs and intent live in [docs/design/](../design/). Where they differ from this manual, the manual and the code win.

## How these docs stay true

- **Lists are generated from the code** once there are rules, as in uma-rpg's manual: a renderer writes each block
  between `<!-- live:<key> -->` and `<!-- /live -->`, a test fails on a stale page, and `pnpm docs:update` rewrites
  them.
- **Hand-written parts** change in the same commit as the code they describe.
- **Original-game content stays out:** no outfit, character or scenario names from master data, and no franchise cast.
