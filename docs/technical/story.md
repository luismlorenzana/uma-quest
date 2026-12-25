# The story

> As built, 2026-11-13. How chapters are written and played: the script format, the story pack, the scene runner, the
> stand-in chapter, and the story in the save. Written stories are private content; git holds only the format and a stand-in chapter with
> no story in it. The story's place in the game is in [game.md](../game.md#the-story). Visual page:
> [previews/story.html](previews/story.html).

## The short answer

- **A chapter is scenes, and a scene is steps:** a line, an emote with its bubble, a walk, a facing, a camera beat, a
  wait, a flag. Scenes are data, parsed strictly in `@quest/domain` (`story/script.ts`).
- **Speakers are outfit ids.** Their names and portraits come from master data at run time: the character's English name
  and the outfit's bust beside the text box.
- **The stand-in chapter** plays end to end in the Warrior town and its forest: opening scenes in town, the forest, its
  boss in floor 5's boss room, closing scenes back in town. It is the only chapter in the game.

## The script format

| Step | Fields | Plays as |
|---|---|---|
| `narrate` | text (≤ 160 characters) | The text box with no portrait or name |
| `line` | speaker, text (≤ 160 characters) | The text box with her portrait and name; a tap, Space or Enter moves on |
| `emote` | actor, `emote` and/or `bubble` | She turns to the camera, her bubble shows over her head, and she plays the emote (format.md §7.4) |
| `walk` | actor, tile | She walks there in a straight line |
| `face` | actor, front/back/left/right | She turns |
| `camera` | tile or `null`, ms | The camera pans there and holds; `null` pans back to the leader. Reduced motion cuts instead |
| `wait` | ms | A pause |
| `flag` | flag, set | Sets or clears a story flag in the save, at once |

Stories are drafted and played first in the [Story Sandbox](../design/story-sandbox.md), which also tries eight steps
the runner doesn't play yet (title, narrate, thought, flashback, letter, choice, boss, stage).

**Emotes and bubbles:** `nod`, `surprise` (`!`), `laugh` (`♪`), `sad` (`…`), `angry` (anger), `wave`; a step may name
any of uma-art's eight bubbles instead or as well (`!`, `?`, `…`, `♪`, sweat, anger, heart, `zzz`), drawn at one texel
a device pixel. A stand-in set without the emote shows the bubble and pauses.

**A scene** has its place (a town or dungeon id), a **trigger** (`talk` at a town marker, `arrive` in the place, `boss`
before the dungeon's boss fight), the flags it **needs** and those that must be clear (**unless**), and its **cast**:
everyone who speaks or acts, each placed on a tile when the scene starts or left where she stands.

**A chapter** names its lead, town, dungeon and boss, and three flags: the one that **opens** it, the one that **ends**
it, and the one the game sets when its **boss** falls. The parser refuses unknown steps and keys, speakers outside the
cast, repeated scene ids, and flags no scene sets.

## The story pack

Story content lands in the game as data while it's written, with no app release: a **story pack** in the private
content bucket, served at `/api/content/story/…` to the signed-in player.

| File | Holds | Read by | Placeholder |
|---|---|---|---|
| `story/index.json` | Which files hold which slots, each with its size and SHA-256 (`schema: 1`, `builtAt`, `cast`, `opening`, `world`, `chapters`) | `parseStoryIndex`, strictly: an unreadable index skips the pack whole | No pack |
| `story/cast.<hash16>.json` | The travelers the game offers: `outfitId` and `way` needed; `name`, `startClass`, `intro`, `waitsAt`, `recruit`, `sameAs` optional | `parseCast` | The ten known travelers |
| `story/opening.<hash16>.json` | The opening's scenes | `parseOpening` | Three narrated lines |
| `story/world.<hash16>.json` | Place names (`places: { <id>: { name, about? } }`) | `parseWorldNames` | The game's own names |
| `story/chapters/<id>.<hash16>.json` | One chapter each ([Q89](https://github.com/luismlorenzana/uma-quest/issues/73)) | Listed now; played by [Q63](https://github.com/luismlorenzana/uma-quest/issues/74) | "Not written yet" |

- **The web reads it once a session** (`apps/web/src/story/pack.ts`): the index, then each file through the content
  client, which checks its hash. `castOf`, `openingOf` and `placeNameOf` answer each slot with the pack's content or its
  placeholder. The test room's **Story pack** page lists what landed and every problem.
- **Forgiving by design** (`packages/domain/src/story/pack.ts`): only the index is strict. A bad cast entry, a bad optional
  field or an unreadable step is skipped and named; the rest of the file still lands. Steps are read by `looseSteps`:
  `kind` or the sandbox's `t`, extra keys ignored, a line or narration longer than 160 characters split at sentence ends
  (`splitText`), and a step the game doesn't play yet played as narration when it has text, skipped when it hasn't.
- **Building and publishing:** `pnpm stories:export-game` writes the pack into the ignored `content/story/` (served as is by
  the local API) from the Story Sandbox's files: the newest cast pack's heroes with their Way and starting class from
  `tags.json` (a sister's own name from the pack), plus `game/cast.json` (extras by hero or outfit id), `game/opening.json` and
  `game/world.json` as the story session writes them, and the chapters: every chapter the story session marks `scripted` in
  its bundle, written as Q89's file (the Story Sandbox's SB34), plus any `game/chapters/*.json` written by hand. `pnpm stories:publish-game` uploads it to
  `gs://uma-quest-content/story/` like the key pack: hash-named files never overwritten, the index last with no-cache,
  read back (on Windows through `gcloud.cmd`). Either session can run them; the story session decides when.
- **Live since 2026-11-13:** the cast (all 100 travelers, each with an intro, a recruit line and her starting class) and
  the opening (seven narrated lines at Concord). The place names too (all 76, approved by the owner, with an epithet, an
  about and the circuit's tourneys on the towns that hold them), read but not on screen until the game session builds
  [Q55](https://github.com/luismlorenzana/uma-quest/issues/74); chapters wait for
  [Q63](https://github.com/luismlorenzana/uma-quest/issues/74).

## The scene runner

`apps/web/src/story/runner.ts` plays a scene's steps in order on the stage engine: everyone becomes a puppet (the party
stops following, townsfolk stop strolling), and at the end the leader leads again from where she stands, the others
falling in behind. **Skip** plays the rest at once (walks land, beats cut, lines pass) and still sets every flag.

## The stand-in chapter

`packages/domain/src/story/stand-in.ts` — *Chapter 1 (stand-in)*, the Warrior (106801) leading. Generic text, no story.

| Scene | Where, when | What happens | Sets |
|---|---|---|---|
| `opening` | The Warrior town: **Talk** to the townsperson by the well, before the chapter opens | She waves and tells of trouble in the forest; the lead is surprised, then agrees to go; the camera pans to the south gate and back | `stand-in.opened`: the chapter is **open** |
| `guardian` | The forest: walking into the boss on floor 5, once the chapter is open | The lead, the Mage and the Healer face the forest guardian (the stand-in boss) | `stand-in.boss-met`; then the fight |
| (the fight) | — | The boss beaten while the chapter is open | `stand-in.boss` |
| `closing` | The Warrior town: arriving, with the boss beaten | The townsperson walks over, glad; a laugh, a heart, a wave | `stand-in.done`: the chapter is **done** |

## The world map

**A screen, not a walked field:** the world's disc of 25 zones round the Hub, its places, travel, the zone sheets and the
party picker ([game.md](../game.md#the-world)). The forest's sheet shows an open run's floor, or the chapter waiting
there. Leaving a dungeon comes here, and so does a town's south gate.

## In the save (save v4)

`story: { flags, places }`: every flag set and the places reached (the Warrior town, `warrior-1`, from the start; each
other place once visited). **A chapter's state is read from its flags** (`chapterState`): done once its ending flag is
set, open once its opening one is; v3's `chapters` became exactly that. Character chapters will keep their flags per
lead, as `<outfitId>/<flag>` . Beside it, `gold`, the `bag` and each party's leader
([architecture.md](architecture.md#the-save)).
