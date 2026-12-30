# Uma Quest's specs

One page for each system: `docs/<system>.md`, with a desktop page beside it. Code and tests cite these pages by path, never a
record id.

| Page | What it settles |
|---|---|
| [The four pillars](pillars.md) ([desktop](pillars.html)) | Bonds, the place you run, the fight and the bigger mode, against the docs and the code, and M4's packets |
| [The week](life.md) ([desktop](life.html)) | The road, the days off, the evenings, and Vow's own pace |
| [Chapters](story.md) ([desktop](story.html)) | Starting choices, chapters and the calendar |
| [The map and the walk](world.md) ([desktop](world.html)) | Travel, places, doors and visits |
| [The battle](rpg/definition.md) ([desktop](rpg/definition.html), with a fight you can play) | Fights, foes, roads, towns, dungeons and castles |
| [The road](road.md) ([desktop](road.html)) | One five's road, as the game plays it: setting out, the road, the town and its cracks, the dungeon, up to the castle's gate |
| [The siege and the crowning](siege.md) ([desktop](siege.html)) | The castle held at five posts, each power's own siege, the five on the walls, the crowning at its seal-stone, and the Law its district lives with |
| [The seat and the realm](realm.md) ([desktop](realm.html)) | The Crown's table at the seat, what each kind of Law does, and the courts |
| [The ten powers](foes.md) ([desktop](foes.html)) | The hooks and their answers, the bosses, fates and threads |
| [The look and the words](look.md) ([desktop](look.html)) | The title, the theme, and what Quest calls things |

- **A page opens with "The short answer":** what the system is and what it's for, in a few lines a player would understand. The
  detail comes after.
- **It cites the canon by path,** such as `games/quest/index.md` in uma-canon, and never copies canon or story text. Where they
  differ, the canon wins.
- **It changes in the same commit as the rule it describes.** There's no decision log.
- **Its desktop page is built:** `node docs/build.mjs`, or `node docs/rpg/build.mjs` for the battle. Commit both.
