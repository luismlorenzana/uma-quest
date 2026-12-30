# The fight on the screen

Every fight [the rules](../../../../packages/rules/README.md) have, on uma-stage's look path, as
[the definition](../../../../docs/rpg/definition.md) says ("The screen, on a phone", "Camera, hits and sound", "The first fight"). The
rules decide what happens. This decides how it looks, how long it takes and what the storyteller says.

| File | What |
|---|---|
| `extension.tsx` | How the shell finds it: the rules' slice of the save, and the fight a scene opens |
| `StoryBattle.tsx` | A scene's `battle` step. `Fought` is the same for anything else that opens a fight, such as the road: a word, who's in it, and what to do after |
| `Fight.tsx` | The stage and what's over it, for one try |
| `director.ts` | Plays the rules' events in order: what the stage does, what's popped on the hit, and which line is said |
| `Overlay.tsx`, `about.ts`, `marks.tsx`, `battle.css` | The order, the foes' shields and intents, the cards, the commands, and what a held finger says |
| `lines.ts`, `words.ts` | Who says what. The pack's lines first, by the ids listed at the top of `lines.ts`, then the game's own |
| `stage/FightStage.ts` | Every movement, on the HD-2D stage. `theatre.ts` is the camera and time, `street.ts` her street, `covers.ts` what each kingdom's first foe hides behind |
| `stage/fighters.ts` | Anybody, from a sprite set in uma-stage's format. Stand-in Art draws the sets; a published one goes through the same door |
| `stage/FlatStage.ts` | The same fight with no WebGL. Tests play on it, and so does a phone that can't draw the other |

**To add…**

| | |
|---|---|
| **an event** | `follow.ts` in the rules, then a case in `director.ts`. The compiler lists what's missing |
| **a big move** | A `Raised` in `director.ts`, and what it looks like in `FightStage`: `raises`, `holds`, `lands`, and `lets` for when it's stopped |
| **a place** | A function that builds a `FightSet`, given to `FightStage` as `place`. A road's places are `stage/sets.ts`'s `setFor` |
| **a line** | `words.ts`, under its moment. In the pack it's the story lane's |

**Look at any fight:** `pnpm --filter web dev`, start a game, then `/rpg/fight/<encounter>?dev=1`, such as `first.corvenna`, `road.five`,
`yard.eight` or `boss.bridge` (`packages/rules/battle/encounters.ts` has them all). In development `questFight` in the console is the
director, and `questFight.stage.speed = 6` hurries it. Add `&place=dungeon&kingdom=sunreach` (or `road`, `town`, `castle`, and any
kingdom) to see it in front of that place's backdrop, from `stage/sets.ts`. Without `?dev=1` the address goes home, so no player lands
there.
