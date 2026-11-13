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

## When it lands

Mark a chapter `scripted` in the sandbox, then export and publish the story pack ([`stories:export-game` and `stories:publish-game`](../technical/story.md#the-story-pack)), or ask the uma-quest
session to. It plays the next time the game opens.
