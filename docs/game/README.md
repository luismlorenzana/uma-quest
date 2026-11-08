# The uma-quest manual

What the game **is**, as built and as it runs on https://uma-quest.web.app. Every packet that ships a rule writes or
updates its page in the same commit. The stage and the test room are in (Q4) and the fight engine's rules (Q8); rooms and towns from kits (Q5); batch 1's travelers walk them (Q6).

| Page | What | Since |
|---|---|---|
| [architecture.md](architecture.md) ([page](previews/architecture.html)) | The app as built: pages, the save and how it syncs, sign-in, updates, deploys, local setup | Q14 |
| [stage.md](stage.md) ([page](previews/stage.html)) | The 3D stage: the turned stage, the camera and pixels, the controls, battery saver, measured plays, the test room | Q4 |
| [world.md](world.md) ([page](previews/world.html)) | How rooms and towns are built from designs and kits, the light and effects, walking, the test room and test town | Q5 |
| [sprites.md](sprites.md) ([page](previews/sprites.html)) | The travelers on the stage: loading batch 1, the atlas player, faces and blinks, facings, single file, tint and shadow | Q6 |
| [dungeons.md](dungeons.md) ([page](previews/dungeons.html)) | How a dungeon's five floors are generated from a seed, what each holds, the forest's designs, front walls | Q10 |
| [fights.md](fights.md) ([page](previews/fights.html)) | The fight engine: a round, carried HP (DN12), healing outside a fight (DN13), every event the screen draws, and what was copied from uma-rpg | Q8 |

Specs and intent live in [docs/design/](../design/). Where they differ from this manual, the manual and the code win.

## How these docs stay true

- **Lists are generated from the code** once there are rules, as in uma-rpg's manual: a renderer writes each block
  between `<!-- live:<key> -->` and `<!-- /live -->`, a test fails on a stale page, and `pnpm docs:update` rewrites
  them.
- **Hand-written parts** change in the same commit as the code they describe.
- **Original-game content stays out:** no outfit, character or scenario names from master data, and no franchise cast.
