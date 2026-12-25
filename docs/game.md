# The game

> **As built, 2026-11-13.** Every rule the game plays by today, written from the code. When a rule changes, this page
> changes in the same commit. How it's built is in [technical/](technical/); what comes next is in
> [the issues](https://github.com/luismlorenzana/uma-quest/issues). Visual page: [game.html](game.html). Elarion, its kingdoms, the ten powers and the women are
> Quest's own canon, in `games/quest/` of the private uma-canon workspace; this page is the rules the game plays by.

## At a glance

uma-quest is a single-player HD-2D travelers RPG for the iPhone's Home Screen. Travelers walk a 3D world drawn in pixel art,
form parties, clear five-floor dungeons in turn-based fights, grow, and spend what they earn in towns.

| | Today |
|---|---|
| **World** | A disc of 76 places: the Hub, 25 towns and 50 dungeons (Lv 1–50). **Band 1 is open:** the Hub, five towns and ten dungeons, Lv 1–10 |
| **Travelers** | The roster is who you chose and recruited; the whole cast waits on the world map to be recruited |
| **Parties** | Up to 20, one to five travelers each; one is played at a time |
| **Fights** | Turn-based, five Umas against up to eight foes and two waves; shields, breaks, charged moves, Limit Breaks, Auto |
| **Growth** | Each traveler levels to 50 on her own; Job Points buy Class Ranks (10–50) and the other classes of her Way |
| **Economy** | Gold and weapon materials from fights and chests; items, armor and weapon raises in town |
| **Start** | A title, a short opening, and **Choose five** from the whole cast; the party sets out from the Hub |
| **Story** | Lands as a private story pack while the game is played (the cast, the opening today); one stand-in chapter in the Warrior town |
| **Save** | One document on the phone first, synced to the cloud; nothing is lost offline |

## Elarion

The canon build opens **Play** from the title. Choose the unseen Crownbearer’s name and pronouns, then read the accepted opening in Mirrorgate. The Hub links to Calendar, Heroines and Chapters. Continue resumes the saved location, scene or battle on its recorded release. An idle save can adopt a compatible update and keeps the previous checkpoint and replay pins. The [canon cutover](https://github.com/luismlorenzana/uma-quest/issues/68) tracks the acceptance and publication gates.

Each Uma has a personal gift, one weapon kit and one equipped technique. The five act once per round in any order, enemies show their targets, and a Break interrupts that round’s enemy intent. Techniques use shared Focus. Some battles protect a gate or convoy for a fixed number of rounds. A lost defense can be retried or carried forward through a recovery mission. The journal replays the recorded dialogue branch. See the [Elarion rules and implementation](technical/elarion.md).

The **Two Banks** fixture has two sister districts. Switch the active party above the district map. Select a place to see its available routes and Crownwheel venues. Each district keeps its own choices, provisions, project, companies and checkpoint. The shared mission opens after both preparation paths. Its victory settles once and opens each district’s return. During a battle, **District map** shows where the party is fighting and **Resume battle** returns to the saved round.

**Calendar** opens Crownwheel’s authored route catalogue. Rest-day dates open on day six of the week. An authored daily route opens on any eligible day after courtship. Choose a route and venue to start now or **Book** and **Meet**. When a daily pool is present, **Next day** moves Crownwheel one dawn while idle. An open date resumes on its saved visit, invitation, goodbye or morning. Finishing an overnight fills the Heroine’s Vow and raises her rank up to four. Leaving grants neither. An attended date advances Crownwheel one day when it settles and returns to its saved district and place. The Journal replays attended dates on their recorded release. Road and battle actions leave bookings and calendar time as they were. Vow helps eligible fighters who deploy and spends up to 25 per departure. Retry uses the same formation and perks from launch. [Sister district and Crownwheel rules](technical/elarion-sisters.md)

In **Juniper of Alder Ford**, select a contact at her map location. Finish the introduction to begin her recruitment route. A successful invitation adds a reserve to the local roster. The **Formation** control can place that recruit in an authored encounter slot before departure. Follow-up conversations earn Friendship once each. A separate agreement to court opens the contact’s date routes at their unlocked venues. Repeat chats and Journal playback leave Friendship, Vow and provisions as they were. [Recruitment and courtship](technical/elarion-contacts.md)

In Canon, choosing **Later** at a fixed-seat heroine’s courtship invitation leaves the chapter complete. Back in her district, **Heroines → Revisit courtship** opens the invitation on its own. Asking again leaves Crownwheel, rank, Vow and chapter rewards intact. An earlier settled **Later** still opens that invitation after a compatible update. It counts as Trusted on the heroine’s profile. A first invitation still follows its own trust prerequisites. An affirmative answer opens the normal date eligibility checks.

When a release binds heroine routes, **Chapters → Party → Heroine** and **Heroines** open the same personal chapter. The heroine’s profile follows Met, Friend, Trusted, Dating and True Love from her authored choices and completed scenes. **Personal ending** opens at True Love after the chapter’s native requirements are met.

When a release includes rank scenes or personal endings, the district map and kingdom itinerary open them after the heroine reaches the authored rank and meets any required date, choice, or chapter conditions. Personal endings stay available after the expedition’s campaign closes. The Journal preserves completed scenes on their recorded release, including scenes retired from the district map and itinerary. [Relationship scenes and ending conditions](technical/elarion-contacts.md#rank-scenes-and-personal-endings)

A kingdom expedition can open up to four pairs in order. Both returns from a pair open the next pair. Earlier district routes and ledgers stay available. A guest with a fixed seat in a later pair takes that seat when her pair opens. Her journal, courtship decisions, rank and Vow follow her, and she leaves the host party’s reserve and formation options.

The kingdom itinerary follows the academy board visits, the capital contest, each pair’s Herald and both local crownings. Each stronghold Queen records a verdict. A defeated bound encounter and its return scene restore the five named queens of its stone. The shared First Hall rite checks the approaches, crowns and restored Queens from the account’s pinned expeditions. The true ending requires the six Prism sides after the Veil closes. [Kingdom itinerary and finale rules](technical/elarion-kingdom.md)

Approved Quest wardrobes can appear in character cards, conversations, dates and battle portraits. Elarion loads these looks with the expedition's saved release. Locations without backdrops keep the map or battle board. Battle cards identify each ally’s equipped weapon even when a matching figure is unavailable. Concord uses its own standard portrait selection. [Quest standard Base Art](technical/quest-standard-art.md)

**Settings → Character Art** opens the approved Wardrobes gallery. Find an actor by name or franchise and choose one of the ten looks. Browsing leaves all expeditions, recruits and outfits used in play as they were.

## Starting out

| Beat | What happens |
|---|---|
| **The title** | The game's name at dusk. **Continue** opens where the active party stands (a save with a party); **New game** (a save with none); **Settings** (the account, the save's sync and the build, for now) |
| **The opening** | A few lines in the text box over a dusk backdrop, before any party exists: the story pack's opening, or three plain narrated lines until it lands. Tap to go on; **Skip** ends it. It plays once (`opening.done`) |
| **Choose five** | The whole cast as cards (bust, name, Way), in Way tabs with counts, sorted by Way or name; the focused traveler's detail (Way, starting class, its three weapons, her Lv 1 numbers, her intro line); five places, the first leading. **Suggest** fills empty places with one of each missing Way, re-rolling only what it filled; **Set out** at exactly five, after one confirm |
| **Setting out** | The five join at Lv 1, each in her starting class, as party `p1` standing in the Hub, which the save reaches |
| **Four hints** | In the Hub, once each on the phone: the gate opens the world map; more travelers wait to be recruited from the map; any inn rests and changes your party; a traveler's sheet spends her Job Points |

- **Choose five's rules:** exactly five; one healer class a party (a second traveler starting as a Cleric or Paladin is
  locked, and her card offers **Swap** with the healer already picked; a Healer who starts in another class isn't one);
  one Uma a place, by the cast's own grouping (none by default, so sisters are their own Umas); no healer only warns.
  With five picked, any other card offers **Swap for…** a place.
- **The cast** is the story pack's when it has landed (each traveler's outfit, Way, starting class and, optionally, her
  name, intro and more), else the ten travelers the game knows.
- **A new account starts empty** (no travelers, no parties) and goes to New game. A save that has a party never sees it,
  and nothing a player does resets a save. **New game preview** (on the account page) plays the opening and Choose five
  on any save and saves nothing.

## The world

**The disc.** The Hub in the middle, five regions as wedges clockwise from the top (Warrior, Spellblade, Mage, Summoner,
Healer), each with five zones as rings going out, zone *b* for band *b*. A zone is a town and two dungeons.

| Places | Id | Count | Each has |
|---|---|---|---|
| The Hub | `hub` | 1 | An inn, a shop, the lodge, the register board |
| Towns | `<region>-<band>` | 25 | Its region's kit, an inn, a shop, a chapter marker, townsfolk, a gate |
| Dungeons | `<town>a` (easier), `<town>b` (harder) | 50 | A level, a biome, a weapon kind, one seed for good |

- **Levels:** region *r* (Warrior 0 … Healer 4) in band *b* stands at place (*r* − *b* + 1) mod 5; its easier dungeon is
  Lv 10(*b* − 1) + place + 1, its harder one five more. Every level 1–50 is exactly one dungeon's.
- **Weapon kinds** (what a dungeon's bosses drop), the same in every band: Warrior greatsword and axe, Spellblade katana
  and lightning tome, Mage fire and ice tome, Summoner bow and dark tome, Healer lance and light tome.
- **Biomes by zone** (band 1 to 5): Warrior forest, cavern, highlands, desert, volcano; Spellblade meadow, coast, ruins,
  snowfield, sky; Mage ruins, forest, snowfield, cavern, ruins; Summoner marsh, meadow, cavern, highlands, desert;
  Healer coast, marsh, forest, meadow, snowfield.
- **Band 1's names:** the Warrior, Spellblade, Mage, Summoner and Healer towns; the forest (Lv 1), the meadow (2), the old
  school (3), the bog (4), the tide shore (5), the thicket (6), the storm fields (7), the cold cloister (8), the gloom fen
  (9), the pearl strand (10). Bands 2–5 read "Mage 3, Lv 21" and are closed.

**Travel.** A place is one tap away when the save has reached it or it's linked to a reached place; the Hub is reached in
every save. Links: the Hub to the five zone-1 towns, a town to its two dungeons, a town to the next town out. Only built
places open; the rest show **Not open yet**.

- **A zone's sheet** lists its town and dungeons with level, biome and kind, what waits there (a run and its floor, the
  chapter, who claimed it) and **Travel**, **Enter**, **Continue** or **Continue it**.
- **Travelling to a town** stands the active party there and reaches it. A party with a run open stays in its run: the
  town is only reached.
- **The party picker** (top right of the map) lists every party and where it stands; a tap makes it active and opens
  its screen. Only the active party moves or fights.
- A claimed dungeon flies a pennant on the map.

## Towns

Every town has the same services; each region's town is built on its own kit, and the Hub on the Warrior kit.

| Where | Interact (A) | What |
|---|---|---|
| **The inn** | **Inn** | **Rest:** the active party's open run back to full HP and MP, the fallen revived, free. **Parties:** the party menu. **Classes:** each member's traveler sheet, where her class changes. **Who leads:** the party's leader, at the front on the field |
| **The shop** | **Shop** | **Buy** (items, armor), **Smith** (weapon raises), **Exchange** (materials) ([the economy](#the-economy)) |
| **The chapter's townsperson** | **Talk** | The chapter's scene when one is due, a short line otherwise |
| **Townsfolk** | **Talk** | Four a town (three in the Warrior town), standing or strolling, each with a short line |
| **The gate** | **World map** | The disc |
| **The lodge** (the Hub) | **Lodge** | Every roster traveler in no party, with level and class; tap one for her sheet |
| **The register board** (the Hub) | **Register board** | Band 1's ten dungeons: who claimed each and every Uma who cleared it |

| Town | Size | What it looks like |
|---|---|---|
| **The Hub** | 36 × 26 | A fountain square under a terrace: inn, shop, two houses, the lodge and the register board; no chapter marker |
| **Warrior town** | 30 × 22 | The inn and three houses on a terrace above a square with the shop, the well and a market stall. Every account starts here |
| **Spellblade town** | 30 × 24 | An open green below a low terrace, a hedge row across the middle |
| **Mage town** | 30 × 24 | An old school's courtyard, the school on a dais up stairs, broken colonnades |
| **Summoner town** | 30 × 24 | Stilted houses on a raised boardwalk, the inn and shop on the low street |
| **Healer town** | 30 × 24 | A beach street, a terrace above it and a shrine square two flights up |

The town's pause menu: **Bag** (items and materials), Battery saver, World map, Home.

## Travelers and the roster

A traveler is one outfit: her own level, class, gear, Way and story progress, whatever party she's in.

- **The cast** is everyone the game offers: the story pack's (each traveler's outfit, Way, starting class and, optionally,
  her own name, intro, where she waits and recruit line), else the ten travelers the game knows.
- **The roster** is the save's travelers: the five chosen in Choose five and everyone recruited since. The party menu, the
  lodge and the register board show only them, and nobody is ever un-recruited.
- **Recruiting** happens on the world map. Each cast traveler not on the roster **waits at a place**: the cast's place for
  her, else her Way's band-1 town. **Recruit · N** (under the party picker) opens the panel: everyone waiting in Way tabs
  with counts, each with her starting class and where she waits; her card shows her Lv 1 numbers and intro. A town's dot
  on the disc shows how many wait there, and its zone sheet shows them as a strip of busts that opens her card.
  Recruiting is **free and at once when her place is open** (built and one tap from a reached place, so all of band 1
  from the start). She joins at Lv 1 in her starting class and rests at the Hub's lodge; her recruit line plays (the
  cast's, or "(Name) joins the roster. She rests at the Hub's lodge."). The catch-up EXP (double below the party's
  average level) brings recruits up.
- **Her Way** is one of five: Warrior, Spellblade, Mage, Summoner, Healer: the cast's, else the owner's board for batch 1
  and wave 2, else her best running style in master data:

  | Best running styles | Way |
  |---|---|
  | Front among them | Warrior |
  | Pace alone | Spellblade |
  | Pace with Late or End | Mage |
  | End among them | Summoner |
  | Late alone | Healer |

- **One Uma, one place:** the cast decides who is the same person (`sameAs`); by default every cast traveler is her own
  Uma, sisters included. Two outfits of one Uma never share a party.
- **Names, busts and stats** come from master data at run time, never from the repo (a sister's own name from the cast).
  Her six fight numbers grow from her outfit's base stats and growth rates. A traveler without field sprites walks as a
  stand-in figure and fights in her adult art when she has it.

## Parties

The inn's **Parties** opens the party menu: the parties on the left (★ the active one), the chosen party's five in the
middle, the roster on the right in five Way tabs.

| Action | What it does | Refused when |
|---|---|---|
| **+ New** | The lowest free id `p1`…`p20` at this town; fills one of each Way in the order Warrior, Healer, Mage, Summoner, Spellblade, each the first free traveler of that Way the party can take; the first filled leads | 20 parties stand; nobody is free |
| **Add** / **Move** | She joins the chosen party, moving from her own | The party is on a run; it has five; another outfit of her character is in it; her class heals and it already has a healer class; her own party is on a run; she's its last member |
| **×** | She goes to the lodge; the lead passes to the next in line | Her party is on a run; she's its last member |
| **Lead** | She leads the field and the chapter | Her party is on a run |
| **Disband** | Its travelers go to the lodge with all their growth; its chests, Springs and clears go with it; its claims stay on the register board | It's on a run; it's the last party |
| **Play this party** | It becomes active and its screen opens: its town, or its run | — |

- **Healer classes** are the Paladin and the Cleric: one a party. A party with none shows **No healer class**, a warning
  only.
- **Any inn changes any party not on a run.** A run is a party in a dungeon, so it stays as it is until the run ends.
- The field always shows five walkers; a party under five fills the empty places with stand-in figures. Fights take only
  the members.

## Growth

**EXP.** After every won fight each standing Uma earns (120 + 16 × foe level) ÷ 10, × 1.5 for a mini-boss and × 2.5 for a
boss, × the level gap (1 + 0.1 × (foe level − her level), held between 0.2 and 1.5), × 2 while she is below her party's
average level. A Lv 1 forest fight pays 14 EXP; Lv 1 → 2 takes 136. The downed earn nothing; a lost or fled fight pays
nothing; a wipe keeps what was earned. The level cap is 50. **A level gained mid-run** raises her current HP and MP by
the gain in their maximums, and the field toasts **Level up! (name) Lv 2**, adding **a new skill slot** at Lv 10, 20, 30
and 40.

**Job Points.** Each win pays her 1.5× her EXP as JP, into her own pool, spent anywhere outside a fight:

| Buy | Cost |
|---|---|
| One Class Rank in a class she holds | 120 + 16 × rank (280 at Rank 10, 904 at Rank 49; 23,680 from 10 to 50) |
| Another class of her Way, opened at Rank 10 | 3,600 |

| Way | Starts as | Can open |
|---|---|---|
| Warrior | Brawler | Arms Spellblade, Arms Summoner |
| Spellblade | Arms Spellblade | Tome Spellblade, Arms Summoner, Paladin |
| Mage | Sorcerer | Tome Spellblade, Tome Summoner |
| Summoner | Tome Summoner | Arms Summoner, Tome Spellblade, Cleric |
| Healer | Cleric | Paladin, Arms Spellblade, Tome Summoner |

**A class's ladder.** Each class fights with three preset weapons, one skill tree each. Rank 10 opens depths 1 and 2 (six
skills), Rank 20 depth 3, 30 depth 4, 40 depth 5 (fifteen skills). The branch at Rank 20 and the capstone and mastery at
50 are not built yet.

**Skills.** She carries 3 skill slots, one more at Lv 10, 20, 30 and 40 (seven at most). **Auto** (nothing equipped, where
every traveler starts) takes each weapon's deepest skill in turn. Once you equip one, her loadout is exactly your pick, up
to her slots, each skill once; **Auto** goes back. Each class keeps its own pick; a skill she no longer holds is dropped.

**Changing class** happens only at an inn, to a class she holds, never while her party is on a run, and never into a
second healer class in her party. Each class keeps its own rank and skills.

**Built into her fight numbers:** her outfit's stats at her level and class; extra stats that open at Lv 1, 6, 11, 16 … 46;
her class's Limit Break from Lv 5; her weapons' might and her armor (below).

**The traveler sheet** opens from the party menu, the inn's Classes, the lodge and the dungeon's Party sheet (**Sheet**):

| Tab | Holds |
|---|---|
| **Status** | Level, EXP to next, JP, class and rank, HP, MP, ATK, M.ATK, DEF, M.DEF, Speed, skill slots |
| **Classes** | Her Way's classes: **Raise** (the next rank's cost), **Open** (3,600), **Fight as this** at an inn |
| **Skills** | Each held class's skills by weapon and depth with MP; tap to equip or drop; **Auto** |
| **Gear** | Her armor's grade and the ten weapon kinds' grades and might, her class's three highlighted |
| **Path** | Her chapters done and the dungeons she has cleared, in order |

## Gear

- **Weapon grades** are hers by kind, G0–G10, and serve every class she fights as. A grade adds might to hits of its
  kind: 0, 1, 4, 8, 12, 19, 26, 35, 45, 57, 68 for G0–G10.
- **Armor** is one suit, G0–G10. Each grade adds 15 HP, 3 MP, 4 DEF, 4 M.DEF, 1.2% evasion, offense to her class's
  channel (5 × ⌈g ÷ 2⌉ + 2 × g) and 2 × g flat damage on her lead weapon kind.
- A band's play is built for grades 2*b* − 1 and 2*b* (band 1: G1–G2).

## Dungeon runs

**A dungeon** is five floors made from its one seed and its biome's room designs, the same for every party and every run.
Rooms seen are the dungeon's, shared by every party.

| Floor | Rooms | Start room | End room | Chests | Foes' level |
|---|---|---|---|---|---|
| 1 | 6 | Entrance, waystone, **Spring** | Stairs down | 2 | Dungeon − 1 |
| 2 | 7 | Entrance, waystone | Stairs down | 2 | Dungeon − 1 |
| 3 | 8 | Entrance, waystone, **Spring** | Stairs down behind **the mini-boss** | 3 | Dungeon |
| 4 | 8 | Entrance, waystone | Stairs down | 3 | Dungeon |
| 5 | 5 | Entrance, waystone | **The boss** | 1 | Dungeon + 1 |

(Never under Lv 1. The mini-boss stands at the dungeon's level, the boss a level above.)

| | How it plays |
|---|---|
| **Runs** | One open run a party. The run keeps its floor, its waystone, each Uma's HP, MP and down, foes beaten and fights fought; never the position, so a reopened run starts at its waystone |
| **Random fights** | The danger meter fills with distance: full after 28 tiles, 1.5× as fast dashing, half as fast on **Encounters: Half**. Full starts a fight. The start room is safe. A fight's foes come from the seed, floor and fight count, so a reopened run meets the same ones |
| **Visible foes** | The mini-boss and the boss stand on the field. Walking into one starts its fight; no fleeing; beaten, it's gone for the run |
| **Springs** | **A** restores everyone's HP and MP and revives the fallen; then that Spring recharges for 2 h for that party |
| **Waystones** | One a floor by the entrance; touching it (or arriving down the stairs) makes it the checkpoint |
| **A wipe** | Everyone down: back to the last waystone, restored, keeping chests, rooms seen, foes beaten, EXP, JP and gold |
| **Chests** | Open once a party, for good: 2.5*g* gold at the floor's foe level, and in half of them (always the same ones) one material |
| **The Party sheet** | Each Uma's level, EXP, HP, MP and **Sheet**; the Healer's heals and revives cast for MP; items from the bag; the materials |
| **Auto-explore** | **Explore** walks to the nearest unseen room, then to the stairs. It stops near a visible foe, when anyone is under a quarter of her HP, or with the floor explored |
| **Sweeps** | In a dungeon the party has cleared, a random fight five or more levels under the party's average plays itself on Auto and pays as usual; one it wouldn't win opens normally. A pause-menu setting, on by default |
| **Clearing** | Beating the boss clears the dungeon for the party (the first time +10*g*), claims it if nobody has, and puts every member on its register and the dungeon on her path |
| **Leaving** | **Leave** keeps the run open; **End the run** (tapped twice) closes it; the party returns to the dungeon's town |

The dungeon's pause menu: Party, Encounters (Normal or Half), Sweeps, Battery saver, Leave, End the run.

## Fights

| Part | How it works |
|---|---|
| **The party** | Up to five, each with her class, three weapons, level, stats, skill loadout, Class Rank and Limit Break |
| **The foes** | One to eight, and up to two more waves that enter when the one before falls; each with a rank, a shield, weaknesses and moves |
| **A round** | Every foe shows its intent. Each standing Uma acts once: **Attack** with a weapon, **Guard** another Uma, a **Skill** (MP), or a **Limit Break** at full charge. Then the foes move |
| **Shields and Breaks** | A hit of a kind the foe is weak to takes a shield point; at zero she's **Broken** and loses this round's and the next round's move |
| **Charged moves** | A foe announces a big move a round ahead with locks drawn from her weaknesses; matching hits break locks and weaken it; breaking all, or Breaking her, cancels it |
| **Pairs** | The Spellblades and Summoners act in pairs: one weapon half and one tome half |
| **The end** | **Victory** when the last wave falls; **loss** when every Uma is down. **Flee** from a random fight's pause, keeping the HP the party has |
| **Auto** | Picks a sensible act for each Uma, the same for the same state; it stays on from one fight to the next |
| **Carried HP** | HP and MP carry from fight to fight in a run; a downed Uma stays down until revived |
| **Field heals** | The Cleric's and Paladin's heals and revives cast outside a fight for the same amount and MP, never on a full party |

**Victory pays** gold and any drops on the screen. The engine is uma-rpg's (v21), so a fight is a frozen input plus its
actions and always replays the same.

## The economy

***g* = 8 + 2 × the foes' level** (10 at Lv 1, 28 at Lv 10). One purse for the whole save.

| Gold in | Pays |
|---|---|
| A random fight won or swept | *g* |
| The mini-boss / the boss | 5*g* / 10*g* |
| A chest | 2.5*g* at its floor's foe level |
| A party's first clear of a dungeon | +10*g* at the boss's level |

| Materials | Drop |
|---|---|
| The mini-boss | 3 of the dungeon's kind at grade 2*b* − 1 (band 1: G1); 6 before the party's first clear |
| The boss | 3 at grade 2*b* (band 1: G2); 6 before the party's first clear |
| Half the chests | One of a band kind, the lower grade on floors 1–3 and the higher on 4–5 |

A material is `<kind>.<grade>`, up to 999 of each.

| Gold out | Price | Where |
|---|---|---|
| Tonic (one Uma +50% HP), Party meal (everyone standing +30% HP), Revive (a fallen Uma up at 50% HP) | 30, 80, 120 | Any shop; 99 each in the bag |
| Armor, one grade up to *g* | 150 × *g* | A band-*b* town sells to G2*b*; the Hub to G2 |
| A weapon kind, one grade up to *g* | 100 × *g* and one material of that kind at grade *g* | The smith, any shop |
| The exchange | Free: 3 of one kind for 1 of another kind, same grade | The smith, any shop |
| Resting | Free | Any inn |

A band's first run at its middle level pays about 68.5*g*; gear for five Umas over a band (three weapons and a suit by its
two grades) costs 6,750 in band 1 and 42,750 in band 5, about 90% of seven first runs. These prices are stand-ins until
real play is measured.

## The story

- **A chapter** is scenes in its town, one dungeon with its boss, and scenes back in town. A scene is steps: a line, an
  emote and its bubble, a walk, a facing, a camera beat, a wait, a flag. It triggers by talking at the chapter marker,
  arriving in a place, or meeting the dungeon's boss, when its flags allow.
- **Speakers** are outfit ids; their names and busts come from master data beside the text box.
- **Narration** plays in the text box with no portrait or name.
- **The story pack** carries the story into the game while it's written: the cast and the opening today, chapters and
  place names as they're built to play. It's read when the app opens and checked file by file and entry by entry; what
  can't be read is skipped and the slot keeps its placeholder, so a half-written pack never breaks the game. A step the
  game doesn't play yet plays as narration when it has text. The test room's **Story pack** page shows what landed.
- **Today one stand-in chapter** plays end to end: opening scenes in the Warrior town, the forest and its boss, closing
  scenes back in town. Chapters from the pack play once [Q63](https://github.com/luismlorenzana/uma-quest/issues/74) lands.

## The save and the app

- **One save** for the whole game: gold, the bag, materials, every touched traveler, up to 20 parties with their runs,
  Springs, chests and clears, the story's flags and places, and each dungeon's claim, register and rooms seen.
- **On the phone first,** synced to the cloud a few seconds after each change, on returning to the app, when the network
  comes back and on **Sync now**. When two copies differ, the one changed last wins whole; a phone's unsynced save is
  always kept as a safety copy before anything replaces it.
- **Sign-in** is Google, and only the owner's account is let in.
- **The install** is Safari → Add to Home Screen. A new build waits behind **Update ready · Restart**.

| Control | Phone | Desktop |
|---|---|---|
| Walk | A floating stick on the left half | WASD or arrows |
| Dash | Hold **Dash** | Shift |
| Interact | **A** (it names what it will do) | Space or Enter |
| Pause | **II** | Escape |

Walking is 3 tiles a second, dashing 5.4. **Battery saver** caps the frame rate at 30 and is on by default on a touch phone;
Encounters, Sweeps and Battery saver are kept on the phone, never in the save.

## Stand-ins

What still stands in for the real thing, and what replaces it ([Concord's retirement](https://github.com/luismlorenzana/uma-quest/issues/74)):

| Stand-in | Today | The real thing |
|---|---|---|
| **Foes** | Uma-rpg's tuned foe builder on generic cards, the forest's fights in every dungeon | Each dungeon's own cast, drawn, with dealt weaknesses ([Q16](https://github.com/luismlorenzana/uma-quest/issues/74), [Q25](https://github.com/luismlorenzana/uma-quest/issues/74), [Q34](https://github.com/luismlorenzana/uma-quest/issues/74)) |
| **Story** | The pack's cast and opening, or their placeholders; one stand-in chapter | Chapters, names and lines from the story pack as they're written |
| **Roster** | The cast's placeholder is the ten known travelers until the story pack's cast lands; travelers without field sprites walk as stand-in figures | The story's cast of 100, each with her art |
| **World** | Band 1 open, bands 2–5 closed; band 1's working names | Five bands, named |
| **Numbers** | Prices and rewards from the design, unmeasured | Tuned from real play |
| **Field party** | Always five walkers | The party's own size |
| **Sound** | None | Music and effects |
| **Access** | The owner's Google account only | As the roadmap decides |
| **Dev surfaces** | The test room, `?debug` hooks, the measured play | Kept out of the player's way |
