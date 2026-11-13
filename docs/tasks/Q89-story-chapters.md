# Q89 — For the story session: chapters into the game

**Content lane · the story session · S · Needs: nothing on the game side (the story pack carries them; Q63 plays them)**

> **This is the game's side only.** It says what a chapter file must name so the game can place and play it. How many
> chapters a traveler has, what happens in them, who appears, how long they run and how they connect are the story
> session's call. World building and backgrounds that never appear in a chapter are welcome and need nothing from the
> game.

## Why

Chapters are written long-form and should reach the game one at a time, in any order, while it's played. The game shows
"not written yet" for any chapter it doesn't have, so nothing waits.

## What the game reads

One file per chapter in the story pack (`chapters/<chapterId>.json`), in the script format the sandbox writes:

| Field | Needed? | What the game does with it |
|---|---|---|
| `id` | **Needed** | A stable id; progress is kept by it, so a rewritten chapter keeps its progress |
| `lead` | **Needed** | The outfit id whose chapter it is; it plays while she leads the active party |
| `order` | **Needed** | Its place in her chapters (1, 2, …); her next chapter waits only for the one before |
| `scenes` | **Needed** | The scenes, each with its place, its trigger (talk, arrive, boss) and its steps |
| `title` | Optional | Shown in the quest log |
| `town`, `dungeon` | Optional | Where it opens and where it goes; the quest log points there. A dungeon is any of the 50 (`<region>-<band>a` or `b`) |
| `boss` | Optional | The enemy that takes the dungeon's boss room while the chapter is open; else the dungeon's own boss |
| `suggestedLevel` | Optional | Shown in the quest log; levels are never locked |
| `opens`, `ends` | Optional | The flags that open and end it; else the game opens it when the one before ends, and ends it when its last scene plays |

- **Steps:** the game plays the steps the sandbox marks `game`; any other step with text plays as narration until the
  game builds it. Ask the uma-quest session for a step you need (a choice, a flashback, a title card) and it's added to
  the game.
- **Speakers** are outfit ids (names and busts from master data), any of the cast or townsfolk; other party members say
  nothing unless the chapter gives them lines.
- **Flags** are the chapter's own; the game keeps them per lead, so two travelers never share them.

## What the story session sends and asks

**Built on the story side, 2026-11-13** (the Story Sandbox's SB34). `pnpm stories:export-game` writes a chapter file for
every chapter the story session marks `scripted`. No chapter is marked yet: wave 1's chapter 1s come first
([Q91](Q91-wave-1-chapter-1s.md)). Each file has:

| Field | What the story side puts there |
|---|---|
| `id` | `<hero>-<n>`, e.g. `1068-1` (a sister's hero id starts with `s`) |
| `lead`, `order` | Her outfit id; the chapter's number, 1–5 |
| `title` | The chapter's title (the sandbox warns over 48 characters) |
| `town`, `dungeon` | Its town; its dungeon (its first dungeon scene's place unless the chapter names one) |
| `boss`, `bossName`, `bossEpithet` | The holder she must beat: a boss-pack id with the name and epithet for her card |
| `scenes[]` | `id`, `title`, `place` (one of the 76), `trigger`, `cast`, `steps` |
| `scenes[].trigger` | Always set: the scene's own, else a chapter's first town scene is `{kind: talk, marker: chapter}`, a dungeon scene with a `boss` step is `{kind: boss}`, any other `{kind: arrive}` |
| `scenes[].cast` | `{outfitId}` for an Uma; `{id, name}` for anyone else (a boss, a townsperson the story invents) |
| `scenes[].steps` | The sandbox's steps as written (`t`), with Umas by outfit id (`speaker`, `actor`); anyone else as `speakerId` and `speakerName` (or `actorId`, `actorName`) with no `speaker`; bubbles in the game's names; a `boss` step with `name`, `epithet` and a `text` |

**Asks for the game** ([Q63](Q63-chapters-and-quest-log.md) is where they'd land), most useful first. Each is a
suggestion with a fallback that already works:

1. **Scenes play in file order, each once.** The next scene waits for the one before. Most chapters go: the town (talk),
   the dungeon (arrive), the boss, the town again (arrive). Today several scenes share a town and a trigger, so the
   order has to come from the file. Fallback: none; without it a chapter's town scenes would collide.
2. **Named speakers who aren't Umas.** A line with `speakerName` and no `speaker` shows that name in the box, with no
   bust. Most of a chapter's dialogue is with its boss and the town's people: in the archived chapter 1s the bridge was
   tried on, 112 of 181 lines. Fallback: they play as narration, and the speaker's name is lost.
3. **The boss card** (`t: boss`): `name` and `epithet` across the screen before the fight. Fallback: its `text`
   narrated.
4. **`title`, `narrate`, `thought`** as text-box variants (already in Q63's decisions).
5. **Cast who aren't Umas** (`{id, name}`): a stand-in figure, or nobody on the stage. Fallback: they're skipped and
   their lines are narrated.

## When it lands

Mark a chapter `scripted` in the sandbox, then export and publish the story pack ([`stories:export-game` and `stories:publish-game`](../technical/story.md#the-story-pack)), or ask the uma-quest
session to. It plays the next time the game opens.
