# The harvest

What the new Uma Quest keeps from the old one, until its packet picks it up ([#79](https://github.com/luismlorenzana/uma-quest/issues/79)).

**Nothing here is built, tested in CI or shipped.** The packet that takes a piece moves it into the new structure, checks it
against the spec and the canon, and deletes its folder. `harvest/` is empty by launch
([#92](https://github.com/luismlorenzana/uma-quest/issues/92)).

| Folder | What it is | Who takes it |
|---|---|---|
| [`rpg/`](rpg/README.md) | The fight, the road, the town and the dungeon, on the HD-2D stage | [#84](https://github.com/luismlorenzana/uma-quest/issues/84), then [#86](https://github.com/luismlorenzana/uma-quest/issues/86) |
| [`next/`](next/README.md) | The game's entry on the shared shell, its words, its icon and its sign-in config | [#80](https://github.com/luismlorenzana/uma-quest/issues/80) |

The rules they play are a real package, tested in CI: [`packages/rules`](../packages/rules/README.md).
