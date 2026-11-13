# Q87 — For the story session: the opening

**Content lane · the story session · S · Needs: nothing on the game side (the game plays it when it lands)**

> **This is the game's side only.** It says where the opening plays and what file the game reads. What it says, who
> speaks, its tone and what it sets up are the story session's call.

## Why

A new game plays a short opening before the player chooses five, over the Hub's square with no party yet. The owner wants
the start **lean**: a few lines, then the choice. Until a story opening lands, three plain narrated lines stand in.

## What the game reads

`opening.json` in the story pack: one or more scenes in the script format the sandbox already writes (the steps the game
plays are marked `game` in the sandbox; any other step with text plays as narration, and the game adds steps when asked).

- **Where it plays:** the Hub, camera on the fountain, before the party exists, so it can't use party members as actors.
  Speakers can be any outfit id (shown with her bust and name) or none (narration).
- **The game's only constraint:** it should be short enough to keep the start lean; **Skip** is always there.
- **It plays once,** and a flag `opening.done` is set when it ends or is skipped. Flags the opening sets are kept, so a
  later chapter can read them.

## When it lands

Export and publish the story pack ([`stories:export-game` and `stories:publish-game`](../technical/story.md#the-story-pack)), or ask the uma-quest
session to. Only new games see it.
