# Story Sandbox

A local page for reading and testing uma-quest's stories: each hero with her five bosses, their relationships, the road
through the world, and scenes played on a stage. The design and its calls (SB1–SB27) are in
[docs/design/story-sandbox.md](../../docs/design/story-sandbox.md).

```bash
pnpm stories:import-ranker   # the cast from the Uma Ranker (after `pnpm ranker:pull` in uma-platform)
pnpm stories:placeholders    # a placeholder bundle for every Uma without a story; never replaces one
pnpm stories                 # http://127.0.0.1:4320
```

The cast is the Uma Ranker's ten tiers ([story-cast.md](../../docs/design/story-cast.md), SC1–SC4): `import-ranker.mjs`
reads uma-platform's local mirror of the Ranker (`content/authoring/ranker/plan.json` and `profiles.json`, refreshed by
`pnpm ranker:pull` there; `UMA_PLATFORM` points elsewhere) and its master data release, and writes `packs/ranker-<date>/`: the 100 Umas (sisters
included, each with her tier, batch, place, other outfits and a sister's profile), each Uma's face from master data's
per-outfit faces (the private master bucket, gcloud scoped to `uma-platform-lm`) and her art from GameTora, the plan and
profiles it was built from (`ranker/`), and the bosses carried over unchanged from the newest other pack. `--offline`
skips the downloads, `--refresh` downloads again, `--bosses <pack>` names the bosses' pack. The older
`pnpm stories:import <zip>` still reads a Studio tier export.

- **No dependencies:** Node 22's `http`, `fetch` and `zlib`. The page is plain modules, no build.
- **Private content only:** everything it shows is in the ignored `content/stories/` (`UMA_QUEST_CONTENT` points
  elsewhere). The code holds no character name or line of story.
  - `packs/<tier>-<date>/pack.json` and `images/`: the export's boards, each character's face and art, and a short public
    profile. Re-importing keeps downloaded images; `--offline` skips the network, `--refresh` downloads again,
    `--no-profiles` skips profiles.
  - `setting.json`: themes, the five powers, regions and towns, story modes, dual proposals.
  - `world.json`: the world pack (the world's rules, the regions, the 26 towns with their dungeons, the tourney circuit,
    customs and history), shown on the World page and checked on every load.
  - `bundles/<heroId>.json`: one story a hero (`schemaVersion` 1, `kind` `story-bundle`); a sister's id is `s<outfitId>`.
    Its status is `placeholder` (every section present and empty, SC3), `skeleton`, `outline`, `bible` or `scripted`.
  - `tags.json`: the three tag sets: the vocabularies with their mappings (a story class to a Way, its starting class
    and a branch; a personality to a face type; the story types) and each Uma's three tags with a reason. Her Way comes
    from her class. The Tags page shows them.
  - `relationships.json`: the eras, each Uma's era and home circle, the circles, the moves made to fill them, and the
    relationships (each with a stable id that uma-farm's ties point at). The Relationships page shows them; a written
    crossing points at its relationship with `rel`.
  - `counts-notes.json`: the read of what looks unbalanced in the counts, a recommendation each (the Counts page).
  - `reviews.json`: the owner's status and note per story, written by the page's Review tab.
- **Edit and come back:** the server reads the files on every request, and the page reloads them when it regains focus.
- **Checks** on every load (`lib/model.mjs`): a placeholder needs only its hero and its sections; the rest need five bosses, one from each boss board, the last from the setting's finale
  board, chapters 1–5 once each; links and crossings name real characters; every scene speaker is in her scene's cast; steps,
  emotes and bubbles are known; choices have two to four options; a scene's chapter is 1–5, its place one of the game's 76
  and its trigger one the game has; a chapter marked `scripted` has scenes, each with a place (SB34). Across bundles: each boss in one story, every hero with one.
- **Safety:** binds to 127.0.0.1, refuses other hosts, a same-origin content policy, images served only when the pack lists
  them, and the only write is `reviews.json`, from the page itself (JSON, same origin).
- **Tests:** `node --test tools/story-sandbox/lib/model.test.mjs` (invented records only), part of `pnpm test`.

`UMA_STORY_PORT` changes the port and `UMA_STORY_PACK` picks a pack other than the newest.
