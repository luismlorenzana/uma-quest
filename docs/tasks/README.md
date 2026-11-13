# Live packets

One packet per piece of work, self-contained, kept until the work lands; then it's deleted and its row leaves the
[roadmap](../roadmap.md). Start a worker (Claude or ChatGPT) with uma-platform's
[master prompt](https://github.com/luismlorenzana/uma-platform/blob/main/docs/handoff/master-prompt.md) and name the packet:
"Take Q16". New packets are written from the roadmap ahead of their milestone; the next new id is Q85.

| Id | Packet | Milestone | Who | Waits on |
|---|---|---|---|---|
| Q16 | [The baseline enemies, end to end](Q16-baseline-enemies.md) | M1 | uma-platform session (A) · ChatGPT (B) · Claude (C) | — |
| Q39 | [The enemy pipeline](Q39-enemy-pipeline.md) | M1 | Claude in a uma-platform session | Q16 |
| Q34 | [Band 1's enemies, batch by batch](Q34-band-1-enemies.md) | M1 | ChatGPT | Q39 |
| Q25 | [Band 1's encounters](Q25-band-1-encounters.md) | M1 | Claude | Q16 part C |
| Q61 | [Adult weapons for every kind](Q61-adult-weapons.md) | M1 | uma-platform session (A) · Claude (B) | B: Q46 batch 3 |
| Q46 | [Adult keys, batch 3](Q46-adult-keys-batch-3.md) | M5 (feeds Q61) | ChatGPT | — |
| Q54 | [Wave 1 on the tournament shape](Q54-wave-1-tournament-shape.md) | M2 | Claude | Q60 |
| Q55 | [The world pack into the game](Q55-world-pack-into-the-game.md) | M2 | Claude | The owner's approval of the names |
| Q40 | [Careers](Q40-careers.md) | Story groundwork | Claude | — |
| Q59 | [Eras, circles and relationships](Q59-eras-circles-relationships.md) | Story groundwork | Claude | — |
| Q60 | [The counts](Q60-cast-counts.md) | Story groundwork | Claude, then the owner | Q59 |

The roadmap's other items (Q62–Q84) become packets here before their milestone starts.
