# uma-quest: the Story Sandbox, and how stories are authored

> **Current setup.** Start the shared app with `pnpm start` in the sibling [uma-story-authoring](https://github.com/luismlorenzana/uma-story-authoring) repo. Use [this book](http://127.0.0.1:4322/quest/). Its drafts and verdicts are in that repo’s ignored `content/quest/stories/`. The design notes below describe the original standalone sandbox.

> The Story Sandbox, a local web app for drafting and reviewing uma-quest's stories, and how the stories are authored:
> each playable Uma with five bosses (one from each boss board, the last from Azur Lane), her own background, goals and
> ties to every boss, the bosses tied to each other, Octopath-style themes, menus from a hero to each boss, images, and a
> multi-hour story with reused places and people, solo to party. Calls **SB1–SB34**. Stories are written on
> [the tournament shape](#the-tournament-shape-and-the-world-pack); the cast and its tags are in
> [story-cast.md](story-cast.md). No character name or story text is in git: the sandbox shows the private
> `content/stories/`. Visual page: [previews/story-sandbox.html](previews/story-sandbox.html).

## The short answer

- **The sandbox is a local page in this repo** ([tools/story-sandbox/](../../tools/story-sandbox/README.md)): `pnpm stories`, then
  http://127.0.0.1:4320. No dependencies, loopback only, and it reloads the files on disk when you come back to the page.
- **The cast is the Uma Ranker's top 100** (100 Umas, sisters as themselves), imported as a private **pack** with each
  Uma's face, art and a short public profile, and the 100 bosses of the SS pack carried over ([story-cast.md](story-cast.md)).
- **A story is a bundle:** one hero, five bosses, one from each boss power, the last always from the Admiralties (Azur Lane),
  and the most personal tie of the five.
- **Twenty stories are written to bible depth,** with 100 bosses matched exactly once each: nineteen still on the old
  racing shape, waiting to be rewritten, and 1068's on the tournament shape. The other 80 Umas have placeholders.
- **Authoring goes in layers,** each read before the next is written: placeholder, skeleton, outline, bible, scripted.
- **The story format gets eight sandbox-first steps** (title cards, narration, thoughts, flashbacks, letters, flavour choices,
  the boss card, stage directions). The sandbox plays them, so we learn which the game should add.

## How Octopath-style stories are built, and what we take

| Octopath's shape | Ours | Call |
|---|---|---|
| Each traveler has her own story in chapters, one per level band | Five chapters a hero, one a band | — |
| Every story has its own kind: revenge, faith, knowledge, a merchant's adventure… | Thirteen themes, one a story | SB7 |
| A chapter is a town, a dungeon and that chapter's boss | The same; the boss comes from a power, not a monster list | SB3 |
| Bosses are people in the traveler's life, and the last is the closest | The final boss is the most personal tie | SB5 |
| Crossed paths: travelers appear in each other's stories | Crossings from the real horses' races; dual and party stories | SB8, SB12 |
| A shared world with recurring places and powers | Five powers working across all 25 towns | SB6 |

Only the structure is Octopath's. The bosses are characters from the owner's five boss boards, re-cast in a medieval
world; the heroes' careers give the beats, and a public-domain tale may give the shape (optional).

## The model

```
pack (the Ranker's cast)          setting (one per world)          bundle (one per hero)
  heroes (100 Umas)  ───────────▶   themes · five powers             hero · theme · logline
  bosses by franchise               regions · 26 towns               5 bosses (chapter, epithet, tie)
  faces · art · public profiles     story modes · dual proposals     links · crossings · chapters · scenes
```

**Relationships come in three kinds** (SB8):

| Kind | Between | Example of its fields | Shown as |
|---|---|---|---|
| **Tie** | the hero and each of her five bosses | kind (mentor, rival, breaker, patron…) and a summary | gold spokes on the story's web |
| **Link** | two bosses, inside one story or across two | kind and a summary | numbered curves; dashed when the other end is in another story |
| **Crossing** | two heroes | the real race they met in, whether it's been checked | on the whole cast's ring (Relationships page): gold for family, red for rivalry; each crossing points at its relationship |

**The finale rule** (SB5): every band-5 town sits on the rim of the world, and beyond the rim is the Endless Sea where the
Admiralties ride. So every story's chapter 5 meets one of them where the map ends, and she is the hero's mentor, patron,
guardian, friend, ward or judge, never a stranger.

## The five powers (SB6)

| Board | Power | What it is in this world |
|---|---|---|
| Genshin Impact | The Seven Courts | Elemental courts of the inner kingdoms: archons, knights, priestesses, witches, harbingers |
| Wuthering Waves | The Resonant Marches | Frontier lands haunted by echo-storms; the factions that bind the echoes |
| Honkai: Star Rail | The Pathbound Orders | Orders sworn to the far star-gods: cloud-ships, a golden city, scholars, seers, wanderers |
| Honkai Impact 3rd | The Honkai Blight | The calamity that returns each age and crowns a Herrscher, and the Order that hunts it; one woman, many guises |
| Azur Lane | The Admiralties of the Endless Sea | The sea-crowns beyond the rim; the finale of every story |

## The layers (SB9)

| Layer | What it holds | Who reads it | Words |
|---|---|---|---|
| **Placeholder** | Every section present and empty, the bosses to be decided (SB25) | — | 0 |
| **Skeleton** | Title, theme, tone, logline, premise; the five bosses with chapter, epithet and tie; two or three links; crossings | The owner, a batch at once | ~250 |
| **Outline** | Five chapters: town, boss, career beat, summary, three to six beats | The owner, before the bible | ~1,000 |
| **Bible** | Her background, motivation, goals, objectives, virtue, flaw, voice, career echoes; each boss's background, want, wound, voice, fight and fate | The owner, before scenes | ~3,000 |
| **Scripted** | Scenes in the step format, played in the sandbox, then moved into the game's chapter files | The owner, as a play | ~2,000 a chapter |

A batch's skeletons come first because the boss matching is one puzzle: each SS boss is used once, every power appears
in every story, and the themes spread. At ~10,000 words and five chapters of 20–40 minutes, a solo story runs about
three hours; twenty are about sixty.

## The sandbox as built (SB1, SB2, SB13, SB14)

| Page | What it shows |
|---|---|
| **Stories** | The 100 Umas by batch, T1 to T10 in the Ranker's order, as cards (hero art, her three tags, theme, logline, the five bosses' faces, the final one ringed in gold; a placeholder marked), filtered by batch, status, theme, Way and tag; counts of Umas and sisters, stories written, placeholders, placed bosses, stories on the tournament shape, towns on a road, scenes and words |
| **A story** | Overview (her tags with their reasons, her bible, the five bosses and their ties, other heroes in her story) · The road (five chapters: level band, town and biome, boss, career beat, beats) · Relationships (the web) · Scenes · Review (your status and note, and the authoring checks) |
| **A character** | Her art, her place in a story with her full bible entry, her links in every story, and her public profile with its source |
| **Cast** | Every character by board, with the story she's in, or "unplaced" |
| **Tags** | The three vocabularies with their mappings (a story class to its Way, starting class and branch; a personality to its face type; the story types) and the Umas under each tag |
| **Relationships** | The whole cast's ring (every Uma, every tie), the circles era by era, the moves, and the dual and party proposals; it took the Crossings page's place |
| **Counts** | Every count of the story cast with the Umas behind it, every Uma ranked by her ties, and the read of what looks unbalanced |
| **World** | The disc map (Concord and five regions of five towns) with a story's road drawn on it, the world pack (the circuit, the towns, history, customs), the five powers, the themes |
| **Format** | Every step kind, whether the game plays it today, and how often the bundles use it; the layers; the story modes |
| **Player** | A scene on a stage: portraits, the text box, bubbles, title and boss cards, flashback tint, letters, choices; Back, Next, Auto, Restart and the script beside it, with lines over the game's 160 characters flagged |

**Files** (all private, under the ignored `content/stories/`): `packs/<pack>/pack.json` and its `images/` (`ranker-<date>`
from the Ranker, `<tier>-<date>` from a Studio export), `setting.json`, `world.json`, `tags.json`, `bundles/<heroId>.json` (a sister's
id is `s<outfitId>`), `reviews.json`, and `archive/`. **Checks** run on every load: a placeholder needs only its hero and
its sections; the rest need five bosses, one from each power, the last from the finale power, chapters 1–5 once each,
every speaker in her scene's cast, known steps and emotes, choices of two to four; across bundles, each boss in one story
and every hero with one; and the tags, every cast Uma tagged once per set from its vocabulary. **Safety:** loopback only, a strict same-origin policy, writes only to `reviews.json` from the
page itself, and images served only when the pack lists them.

## The script format (SB11)

| Step | Plays in the game today | In the sandbox |
|---|---|---|
| `line`, `emote`, `walk`, `face`, `camera`, `wait`, `flag` | Yes ([story.md](../technical/story.md)) | Plays; walk, face, camera and wait show as directions |
| `title` | No | A chapter card over the stage |
| `narrate` | No | Narration in the box, centred, no speaker |
| `thought` | No | An inner line in italics |
| `flashback` | No | Tints the stage and clears it; a memory has its own cast |
| `letter` | No | A page read in full |
| `choice` | No | A flavour choice: each option has its own reply, then the scene goes on as one (no branches) |
| `boss` | No | The boss card: her art, name, epithet and power before the fight |
| `stage` | No | A direction in words |

**Recommendation:** the game adds `title`, `narrate` and `boss` first (cheapest, biggest effect), then `thought`,
`flashback` and `letter`. `choice` waits for a call on whether flavour choices fit.

**Scenes bound for the game (SB34).** A scene names its `chapter` (1–5) and its `place`, one of the game's 76 (`hub`,
`<region>-<band>`, `<town>a` or `b`). It may also name a `trigger`: `{kind: talk, marker}` at a town marker (`chapter`,
`inn`, `shop`, `world-map`), `{kind: arrive}`, or `{kind: boss}` in a dungeon. With none, the export picks one: a
chapter's first town scene opens at the town's chapter marker, a dungeon scene with a `boss` step plays at the boss, and
any other scene plays on arriving. A chapter marked `scripted: true` goes to the game: `pnpm stories:export-game` writes
it as [Q89](../tasks/Q89-story-chapters.md)'s chapter file, with id `<hero>-<n>`, her outfit as the lead, the chapter's
number as its order, its town, its dungeon (the chapter's `dungeon`, else its first dungeon scene's place) and its boss.
An Uma speaks by her outfit id; a boss or an extra keeps her sandbox id with her name beside it (`speakerId`,
`speakerName`). Bubbles take the game's names, and a `boss` step carries the boss's name and epithet. The sandbox checks
every scene's chapter, place and trigger, and that a scripted chapter has scenes, each with a place.

## Story modes (SB12)

| Mode | Shape | First proposals (private names in the sandbox) |
|---|---|---|
| **Solo** | One hero, five chapters, five bosses; about three hours | Every story |
| **Dual** | Two heroes whose careers crossed; each keeps her chapters, plus two or three crossing chapters told from both sides, often with a pair of linked bosses | Five: a mother and daughter, the two sides of a struck result, a stolen third crown, a neck apart, a record and its pace |
| **Party** | Five leads' chapters, travel banter, a party chapter at Concord, and a finale where the five sea-crowns meet at the rim | One trio from a single golden year |

## The tournament shape and the world pack

**The world is medieval and has no horse racing.** The real races give the relationships and details, but two heroes
who met in a race meet in a knights' tournament under the race's real name, the G1s above all. Chapter 1 is the
tournaments in the towns that hold them, fights in between to train, and a boss as the climax: a tournament is won by
beating its boss. Chapter 2 is the climax of her real career as a tournament, a big dungeon and the second boss. Small
inserts in chapters 1–2 carry her overarching plot (her background, the rim boss, her objective). Chapters 3–5 are new
stories out in the world, through her theme. Beside the stories, the sandbox holds a world-building pack that feeds the
game: town names, destinations.

**How the world-building is approached.** The usual advice for game and tabletop settings is consistent: frame the
whole world lightly from the top, then zoom in and write in depth only where the stories go; know more than the stories
show (the iceberg); and keep the bible usable, since a forty-page gazetteer nobody reads is the classic failure. So the
world pack has one card per town and one row per tourney, every entry something the game can use (a town's look, its
two dungeons' names, the tourneys it holds), and the towns the stories visit get the detail first.

**A tournament is a pass of arms.** The real form is the fifteenth-century *pas d'armes*: defenders (*tenans*) held a
well-travelled passage, such as a bridge or a gate, and every challenger (*venans*) had to fight through them (the best
known is Suero de Quiñones at the Órbigo bridge, 1434). Here, a tourney's holder holds a passage, which is a dungeon,
for the tourney's days; comers fight through her retinue; whoever beats her at the passage's end takes the crown. In
the game the passage is the chapter's dungeon run and the holder is the boss in floor 5's boss room. Speed stays
as the way Umas fight: the old running styles are fighting styles, and the Ways grew from them.

**The circuit follows the real calendar and the real courses.** The five band-2 towns are the great tourney cities, one
for each great racecourse; the band-1 towns hold the junior crowns and the trials; the crowns abroad are sailed to from
the rim's ports. 48 tourneys in all, each under its real name, with its month, host, format and who may enter:

| Real course | Town | Its tourneys (real names) |
|---|---|---|
| Tokyo | `summoner-2` | Tokyo Yushun (the Derby), Yushun Himba (the Oaks), Japan Cup, Tenno Sho (Autumn), Yasuda Kinen, Victoria Mile, NHK Mile Cup, February Stakes |
| Nakayama | `warrior-2` | Satsuki Sho, Arima Kinen, Sprinters Stakes, Nakayama Kinen |
| Kyoto | `mage-2` | Kikuka Sho, Tenno Sho (Spring), Shuka Sho, Queen Elizabeth II Cup, Mile Championship, Kyoto Daishoten |
| Hanshin | `spellblade-2` | Oka Sho, Takarazuka Kinen, Osaka Hai, Hanshin Daishoten |
| Chukyo and the dirt | `healer-2` | Takamatsunomiya Kinen, Champions Cup, JBC Sprint, Kashiwa Kinen, Mile Championship Nambu Hai |
| The junior crowns and trials | The five band-1 towns | Hopeful Stakes, Asahi Hai Futurity Stakes, Hanshin Juvenile Fillies; Spring Stakes, St Lite Kinen, Yayoi Sho, Queen Cup, Tulip Sho, Kisaragi Sho, Aoba Sho, Kobe Shimbun Hai, Flora Stakes, Sweetpea Stakes, Rose Stakes |
| Abroad | Sailed to from the band-5 ports | Prix de l'Arc de Triomphe and Prix Foy, Dubai World Cup and Dubai Sheema Classic, Hong Kong Cup, Breeders' Cup Classic, American Oaks |

**The story shape:**

| Chapter | Band | What it is |
|---|---|---|
| 1 | 1 | **The junior circuit:** her debut and a first trial or junior crown, held in her Way's zone-1 town; training fights through the town's dungeons; the passage's holder as boss 1. Inserts: her background, a first sign of the rim boss, her objective |
| 2 | 2 | **Her career's climax as a great tourney** in the band-2 city that holds it, a big dungeon, a holder or rival as boss 2; the rest of her real career as tourney cards. The inserts carry her overarching plot on |
| 3–5 | 3–5 | **New stories** out in the world, through her theme; no tourneys needed; the rim boss at the end of chapter 5 |

Her real career lives in chapters 1–2's career beats and her bible's career echoes. 1068's story is the first on this
shape.

## The calls

| Id | Call |
|---|---|
| SB1 | **The Story Sandbox is a local page in uma-quest,** `tools/story-sandbox/`, run with `pnpm stories` at http://127.0.0.1:4320: no dependencies, loopback only, code in git with no names; everything it shows is in the ignored `content/stories/` |
| SB2 | **The cast is a private pack:** each character's face and art downloaded once and checked, and a short public profile. `pnpm stories:import-ranker` builds it from the Uma Ranker (SB26); `pnpm stories:import <export>` builds one from a Studio tier export (zip or folder), the boards as they were. A new import makes a new pack; the newest is shown |
| SB3 | **A story is a bundle:** one hero and five bosses, one from each boss board, the last from the finale board (Azur Lane); one file a hero, `content/stories/bundles/<heroId>.json` (a sister's id is `s<outfitId>`) |
| SB4 | **While a tier has as many bosses on each board as heroes (SS: 20 each), each boss is in exactly one story;** the sandbox checks it across bundles. When the cast grows past that, the rule is one story a boss per tier, and a boss may come back in another story through a link |
| SB5 | **The finale is the most personal tie,** and it is at the rim: every band-5 town is on the rim and the Admiralties ride the sea beyond it |
| SB6 | **The five boards are five powers working across the world** (the Seven Courts, the Resonant Marches, the Pathbound Orders, the Honkai Blight, the Admiralties), so any town can host any power's boss and stories share places and people |
| SB7 | **Thirteen themes** (revenge, adventure, duty, ambition, legacy, mystery, dream, justice, freedom, fate, devotion, intrigue, redemption), one a story, at most two stories a theme among the 20 |
| SB8 | **Three kinds of relationship:** ties (hero and boss), links (two bosses, within a story or across two) and crossings (two heroes). Crossings come from the real horses' races and are checked against public racing records before a bible is final |
| SB9 | **Layers, each read before the next is written:** skeleton, outline, bible, scripted, with the placeholder below them (SB25). A batch's skeletons come first, so the boss matching is settled once |
| SB10 | **Two prototypes:** character 1108's story, the first at bible depth, with three playable scenes (the opening with a memory, a boss approach, the finale; about 3,800 words), and 1068's, the first on the tournament shape (SB20) |
| SB11 | **The script format gains eight sandbox-first steps** (title, narrate, thought, flashback, letter, choice, boss, stage) beside the game's seven; the game adopts the ones the owner likes in a later packet, `title`, `narrate` and `boss` first |
| SB12 | **Three story modes:** solo, dual and party, with six first proposals drawn from real races |
| SB13 | **The owner's read is saved in the sandbox:** each story's Review tab writes a status (liked, rework, question) and a note to `content/stories/reviews.json`, which the next writing session reads first |
| SB14 | **Images and profiles are private research copies:** downloaded from the public sources the export names, plus GameTora and the Azur Lane wiki for the two boards that have none, kept in the ignored folder, never in git or uma-art, and never shipped in the game from there |
| SB15 | **This feeds [Q40](../tasks/Q40-careers.md) (careers):** with the SS boards, a career is exactly five boss-board bosses, one from each board ("five, one a power"). Tales are an optional shape (`tale`), and wave 1's private bibles stand until the owner picks between them and the bundle format |
| SB16 | **The outline layer is checked, and the stories share the world evenly**: at outline and up, chapter N is in a band-N town, chapter 1 in her Way's first town, each chapter has the boss placed in it, a career beat from her real record and three to six beats, and every crossing is checked against its race. Across the stories, no town hosts more than four stories' chapters (`TOWN_LIMIT`), and once every road is drawn, every regional town hosts at least one: with twenty stories, exactly four a town. A race two heroes really shared is run in one town in both stories |
| SB17 | **The world has no horse racing, and no horses**: the Umas are the knights. Every race of the real careers is a tournament under its real name, the G1s above all; in the world they are old-tongue names nobody translates |
| SB18 | **Every great tournament is a pass of arms:** a holder holds a passage for the tourney's days, comers fight through her retinue, and whoever beats her at its end takes the crown. In the game the passage is a dungeon and the holder its boss; a tourney's patron chooses its holder, so any power's champion can hold one |
| SB19 | **The circuit follows the real courses:** the five band-2 towns are the five great tourney cities (Tokyo, Nakayama, Kyoto, Hanshin, Chukyo and the dirt); the band-1 towns hold the junior crowns and the trials; the crowns abroad sail from the rim ports. Races two heroes shared meet in one town because the circuit puts the tourney there |
| SB20 | **The tournament shape:** chapter 1 the junior circuit (tourneys held in band 1), chapter 2 the career's climax (tourneys in bands 1–2 or abroad), chapters 3–5 new stories. A bundle's `shape` is `tourney`, chapters 1–2 list their `tourneys` by circuit id with a career beat each, and the sandbox checks all of it; chapters 3–5 need no career beat. Inserts in chapters 1–2 carry her background, her objective and the rim boss |
| SB21 | **The bosses stay** (five, one from each board, Azur Lane last, SB3–SB5); their roles and ties may be recast for the tournament shape, as a tourney's holder for chapters 1–2 |
| SB22 | **The world pack** (`content/stories/world.json`, private): the world's rules, the regions, a gazetteer of the 26 towns with their two dungeons each (names for all 50 dungeons), the circuit, the formats, customs and history. The World page shows it; the sandbox checks it (`parseWorld`): every town with an entry and two named dungeons, every tourney at a real place in a known format |
| SB23 | **The world pack feeds the game** once the owner approves it: town and dungeon names and descriptions go into the game's data with their ids unchanged, and the tourneys into the towns' notice boards. Until then the names stay private, and the docs name towns by id |
| SB24 | **The racing drafts are archived, not deleted** (`content/stories/archive/2026-11-10-racing/`), and each story is rewritten on the tournament shape, wave 1 first, scenes after its new outline is read. While both shapes exist, each is spread over the towns on its own (SB16) |
| SB25 | **The placeholder layer** (story-cast's SC3): `placeholder` is the first status, below skeleton. Every section is present and empty (title, theme, tone, tale, logline, premise, the ten bible fields, five chapters on the tournament shape, links, crossings, extras, scenes), the bosses to be decided; it needs only its hero and its sections, and the boss, theme and outline checks start when it becomes a skeleton. `pnpm stories:placeholders` writes one for every Uma without a bundle and never replaces one |
| SB26 | **The cast comes from the Uma Ranker** (story-cast's SC1, SC2): `pnpm stories:import-ranker` reads uma-platform's local mirror of the Ranker and builds `packs/ranker-<date>/`: the Umas of the ten tiers, sisters as themselves (`s<outfitId>`), each with her tier, batch, place, other outfits and a sister's profile; faces from master data's per-outfit faces, art from GameTora; the bosses carried over unchanged until the boss approach is decided. A new Ranker pass is a new pull and a new import |
| SB27 | **The Stories page is by batch** (story-cast's SC4): T1 to T10 in the Ranker's order, each card with its tier and place; filters for batch, status, story type, Way and tag (circle comes with Q59); written stories and placeholders counted apart |

| SB28 | **The three tag sets** (story-cast's SC5–SC10): `content/stories/tags.json` holds the vocabularies with their mappings and each Uma's class, personality and story type with a reason; the sandbox checks it, shows the tags on cards and stories, and lists them on the Tags page with the Umas under each |
| SB29 | **Her Way comes from her class** (story-cast's SC7): a story on the tournament shape starts chapter 1 in her class's Way's first town; the running-style rule is retired, and the racing drafts keep their old roads until each is rewritten (SB24) |
| SB30 | **Eras, circles and relationships** (story-cast's SC11–SC16): `content/stories/relationships.json` holds the eras, each Uma's classic year and era, the circles (three to eight, one home circle each), the moves made to fill them, and the relationships, each with a stable kebab-case id (a sister's mirrored tie names the tie it mirrors, SC23), a kind, one line, a weight and a source (from the record, or ours), and a non-cast Uma it runs through. The sandbox checks it; the Relationships page shows the era boards with a graph per circle, the moves and the least connected; a character's page and a story's Relationships tab list her ties; each written crossing points at its relationship (`rel`) |
| SB31 | **The whole cast's ring** (Q60): every Uma on one ring, era by era and circle by circle (each era's sisters last), with every relationship drawn across it; hover a face to light her ties, and keep only the major ties or only those from the record. It takes the Crossings page's place, whose crossings are relationships now; the dual and party proposals move under it. The 22 circle graphs stay as its close-ups |
| SB32 | **The Counts page** (Q60; story-cast's SC17): Umas per class, Way, personality, face type, story type, era and circle, each with the Umas behind it; every Uma ranked by her ties, those under four and those with no major tie flagged; the face-set candidates; and the private read of what looks unbalanced (`content/stories/counts-notes.json`), a recommendation each. Balancing waited for the owner's read (SC18); the notes now show each recommendation with the owner's answer and what was done (SC24) |
| SB33 | **The game's files** (story-cast's SC25; the owner, 2026-11-13: launch first): `content/stories/game/` holds what the game reads, written by the story session: `cast.json` (an intro and a recruit line for every Uma, by hero id), `opening.json` (the opening at Concord, narration only, seven lines ending on the choice of five) and `world.json` (the 76 place names, approved by the owner on 2026-11-13, with the circuit's tourneys on the towns that hold them). `pnpm stories:export-game` builds the pack and `stories:publish-game` sends it to the game, which reads it the next time it opens |
| SB34 | **Chapters to the game** (Q89's story side, the owner, 2026-11-13): a scene names its chapter, its place (one of the 76) and, if it likes, its trigger; a chapter marked `scripted` is exported as Q89's chapter file, with Umas by outfit id and everyone else by name (the script format, above). The sandbox checks the places and triggers. What the game still needs to play them well is asked in [Q89](../tasks/Q89-story-chapters.md#what-the-story-session-sends-and-asks) |
## Open work

| Step | What | Who | Needs |
|---|---|---|---|
| ST6b | **Your read of the World page and 1068's new road** | The owner | — |
| ST6d | **Your play of the launch pack** (SB33): a New game, its opening and Choose five's intros, and a recruit on the map | The owner | — |
| ST7 | [Q54](../tasks/Q54-wave-1-tournament-shape.md): wave 1's other four rewritten on the tournament shape, and the band-2 spread planned | Claude | — (the counts are balanced) |
| ST8 | The other fifteen rewritten on the tournament shape, by wave | Claude | ST7 |
| ST9 | Scenes on the new shape, chapter by chapter: [Q91](../tasks/Q91-wave-1-chapter-1s.md) first (wave 1's chapter 1s, marked `scripted` and sent to the game, SB34), then each next chapter the same way | Claude | ST7 |
| ST10 | The world pack into the game. **Data done 2026-11-13:** the owner approved all 76 names as proposed; `game/world.json` (names, epithets, abouts, and the circuit's 48 tourneys on the towns that hold them) is live in the story pack. On screen: [Q55](../tasks/Q55-world-pack-into-the-game.md), game code | The game session | — |
| ST5 | The dual stories, then a party | Claude | ST9's first wave |

The plan beyond these is in [roadmap.md](../roadmap.md).
