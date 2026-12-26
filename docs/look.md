# Uma Quest · the look and the words

> How the new Uma Quest looks and what it calls things, from the title on. The canon is uma-canon's `pages/voice.md` and
> `games/quest/index.md` ("For writers"), and it wins where they differ. The desktop page is [look.html](look.html).

<!-- visual: title -->

## The short answer

- **HD-2D sword and sorcery, told in a loud tavern.** Pixel-art places in warm, soft light, in dark leather and gold thread. The
  words are fast, cheeky and short.
- **It opens on the market at dusk,** where the five roads meet, with the most important crown in the realm put down on a barrel
  next to the apples. That's the joke of the whole game in one picture.
- **The title has three choices:** Continue, New game and Settings. Continue shows only once there's a game to go on with.
- **Quest's own words:** a party is a **five**, other people call you **the Crownbearer**, and the romance bar is **Vow**, on the
  screen and never in a scene.
- **The shell is shared.** What the screens do is uma-platform's, the same in all three games. Only the look, the words and the
  parts are Quest's.

## The title

| What | How it is |
|---|---|
| **The picture** | Mirrorgate's quay at sunset: the market's red awnings, the sea, and the First Hall's broken roof on its island (the canon's `games/quest/hub.md`) |
| **Who's in it** | Nobody. You're never drawn, and no Heroine is put before the others. The Empty Crown is the one in the light |
| **The name** | Gold leaf on a dark sign, with a gold thread under it that runs out |
| **The line under it** | "Five kingdoms, one crown, no plan" |
| **The menu** | On the left, over the calm water. The crown stays in sight on every phone, and behind a new game's questions too |

**It holds at every size:** 844×390, a small phone, a phone held upright, and all three text sizes. With larger text the room comes
out of the gaps, never out of the words, and no button is under 44 points tall.

## The words

| Where | Quest says | Why |
|---|---|---|
| **Other people, to you** | Crownbearer | They say it to your face, so the game keeps it without "the". A scene's `{title}` is this word |
| **A party** | A five | The canon's word. No screen says "party" |
| **The romance bar** | Vow | On her page and in a fight. She never says it in a story |
| **The calendar** | The Crownwheel | The canon's `games/quest/hub.md` |
| **A new game asks** | "What name goes in the song?" | The storyteller is asking |

**When a scene brings you closer,** the card with her name on it says:

| Rung | It says |
|---|---|
| **Met** | You've met, loudly |
| **Friend** | Friends |
| **Trusted** | She trusts you |
| **Dating** | Courting, and not quietly |
| **True Love** | Sworn to each other |

The five rungs are the canon's (`pages/bonds.md`). The jokes stop at the two that matter most to her: a promise is said plainly.

## The theme

uma-engine's `themes/quest.css` holds Quest's colours, type and frames, and uma-life's `quest.css` dresses the days. This repo adds
only what's here and nowhere else, in `apps/web/src/look.css`: the title's lettering, its shade, and its spacing at larger text.

<!-- visual: theme -->

## How the picture is made

`scripts/title-picture.mjs` draws it from uma-art's town kit, plus a sky, a sea, an island and a crown of its own. The comment
at its top says how to run it.

- **Everything is drawn small, on whole pixels,** and enlarged three times. Only the light and the focus are smooth. That's what
  makes it HD-2D.
- **It's one file of under 100 KB,** in the app from the first visit, so the title looks the same offline.
- **A better one replaces it by taking its place:** the slot is `splash/title`, in `apps/web/src/title/extension.ts`.

## What's still a stand-in

| What | Until |
|---|---|
| The first scene and everyone in it | The first content pack ([uma-platform #276](https://github.com/luismlorenzana/uma-platform/issues/276)) |
| Faces and places in scenes | Their real art, in the same slots ([uma-platform #280](https://github.com/luismlorenzana/uma-platform/issues/280)) |
| Sound | It's parked ([uma-platform #253](https://github.com/luismlorenzana/uma-platform/issues/253)). Everything reads without it |
