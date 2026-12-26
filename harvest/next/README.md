# The game's entry on the shared shell

What Uma Quest adds to the shell the three games share: its words, its parts and its sign-in. It comes from the draft
[pull request 51](https://github.com/luismlorenzana/uma-quest/pull/51), which was never merged.

**Taken by** [#80](https://github.com/luismlorenzana/uma-quest/issues/80), on top of the shell
([uma-platform #278](https://github.com/luismlorenzana/uma-platform/issues/278)).

| File | What it is |
|---|---|
| `NextGame.tsx` | The entry: the shell, the game's look, and sign-in |
| `settings.ts` | The game's words, and the parts it adds: Life, the road, the stand-in pictures |
| `street.tsx` | Gives the road's fight her real name, from the pack |
| `next.test.tsx` | Plays a new game to its first scene, reloads in the middle and finishes |
| `versions.test.ts` | Fails when this game drifts from the versions all three share |
| `firebase-config.ts`, `env.production` | The public config of this game's web app. The second becomes `apps/web/.env.production` |
| `icons/` | The approved app icon, exported by `scripts/make-icons.mjs`. Point that script at the icons' new home when they move |

**The spec it follows:** [uma-platform's contracts](https://github.com/luismlorenzana/uma-platform/blob/main/docs/ecosystem/contracts.md)
("How your track plugs in"), and the canon's `games/quest/index.md` and `pages/voice.md` for the words.

## What has changed since it was written

It ran on uma-engine 0.3.1, uma-life 0.5.1, uma-kit 0.18.0 and uma-stand-in-art 0.2.1. The new libraries differ:

| Here | Now |
|---|---|
| `NextApp`, `useNext()`, `playFirstScene`, the `/next` address and the `uma-quest-next` database | [uma-platform #271](https://github.com/luismlorenzana/uma-platform/issues/271) renames them |
| `about.friendsOnly(id)`, passed on as `friendsOnly` | `about.restrictsCourtship(id)`, passed on as `courtshipRestricted`. **Keep passing it:** it's what keeps a Heroine who hasn't been cleared for romance out of romance pictures. uma-engine tests the rule itself |
| Nothing opens until you sign in (`BootGates`, `auth.user`) | Sign-in is offered for the cloud save, never required ([uma-platform #278](https://github.com/luismlorenzana/uma-platform/issues/278)) |
| `tiers.met` and the other rank names | Check them against the canon's `games/quest/power.md`, "Vow" |

## What pull request 51 changed in the old app

- **The API** served the new saves and packs through uma-server:

  ```ts
  import { NextModule } from '@luismlorenzana/uma-server/next'

  NextModule.forRoot({
    game: 'quest',
    content: { bucket: process.env.CONTENT_BUCKET, dir: resolve(process.cwd(), process.env.NEXT_DIR ?? '../../content/next') },
    saves: process.env.PERSISTENCE === 'firestore' ? { database: process.env.FIRESTORE_DATABASE }
      : { file: resolve(process.cwd(), `${process.env.LOCAL_SAVE_FILE ?? '.data/save.json'}.next`) },
  })
  ```

- **The router** loaded the entry on demand: `const NextGame = lazy(() => import('../next/NextGame'))`, at `next/*`.
- **Vite** put three packages through its own pipeline in tests, so they share the app's React and router:
  `test.server.deps.inline: ['@luismlorenzana/uma-kit', '@luismlorenzana/uma-engine', '@luismlorenzana/uma-life']`. Its `/api`
  proxy read `API_PROXY_TARGET`.
- **The size check** refused `uma-engine/dist/esm/react/NextApp.js` and `src/next/NextGame.tsx` in the first load.

**Its tests passed and it type-checked** when it moved, on 26 December 2026. `next.test.tsx` needs Node 22: on Node 25, jsdom's
`AbortSignal` isn't the one `fetch` accepts.
