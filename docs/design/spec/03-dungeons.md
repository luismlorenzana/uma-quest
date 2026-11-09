# The design spec, part 3: dungeons

> **Status: 2026-11-08, Q17, drafted (D26).** The dungeon calls DN1–DN28 settled with what the slice built (Q10, Q11,
> D18, D22), the generator's rules for all eleven biomes, the bestiary's format (SL8 left it here), Sweeps, and the five
> hand-made dungeons. The danger meter's rate and the floors' size are the slice's **stand-ins** until Q13. Calls
> SP31–SP45. Visual page: [previews/03-dungeons.html](previews/03-dungeons.html).

## The short answer

- **A dungeon is what the slice's forest is,** for every one of the 45 generated dungeons: five floors from one fixed
  seed, a Spring on floors 1 and 3, a waystone by every entrance, the mini-boss before floor 3's stairs and the boss on
  floor 5.
- **Each dungeon has one seed for good,** so its map is the same for every party: the rooms seen are the dungeon's,
  shared, while each party opens each chest once.
- **Foes stand near the dungeon's level:** a level below on floors 1–2, at it on 3–4, a level above on 5; the boss a
  level above.
- **Out-levelled fights sweep themselves:** in a dungeon your party has cleared, a random fight five or more levels below
  you runs on Auto without the fight screen and shows its result.
- **Each biome brings 15–25 room designs** and one family of foes (three regulars and a mini-boss); each zone one large
  boss body ([part 1](01-campaign.md)).
- **The five hand-made dungeons** are six floors each, drawn by hand in the same room format, with set pieces.

## 1. A run (SP31–SP37)

<!-- figure: run-floors -->

| Floor | Rooms (stand-in) | Start room | End room | Chests | Foes' level (dungeon at *L*) |
|---|---|---|---|---|---|
| 1 | 6 | Entrance, waystone, **Spring** | Stairs down | 2 | *L* − 1 |
| 2 | 7 | Entrance, waystone | Stairs down | 2 | *L* − 1 |
| 3 | 8 | Entrance, waystone, **Spring** | Stairs down, **mini-boss** (*L*) | 3 | *L* |
| 4 | 8 | Entrance, waystone | Stairs down | 3 | *L* |
| 5 | 5 | Entrance, waystone | **Boss** (*L* + 1) | 1 | *L* + 1 |

Levels never go below 1. A random fight is two or three of the biome's regulars; the mini-boss comes with one escort and
the boss with two, as the slice's boar and guardian do. *Revised by D34:* a random fight is two or three Regulars, one in
three led by a Key from floor 3; the floor-3 foe is a Key leading two Regulars; the boss is a Boss with two Keys
([Q16](../../handoff/tasks/Q16-baseline-enemies.md), [Q25](../../handoff/tasks/Q25-band-1-encounters.md)).

| Id | Call |
|---|---|
| SP31 | **Every generated dungeon is five floors** in the slice's shape (the table above). Q13's minutes a run may resize the floors; the shape stays |
| SP32 | **Foes' levels in a dungeon at *L*:** *L* − 1 on floors 1–2, *L* on 3–4, *L* + 1 on floor 5 (at least 1); the mini-boss *L*, the boss *L* + 1. This replaces the slice's "a level a floor" stand-in (D22) |
| SP33 | **The danger meter** (settles DN7): full after **28 tiles** on Normal, 1.5× dashing, the start room safe, emptied by a fight and on a new floor; a fight's foes from `fightSeed(seed, floor, fight number)`. **Encounters** (DN8): Normal or Half, a setting on the phone. 28 tiles is a stand-in until Q13's fights a floor |
| SP34 | **Springs** (settles DN15): in the start rooms of floors 1 and 3; one restores the party's HP and MP and revives, then recharges **2 h for that party** wherever its runs are. The recharge is the party's, not the run's, so ending a run never refills a Spring |
| SP35 | **Waystones and wipes** (settles DN16): one by each floor's entrance, touched on walking up or arriving down the stairs; a wipe returns the party beside its last waystone, restored, keeping chests, rooms, beaten foes, and the EXP, JP and gold it earned (SP19) |
| SP36 | **Runs and parties** (settles DN3, DN17, DN18): any party may enter any dungeon; each party has at most one open run; several parties may have runs in one dungeon; only the party you're playing fights, so there is one open fight in the world. A run saves its floor, waystone, each Uma's HP, MP and down, chests opened, rooms seen, foes beaten and fights fought, never the position (D22) |
| SP37 | **Auto-explore** (settles DN26): as built (D22): the nearest unseen room, then beside the stairs down; stops within 5 tiles of a visible foe, when anyone is under a quarter of her HP or down, and with the floor explored; carries on after random fights; the stick stops it. Controls as built: the floating stick, Dash, A, Explore, II |

## 2. Seeds, maps, chests and claims (SP38–SP40)

| Id | Call |
|---|---|
| SP38 | **One seed a dungeon, for good** (settles DN6, DN22): a dungeon's seed is fixed in its data, so its five floors are the same for every party and every run. **The rooms seen are the dungeon's,** shared by all parties (the map remembers); **chests are each party's,** opened once for good. The slice's random run seed becomes the forest's fixed seed in save v4 |
| SP39 | **Claims and registers** (settles DN4): the first party to beat a dungeon's boss claims it: its pennant flies on the world map and the Hub's register board names it. Every Uma in a clearing party, on any run, joins the dungeon's register, and her traveler sheet lists her path: the dungeons she has cleared, in order |
| SP40 | **Pay** (settles DN23): gold and EXP by foe level ([part 2](02-growth.md), [part 4](04-economy.md)); a party's **first clear** of a dungeon pays the boss's bonus and double its materials; chests pay once a party; every later clear pays the boss's normal drops |

## 3. Sweeps (SP41)

DN23 left Sweeps open. In uma-quest a Sweep is a fight the engine plays without the screen:

- **When:** the party has cleared this dungeon, and its average level is at least the fight's foe level + 5.
- **How:** the random fight runs headless on Auto, from the same seed it would have used (the engine is pure), and the
  field shows one line: "Swept: 3 foes, +18 EXP, +24 gold". HP and MP change as the fight left them.
- **If it would lose,** it doesn't sweep: the fight screen opens at the fight's start instead.
- Mini-bosses and bosses never sweep. A setting turns Sweeps off.

| Id | Call |
|---|---|
| SP41 | **Sweeps** (settles DN23's last part): out-levelled random fights in a cleared dungeon run headless on Auto and show their result, exactly as the fight would have gone; a sweep that would lose opens the fight instead. Out-levelled fights pay little anyway (SP18's gap), so Sweeps save time, not grind |

## 4. The generator for every biome (SP42)

The slice's generator (Q10, D18) serves every biome unchanged: a 4 × 4 grid of slots, a spanning tree with now and then
one loop, rooms from the biome's designs by role and sockets, one-tile corridors, every tile and piece reachable from the
entrance (tested over 2,000 seeds). What each biome brings is its **designs** and its kit.

| Biome | Designs | What its rooms use | Drops (`void`) read as |
|---|---|---|---|
| forest | 18 (the slice's) | Thickets, pillars of trunks, raised ledges | Ravines |
| meadow | 16 | Open rooms, hedge rows as walls, low ledges | Streams |
| ruins | 18 | Broken walls, daises up stairs, pillars | Collapsed floor |
| marsh | 16 | Boardwalks over water, reed blocks | Water |
| coast | 16 | Sand and rock shelves, wrecks | Tide pools |
| cavern | 18 | Narrow rooms, stalagmite pillars, close fog and live lights | Chasms |
| highlands | 16 | Many ledges and flights, wind-cut rock | Cliffs |
| snowfield | 16 | Wide rooms, ice-block pillars, drifts | Crevasses |
| desert | 16 | Dunes as raised floor, ruined columns | Sinking sand |
| volcano | 18 | Basalt ledges, lava channels | Lava (a glowing `void`) |
| sky | 16 | Islands joined by bridges | Open sky |

Every biome's designs follow the room format ([kits.md §6](../kits.md)) and the forest's mix: 4 start rooms, 4 end
rooms, 2 boss rooms and 6–14 ordinary rooms, every socket at level 0, each role's pieces on its spots (start: entrance,
waystone, Spring; end: stairs down and a mini-boss spot; boss: the boss's spot; ordinary: chests and decorations).

| Id | Call |
|---|---|
| SP42 | **Biomes are designs plus a kit;** the generator stays the slice's. Each biome has 16–18 designs (DN6's 15–25) in the forest's mix of roles, and reads `void` as its own hazard. A biome met again in a later band reuses its designs and kit, with the zone's colour grade (SP4) |

## 5. The bestiary (SP43–SP44)

> *Revised by D34 (2026-11-09), and by D35 for four franchises (Azur Lane, NIKKE, Genshin Impact, Wuthering Waves) picked
> from the owner's tier boards:* the enemies are NIKKE and Azur Lane characters in the owner's three tiers (Boss, Key,
> Regular), drawn as a few authored poses each, kept private in master data and placed by id
> ([the enemy art review](../enemy-art-review.md), EN1–EN13). A dungeon's slots, not its characters, set ranks, roles,
> elements and weaknesses ([Q25](../../handoff/tasks/Q25-band-1-encounters.md)). The monster families, bodies and colour
> variants below are retired; what survives is weaknesses v2 dealt per dungeon.

Q16 wrote the contract a foe is drawn to (cells, anchors, facing right, the actions idle, attack, cast, hurt and down
with their events). The bestiary's format adds what the game needs to field them:

| Kind | A biome has | Sizes | Roles in the foe builder |
|---|---|---|---|
| **Regulars** | 3 (guard, skirmisher, caster), like the forest's beetle, wolf and sprout | Small or medium cell | Regular, with weaknesses v2's four kinds (2 Arms + 2 elements) |
| **Mini-boss** | 1 body, like the forest's boar | Medium-large | Captain, three kinds, an escort |
| **Resident bosses** | Its zones' large bodies ([part 1](01-campaign.md) §4.4) | Large | Champion, three kinds, two escorts |

**A foe's data** (uma-quest's own, in the domain; original names, so in git): its id and working name, its body (the
uma-art foe family it's drawn with), its **colour variant** (a palette row the builder applies, so a body reused in
another band or zone looks its own without new art), its role, its weaknesses (dealt by weaknesses v2's rule from the
dungeon's seed, so neighbours never share a list), its moves from the foe builder's kinds, and a boss's escorts.

**The art's count:** 11 biomes × 4 bodies = 44 small and medium bodies, plus 26 large bodies for the residents, about
70 foe families for the whole game, each reused across bands by colour variant. Band 1 needs its five biomes' 20 and its
six large bodies (the slice's forest family is Q16's).

| Id | Call |
|---|---|
| SP43 | **The bestiary's format** (SL8): a biome's family is three regulars and a mini-boss, a zone's residents share a large body; a foe's data names its body, colour variant, role, seeded weaknesses, moves and escorts. Weaknesses follow weaknesses v2 as copied (regulars four kinds, bosses three; shields 2–3, 6 and 8). *Revised by D34:* a dungeon's encounters are slots (Regulars by role, a Key, a Boss) filled from pools of character ids; weaknesses v2 dealt per dungeon by slot |
| SP44 | **Colour variants, not new bodies,** for every reuse: a palette row a band or zone, applied by the builder. That keeps the bestiary near 70 families (campaign.md: about 30 large bodies plus each biome's common foes). *Revised by D34:* retired; every enemy is a character of her own, and a dungeon reuses characters through its pools |

## 6. The five hand-made dungeons (SP45)

Each region's last dungeon, Lv 46–50 ([part 1](01-campaign.md) §4.3), drawn by hand rather than generated:

| | Generated | Hand-made |
|---|---|---|
| Floors | 5 | **6** |
| Layout | Rooms from a seed | Whole floors drawn in the room format, read by the same builder |
| Springs | Floors 1 and 3 | Floors 1 and 4 |
| Mini-bosses | One, before floor 3's stairs | Two, on floors 2 and 4 |
| Set pieces | Kit props | Kit props plus a few unique props of its own (a shrine bell, a drake's throne) |
| Boss | The resident or a chapter boss | The region's last resident, or a chapter 5 boss |

| Id | Call |
|---|---|
| SP45 | **The hand-made five** (settles DN5 as CM29 revised it; the packet's "capitals"): six floors each, whole floors drawn by hand in the room format, two mini-bosses, Springs on floors 1 and 4, a few unique props. Built in Phase 6 with band 5 |

## 7. Numbers (from Q13)

| Number | Stand-in now | Q13 |
|---|---|---|
| Tiles a fight (Normal) | 28 | Waiting: set so a floor is about four fights |
| Rooms a floor | 6, 7, 8, 8, 5 | Waiting: set so a run is about 30 minutes |
| Minutes a fight (random, on Auto at 2×) | about 1 | Waiting |
| Fights a run | about 16, plus the two bosses | Waiting |

## 8. The dungeon calls, settled

| Call | Now |
|---|---|
| DN1 | Revised by CM1 and CM2; moot |
| DN2 | Revised by CM19, CM20 and CM25; settled by [part 1](01-campaign.md)'s SP1, SP4 and SP7 |
| DN3 | Settled by SP36 |
| DN4 | Settled by SP39 |
| DN5 | Revised by CM29; settled by SP45 and part 1's SP9 |
| DN6 | Settled by SP38 and SP42 |
| DN7, DN8 | Settled by SP33 (the rate a stand-in until Q13) |
| DN9 | Holds as built (D22): only mini-bosses and bosses stand on the field |
| DN10 | Revised by CM30; settled by [part 2](02-growth.md)'s SP18 |
| DN11 | Settled by part 2's SP20 |
| DN12, DN13 | Hold as built (D13, D22) |
| DN14 | Settled by [part 4](04-economy.md) |
| DN15 | Settled by SP34 |
| DN16 | Settled by SP35 |
| DN17, DN18 | Settled by SP36 |
| DN19 | Moot here |
| DN20, DN21 | Settled by part 1's SP8 and part 4 |
| DN22 | Settled by SP38 |
| DN23 | Settled by SP40 and SP41 |
| DN24 | Holds as built (Q6): single file in the leader's footsteps |
| DN25 | Done by uma-platform's UA7 and UA12 (walking in four facings, the left drawn, P105) |
| DN26 | Settled by SP37 |
| DN27 | Holds as built (Q4): battery saver on by default on a phone; three.js loads on demand |
| DN28 | Holds as built (Q5): kits are 2D art, built into 3D by code |
