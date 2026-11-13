# Live packets

One packet per piece of work, self-contained, kept until the work lands; then it's deleted and its row leaves the
[roadmap](../roadmap.md). Start a worker (Claude or ChatGPT) with uma-platform's
[master prompt](https://github.com/luismlorenzana/uma-platform/blob/main/docs/handoff/master-prompt.md) and name the packet:
"Take Q62". New packets are written from the roadmap ahead of their milestone; the next new id is Q90.

## M1: a new game, start to finish, ready for content

| Id | Packet | Who | Waits on |
|---|---|---|---|
| Q62 | [Story packs: content lands in the game as data](Q62-story-packs.md) | Claude | — |
| Q64 | [A new game: the title, the opening, Choose five](Q64-new-game.md) ([design](../design/new-game.md)) | Claude | Q62 |
| Q85 | [Recruiting the cast from the world map](Q85-recruitment.md) | Claude | Q62, Q64 |
| Q86 | [Enemies land as data](Q86-enemies-land-as-data.md) | Claude | — |
| Q63 | [Chapters and the quest log](Q63-chapters-and-quest-log.md) | Claude | Q62 |
| Q65 | [Sound](Q65-sound.md) | Claude, the owner's picks | — |
| Q66 | [Settings](Q66-settings.md) | Claude | Q64 |
| Q67 | [Dev surfaces out of the way](Q67-dev-surfaces.md) | Claude | — |
| Q68 | [The field party at its size](Q68-field-party-size.md) | uma-platform session (A) · Claude (B) | — |

## Content lanes (landing all along)

| Id | Packet | Who | Waits on |
|---|---|---|---|
| Q88 | [For the story session: the cast file](Q88-story-cast-file.md) | The story session | — |
| Q87 | [For the story session: the opening](Q87-story-opening.md) | The story session | — |
| Q89 | [For the story session: chapters into the game](Q89-story-chapters.md) | The story session | — |
| Q55 | [The world pack into the game](Q55-world-pack-into-the-game.md) | Claude | The owner's approval of the names |
| Q16 | [The baseline enemies, end to end](Q16-baseline-enemies.md) | uma-platform session (A) · ChatGPT (B) · Claude (C) | — |
| Q39 | [The enemy pipeline](Q39-enemy-pipeline.md) | Claude in a uma-platform session | Q16 |
| Q34 | [Band 1's enemies, batch by batch](Q34-band-1-enemies.md) | ChatGPT | Q39 |
| Q25 | [Band 1's encounters](Q25-band-1-encounters.md) | Claude | Q86, Q16 part C |
| Q46 | [Adult keys, batch 3](Q46-adult-keys-batch-3.md) | ChatGPT | — |
| Q61 | [Adult weapons for every kind](Q61-adult-weapons.md) | uma-platform session (A) · Claude (B) | B: Q46 batch 3 |

## The story session's own notes

Not requirements from the game: the story session keeps, changes or drops them.

| Id | Note |
|---|---|
| Q40 | [Careers](Q40-careers.md) |
| Q54 | [Wave 1 on the tournament shape](Q54-wave-1-tournament-shape.md) |

The roadmap's other items (M2–M4) become packets here before their milestone starts.
