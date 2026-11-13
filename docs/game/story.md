# The story

> **Status: 2026-11-09, Q12 (D23); the story in save v4 (Q20, D31).** How chapters are written and played, and the world
> map: the script format, the scene runner, the stand-in chapter, and the story in the save. Written stories are private content (CM16); git holds only the
> format and a stand-in chapter with no story in it. Visual page: [previews/story.html](previews/story.html).

## The short answer

- **A chapter is scenes, and a scene is steps** (CM17): a line, an emote with its bubble, a walk, a facing, a camera
  beat, a wait, a flag. Scenes are data, parsed strictly in `@quest/domain` (`story/script.ts`).
- **Speakers are outfit ids.** Their names and portraits come from master data at run time (CM16, SL5): the character's
  English name and the outfit's bust beside the text box.
- **The stand-in chapter** plays end to end: opening scenes in town, the forest, its boss in floor 5's boss room, closing
  scenes back in town (CM10, CM26).

## The script format

| Step | Fields | Plays as |
|---|---|---|
| `line` | speaker, text (≤ 160 characters) | The text box with her portrait and name; a tap, Space or Enter moves on |
| `emote` | actor, `emote` and/or `bubble` | She turns to the camera, her bubble shows over her head, and she plays the emote (format.md §7.4) |
| `walk` | actor, tile | She walks there in a straight line |
| `face` | actor, front/back/left/right | She turns |
| `camera` | tile or `null`, ms | The camera pans there and holds; `null` pans back to the leader. Reduced motion cuts instead |
| `wait` | ms | A pause |
| `flag` | flag, set | Sets or clears a story flag in the save, at once |

Stories are drafted and played first in the [Story Sandbox](../design/story-sandbox.md) (D36), which also tries eight steps the runner doesn't play yet (title, narrate, thought, flashback, letter, choice, boss, stage).

**Emotes and bubbles:** `nod`, `surprise` (`!`), `laugh` (`♪`), `sad` (`…`), `angry` (anger), `wave`; a step may name
any of uma-art's eight bubbles instead or as well (`!`, `?`, `…`, `♪`, sweat, anger, heart, `zzz`). Bubbles are uma-art
**2.22.0** (UA8), drawn at one texel a device pixel. A stand-in set without the emote shows the bubble and pauses.

**A scene** has its place (a town or dungeon id), a **trigger** (`talk` at a town marker, `arrive` in the place, `boss`
before the dungeon's boss fight), the flags it **needs** and those that must be clear (**unless**), and its **cast**:
everyone who speaks or acts, each placed on a tile when the scene starts or left where she stands.

**A chapter** names its lead, town, dungeon and boss, and three flags: the one that **opens** it, the one that **ends**
it, and the one the game sets when its **boss** falls. The parser refuses unknown steps and keys, speakers outside the
cast, repeated scene ids, and flags no scene sets.

## The scene runner

`apps/web/src/story/runner.ts` plays a scene's steps in order on the stage engine: everyone becomes a puppet (the party
stops following, townsfolk stop strolling), and at the end the leader leads again from where she stands, the others
falling in behind. **Skip** plays the rest at once (walks land, beats cut, lines pass) and still sets every flag.

## The stand-in chapter

`packages/domain/src/story/stand-in.ts` — *Chapter 1 (stand-in)*, the Warrior (106801) leading. Generic text, no story.

| Scene | Where, when | What happens | Sets |
|---|---|---|---|
| `opening` | Town: **Talk** to the townsperson by the well, before the chapter opens | She waves and tells of trouble in the forest; the lead is surprised, then agrees to go; the camera pans to the south gate and back | `stand-in.opened`: the chapter is **open** |
| `guardian` | The forest: walking into the boss on floor 5, once the chapter is open | The lead, the Mage and the Healer face the forest guardian (Q16's boss, CM26) | `stand-in.boss-met`; then the fight |
| (the fight) | — | The boss beaten while the chapter is open | `stand-in.boss` |
| `closing` | Town: arriving, with the boss beaten | The townsperson walks over, glad; a laugh, a heart, a wave | `stand-in.done`: the chapter is **done** |

## The world map

**A screen, not a walked field** (CM24), now the world's disc of 25 zones round the Hub (Q22): its places, travel, the
zone sheets and the party picker are in [map.md](map.md). The forest's sheet shows an open run's floor, or the chapter
waiting there. **Leave the forest** comes here, and so does the town's south gate.

## In the save (save v4)

`story: { flags, places }` (Q20): every flag set and the places reached (the Warrior town, `warrior-1`, from the start;
the forest, `warrior-1a`, once visited). **A chapter's state is read from its flags** (`chapterState`): done once its
ending flag is set, open once its opening one is; v3's `chapters` became exactly that. From Q30 a character chapter's
flags are kept per lead, `<outfitId>/<flag>` (SP65). Beside it, `gold`, the `bag` and each party's leader
([architecture.md](architecture.md#the-save)).
