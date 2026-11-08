# Q12 — The town, the story runner and the world map

**uma-quest · Claude · L · Needs: Q5 ✓, Q6 ✓, Q15 (the town kit; the stand-in until then), uma-platform UA10 (three
townsfolk), UA8 (bubbles) · Unblocks: Q13**

## Why

The slice's loop starts and ends in town (CM10): the Warrior region's inner town with its inn and shop and townsfolk, a
chapter that opens with scenes there, the world map to the dungeon, the chapter's boss in the boss room, and closing
scenes back in town. This packet brings the town, the scene runner that plays a chapter's scripts, the world map, and a
stand-in chapter in git.

## Context (read first)

- [first-slice.md](../../design/first-slice.md): Q12, R13–R16, N3, N7, N11, SL5.
- [campaign.md](../../design/campaign.md): CM10, CM16 (scripts as data, private stories), CM17 (the scene runner), CM21,
  CM22 (towns), CM24 (the world map), CM26 (the lead's boss in the boss room).
- [kits.md](../../design/kits.md) §7 (the town format), [world.md](../../game/world.md), [sprites.md](../../game/sprites.md).
- uma-platform's format.md §7.4 (emotes, bubbles) and §7.5 (the townsfolk profile).

## Decisions made

- **Requirements covered:** **R13** (a town from its kit with an inn, a shop with DN14's three consumables, townsfolk
  walking), **R14** (a scene runner for scripts as data: speaker id, line, emote, camera beat, walk-to and flag changes,
  with the speaker's portrait from master data by the text box), **R15** (a world map: the town and its dungeon, tap to
  travel to a reached place), **R16** (one stand-in chapter: opening scenes, travel, the dungeon, its boss in the boss
  room, closing scenes and flags), N3, N7, N11.
- **The town:** a `TownDesign` for the Warrior region's inner town, built by Q5's builder from the town kit (Q15 pinned on
  release; the stand-in until then). **Inn:** rest (HP and MP full, the party revived) and the party's order (who leads).
  **Shop:** DN14's tonic, party meal and revive, bought with the run's stand-in gold until Q17's economy; stock saved.
  **Townsfolk:** UA10's three (103301, 112001, 109801) loaded like the travelers, walking the design's paths.
- **The scene runner (CM17):** a script is JSON in a schema with its parser and tests in `@quest/domain` (CM16): steps of
  `line` (speaker outfit id, text), `emote` (a format emote: `nod`, `surprise`, `laugh`, `sad`, `angry`, `wave`, with its
  bubble), `walk` (an actor to a tile), `face`, `camera` (pan to a tile, hold), `wait`, and `flag` (set or clear). The text
  box shows the speaker's **portrait** from master data's art index and her **name from master data** at run time (CM16,
  SL5); a scene turns a speaker to the camera before she emotes (format.md §7.4). Reduced motion skips camera pans.
- **The world map (CM24):** a simple screen of places (the town, the forest dungeon), tap a reached place to travel there.
- **The stand-in chapter (SL5):** generic text in git, speakers named by outfit id, no story content; its boss is Q16's
  monster in floor 5's boss room (CM26). Flags mark its steps; finishing sets the chapter done.
- **Save v3 (SL11):** story flags, chapter progress, reached places, the shop's stock and gold. v2 migrates; tests.

## Do

1. The script schema and parser; save v3 and its migration; tests.
2. The town scene: inn, shop, townsfolk; the scene runner with portraits, emotes and bubbles; the world map.
3. The stand-in chapter end to end with Q11's dungeon.
4. The manual: town.md, story.md. Push, watch.

## Done when

- The stand-in chapter plays from the town's marker to the closing scenes.
- Its scenes show portraits, emotes and bubbles, and set their flags.

## Deliver

Commit to `main` (`feat(town): …`), delete this packet, add a Done row in [the handoff](../README.md) with the workflow
link, and log the packet's D-decision (fetch `main` first).
