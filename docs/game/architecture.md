# The app as built

> **Status: 2026-11-08, Q14 (D11), save v3 from Q12 (D23).** uma-quest as it runs on https://uma-quest.web.app: the
> pages, the save and how it syncs, sign-in, updates, deploys and local setup. Visual page:
> [previews/architecture.html](previews/architecture.html). The game's rules are in the other pages of this manual.

## The short answer

- **One web app on the iPhone's Home Screen,** signed in with the owner's Google account, talking to one API.
- **The save lives on the phone first** (IndexedDB through Dexie) and is copied to the `quest` database through
  `quest-api`. Playing never waits on the network.
- **Every push to `main` checks and deploys** both halves. A new build waits behind **Update ready · Restart**.

```
iPhone (Home Screen app)                 Firebase Hosting: uma-quest.web.app
 ├─ React 19 + uma-kit                     ├─ the app shell (no-cache) and hashed assets (cached for a year)
 ├─ Dexie: the save + safety copies        └─ /api/** ──► Cloud Run quest-api (us-central1)
 └─ service worker (precache, updates)                     ├─ owner guard (Firebase ID token, one email)
                                                           ├─ /api/save ──► Firestore `quest`: saves, saveRescues, saveBackups
                                                           ├─ /api/master/… ──► uma-platform's master data bucket (read only)
                                                           └─ /api/farm-check ──► farm-api's parcel ping
```

## Pages

| Path | What it shows |
|---|---|
| (the gates) | uma-kit's boot gates: the splash, then **Sign in with Google** when signed out, then the boot below |
| `/` | **Home:** the game's name; the account; the save's state (Synced and when, Syncing, Offline, Not synced); its revision; master data's release version; the farm link (Linked, Not answering, or Not set up here); **Sync now** |
| `/?menu=1` | **The menu** (the account disc, top left): the account, the build id and **Sign out** |
| `/town` | **The Warrior town** (Q12): Home's **Play** with no run open ([town.md](town.md)) |
| `/map` | **The world map** (Q12): Home's **World map**, the town's gate, leaving the forest ([story.md](story.md#the-world-map)) |
| `/dungeon` | **The forest** (Q11): a dungeon run, from the world map or Home's **Continue the forest · floor n** ([dungeons.md](dungeons.md#playing-a-run-q11)) |
| `/test-room` | **The test room** (Q4–Q10): the test scenes, test fights and the measured play |

Every other path goes to Home. The update prompt sits outside the gates, so a waiting build shows on any screen.

## The save

**Save v3** (`packages/domain/src/save/save.ts`, Q12): the account, the open dungeon run or none, gold, the bag, who leads,
and the story.

```json
{ "version": 3,
  "account": { "uid": "…", "createdAt": "2026-11-08T17:50:22.332Z", "updatedAt": "2026-11-08T21:40:03.120Z" },
  "run": { "dungeonId": "forest", "seed": 2029071751, "floor": 2, "waystone": 2,
           "party": [{ "outfitId": 106801, "hp": 308, "mp": 11, "down": false }, "… four more"],
           "chests": ["1.0"], "roomsSeen": ["1.0", "1.1", "2.0"], "fightCount": 4, "beaten": [],
           "springs": { "1": "2026-11-08T21:31:40.004Z" } },
  "gold": 340, "bag": { "tonic": 2, "party-meal": 1, "revive": 0 }, "leader": null,
  "story": { "flags": ["stand-in.opened"], "chapters": { "stand-in": "open" }, "places": ["warrior-town", "forest"] } }
```

| Field | What |
|---|---|
| `run` | The open run (one a party, DN17), or `null` |
| `seed` | The dungeon's seed: the same seed makes the same five floors (DN6), so the map is never saved |
| `floor`, `waystone` | The floor the party was last on, and the floor whose waystone is its checkpoint (DN16) |
| `party` | Each Uma's HP and MP, and `down` exactly when HP is 0 (DN12) |
| `chests`, `roomsSeen`, `beaten` | What the run found: chests `<floor>.<n>`, rooms `<floor>.<room>`, foes `<floor>.miniboss` or `5.boss` |
| `fightCount` | Fights fought: the next fight's seed (DN7) |
| `springs` | When each floor's Spring was last used, for its 2 h recharge (DN15) |
| `gold`, `bag` | Gold from chests, spent at the shop; DN14's three items, up to 99 each (Q12; stand-ins until Q17's economy) |
| `leader` | Who leads on the field (the inn), or `null` for the slice's own order |
| `story` | Flags set by scenes, each chapter `open` or `done`, and the places reached on the world map ([story.md](story.md)) |

- **Never the position** (DN18): a reopened run starts at its last waystone.
- **Each older version migrates in turn,** keeping `account` as it was (so `updatedAt` never moves): v1 to v2 with
  `run: null`; v2 to v3 with no gold or items, the slice's own order, and the story unstarted in the Warrior town. Each
  older version stays strict (a v1 save never carries a run, a v2 save never gold). The server's first write of a newer
  version copies the stored document to `saveBackups/{uid}-v{n}`.

- **`account.updatedAt` is the conflict rule's clock.** Only the player's own change moves it (`touched`); parsing,
  syncing and the server never do.
- **Parsing is strict:** unknown keys and a version newer than the app are refused, so an older app never half-writes a
  newer save. Every change to the shape is a new version with its migration and tests (SL11): v2 holds the dungeon run
  (Q11), v3 the story flags and the shop (Q12). A run's changes are saved on the phone at once and synced 3 s later, so a
  burst of them shares one upload.
- **On the phone** (`apps/web/src/save/db.ts`): IndexedDB database `uma-quest`, one row `main` holding the save, the
  account's uid, the server revision it's based on, a dirty flag and when it last synced. Beside it, **safety copies**:
  the newest five saves this phone kept before anything replaced them (`replaced`), or that it couldn't read
  (`unreadable`).
- **On the server** (`apps/api/src/save/`), in Firestore database `quest`:

  | Document | Holds |
  |---|---|
  | `saves/{uid}` | `{ revision, save, storedAt }`: the save as JSON text, its revision (1, 2, 3 …), and the server's time of the write |
  | `saveRescues/{uid}` | The newest upload the server refused, as sent, with the reason |
  | `saveBackups/{uid}-v{n}` | The stored document, copied before the first write of a newer save version |

  Locally the same lives in `apps/api/.data/save.json` (ignored by git).

## How it syncs

The rules are uma-rpg's (its D32, D45, D260), copied at commit 30a322a.

1. **Boot:** the phone's save opens at once and a sync starts behind it. A phone with no save reads the server's; with
   none there either, it starts the account (`newSave`) and uploads it as revision 1.
2. **A change** writes the store and the phone, then syncs.
3. **A sync round** reads `GET /api/save` and decides (`reconcile.ts`):

   | Phone | Server | Step |
   |---|---|---|
   | No save | A save | Adopt the server's |
   | A save | Empty | Push |
   | Clean | A newer revision | Adopt |
   | Changed, on the stored revision | — | Push |
   | Changed, the server moved on | — | **The save changed last wins whole** (`account.updatedAt`); a tie keeps the phone's |
   | **Started offline, never synced** (revision 0) | A save | **Adopt the server's** (D11); the phone's is kept as a safety copy |

4. **A push** is `PUT /api/save` with the revision it was based on. A stale revision answers **409** with what's stored,
   and the round decides again (three tries).
5. **Nothing is lost:** a phone's unsynced save is never replaced without a safety copy first, and an upload the server
   refuses (a broken save, a store error) is kept in `saveRescues` before the error returns.
6. **Triggers:** after each change, when the app returns to the foreground, when the network comes back, and **Sync
   now**.

## The production-save rules

From uma-rpg's 2026-10-30 incident, where a hand grant wiped unsynced progress. They hold from Q14:

- never move `save.account.updatedAt`;
- no server ever writes into a save (the API stores what the phone sends, nothing more);
- a stale server date means stop and ask the owner.

## Signing in

- uma-kit's sign-in (`@luismlorenzana/uma-kit/auth`): **Google, by redirect,** through the Firebase web app "Uma Quest
  web" in project `uma-rpg`. The auth domain is `uma-quest.web.app`, so the sign-in handler stays inside the Home Screen
  app.
- **One login for all three apps** (IN3): the same Firebase Auth and the same allowed email. `quest-api` refuses every
  route but `/api/health` without the owner's token (401).
- A production build without its sign-in config refuses to build; locally there's none, and the app runs as
  `local-dev` against an API with `AUTH_MODE=disabled`.

## Updates and the install

- **The install:** Safari → Share → Add to Home Screen. The app opens standalone, with an opaque status bar and the
  safe areas kept. Its icon is the letter Q on uma-kit's gold, drawn by `scripts/make-icons.mjs` (iOS keeps the icon it
  saw at install).
- **Updates:** the service worker precaches the build. When a newer build is waiting, uma-kit shows **Update ready ·
  Restart**; Restart activates it. The shell (`/`, `index.html`, `sw.js`) is served `no-cache`, so a new build is seen
  on the next open.
- **Master data** files are hash-named and cached on the phone once downloaded; the channel pointer prefers the network.

## Deploys

Every push to `main` that touches code runs `.github/workflows/deploy.yml`: lint, tests and the build (with the 180 KB
initial-JS check), then the API image to Cloud Run and the web to Hosting, then checks: health with the commit, `/api/save`
401, the shell `no-cache`, and uma-rpg's own site still answering. Docs-only pushes skip it. Values are in
[infrastructure.md](../technical/infrastructure.md).

## Local setup

```bash
NODE_AUTH_TOKEN=$(gh auth token) pnpm install
pnpm api   # quest-api on :8091, auth off, the save in apps/api/.data/save.json
pnpm web   # the app on :5184, /api proxied to :8091
```

Master data comes from uma-platform's local release folder (`../uma-platform/content/release`) when no bucket is named.
`/api/farm-check` answers 503 "not configured" locally (there's no metadata server), and Home says "Not set up here".
