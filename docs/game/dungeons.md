# Dungeons

> **Status: 2026-11-08, Q10 (D18).** How a dungeon is generated: five floors from a seed and a biome's room designs,
> every room reachable. Walkable now in the test room (pause menu → **Scene: Dungeon**, **Next floor**); playing a run
> (battles, Springs, waystones, chests, Auto-explore, save v2) is Q11. Visual page:
> [previews/dungeons.html](previews/dungeons.html).

## The short answer

- **The same seed always makes the same five floors** (DN6), on every device, so a run saves its state without its map
  (DN18).
- **A floor** is 5–8 rooms from the forest's 18 designs, placed in slots on a 4 × 4 grid and joined by one-tile corridors,
  as a random tree with now and then one loop.
- **Every walkable tile and every piece is reachable** from the floor's entrance: checked on every floor, and tested over
  2,000 seeds (10,000 floors), all passing on their first layout.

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
the fifth. Every floor draws in 28 calls with the effects on (about 7,000 triangles). Auto-walk has no loop here; Q11's
Auto-explore replaces it.
