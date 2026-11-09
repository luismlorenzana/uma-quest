# The design spec, part 6: the save and the screens

> **Status: 2026-11-08, Q17, drafted (D26).** The save's shape from v4 on (travelers, parties, materials, the dungeons'
> shared state, per-lead story flags) with its migration from v3 under the production-save rules, and band 1's screens on
> uma-kit 0.18's landscape layout (KL1, uma-platform P103): the town, the field menu, the party, the traveler, the party
> menu, the quest log, the shop and the inn. Calls SP62–SP73. Visual page:
> [previews/06-save-and-screens.html](previews/06-save-and-screens.html).

## The short answer

- **Save v4 holds the whole game:** each traveler's growth, up to 20 parties each with its own run, Springs and chests,
  the materials, and each dungeon's claim, register and map. The quest log is worked out from it, never stored.
- **Travelers are stored only once touched,** so a new save is small and a traveler never played is simply Lv 1.
- **v3 migrates into party 1** (batch 1's five, the slice's order), keeping the gold, the bag, the places and an open
  run; `account.updatedAt` never moves, and the server backs up the stored v3 on the first v4 write.
- **Every menu moves onto uma-kit's `KitStage`** inside the turned stage, so band 1's screens use the kit's sheets and
  rows instead of the slice's hand-drawn overlays.

## 1. Save v4 (SP62–SP68)

<!-- figure: save-v4 -->

```ts
interface SaveV4 {
  version: 4
  account: Account                       // unchanged from v1; a migration never moves updatedAt
  gold: number                           // the one purse (SP46), 0–99,999,999
  bag: { tonic: number; 'party-meal': number; revive: number }   // 0–999 each
  materials: Record<MaterialId, number>  // `<kind>.<grade>`, 1–999 (absent is 0)
  travelers: Record<OutfitId, Traveler>  // only travelers touched; absent is Lv 1, untouched
  parties: Party[]                       // 0–20
  active: PartyId | null                 // the party you're playing
  story: { flags: string[]; places: PlaceId[] }
  dungeons: Record<DungeonId, { claimedBy?: PartyId; register: OutfitId[]; roomsSeen: string[] }>
}

interface Traveler {
  level: number                          // 1–50
  exp: number                            // toward the next level
  jp: number                             // unspent Job Points
  classId: ClassId                       // the class she fights as
  classes: Partial<Record<ClassId, { rank: number; branch?: 1 | 2; equipped: string[] }>>
  weapons: Partial<Record<WeaponKind, number>>   // grade 1–10 (absent is G0)
  armor: number                          // 0–10
  story: { done: number; open: boolean } // her character's chapters done (0–5), the next one open
  path: DungeonId[]                      // dungeons she has cleared, in order (DN4)
}

interface Party {
  id: PartyId                            // 'p1' … 'p20'
  members: OutfitId[]                    // 1–5, in field order; never two outfits of one character
  leader: OutfitId                       // one of the members; leads the field and the chapter
  at: PlaceId                            // the town it's in, or its run's dungeon
  run: Run | null                        // DN17: one open run a party
  springs: Record<string, number>        // `<dungeon>.<floor>` → last use (ms), dropped once ready; SP34
  chests: Record<DungeonId, number>      // opened for good, one bit a chest: 6 × (floor − 1) + n; SP38 (D31)
  cleared: DungeonId[]                   // for first clears (SP40) and Sweeps (SP41)
}

interface Run {                          // v3's run, less what moved to the party and the dungeon
  dungeonId: DungeonId
  seed?: number                          // only on a run migrated from v3; new runs use the dungeon's seed
  chests?: string[]; roomsSeen?: string[] // with seed only: what the migrated run found under its own seed (D31)
  floor: number; waystone: number
  party: { outfitId: OutfitId; hp: number; mp: number; down: boolean }[]
  beaten: string[]; fightCount: number
}
```

| Id | Call |
|---|---|
| SP62 | **Save v4's shape** is the block above: the whole game in one document, every key and bound strict as v1–v3 are (unknown keys refused, ids short strings, numbers whole and bounded) |
| SP63 | **Travelers are stored once touched:** joining a party, earning EXP or anything else that changes her makes her entry; an absent traveler is Lv 1 in her Way's class at Rank 10 with G0 gear. *Revised by D31 (Q20), measured:* a new account is about 1.3 KB, band 1 complete (100 travelers at Lv 10, 20 parties) about 105 KB, the whole game maxed (Lv 50, every class, all 50 dungeons) about 255 KB, far under Firestore's 1 MB; each party's chests are one number a dungeon, and a Spring ready again is dropped |
| SP64 | **Parties own runs, Springs and chests** (SP34, SP36, SP38); **dungeons own claims, registers and rooms seen** (SP38, SP39). A traveler's growth, story progress and path are hers, whatever party she's in |
| SP65 | **Story flags are kept per lead:** a chapter's flags are stored as `<outfitId>/<flag>`, so two outfits of one character play the same chapter on their own progress (CM2, SP11); `places` stays one list for the whole save (CM24) |
| SP66 | **The quest log is worked out, never stored:** from each member's `story`, the chapter list (private content), her character's other outfits in the party (CM28) and her level |
| SP67 | **v3 → v4:** `account`, `gold`, `bag` kept; batch 1's five made travelers at Lv 1 in their Way's class, G0 gear; one party `p1` of the five in the slice's order, led by v3's `leader` (or the Warrior), at the Warrior town or its run's dungeon; an open v3 run moves to `p1` as it is, keeping its own seed until it ends; `places` and ids renamed (`warrior-town` → `warrior-1`, `forest` → `warrior-1a`); the stand-in chapter's state kept as its flags; `active` = `p1`. **`account.updatedAt` never moves**, and the server backs up a stored v3 document to `saveBackups/{uid}-v3` on the first v4 write, as for v1 and v2 (tested) |
| SP68 | **The production-save rules hold:** no server writes into a save, no hand grants; a migration is tested on a copy of every older version (v1, v2, v3), and a stale server date stops the session to ask (CLAUDE.md) |

## 2. The screens (SP69–SP73)

Band 1's screens are uma-kit's React screens over the canvas (NG5), laid out by uma-kit 0.18's `KitStage` inside the
turned stage (KL1, P103): sheets slide in from the right, lists are the kit's rows, and the field keeps its stick on the
left half.

<!-- figure: screens -->

| Screen | Where | What it holds | New in Phase 5 |
|---|---|---|---|
| **The field** | A town or a dungeon | The stick, Dash, A with its label, Explore (dungeons), II; the floor and danger meter; the party strip | Moves onto `KitStage`; a level-up toast |
| **The field menu** (II) | Anywhere on the field | Party, Items, Quest log, Map, Settings (Encounters, Sweeps, battery saver), Leave or End the run | Quest log, Sweeps |
| **The party sheet** | The field menu | Each member's portrait, name, level, class, HP and MP, EXP to the next; field casts and items (as built) | Level, class and EXP |
| **The traveler sheet** | Tap a member anywhere | **Status** (stats, EXP, JP), **Classes** (her Way's classes, their ranks, spend JP, open one), **Skills** (trees and equipped slots), **Gear** (ten kinds' grades, her armor), **Path** (her dungeons and chapters) | All of it |
| **The inn** | Every town | Rest; **Parties** (the party menu); **Classes** (each member's class); Who leads | Parties and Classes |
| **The party menu** | The inn | Up to 20 parties on the left; the chosen party's five on the right; the roster below in five Way tabs, each traveler with her level and party | All of it |
| **The quest log** | The field menu | Each member's next chapter: its number, its town, its suggested level, and why it waits (her turn to lead, a rival in the party) | All of it |
| **The shop** | Every town | **Buy** (the three items, armor by grade), **Smith** (raise a kind, exchange materials), the purse and the bag | Armor, the smith |
| **The world map** | The town's gate, a dungeon's exit | The 25 zones and the Hub, reached places and their links (SP3), claimed dungeons' pennants, and **the party picker** | 25 zones, pennants, the picker |
| **The register board** | The Hub | Every claimed dungeon, its party and its register | All of it |
| **The fight, the scenes** | As built | Q9's fight screen and Q12's text box | Unchanged |

| Id | Call |
|---|---|
| SP69 | **uma-kit 0.18's landscape layout** (KL1, P103) carries every menu from Phase 5: the slice's hand-drawn overlays (pause, Party sheet, inn, shop) move onto `KitStage` first, then the new screens are built on it. The fight screen and the text box stay the game's own |
| SP70 | **The party menu** (settles CM4, CM5): at any inn; up to 20 parties; one of each Way filled by default for a new party; never two outfits of one character (refused); one healer class a party (refused, SP23); no healer class warns. A traveler in no party rests at the Hub (SP6) |
| SP71 | **The party picker:** the world map lists the parties and where each stands (a town, or floor *n* of its run); choosing one makes it the active party and puts you where it is. Only the active party moves or fights (SP36) |
| SP72 | **The traveler sheet** is where growth is spent: JP into a class's rank or a new class, equipped skills, and her gear's grades at a glance; class changes themselves wait for an inn (SP23) |
| SP73 | **The quest log** lists, for each member of the active party, her next chapter with its town and suggested level, and why it waits: another member leads, an outfit of her rival travels with the party (CM28), or the previous chapter isn't done (CM9) |

## 3. The starting calls, settled

| Call | Now |
|---|---|
| NG5 | Holds: three.js draws, uma-kit's React screens over it; settled for Phase 5 by SP69 |
| NG6 | Holds: landscape throughout on the turned stage; uma-kit's layout came as a kit release (P103), never a fork |
| NG8 | Holds: the save is local first and synced; settled onward by SP62–SP68 |
| CM4, CM5 | Settled by SP70 |
| CM8 | Settled by SP73 |
| SL11 | Holds: every save change is a new version with its migration and tests; v4 is SP67 |
