# @quest/rules

Uma Quest's own rules: pure, seeded and tested, with no I/O and no React. The spec is
[docs/rpg/definition.md](../../docs/rpg/definition.md), and the canon wins where they differ.

```ts
import { prepare, step, result } from '@quest/rules/battle'
```

- **A fight is an order and a list of moves.** The same two always make the same fight, so a save can hold one and a test can
  replay it. A move the rules won't take returns the same state, and `refusal` says why.
- **The road, the town and the cellar work the same way:** a map as data, a small plain state, and `roadStep`, `townStep` and
  `cellarStep`.
- `pnpm --filter @quest/rules test` runs it all, the bots' balance checks included.

## What's here, against the spec

| Section of the definition | Here | Still to build, in [#83](https://github.com/luismlorenzana/uma-quest/issues/83) unless it says otherwise |
|---|---|---|
| **The first ten minutes** | The three lessons, with moves refused until they're taught | The other four kingdoms' first foes |
| **Shields and Breaks**, **Focus** | Whole | One thing to settle, below |
| **Statuses, buffs and guarding** | Guard, Might and Soaked | Two more buffs, five more statuses |
| **The five Ways** | Each Way's first two skills, and Call a Friend | The other 29 skills, and Habits |
| **Sashes** | The kind of hit, the first two skills and the path action | |
| **Two hundred women, one sheet each** | Way, arm, art and Manner. An unknown id gets a sheet dealt from it | Gifts, leans, sheets from the pack |
| **Big moves** | | The Flourish, the party crown and the Crowned Strike |
| **Bonds in battle** | What a fight costs in Vow, and the moments it reports | The four perks |
| **The ten powers**, **Bosses** | | [#85](https://github.com/luismlorenzana/uma-quest/issues/85) |
| **The road** | One road: foes that see you, how a fight opens, a chest, a bad idea, a campfire | The talker ([#86](https://github.com/luismlorenzana/uma-quest/issues/86)) |
| **Towns and path actions** | One town of eight: five actions, both ways, the odds, Scandal, sashes, a shop, three cracks | More towns ([#86](https://github.com/luismlorenzana/uma-quest/issues/86)) |
| **Dungeons** | One of two floors and one trick, Patch up, and HP and SP that carry over | The third floor and the boss ([#86](https://github.com/luismlorenzana/uma-quest/issues/86)) |
| **Castles**, **Ten side by side** | | [#87](https://github.com/luismlorenzana/uma-quest/issues/87) |

**To settle against the canon in #83:** here every Heroine gains 1 Focus a turn once the Crown arrives. In the canon
(`games/quest/power.md`, "Shields, Breaks and Focus", and `games/quest/player.md`, "What you do") the player also chooses who
the Crown gives Focus to, and the foes go for the Crown. Neither is in these rules or in the definition yet.

`battle/contracts.ts` is a copy of the shapes the three games share, until the bar contract
([uma-platform #283](https://github.com/luismlorenzana/uma-platform/issues/283)) replaces it.
