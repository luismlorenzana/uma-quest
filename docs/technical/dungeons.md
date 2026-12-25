# Dungeons

> As built, 2026-11-13. How a dungeon is generated (five floors from its one seed and its biome's room designs, every
> room reachable) and how a run is put on the screen: the world map → any of band 1's ten (`/dungeon/:id`), each on its
> biome's kit from uma-art 2.28.0 (the forest's two on the painted forest kit; the meadow, ruins, marsh and coast on
> their code-drawn kits). A run's rules are in [game.md](../game.md#dungeon-runs). Foes are stand-ins until
> [Q16](https://github.com/luismlorenzana/uma-quest/issues/74) and [Q25](https://github.com/luismlorenzana/uma-quest/issues/74) land. Visual page:
> [previews/dungeons.html](previews/dungeons.html).

## The short answer

- **The same seed always makes the same five floors,** on every device, so a run saves its state without its map.
  **Each dungeon has one seed for good:** every party and every run walks that dungeon's same five floors, and the rooms
  seen are the dungeon's, shared.
- **Runs belong to parties:** the active party's run, its Springs and its chests are its own; the travelers grow after
  every won fight, and a level gained mid-run raises what she carries.
- **A floor** is 5–8 rooms from its biome's 16–18 designs, placed in slots on a 4 × 4 grid and joined by one-tile
  corridors, as a random tree with now and then one loop.
- **Every walkable tile and every piece is reachable** from the floor's entrance: checked on every floor, and tested over
  2,000 forest seeds (10,000 floors) and 500 seeds a biome, all passing on their first layout.

## Playing a run

The world map → a dungeon, or Home's **Continue *the dungeon* · floor n** while the active party has a run open. A new
run walks the dungeon's one seed (the forest's, `warrior-1a`, is 20,261,108). The party walks the floor in single file
([sprites.md](sprites.md#single-file)), its leader in front, on the dungeon's biome kit (the stand-in only while its page
loads). The screen has the floating stick on the left half, **Dash**, **A** (Interact) with what it would do over it
("Go down", "Spring", "Open"…), **Explore** and **II** for the pause menu (Party, Encounters, Sweeps, Battery saver,
Leave, End the run); along the top, the floor and its foes' level, the danger meter and the party strip. The rules
(random fights and Encounters, visible foes, fights and growth, Springs, waystones and wipes, chests, pay, first clears
and claims, Sweeps, the Party sheet, Auto-explore, stairs and leaving) are in [game.md](../game.md#dungeon-runs). The
code: the rules in `packages/domain/src/slice/run.ts` (pure, over a `PartyRun`), the director between the field and the
screen in `apps/web/src/dungeon/director.ts`, and the screen in `apps/web/src/dungeon/DungeonScreen.tsx`.

### What's saved

In save v4 ([architecture.md](architecture.md#the-save)), on the active party: the run's floor and waystone, each Uma's
HP, MP and down, foes beaten and fights fought; the party's chests (for good) and Springs (2 h each); the dungeon's rooms
seen (shared); each traveler's level, EXP and JP. **Never the position:** a reopened run starts beside its last
waystone. Each change is kept on the phone at once and synced 3 s later. A run migrated from save v3 keeps its own seed,
chests and rooms until it ends; the next run walks the dungeon's seed.

### Measured as it plays

Each floor played is a measurement of kind `run` (scene `<dungeon>-<floor>`, such as `warrior-1a-3`), with its minutes
(fights included, the app hidden left out), its fights and the field's fps, synced with no prompt.

### For development

`/dungeon/<id>?debug` shows the run's state and puts the engine and the director on `window.questStage` and
`window.questRun`, so a check can step frames by hand.

## The floors

| Floor | Rooms | The start room holds | The end room holds | Chests |
|---|---|---|---|---|
| 1 | 6 | the entrance (out of the dungeon), a waystone, a **Spring** | the stairs down | 2 |
| 2 | 7 | the entrance (stairs up), a waystone | the stairs down | 2 |
| 3 | 8 | the entrance, a waystone, a **Spring** | the stairs down, **the mini-boss** before them | 3 |
| 4 | 8 | the entrance, a waystone | the stairs down | 3 |
| 5 | 5 | the entrance, a waystone | **the boss** | 1 |

The end room is the room farthest from the start along the links. Chests go on chest spots of rooms other than the start
room; every room's decoration spots get the kit's decorations.

## How a floor is made

1. **Slots:** a spanning tree grows from a random slot of a 4 × 4 grid until the floor has its rooms; with an even chance,
   one extra link between neighbouring slots makes a loop.
2. **Rooms:** each slot gets a design of its role (the start, the end, a boss room on floor 5, or an ordinary room) whose
   sockets cover the sides it's linked on, picked by the designs' weights.
3. **Placing:** slots are 18 tiles apart; a room (at most 16 × 16) sits in the middle of its slot.
4. **Corridors:** one tile wide, out of one room's socket, across the gap with a turn in its middle, and in at the other's.
   Walls go along every corridor; a socket no corridor uses is walled off.
5. **Checks:** every walkable tile and every piece reachable from the entrance, every piece on floor. A floor that fails
   is laid out again from the next sub-seed (up to 40 times; in testing none has needed a second).
6. **Cropped** to what was built, and returned as one grid in the room format, so the world builder builds it unchanged.

**Randomness** is one seeded generator (Mulberry32) from the dungeon's seed, the floor and the attempt. **A fight's seed**
is `fightSeed(dungeon seed, floor, fight number)`, so a run reopened from its save meets the same foes.

## Band 1's ten dungeons

Each has one seed for good and its level, weapon kind, biome and name from the world's places
([game.md](../game.md#the-world)); its five floors are its biome's generator output, tested sound.

| Dungeon | Lv | Biome | Weapon kind | Name | Kit |
|---|---|---|---|---|---|
| `warrior-1a` | 1 | forest | greatsword | The forest | `kit-forest` (painted) |
| `spellblade-1a` | 2 | meadow | katana | The meadow | `kit-meadow` |
| `mage-1a` | 3 | ruins | fire tome | The old school | `kit-ruins` |
| `summoner-1a` | 4 | marsh | bow | The bog | `kit-marsh` |
| `healer-1a` | 5 | coast | lance | The tide shore | `kit-coast` |
| `warrior-1b` | 6 | forest | axe | The thicket | `kit-forest` (painted) |
| `spellblade-1b` | 7 | meadow | lightning tome | The storm fields | `kit-meadow` |
| `mage-1b` | 8 | ruins | ice tome | The cold cloister | `kit-ruins` |
| `summoner-1b` | 9 | marsh | dark tome | The gloom fen | `kit-marsh` |
| `healer-1b` | 10 | coast | light tome | The pearl strand | `kit-coast` |

- **One screen for all ten:** `/dungeon/:id` builds its biome's floors on its biome's kit, at its level, on its seed; the
  prompts and the cleared dialog name it (**Leave the meadow**, **The meadow is cleared**); measurements' scenes are
  `<id>-<floor>`. An unbuilt id goes to the map, and a party with a run open in another dungeon goes back to that run (one
  run a party); **End the run** in the pause menu closes one.
- **Foes until [Q25](https://github.com/luismlorenzana/uma-quest/issues/74):** every dungeon fields the forest's fights at its floors' levels
  (*L* − 1, *L*, *L* + 1), on stand-in bodies. **The balance bar** holds at all ten levels: a party on curve wins at least
  80% of 200 random fights and its mini-boss and boss on three seeds.
- **On the map:** all ten are built; each is one tap from its region's zone-1 town, which is one tap from the Hub.

## Each biome's designs

Written like the forest's ([band1-rooms.ts](../../packages/domain/src/dungeon/band1-rooms.ts), one shared helper,
[room-plan.ts](../../packages/domain/src/dungeon/room-plan.ts)), each in the forest's mix: 4 start, 4 end and 2 boss rooms,
then a large one, a rest room, a small corridor, a bend and the rest; every socket at level 0; rooms up to 16 × 16.

| Biome | Rooms | Its features |
|---|---|---|
| **meadow** | 16 | Open rooms, hedge rows as walls, low ledges, streams as void |
| **ruins** | 18 | Broken walls, daises up stairs, pillars, collapsed floor as void |
| **marsh** | 16 | Boardwalks over water (void), reed beds as walls, raised hummocks |
| **coast** | 16 | Rock shelves (raised), wrecks as walls, tide pools as void |

The generator is the same over each biome's designs: tested on 500 seeds a biome (2,500 floors each), every tile and
piece reachable, never on its last attempt.

## The forest's designs

18 rooms ([forest-rooms.ts](../../packages/domain/src/dungeon/forest-rooms.ts)): 4 start rooms, 4 end rooms, 2 boss rooms
and 8 ordinary rooms, from a 9 × 9 crossing to a 16 × 14 boss glade, with pillars, raised ledges up stairs, drops and
thickets. Every socket sits at level 0, and each kind holds what its role needs (start: entrance, waystone, Spring; end:
stairs down and a mini-boss spot; boss room: the boss's spot; ordinary: chests). Each design is checked by the room
format's parser (uma-stage's `parseRoomDesign`, in its
[formats](https://github.com/luismlorenzana/uma-platform/blob/main/packages/stage/README.md)).

## Front walls

A wall at the south edge of walkable ground (a room's or corridor's front wall, and the walls flanking a corridor leaving
through it) would hide the party from the 35° camera, so the builder **cuts it down to a kerb**, a quarter level high. It
still blocks walking. Pillars and back walls stay full height. This applies to every scene: the towns, the test room,
the test town and the dungeons' floors.

## In the test room

**Scene: Dungeon** builds floor 1 of the test dungeon (the forest's designs, seed 2026); **Next floor** goes on to the
next, round again after the fifth. Every floor draws in 28 calls with the effects on (about 7,000 triangles). Auto-walk
has no loop here; Auto-explore is a dungeon run's.
