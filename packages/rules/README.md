# @quest/rules

Uma Quest's own rules: pure, seeded and tested, with no I/O and no React. The spec is
[docs/rpg/definition.md](../../docs/rpg/definition.md), and the canon wins where they differ.

```ts
import { prepare, step, result } from '@quest/rules/battle'
```

- **A fight is an order and a list of moves.** The same two always make the same fight, so a save can hold one and a test can
  replay it. A move the rules won't take returns the same state, and `refusal` says why.
- **Everything about the five is in the order** (`QuestOrder`): their sheets, the Crown's level, what each has learned and wears, how
  they are, their bonds and who came along.
- **What hasn't been taught isn't there.** An encounter's `allows` lists the moves it knows. A Gift, a ring or the Crown's light only
  exists in a fight that lists it, so a lesson never has to hide anything. On top of that, an order's `taught` (`lessons.ts`) says
  how far the player's got, and the fight refuses anything later, a foe's hook included (QR33). The save keeps the furthest lesson.
- **The road, the town and the cellar work the same way:** who's there as data, a small plain state, and `roadStep`, `townStep` and
  `cellarStep`. `trip.ts` is a five's road whole, as one piece of the save ([docs/road.md](../../docs/road.md)): `tripStep`,
  `tripOrder` for a fight on it, and the `rpg` module's `rpg/set-out`, `rpg/trip` and `rpg/road-fight`. Where they stand is the
  app's, in uma-stage's place format.
- `pnpm --filter @quest/rules test` runs it all, the bots' balance checks and 80 random fights included.

## The files of a fight

| File | What |
|---|---|
| `battle.ts` | `prepare`, `step`, `result` and `again`: rounds, turns and foes' moves |
| `blows.ts` | What a blow does, either way: damage, Breaks, statuses, friends who step in |
| `acts.ts` | What each move does: attacks, skills, Flourishes, the Crown's light, the strike and the party crown |
| `moves.ts` | `refusal` says why not, `movesOf` lists every move she has, and `actorOf` says whose turn it is |
| `skills.ts`, `gifts.ts`, `habits.ts`, `kinds.ts`, `sheets.ts` | The data: forty skills, 25 Gifts, 15 Habits, and a Heroine's sheet, dealt or read from the pack |
| `numbers.ts` | Every number, in one place |
| `encounters.ts`, `foes.ts` | Who's there and how she thinks. `road.*` has each power's road fight, `boss.*` a lead foe by her slot, and `yard.*` the training yard, where the numbers are checked |
| `powers.ts`, `hooks.ts` | The ninety slots and a lead foe's sheet; how each hook catches somebody, and how it lets go |
| `advice.ts` | A sensible move: Auto, and the one that glows after two losses. `{ big: true }` plays the big moves too |
| `narrator.ts` | Which moment gets the storyteller's line. The words are the story's |
| `follow.ts` | The screen's copy of a fight, moved on one event at a time. A test plays 22 kinds of fight at random and checks it always ends where the rules did, so nothing on the screen is ever worked out twice |
| `rpg.ts` | The fight in the save, as the shell's module `rpg`: begun, moved, tried again and told once. `encounterFor` says which fight a story's word means. Each five's road is in it too |
| `road.ts`, `town.ts`, `cellar.ts`, `trip.ts` | A road: the three screens out of town and the talker, the town and its cracks, the dungeon's three floors, the castle's two bosses (the bridge at the gate and the five's Lieutenant on the throne, changed by the cracks), and all of it as one trip |
| `siege.ts` | The castle siege: five posts, the waves and what the cracks do to them, the Crown's Focus, holding, the castle's power at the walls by its own hook (`roundOf`, `WALLS`), and the five on the walls: each Way's wall move and their lit perks (`MOVES`, `ON_THE_WALLS`) |
| Ten side by side, the wall | In the battle itself (`battle.ts`): the second row, tagging in and stepping in, and a crowned castle's gate with its own HP. The fights are `ten.<herald>,<lieutenant>,<lieutenant>` and `defend.<kingdom>` (`encounters.ts`) |
| `roads.ts`, `lessons.ts` | Each kingdom's road as data (its powers, its cracks, its dungeon's trick), and the order things are taught in |
| `growth.ts` | What a skill costs to learn, what a won fight pays, the Crown's level and a road's rank, and which Habits she may wear |
| `smith.ts` | The armoury's grades, everybody's, and what each does and costs; the six charms, two worn each |
| `bots.ts` | Careless and careful players, for the tests |

## What's here, against the spec

| Section of the definition | Here | Still to build |
|---|---|---|
| **The first ten minutes** | The three lessons, with moves refused until they're taught, and each kingdom's first foe | |
| **The battle, moment by moment** | **Whole:** the order, shields and Breaks, Focus, the Crown's light, buffs, six statuses, guarding, and which moment the narrator tells | |
| **The five Ways, sashes and Habits** | **Whole:** forty skills, fifteen Habits, five sashes | |
| **Big moves** | **Whole:** the Flourish, the Crowned Strike, and the party crown, which comes with the crowning and counts once a road | |
| **Two hundred women, one sheet each** | **Whole:** Way, arm, art, Gift, Manner and build, read from the pack or dealt | Their real sheets, from the story |
| **Bonds in battle** | **Whole:** the four perks as the shared contract lights them, what a fight costs, and the moments it reports | |
| **Growing, spending and resting** | One level that fights raise, faster on a road ahead of it; skill points paid once a fight; skills learned at their prices and Habits worn, all in the save; **the armoury** (ten kinds of hit and armour, grades 1 to 10) and **six charms**, two worn each, bought from any road's smith and kept in the save; the road's gold, food and free rest | |
| **Losing, and how hard it is** | **Whole:** the same fight again, paid for once, Kindly, and How She Tells It: a boss's second trick sooner, at three-quarters of her health, and foes a twentieth harder ([#173](https://github.com/luismlorenzana/uma-quest/issues/173)) | |
| **The ten powers**, **Bosses** (`docs/foes.md`) | **Ten hooks,** a road fight for each, the ninety slots, fates and threads, the first release's four bosses, a bridge for every kingdom, a fight for all fifty Lieutenants, the dungeon's boss with a boss's rules, a pair's Herald with both Lieutenants against ten side by side, and a crowned castle's wall | The other lead foes, as their stories are written. Queens |
| **A road, from start to finish** | **One road a five** ([#86](https://github.com/luismlorenzana/uma-quest/issues/86), [#87](https://github.com/luismlorenzana/uma-quest/issues/87)): the road, the town and the dungeon to the castle's gate, the bridge, the siege, the throne room's Lieutenant, the crowning and its Law, each fight paid once | More roads |
| **The road** | Three screens: groups in the way and out of it, how a fight opens, the talker, a chest, a bad idea, a campfire | |
| **Towns and path actions** | One town of eight: five actions, both ways, the odds, Scandal, sashes, a shop, three cracks | More towns, for more roads |
| **Dungeons** | Three floors and one trick, taught, twisted and used by the boss; Patch up, the kettle before the boss, and HP and SP that carry over | |
| **Castles** | **The siege** (`siege.ts`): five posts, waves shown before they land, the Crown's Focus, the cracks, holding wins, each power's own siege by its hook ([#167](https://github.com/luismlorenzana/uma-quest/issues/167)), and the five's wall moves and bonds on the walls ([#168](https://github.com/luismlorenzana/uma-quest/issues/168)). The crowning and a castle's Law in the trip ([docs/siege.md](../../docs/siege.md)) | The castle defended later in the story, the party crown once a road, and a crowned castle's home |
| **Ten side by side** | | Sister fives against a Herald, with slice 3's story |
