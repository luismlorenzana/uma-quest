# The road's screens

The fight, the road, the town and the brewery under it, on uma-stage's look path. They play the rules in
[`packages/rules/battle`](../../packages/rules/README.md) and work nothing out for themselves.

**Taken by** [#84](https://github.com/luismlorenzana/uma-quest/issues/84) (the fight), then
[#86](https://github.com/luismlorenzana/uma-quest/issues/86) (the road, the town and the dungeon). The first fight is also what
[#90](https://github.com/luismlorenzana/uma-quest/issues/90) measures.

| File | What it is | Section of [the definition](../../docs/rpg/definition.md) |
|---|---|---|
| `Fight.tsx`, `marks.tsx` | The ribbon, the narrator, shields and weaknesses, the cards, and the commands you slide up on to add Focus | The screen, on a phone |
| `director.ts` | Plays the rules' events in order, on the stage, in words and in sound | Camera, hits and sound |
| `stage/FightStage.ts`, `stage/theatre.ts`, `stage/sparks.ts` | A fight's figures, camera and effects | Camera, hits and sound |
| `StoryBattle.tsx`, `extension.tsx`, `contracts.ts` | How a story scene opens a fight, and how the shell finds these screens. In the app it's `apps/web/src/battle/extension.tsx`, which the game picks up by itself | How it's built |
| `names.tsx` | Gives the fight her real name, from the pack: wrap the extension in `withNames` | How it's built |
| `RoadScreen.tsx`, `walk.ts`, `stage/RoadStage.ts`, `stage/country.ts` | The road, with foes that see you | The road |
| `TownScreen.tsx`, `town-walk.ts`, `stage/TownStage.ts`, `stage/town.ts` | The town, and picking who steps up | Towns and path actions |
| `CellarScreen.tsx`, `cellar-walk.ts`, `stage/CellarStage.ts`, `stage/cellar.ts` | Two floors and the wet floor trick | Dungeons |
| `hands.tsx`, `stroll.ts`, `prowl.ts`, `stage/wander.ts` | The stick, the buttons, walking in line, and being noticed | Walking around |
| `RpgScreen.tsx` | The whole road in order, from the first fight to the boss's door | A road, from start to finish |
| `stage/street.ts` | Her street, for the first fight | The first ten minutes |
| `stage/figures.ts` | Stand-in figures, drawn in code | How it's built |
| `words*.ts` | Stand-in lines, by key. The story's own replace them, from the pack | The narrator |
| `dev/` | A page that opens any piece: `?start=road`, `gate`, `town`, `cellar` or `eel`, or `?battle=opening` | |

**What it needs**
- `react`, `three` 0.187, and `@luismlorenzana/uma-stage` 0.10.0 for `uma-stage/look`.
- From the old app, nothing.
- `rpg.css` reads the shell's theme tokens (`--ue-*`), with its own fallbacks.

**What the rules have changed since** ([#83](https://github.com/luismlorenzana/uma-quest/issues/83))
- More Might is a `shift` event now, with the stat and the rounds left. It was `might`.
- New events: the Crown's light (`light`, `gives`, `knocked`, `kept`), `trouble` and `cleared` for statuses, `covers`, `follows` and `sends`
  for bonds, `ring`, `stand`, `miss`, and more in `types.ts`. A foe's `skip` has five reasons.
- New moves: `crown`, `flourish`, `strike` and `party-crown`. `movesOf` lists what she can do, and `cueOf` picks the narrator's moment.
- After a loss, `again(fight)` gives the next order. The brewery's fights have the Crown's light, so its screens need it too.

**Good to know**
- **Not here:** the boss, the road's talker, and sound. Sound is parked
  ([uma-platform #253](https://github.com/luismlorenzana/uma-platform/issues/253)), so `sound.ts` holds only the names.
- **Its 24 tests passed and it type-checked** when it moved, on 26 December 2026. They need Vitest and an alias for
  `@quest/rules`, nothing else.
- **The owner hasn't signed off the look on a phone** ([uma-platform #247](https://github.com/luismlorenzana/uma-platform/issues/247)).
