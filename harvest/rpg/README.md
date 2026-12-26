# The road's screens

The road, the town and the brewery under it, on uma-stage's look path. They play the rules in
[`packages/rules/battle`](../../packages/rules/README.md) and work nothing out for themselves.

**Taken by** [#86](https://github.com/luismlorenzana/uma-quest/issues/86). The fight they lead to is in the app already, in
[`apps/web/src/battle`](../../apps/web/src/battle/README.md) ([#84](https://github.com/luismlorenzana/uma-quest/issues/84)).

| File | What it is | Section of [the definition](../../docs/rpg/definition.md) |
|---|---|---|
| `RoadScreen.tsx`, `walk.ts`, `stage/RoadStage.ts`, `stage/country.ts` | The road, with foes that see you | The road |
| `TownScreen.tsx`, `town-walk.ts`, `stage/TownStage.ts`, `stage/town.ts` | The town, and picking who steps up | Towns and path actions |
| `CellarScreen.tsx`, `cellar-walk.ts`, `stage/CellarStage.ts`, `stage/cellar.ts` | Two floors and the wet floor trick | Dungeons |
| `hands.tsx`, `stroll.ts`, `prowl.ts`, `stage/wander.ts`, `Corner.tsx` | The stick, the buttons, walking in line, and being noticed | Walking around |
| `RpgScreen.tsx` | The whole road in order, from the first fight to the boss's door | A road, from start to finish |
| `stage/figures.ts` | Stand-in figures, drawn in code. The fight draws everybody from sprite sets instead, and so should these | How it's built |
| `words-*.ts` | Stand-in lines, by key. The story's own replace them, from the pack | |
| `rpg.css` | The road's, the town's and the cellar's styles are `.rd`, `.tn` and `.cl`. The fight's (`.rf`) are here only because those lean on them | |
| `contracts.ts`, `names.tsx`, `dev/` | How they stood in for the shell. The shell does all of it now | |

**What moved into the app with the fight, and what it's called there**

| Was | Is |
|---|---|
| `Fight.tsx`, `StoryBattle.tsx`, `director.ts`, `words.ts`, `marks.tsx`, `sound.ts` | The same names, in `apps/web/src/battle/`. `Fight` takes a running fight from the save and what the pack says, not an order and a script |
| `stage/theatre.ts`, `stage/sparks.ts`, `stage/street.ts`, `stage/FightStage.ts` | The same names, in `apps/web/src/battle/stage/`. An actor is a `Fighter` from a sprite set (`stage/fighters.ts`): `add(id, drawn, home, height)`, and `show` takes a pose |
| `FightStage`'s `place` | A function that builds the set: `place: () => buildCountry(…)`. The street is what it builds when there's none |
| The pie, the towels, the eel and the barrels | All there, in the fight |

**Good to know**
- **Not here:** the boss's door, the road's talker, and sound. Sound is parked
  ([uma-platform #253](https://github.com/luismlorenzana/uma-platform/issues/253)).
- **A place you walk is uma-stage's `PlaceView` now** ([uma-platform #281](https://github.com/luismlorenzana/uma-platform/issues/281)), which
  came after these. The packet decides what of these screens it still needs.
- **The brewery's fights have the Crown's light,** and its screens should show it.
- **The owner hasn't signed off the look on a phone** ([uma-platform #247](https://github.com/luismlorenzana/uma-platform/issues/247)).
