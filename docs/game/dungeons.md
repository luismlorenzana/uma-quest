# Dungeons

> **Status: 2026-11-12, Q10 (D18), Q11 (D22), Q12 (D23), save v4's runs and growth (Q20, D31), and band 1's ten dungeons (Q24, D63).** How a dungeon is
> generated (five floors from a seed and a biome's room designs, every room reachable) and how a run plays: the world map →
> any of band 1's ten (`/dungeon/:id`), each on its biome's kit from uma-art 2.28.0: the forest's two on ChatGPT's painted
> forest kit (Q7), the meadow, ruins, marsh and coast on their code-drawn kits (Q33). Foes are stand-ins until ChatGPT's Q16; rewards follow the design spec (Q17) as its packets land. Visual page: [previews/dungeons.html](previews/dungeons.html).

## The short answer

- **The same seed always makes the same five floors** (DN6), on every device, so a run saves its state without its map
  (DN18). **Each dungeon has one seed for good** (SP38, Q20): every party and every run walks the forest's same five
  floors, and the rooms seen are the dungeon's, shared.
- **Runs belong to parties** (SP36): the active party's run, its Springs and its chests are its own; the travelers grow
  after every won fight, and a level gained mid-run raises what she carries.
- **A floor** is 5–8 rooms from the forest's 18 designs, placed in slots on a 4 × 4 grid and joined by one-tile corridors,
  as a random tree with now and then one loop.
- **Every walkable tile and every piece is reachable** from the floor's entrance: checked on every floor, and tested over
  2,000 seeds (10,000 floors), all passing on their first layout.

## Playing a run (Q11)

The world map → **The forest**, or Home's **Continue the forest · floor n** with the active party's run open. A new run
walks the forest's one seed (`warrior-1a`, seed 20,261,108). The five walk the floor in single file (Q6), the party's
leader in front (the inn, Q12), on ChatGPT's forest kit (Q7, uma-art 2.23.0; the stand-in only while its page loads).

| | |
|---|---|
| **The screen** | The floating stick on the left half; **Dash**; **A** (Interact), with what it would do over it ("Go down", "Spring", "Open"…); **Explore**; **II** for the pause menu. Top: the floor and its foes' level, the danger meter; the party strip (each Uma's level, HP and MP) |
| **Random fights** (DN7) | The danger meter fills with distance walked: full after **28 tiles** on Normal, 1.5× as fast dashing. Full starts a fight and empties the meter. **The start room is safe.** A fight's foes come from `fightSeed(seed, floor, fightCount)`, so a run meets the same foes however often it's reopened |
| **Encounters** (DN8) | **Normal** or **Half** (half the fill), in the pause menu, remembered on this phone and never in the save |
| **Fights** | Q9's fight screen, the party at the HP and MP it carries (DN12) and the foes at **the spec's levels by floor** (SP32): a level below the dungeon's on floors 1–2, at it on 3–4 and a level above on 5, never under 1, so the forest (Lv 1) stands at Lv 1, 1, 1, 1 and 2; the mini-boss at the dungeon's level and the boss a level above, their HP growing with the party's skill reach (uma-rpg's D282). **The party stands as its travelers** (Q20): each Uma at her own level, class and Class Rank, on her own outfit's stats from master data (her base stats at her starting stars and her growth rates; the average outfit only until they load), her gear at G0 until Q29's smith. The fight's own **II** resumes or **Flees** a random fight, keeping the HP the party has then. **Auto** stays on from one fight to the next |
| **Visible foes** (DN9) | Only the mini-boss (floor 3, before the stairs) and the boss (floor 5) stand on the field, as foe cards (Q16's stand-ins). Walking into one starts its fight; no fleeing it; beaten, it's gone for the run. With the chapter open, the boss meets the party with the chapter's scene first, and beating it sets the chapter's boss flag (Q12, [story.md](story.md)) |
| **Growth** (SP18–SP20, Q20) | After every won fight, each Uma standing earns its EXP: (120 + 16 × foe level) ÷ 10, ×1.5 for the mini-boss and ×2.5 for the boss, × the level gap (0.2–1.5), ×2 while she is below her party's average level; and **1.5× it as Job Points**. The downed earn nothing; a lost or fled fight pays nothing; a wipe keeps what was earned. **A level gained mid-run** raises her current HP and MP by the gain in their maximums (no free heal) and shows **Level up! Summoner Lv 2** on the field. A forest fight at Lv 1 pays 14 EXP and 21 JP; Lv 2 takes 136 EXP |
| **Springs** (DN15, SP34) | In the start rooms of floors 1 and 3. **A** restores every Uma's HP and MP and revives the fallen, then the Spring recharges for **2 h for that party**, wherever its runs are, so ending a run never refills it (its button shows the wait). A party already well spends nothing |
| **Waystones** (DN16) | One a floor, by its entrance. Walking up to it (1.6 tiles) touches it, and so does arriving down the stairs beside it: it becomes the run's checkpoint |
| **A wipe** | A lost fight, or a fight that leaves everyone down: the party returns to its last waystone, restored, keeping chests opened, rooms seen, foes beaten, and the EXP and JP its travelers earned |
| **Chests** (DN22, SP38) | **A** opens one **once for the party, for good**, showing it open: a later run of the same party finds it open. Another party finds its own. **It pays** (Q26, SP48, SP52) 2.5*g* at its floor's foe level, and in half the chests (the same ones every time, by the seed) one material; no tonics ([economy.md](economy.md)) |
| **Pay** (Q26) | A won fight pays *g* (a random fight), 5*g* (the mini-boss) or 10*g* (the boss) at its foes' level into the purse, the mini-boss and boss drop their dungeon's kind of material, doubled before the party's first clear; the Victory shows it. A wipe keeps what was earned (SP35) |
| **First clear and claim** (Q26, SP39, SP40) | Beating the boss adds the dungeon to the party's cleared list (the first time pays +10*g*), claims it for the party if nobody has (its pennant on the map, its line on the Hub's register board), and puts every member on its register and the dungeon on each one's path |
| **Sweeps** (Q26, SP41) | In a dungeon the party has cleared, a random fight five or more levels under the party's average plays itself on Auto from the same seed: **Swept: 3 foes · +18 EXP · +24 gold**. One it wouldn't win opens on the fight screen; mini-bosses and bosses never sweep. **Sweeps** in the pause menu, on by default, kept on the phone |
| **The Party sheet** (DN13) | The pause menu's **Party** (both uma-kit sheets from the stage's right edge, Q21): each Uma's level, EXP toward the next and unspent JP (Q20), HP and MP; the Healer's heals and revives cast outside a fight for their MP, through the engine's own code (`castInField`); and the bag's items (Q12): a **Tonic** or a **Revive** on the Uma you pick, a **Party meal** on everyone standing ([town.md](town.md)) |
| **Auto-explore** (DN26) | **Explore** walks to the nearest room not yet seen (its reachable tile nearest its middle), then beside the stairs down. It stops near a visible foe (5 tiles), when anyone is under a quarter of her HP (or down), and with the floor explored; it carries on after each random fight. Moving by hand stops it |
| **Stairs** | **A** by the stairs down: the next floor's entrance. By the entrance: up to the floor before, beside its stairs down, or out of the forest on floor 1 |
| **Leaving** | **Leave the forest** (or the entrance on floor 1) goes to the world map with the run kept; the inn rests an open run's party. **End the run** (tapped twice) closes it |
| **Cleared** | The boss beaten: **The forest is cleared**, the run's fights and what its chests gave (gold and materials), the first clear's bonus and the claim; leaving ends the run and goes to the world map |

**Saved in save v4** ([architecture.md](architecture.md#the-save), Q20): on the active party, the run's floor and
waystone, each Uma's HP, MP and down, foes beaten and fights fought; the party's chests (for good) and Springs (2 h each);
the dungeon's rooms seen (shared); each traveler's level, EXP and JP. **Never the position** (DN18): a reopened run starts
beside its last waystone. Each change is kept on the phone at once and synced 3 s later. A run open when save v4 arrived
keeps its own seed, chests and rooms until it ends; the next run walks the forest's seed.

**Measured as it plays** (R17): each floor played is a measurement of kind `run` (scene `<dungeon>-<floor>`, `warrior-1a-3`
from Q20), with its
minutes (fights included, the app hidden left out), its fights and the field's fps, synced with no prompt, for Q13.

**For development:** `/dungeon?debug` shows the run's state and puts the engine and the director on `window.questStage`
and `window.questRun`, so a check can step frames by hand.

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
is `fightSeed(dungeon seed, floor, fight number)`, so a run reopened from its save meets the same foes (DN7, Q11).

## Band 1's ten dungeons (Q24)

Each has one seed for good (SP38) and its level, weapon kind, biome and name from the world's places
([map.md](map.md)); its five floors are its biome's generator output, tested sound.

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
  run a party, SP36); **End the run** in the pause menu closes one.
- **Foes until Q25:** every dungeon fields the forest's fights at its floors' levels (SP32: *L* − 1, *L*, *L* + 1), on
  stand-in bodies. **The balance bar** holds at all ten levels: a party on curve wins at least 80% of 200 random fights and
  its mini-boss and boss on three seeds.
- **On the map:** the ten are built; the forest and the thicket are one tap from the Warrior town, and the other eight open
  once Q23 builds their region's town.

## Each biome's designs (Q24)

Written like the forest's ([band1-rooms.ts](../../packages/domain/src/dungeon/band1-rooms.ts), one shared helper,
[room-plan.ts](../../packages/domain/src/dungeon/room-plan.ts)), each in the forest's mix: 4 start, 4 end and 2 boss rooms,
then a large one, a rest room, a small corridor, a bend and the rest; every socket at level 0; rooms up to 16 × 16.

| Biome | Rooms | Its features |
|---|---|---|
| **meadow** | 16 | Open rooms, hedge rows as walls, low ledges, streams as void |
| **ruins** | 18 | Broken walls, daises up stairs, pillars, collapsed floor as void |
| **marsh** | 16 | Boardwalks over water (void), reed beds as walls, raised hummocks |
| **coast** | 16 | Rock shelves (raised), wrecks as walls, tide pools as void |

The generator is the slice's, over each biome's designs: tested on 500 seeds a biome (2,500 floors each), every tile and
piece reachable, never on its last attempt.

## The forest's designs

18 rooms ([forest-rooms.ts](../../packages/domain/src/dungeon/forest-rooms.ts)): 4 start rooms, 4 end rooms, 2 boss rooms
and 8 ordinary rooms, from a 9 × 9 crossing to a 16 × 14 boss glade, with pillars, raised ledges up stairs, drops and
thickets. Every socket sits at level 0, and each kind holds what its role needs (start: entrance, waystone, Spring; end:
stairs down and a mini-boss spot; boss room: the boss's spot; ordinary: chests). Each design is checked by the room
format's parser, and the format is [kits.md §6](../design/kits.md#6-the-room-design-format-for-the-generator-q10).

## Front walls

A wall at the south edge of walkable ground (a room's or corridor's front wall, and the walls flanking a corridor leaving
through it) would hide the party from the 35° camera, so the builder **cuts it down to a kerb**, a quarter level high. It
still blocks walking. Pillars and back walls stay full height. This applies to every scene: the test room, the test town
and the dungeon's floors.

## In the test room

**Scene: Dungeon** builds floor 1 of the test dungeon (seed 2026); **Next floor** goes on to the next, round again after
the fifth. Every floor draws in 28 calls with the effects on (about 7,000 triangles). Auto-walk has no loop here; a run's
Auto-explore is in the forest.
