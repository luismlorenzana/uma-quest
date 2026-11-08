# The uma-quest manual

What the game **is**, as built and as it runs on https://uma-quest.web.app. Every packet that ships a rule writes or
updates its page in the same commit. There are no game rules yet: the stage arrives with Q4.

| Page | What | Since |
|---|---|---|
| [architecture.md](architecture.md) ([page](previews/architecture.html)) | The app as built: pages, the save and how it syncs, sign-in, updates, deploys, local setup | Q14 |

Specs and intent live in [docs/design/](../design/). Where they differ from this manual, the manual and the code win.

## How these docs stay true

- **Lists are generated from the code** once there are rules, as in uma-rpg's manual: a renderer writes each block
  between `<!-- live:<key> -->` and `<!-- /live -->`, a test fails on a stale page, and `pnpm docs:update` rewrites
  them.
- **Hand-written parts** change in the same commit as the code they describe.
- **Original-game content stays out:** no outfit, character or scenario names from master data, and no franchise cast.
