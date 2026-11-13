# Q63 — Chapters and the quest log

**M1 · uma-quest · Claude · M · Needs: nothing (the story pack lists chapters already) · Unblocks: every chapter the story session publishes**

## Why

The game plays one stand-in chapter written in TypeScript. It should play any chapter that lands in the story pack, for
any traveler, and show each member's next chapter or "not written yet", so chapters can arrive one by one, in any order,
with no release.

## Context (read first)

- [The roadmap's design still to build](../roadmap.md#the-design-still-to-build) (chapters, the quest log) and
  [Q89](Q89-story-chapters.md) (what a chapter file needs, and what the story side sends and asks: scenes in file order, named
  speakers who aren't Umas, the boss card).
- The code: `packages/domain/src/story/script.ts` (`parseChapter`, `dueScene`, `chapterState`), `story/stand-in.ts`,
  `apps/web/src/story/useScenes.tsx` and `runner.ts`, the town and dungeon screens' scene hooks, the save's `story.flags` and each
  traveler's `story` (`done`, `open`).

## Decisions made

- **The chapter format loosens to [Q89](Q89-story-chapters.md):** only `id`, `lead`, `order` and `scenes` are required;
  `town`, `dungeon`, `boss`, `suggestedLevel`, `opens` and `ends` are optional with the defaults Q89 gives.
- **Chapters come from the pack:** `chaptersOf(outfitId)` lists a traveler's chapters in order; each plays while she
  leads the active party, its scenes triggering by place, talk, arrival or boss as the format says.
- **Flags are kept per lead:** a chapter's flags are stored as `<outfitId>/<flag>`, so two travelers never share
  progress; the stand-in chapter's flags migrate in place for the owner's save (no save version change: flags are
  strings).
- **The boss swap:** while the lead's chapter is set in a dungeon, its boss takes the boss room (a stand-in card until her
  art lands, through [Q86](Q86-enemies-land-as-data.md)); beating it sets the chapter's boss flag.
- **The quest log** in the field menu: each member's next chapter (its title, where it is, its suggested level) or "not
  written yet", and why it waits (another member leads, the previous chapter isn't done). Worked out, never stored.
- **A chapter rewritten after it was played stays played:** progress is its id and its flags. A chapter whose file
  disappears keeps its progress and shows "not written yet" until it returns.
- **The text box grows the steps the sandbox already has** when a chapter uses them: `narrate`, `title`, `thought`,
  `letter` first (text variants); others play as narration until built (`looseSteps`).

## Do

1. Domain: per-lead flags, `chaptersOf`, the next chapter and why it waits, the boss swap from the pack; tests.
2. Web: chapters from the pack in towns and dungeons, the quest log, the new text-box variants.
3. Preview: two travelers' fixture chapters from a dev pack, one played through with the lead switching, the quest log
   for a party with one chapter written and four not.
4. Docs: [technical/story.md](../technical/story.md), [game.md#the-story](../game.md#the-story). Delete this packet and
   remove its row from the roadmap.

## Checks

- `pnpm lint`, `pnpm test`, `pnpm build`; main JS under 180 KB.
- The owner's save keeps the stand-in chapter's progress.
