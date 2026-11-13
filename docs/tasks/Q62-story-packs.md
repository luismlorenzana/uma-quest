# Q62 — Story packs: content lands in the game as data

**M1 · uma-quest · Claude · M · Needs: nothing · Unblocks: Q64 (the opening, the cast), Q85 (who waits where), Q63
(chapters), Q55 (names)**

## Why

The story is written long-form in the Story Sandbox, and it should reach the game piece by piece while the game is played,
with no app release per piece. Today a chapter is TypeScript in the repo (the stand-in chapter) and there's no path for
private story content to arrive. This packet builds that path once: a **story pack** in the private content bucket, read
and checked at run time, every slot with a plain placeholder, so whatever the story session publishes shows up the next
time the app opens.

## Context (read first)

- [The roadmap's principle](../roadmap.md#the-principle-the-game-is-complete-and-content-lands-into-it) and its landing rules.
- The private key pack is the model to copy: `tools/traveler-keys/pack.mjs` and `publish.mjs` (hash-named files, an
  index, no-clobber upload, the index read back), `apps/api/src/app.module.ts` (`PACK_ALLOW`, uma-server's
  `PrivatePackModule`), `apps/web/src/sprites/keys.ts` (`keyIndex`, `CONTENT.pack(path, file)` with its hash check).
- The story's formats today: `packages/domain/src/story/script.ts` (`parseChapter`, the scene steps) and the sandbox's
  `tools/story-sandbox/lib/model.mjs` (`STEPS`, bundles, the cast pack, `tags.json`).
- What the game will read: [Q88](Q88-story-cast-file.md), [Q87](Q87-story-opening.md), [Q89](Q89-story-chapters.md) and
  Q55's `world.json`.

## Decisions made

- **The pack** lives at `gs://uma-quest-content/story/` and is served at `/api/content/story/…` to the signed-in player:
  `story/index.json` (not hash-named, revalidated) and hash-named files `story/<kind>/<name>.<sha16>.json`. The index
  lists each file with its size and SHA-256, as the key pack's does:
  `{ schema: 1, builtAt, cast?, opening?, world?, chapters: { <chapterId>: file } }`.
- **Slots and placeholders,** one module in the web app (`story/pack.ts`) that every screen asks: `cast()`, `opening()`,
  `chapter(id)`, `chaptersOf(outfitId)`, `placeName(id)`. Each returns the pack's content when it's there and valid, else
  the placeholder: the ten known travelers, three narrated opening lines, "not written yet", the game's working names.
- **Checked on load, never fatal.** Each file is parsed by the domain's parser for its kind; one that fails is skipped
  and named in the dev log (and on the test room's Story page), and its slot keeps its placeholder. A pack that's
  missing, offline or unreadable leaves every slot on its placeholder. The pack is read once a session; files are cached
  by hash.
- **Forward-compatible formats.** A step kind the game doesn't play yet is never a parse error: a step with text plays as
  narration in the text box, and one without text is skipped. Unknown optional fields are kept and ignored. Only the
  few fields a slot truly needs are required (each story-facing packet lists them).
- **The sandbox exports and publishes the pack:** `pnpm stories:export-game` builds `content/game-pack/story/` from the
  sandbox's files (the cast pack and `tags.json` into `cast.json`, an opening if one is written, every chapter at
  `scripted` into its file), hash-names them and writes the index; `pnpm stories:publish-game` uploads like the key pack
  (no-clobber, index last, read back). Either session can run them; the story session decides when.
- **The stand-in chapter moves into the pack's placeholder role:** it stays in the domain only as a test fixture.
- **No save change.** The save keeps ids only (flags, chapter ids, outfits).

## Do

1. Domain: the cast, opening and world parsers (forward-compatible as above) beside `parseChapter`; tests with fixtures
   (good, bad, unknown steps, extra fields).
2. API: allow `story/index.json` and `story/(cast|opening|world|chapters)/…` hash-named files in `PACK_ALLOW`; tests.
3. Web: `story/pack.ts` (index, files, cache, slots with placeholders, dev log); the test room's Story page lists what
   landed and what was skipped.
4. Tools: `stories:export-game` and `stories:publish-game` with tests on a fixture sandbox.
5. Preview: no pack (placeholders everywhere), a pack with a cast and an opening, a broken file skipped.
6. Docs: [technical/story.md](../technical/story.md) gets the pack; [game.md](../game.md#the-story) its one paragraph.
   Delete this packet and remove its row from the roadmap.

## Checks

- `pnpm lint`, `pnpm test`, `pnpm build` and the privacy check pass; main JS stays under its budget.
- Nothing from the story pack is ever in git; the export writes only under the ignored `content/`.
