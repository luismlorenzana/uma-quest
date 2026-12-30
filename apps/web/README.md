# Uma Quest's app

uma-kit's shell with this game's look, words and parts. `pnpm --filter web dev` runs it on http://127.0.0.1:5184, and
`pnpm --filter api dev` runs its API beside it. Without the API it says it's offline, and plays on.

| File | What |
|---|---|
| `src/settings.ts` | The game's words, and its parts in order: the title's picture, Life, the battle, pictures drawn by code |
| `src/look.css` | What Quest adds to uma-engine's Quest theme: the title's lettering ([the look](../../docs/look.md)) |
| `src/opening.ts` | The invented opening, with the first fight in it |
| `src/title/` | The picture behind the title and a new game. `scripts/title-picture.mjs` draws it |
| `src/battle/` | The fight, and how a story opens it ([its README](src/battle/README.md)). Its rules load as the game opens, and stay out of the first load |
| `src/road/` | A five's road at `/rpg/road` ([docs/road.md](../../docs/road.md)): its places on uma-stage's place view, who stands where, the town's papers, the siege and the crowning ([docs/siege.md](../../docs/siege.md)), and the game's own lines. The hub's square has a way out to it once a five has had its party chat |
| `scripts/check-words.mjs`, `scripts/check-feel.mjs` | uma-platform's [one feel](https://github.com/luismlorenzana/uma-platform/blob/main/docs/ux.md), held: every word a player could see, and every screen in a real Chrome, the fights included. They run with `lint` and `build` |
| `scripts/check-play.mjs` | [The playthrough](https://github.com/luismlorenzana/uma-platform/blob/main/docs/ux.md#the-playthrough): the game played as a person would, from the title with a new save, with the first fight won by its trick and, in a second game, lost with one button. It fails when one of the first ten minutes comes too late. It runs with `build`, or alone with `pnpm --filter web play`. `--three --packs <folder>` checks the loaded release on the save and measures three fresh saves in a row against the minute marks, including the shield and Focus lessons. `--wedding` plays two weddings, the Journal and life afterwards. `--week` plays a whole festival week and confirms the bet stays visible until you continue. `--week --packs <folder>` checks both calendar screens against the pack’s year card during that week. `--record <folder>` keeps a picture of every screen and of each turn of that fight, and `--packs <folder>` plays real packs |
| `src/Game.tsx` | The shell, dressed |
| `src/firebase.ts`, `.env.production` | Sign-in. The values are the web app's public ones |
| `public/icons/` | The app's icon, exported by `scripts/make-icons.mjs` from its private master |

**The story in it is invented,** until the first content pack is released
([uma-platform #276](https://github.com/luismlorenzana/uma-platform/issues/276)). It's uma-engine's sample, and `src/opening.ts`
puts the first fight in her first scene. The live site plays it too, for as long as there's no API to give it a pack.
