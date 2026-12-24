# The app as built

> As built, 2026-11-13. uma-quest as it runs on https://uma-quest.web.app: the pages, the save (v4) and how it syncs,
> sign-in, updates, deploys and local setup. Visual page: [previews/architecture.html](previews/architecture.html). The
> game's rules are in [game.md](../game.md).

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
                                                           ├─ /api/content/traveler-keys/… ──► gs://uma-quest-content (read only)
                                                           └─ /api/farm-check ──► farm-api's parcel ping
```

## Pages

| Path | What it shows |
|---|---|
| (the gates) | uma-kit's boot gates: the splash, then **Sign in with Google** when signed out, then the boot below |
| `/` | **The title:** the game's name at dusk; **Continue** (where the active party stands) for a save with a party, **New game** for one without; **Settings** and the account button go to `/account` |
| `/new` | **A new game:** the opening, then **Choose five** ([game.md](../game.md#starting-out)); loaded on demand; a save with a party goes back to `/`. `/new?preview` plays both on any save and saves nothing (the account page's **New game preview**) |
| `/account` | **The account page** (until Settings): the account; the save's state (Synced and when, Syncing, Offline, Not synced); its revision; master data's release version; the farm link; **Sync now**, **Play** or **Continue**, **World map**, **New game preview**, **Character Art**, **Test room**, **‹ Title** |
| `/account?menu=1` | **The menu** (the account disc, top left): the account, the build id and **Sign out** |
| `/town/:id` | **A town:** the Hub (`hub`) or a zone-1 town (`warrior-1`, `spellblade-1`, `mage-1`, `summoner-1`, `healer-1`), each on its region's kit; Home's **Play** opens the active party's town; `/town` redirects to `warrior-1`, and an unbuilt id goes to the map ([game.md](../game.md#towns)) |
| `/map` | **The world map:** the disc of 25 zones round the Hub, travel and the party picker; Home's **World map**, a town's gate, leaving a dungeon ([game.md](../game.md#the-world)) |
| `/dungeon/:id` | **A dungeon:** any of band 1's ten, from the map or Home's **Continue**; `/dungeon` redirects to `warrior-1a`, and an unbuilt id goes to the map ([dungeons.md](dungeons.md)) |
| `/test-room` | **The test room:** the test scenes, test fights and the measured play ([stage.md](stage.md)) |
| `/album` | Redirects to the Uma Platform app's Character Art ([album.md](album.md)) |

Every other path goes to Home. The update prompt sits outside the gates, so a waiting build shows on any screen.

## The save

**Save v4** (`packages/domain/src/save/save.ts`): the whole game in one document. Each traveler's growth, up to 20
parties each with its own run, Springs and chests, the purse and the bag, the materials, the story, and each dungeon's
shared state.

```json
{ "version": 4,
  "account": { "uid": "…", "createdAt": "2026-11-08T17:50:22.332Z", "updatedAt": "2026-11-09T03:27:09.616Z" },
  "gold": 340, "bag": { "tonic": 2, "party-meal": 1, "revive": 0 }, "materials": {},
  "travelers": { "106801": { "level": 2, "exp": 4, "jp": 210, "classId": "brawler", "classes": { "brawler": { "rank": 10, "equipped": [] } },
                             "weapons": {}, "armor": 0, "story": { "done": 0, "open": false }, "path": [] }, "… four more": {} },
  "parties": [{ "id": "p1", "members": [106801, 106701, 112901, 111501, 113401], "leader": 106801, "at": "warrior-1a",
                "run": { "dungeonId": "warrior-1a", "floor": 2, "waystone": 2, "party": [{ "outfitId": 106801, "hp": 291, "mp": 30, "down": false }, "… four more"],
                         "beaten": [], "fightCount": 4 },
                "springs": { "warrior-1a.1": 1762659100004 }, "chests": { "warrior-1a": 3 }, "cleared": [] }],
  "active": "p1",
  "story": { "flags": ["stand-in.opened"], "places": ["warrior-1", "warrior-1a"] },
  "dungeons": { "warrior-1a": { "register": [], "roomsSeen": ["1.0", "1.1", "2.0"] } } }
```

| Field | What |
|---|---|
| `gold`, `bag` | The one purse, and the three field items (tonic, party meal, revive; up to 99 each), bought at a town's shop ([game.md](../game.md#the-economy)) |
| `materials` | `<kind>.<grade>` → 1–999 (absent is 0): weapon materials from mini-bosses, bosses and chests, spent at the smith and traded at the exchange |
| `travelers` | By outfit id, **only the travelers touched**: her level (1–50), EXP toward the next, unspent JP, the class she fights as and every class she holds (rank 10–50, branch, equipped skills), each weapon's grade (absent is G0), her armor's grade, her chapters and her path. One never touched is Lv 1 in her Way's class at Rank 10 with G0 gear (`travelerOf`) |
| `parties` | Up to 20, `p1`–`p20`: one to five members in field order, never one traveler in two parties, each with a traveler entry; who leads; where it is (a town, or its run's dungeon) |
| `parties[].run` | Its open run (one a party), or `null`: floor, waystone, each Uma's HP, MP and down, foes beaten, fights fought. **Never the position** |
| `parties[].springs` | `<dungeon>.<floor>` → the Spring's last use (ms): the 2 h recharge is the party's; one ready again is dropped from the save |
| `parties[].chests` | Chests the party opened, for good: by dungeon, one bit a chest (`chestBit(floor, n)` = 6 × (floor − 1) + n), so a whole game's chests stay a few bytes a dungeon |
| `parties[].cleared` | Dungeons the party cleared, for first clears and Sweeps |
| `active` | The party being played |
| `story` | Flags set by scenes and the places reached ([story.md](story.md)). A chapter's state is read from its flags |
| `dungeons` | By dungeon: who claimed it, its register, and **its rooms seen, shared by every party** |

- **A run walks its dungeon's one seed:** each dungeon's seed is in its data, so every run's five floors are the same
  and the map is never saved. A run migrated from v3 keeps its own `seed`, with the `chests` and `roomsSeen` it found
  under it, on the run itself until it ends.
- **The field plays a `PartyRun`:** the party's run joined with its chests, Springs and the dungeon's rooms
  (`partyRun`); `withPartyRun` splits it back into the save, and `null` ends the run, the party returning to the
  dungeon's town.
- **Each older version migrates in turn,** keeping `account` as it was (so `updatedAt` never moves): v1 to v2 with
  `run: null`; v2 to v3 with no gold or items, batch 1's own order (no leader), and the story unstarted; **v3 to v4**
  with the gold and bag kept, batch 1's five made travelers at Lv 1 in their Way's class with G0 gear, one party `p1` of
  the five in batch 1's order led by v3's leader (or the Warrior) at the Warrior town or its run's dungeon, the open run
  moved to `p1` as it was, each Spring's last use moved to `p1.springs`, the places renamed (`warrior-town` →
  `warrior-1`, `forest` → `warrior-1a`), the chapter's state kept as its flags, `active` = `p1`. Each older version
  stays strict (a v1 save never carries a run, a v3 save never travelers).
- **A save migrated on the phone uploads once, as it is:** the phone marks it unsynced without touching
  `updatedAt`, so the server's first write of the newer version copies the stored document to `saveBackups/{uid}-v{n}`.
- **Size:** a new account is about 1.3 KB; band 1 complete (100 travelers at Lv 10, 20 parties, ten dungeons) about
  105 KB; the whole game maxed (Lv 50, every class, all 50 dungeons) about 255 KB, all far under Firestore's 1 MB
  document and the API's 1 MB body (`save-size.test.ts`).

- **`account.updatedAt` is the conflict rule's clock.** Only the player's own change moves it (`touched`); parsing,
  syncing and the server never do.
- **Parsing is strict:** unknown keys and a version newer than the app are refused, so an older app never half-writes a
  newer save. Every change to the shape is a new version with its migration and tests: v2 holds the dungeon run, v3 the
  story flags and the shop, v4 the travelers, parties and dungeons. A run's changes are saved on the phone at once and
  synced 3 s later, so a burst of them shares one upload.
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
   | **Started offline, never synced** (revision 0) | A save | **Adopt the server's**; the phone's is kept as a safety copy |

4. **A push** is `PUT /api/save` with the revision it was based on. A stale revision answers **409** with what's stored,
   and the round decides again (three tries).
5. **Nothing is lost:** a phone's unsynced save is never replaced without a safety copy first, and an upload the server
   refuses (a broken save, a store error) is kept in `saveRescues` before the error returns.
6. **Triggers:** after each change, when the app returns to the foreground, when the network comes back, and **Sync
   now**.

## The production-save rules

From uma-rpg's 2026-10-30 incident, where a hand grant wiped unsynced progress:

- never move `save.account.updatedAt`;
- no server ever writes into a save (the API stores what the phone sends, nothing more);
- a stale server date means stop and ask the owner.

## Signing in

- uma-kit's sign-in (`@luismlorenzana/uma-kit/auth`): **Google, by redirect,** through the Firebase web app "Uma Quest
  web" in project `uma-rpg`. The auth domain is `uma-quest.web.app`, so the sign-in handler stays inside the Home Screen
  app.
- **One login for all three apps:** the same Firebase Auth and the same allowed email. `quest-api` refuses every
  route but `/api/health` without the owner's token (401).
- A production build without its sign-in config refuses to build; locally there's none, and the app runs as
  `local-dev` against an API with `AUTH_MODE=disabled`.

## Updates and the install

- **The install:** Safari → Share → Add to Home Screen. The app opens standalone, with an opaque status bar and the
  safe areas kept. The app icon shows an enchanted carrot lantern in a brass horseshoe. The favicon, Apple touch
  and PWA icons have versioned URLs, with a separate padded maskable icon and matching exports at the legacy URLs.
  The 512 px icons load on demand. Run `node scripts/make-icons.mjs <private-master.png>` to regenerate the exports.
  Existing iPhone installations may keep the icon selected at install.
- **Updates:** the service worker precaches the build. When a newer build is waiting, uma-kit shows **Update ready ·
  Restart**; Restart activates it. The shell (`/`, `index.html`, `sw.js`) is served `no-cache`, so a new build is seen
  on the next open.
- **Master data** files are hash-named and cached on the phone once downloaded; the channel pointer prefers the network.

## Deploys

Every push to `main` that touches code runs `.github/workflows/deploy.yml`: type checks, tests and the build (with the
180 KB initial-JS check), then the API image to Cloud Run and the web to Hosting, then checks: health with the commit,
`/api/save` 401, the shell `no-cache`, and uma-rpg's own site still answering. Docs-only pushes skip it. Values are in
[infrastructure.md](infrastructure.md).

## Local setup

```bash
NODE_AUTH_TOKEN=$(gh auth token) pnpm install
pnpm api   # quest-api on :8091, auth off, the save in apps/api/.data/save.json
pnpm web   # the app on :5184, /api proxied to :8091
```

Master data comes from uma-platform's local release folder (`../uma-platform/content/release`) when no bucket is named.
`/api/farm-check` answers 503 "not configured" locally (there's no metadata server), and Home says "Not set up here".
