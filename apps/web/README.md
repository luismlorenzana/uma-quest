# Uma Quest's app

uma-kit's shell with this game's look, words and parts. `pnpm --filter web dev` runs it on http://127.0.0.1:5184, and
`pnpm --filter api dev` runs its API beside it. Without the API it says it's offline, and plays on.

| File | What |
|---|---|
| `src/settings.ts` | The game's words, and its parts in order: the title's picture, Life, the battle, pictures drawn by code |
| `src/look.css` | What Quest adds to uma-engine's Quest theme: the title's lettering ([the look](../../docs/look.md)) |
| `src/title/` | The picture behind the title and a new game. `scripts/title-picture.mjs` draws it |
| `src/battle/extension.tsx` | Where the battle plugs in, once it's there |
| `src/Game.tsx` | The shell, dressed |
| `src/firebase.ts`, `.env.production` | Sign-in. The values are the web app's public ones |
| `public/icons/` | The app's icon, exported by `scripts/make-icons.mjs` from its private master |

**The story in it is invented** (uma-engine's sample), until the first content pack is released
([uma-platform #276](https://github.com/luismlorenzana/uma-platform/issues/276)).
