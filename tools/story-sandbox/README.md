# Story Sandbox

A local page for reading and testing uma-quest's stories: each hero with her five bosses, their relationships, the road
through the world, and scenes played on a stage. The design and its calls (SB1–SB15) are in
[docs/design/story-sandbox.md](../../docs/design/story-sandbox.md).

```bash
pnpm stories:import ~/Downloads/uma-ss-boards-2026-11-09.zip   # the Studio's tier export, once per export
pnpm stories                                                   # http://127.0.0.1:4320
```

- **No dependencies:** Node 22's `http`, `fetch` and `zlib`. The page is plain modules, no build.
- **Private content only:** everything it shows is in the ignored `content/stories/` (`UMA_QUEST_CONTENT` points
  elsewhere). The code holds no character name or line of story.
  - `packs/<tier>-<date>/pack.json` and `images/`: the export's boards, each character's face and art, and a short public
    profile. Re-importing keeps downloaded images; `--offline` skips the network, `--refresh` downloads again,
    `--no-profiles` skips profiles.
  - `setting.json`: themes, the five powers, regions and towns, story modes, dual proposals.
  - `bundles/<characterId>.json`: one story a hero (`schemaVersion` 1, `kind` `story-bundle`).
  - `reviews.json`: the owner's status and note per story, written by the page's Review tab.
- **Edit and come back:** the server reads the files on every request, and the page reloads them when it regains focus.
- **Checks** on every load (`lib/model.mjs`): five bosses, one from each boss board, the last from the setting's finale
  board, chapters 1–5 once each; links and crossings name real characters; every scene speaker is in her scene's cast; steps,
  emotes and bubbles are known; choices have two to four options. Across bundles: each boss in one story, every hero with one.
- **Safety:** binds to 127.0.0.1, refuses other hosts, a same-origin content policy, images served only when the pack lists
  them, and the only write is `reviews.json`, from the page itself (JSON, same origin).
- **Tests:** `node --test tools/story-sandbox/lib/model.test.mjs` (invented records only), part of `pnpm test`.

`UMA_STORY_PORT` changes the port and `UMA_STORY_PACK` picks a pack other than the newest.
