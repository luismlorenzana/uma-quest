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
| [The kingdom's stores](upkeep.md) ([desktop](upkeep.html)) | Rations and materials: what the road eats, what wears, what the walls need, and what feeds them |
| [The ten powers](foes.md) ([desktop](foes.html)) | The hooks and their answers, the bosses, fates and threads |
| [The look and the words](look.md) ([desktop](look.html)) | The title, the theme, and what Quest calls things |

- **A page opens with "The short answer":** what the system is and what it's for, in a few lines a player would understand. The
  detail comes after.
- **It cites the canon by path,** such as `games/quest/index.md` in uma-canon, and never copies canon or story text. Where they
  differ, the canon wins.
- **It changes in the same commit as the rule it describes.** There's no decision log.
- **Its desktop page is built:** `node docs/build.mjs`, or `node docs/rpg/build.mjs` for the battle. Commit both.

## Uma Design's numbers

uma-platform's **Uma Design** (signed in at https://uma-platform.web.app/design) charts each game's mechanics from numbers the
game exports, never typed by hand. `pnpm design:export` writes Quest's to `.cache/design/design.json` (ignored by git), and
uma-platform's `node tools/design/sync.mjs push` reads it from there.

- **What's in it:** charts computed from the real rules and the balance tests' bots, each with a stable id, its pillar, and the
  spec page its numbers come from: each Way at level 1, how often a road fight of five is won by how it's played, HP as the
  Crown's level grows, skill points for each skill, and how much a fight teaches against the road's rank
  ([the battle](rpg/definition.md)); what a fight costs in Vow; what comes at each post round by round, and how often the walls
  hold by where the Focus goes ([the siege](siege.md)). Life's tuning is null while Quest plays the shared table, from which
  uma-platform draws what time together fills, her road's pace and Life's simulator; Quest's own pace comes with
  [#174](https://github.com/luismlorenzana/uma-quest/issues/174), and the stores with
  [#175](https://github.com/luismlorenzana/uma-quest/issues/175).
- **Numbers and the rules' words only:** no story text and no names.
- **Where it's built:** `packages/rules/battle/design.ts`, and its test (`battle/design.test.ts`) holds every chart to its shape
  and its spec page to a file that exists. A packet that changes a number changes the chart with it; one that adds a mechanic
  worth seeing adds its chart there.

## Uma Design's screens

> Built with [#253](https://github.com/luismlorenzana/uma-quest/issues/253), from uma-platform's pillars call U1: Uma Design shows
> every one of the atlas's 26 screens (uma-platform's `docs/atlas/routes.json`) for each game.

uma-platform's design sync plays Quest the way CI does, `pnpm --filter web play --record <folder>`, and then its week's pass with
`--week`; each keeps a picture of every screen it reaches, named by the atlas's route. Pictures show art, so they stay out of git.

| How it's reached | Its routes |
|---|---|
| **uma-kit's playthrough**, from the title with a new save | `title`, `new-game`, `scene`, `fight`, `her`, `album`, `day`, `calendar`, `evening`, `journal`, `light`, `settings`, `menu`, `messages` and `road` (her road, on her page) |
| **Quest's own steps** (`apps/web/scripts/check-play.mjs`) | `travel` (the Map), `hub`, `place` (a town walked into), `chapters`, `chapters-hers` (her own chapter, more of `chapters`), `sheet` (**Battle** on her page: how she fights), `party` (the road's list, `rpg/road/free`: who fights), `run` (the road walked) and `siege` (the builder's link, `rpg/road?dev=1&jump=siege`, which walks the stand-ins' road to the walls; then `?dev=0` takes the builder's marks off) |
| **The week's pass** (`apps/web/scripts/week.mjs`), after the playthrough so its pictures join the record | `festival`, `date` and `ending` (her ending, replayed from the journal) |

**How she fights,** the **Battle** tab on her page (`apps/web/src/battle/HerBattle.tsx`), as the Farm has it: her Way and the kinds
she hits with, her post and move on the walls ([the siege](siege.md#the-five-on-the-walls)), the skills she knows, the Habits and
charms she wears, and her skill points still to spend. It reads her sheet from the pack, or the game's own stand-in sheet, and the
save. `scripts/atlas-routes.test.mjs` keeps every route named, and only atlas routes or more of one.
