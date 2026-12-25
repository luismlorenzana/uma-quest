# Fights

> As built, 2026-11-13. The fight engine (rules, in `@quest/domain/fight`) and the fight screen that plays its events:
> the adult travelers on their approved keys (or their sprites with uma-art's held weapons), on the dungeon's biome kit's
> battle set, and stand-in foes until [Q16](https://github.com/luismlorenzana/uma-quest/issues/74) lands. Fights come in a dungeon run
> ([game.md](../game.md#fights)), or in the test room: pause → **Fight** (forest foes, the mini-boss or the boss) →
> **Start fight**. Visual page: [previews/fights.html](previews/fights.html).

## The short answer

- **uma-rpg's fight engine, copied** at uma-rpg **35b4477**, engine **v21**, with its tests. uma-quest owns it from
  the copy on; it never imports uma-rpg.
- **The rules produce events, and the screen only plays them back.** A fight is a frozen input plus a list of actions:
  replaying them always gives the same fight, down to a hash.
- **uma-quest's own rules:**
  - **HP carries** from one fight to the next in a dungeon, and **a downed Uma stays down** until revived;
  - **heals and revives can be cast outside a fight**, for their MP.

## A fight

| Part | What |
|---|---|
| **The party** | Five Umas. Each brings her class, three weapons, level, stats (HP, MP, ATK, M.ATK, P.DEF, M.DEF, initiative …), her skill loadout, Class Rank, Limit Break charge, accessory effects and the Heroes she learns under. **One healer** a party (a Cleric or a Paladin) |
| **The foes** | One to eight on the field, and up to two more **waves** that enter when the one before falls. Each has a rank (regular, sub-boss, boss), stats, a **shield** of break points, **weaknesses** (weapon kinds and elements), up to eight moves and an optional second phase |
| **A round** | Every foe shows its **intent** (its move and target). Each standing Uma acts once: **Attack** with a weapon, **Guard** another Uma, a **Skill** (it costs MP), or a **Limit Break** at full charge. When every standing Uma has acted, the foes move. Then the next round |
| **Shields and Breaks** | A hit of a kind the foe is weak to takes a shield point; at zero she's **Broken** and loses that round's and the next round's move |
| **Charged moves** | A foe announces a big move a round ahead, with **locks** drawn from her weaknesses; each matching hit breaks a lock and weakens it; breaking all, or Breaking her, cancels it |
| **The end** | **Victory** when every foe of the last wave falls; **loss** when every Uma is down |
| **Auto** | `autoAction` picks a sensible act for a Uma, the same one every time for the same state |
| **Versions** | Inputs from engine v6 to v21 are accepted and replay as they did. uma-quest's fights are v21 (`BATTLE_ENGINE_VERSION`) |

Foes for a level come from `rpgFoe` (roles: striker, caster, guard, skirmisher, captain, champion), uma-rpg's tuned foe
builder. Their art waits on [Q16](https://github.com/luismlorenzana/uma-quest/issues/74); until then the foes are code-drawn stand-ins.

## Carried HP

- A Uma enters a fight at the HP she carries (`BattleAlly.hp`), and at full when none is sent, so every fight from
  uma-rpg's engine plays exactly as before. MP already carried (`BattleAlly.mp`).
- **A downed Uma (0 HP)** can't act, no foe aims at her, and she stands only when a revive raises her.
- **A party with every Uma down can't fight:** it has wiped, and the run sends it to its last waystone.
- After a fight, `fightCarry(state)` reads each Uma's HP and MP; `withCarry(party, carry)` builds the next fight's party.

## Healing outside a fight

- `fieldSkills(uma)` lists the heals and revives in her loadout, with their MP. Only skills whose support **mends** or
  **revives** count: today the Cleric's and the Paladin's.
- `castInField(party, caster, skill)` pays the skill's MP and applies only its mend and revive, through the engine's own
  code: **the same amount** the same cast would mend in a fight (the heal boost from her offense, the share, v21's rescue
  floor for the most hurt), and a revive raises the first downed Uma in party order at a quarter of her HP × the boost.
- **No hits, Barriers, drains, cleanses, blessings or Regen** outside a fight.
- **Refused, spending nothing:** a caster who is down, a skill that isn't a heal, too little MP, or a cast that would
  change nothing (everyone full, nobody down).

## The events the screen draws

Every action returns its **cues**, in order, and the screen draws each one; the foe's side plays on the stand-in bodies.
Sprite actions are uma-platform's [format.md](https://github.com/luismlorenzana/uma-platform/blob/main/docs/sprites/format.md) §7.

| Cue | When | Fields | What the screen draws |
|---|---|---|---|
| `intent` | A round starts: each foe's coming move | foe, target, move's label | The move's name and its target marked over the foe |
| `move` | A foe makes her move | foe, target, label | The foe's attack or cast, before its hits |
| `hit` | Any hit lands, on a foe or an Uma | attacker, target, amount, channel (physical, magical, status), kind, weak, label | The attacker's weapon action (`swing`, `thrust`, `shoot`, `cast`) reaching its `impact` (or `release`), extra hits replaying its `repeat` frames; the target's `hurt`; the damage number, marked when weak |
| `shield` | A weak hit takes break points | attacker, foe, points left | The foe's shield pips |
| `break` | A foe's shield reaches zero | attacker, foe | The Break burst; the foe staggers |
| `recover` | A Broken foe's shield returns | foe, its shield | The shield refilling |
| `ko` | A unit falls to 0 HP | attacker, the fallen | An Uma plays `down` and holds; a foe's defeat |
| `heal` | HP restored: a mend, Drain, Regen, Rally, a breather between waves, or a revive (label `Revived`) | healer, target, amount, label | The heal number and a glow; a revive plays `down` backwards |
| `cover` | A Barrier's new total | caster, target, amount | The Barrier on her |
| `status` | A status added or cleansed | actor, target, status, stacks | The status mark over her |
| `guard` | An Uma guards another, or a foe guards an ally | guard, ward | The guard's `guard` action held (`hold` [1, 1]) |
| `mp` | MP restored (round-end regen, MP steal) | Uma, amount | The MP number |
| `limit` | A Limit Break | Uma, target, its name, the Hero it came from | The `limit` action and its cut-in; its hits follow as `hit` cues |
| `summon` | A Summoner's summon arrives or acts | Summoner, target, summon's name | The summon's card effect |
| `lock` | A hit breaks a charged move's lock | attacker, foe, locks left, the lock's kind | A lock icon breaking |
| `cancel` | A charged move is cancelled | attacker, foe, the move | The charge fizzling |
| `phase` | A foe enters her second phase | foe | The phase change |
| `skip` | A foe can't move (Broken, or a cancelled charge) | foe, reason | Its reason over the foe |
| `wave` | The next wave enters | its first foe, wave number | The "Wave 2 of 3" banner and the foes entering |
| `result` | The fight ends | `victory` or `loss` | Victory: every standing Uma plays `victory`; loss: the wipe |

**Refusals** (an action the engine won't take, with the state unchanged): `terminal`, `invalid-actor` (including a
downed Uma), `already-acted`, `invalid-target`, `invalid-skill`, `insufficient-mp`, `invalid-state`, `limit-not-ready`.

## The screen

| | |
|---|---|
| **The layout** | The dungeon's battle set (its far layer, a ground strip and mid props, from its biome kit), the five on the right facing left, the foes on the left facing right, a big one in the middle of their side. Same camera and pixel grid as the field. **Adult travelers stand on two staggered diagonals,** the front pair (the Warrior and the Spell Blade) and the back three, one body apart, heads clear of the speed buttons and feet clear of the command strip; a party still on sprites stands in two columns |
| **The travelers** | **Each Uma fights as her adult self at a Key enemy's size:** about 140 CSS px tall on the 844 × 390 stage, one pack texel a device pixel, linear filtering. Her twelve approved keys (`ready`, `weary`, `windup`, `strike`, `follow`, `cast-charge`, `cast-release`, `guard`, `limit`, `hurt`, `down`, `victory`) play the fight's actions at the approved animatics' timings: **swing** windup 180 → strike 90 (the hit) → follow 160 → ready 270, **cast** cast-charge 300 → cast-release 220 (the hit) → ready 200, **Limit** windup 160 → limit 430 → follow 180 → ready 300, **guard** held, **hurt** 240, **down** ready 100 → hurt 140 → down (held; a revive plays it backwards), **victory** ready 150 → victory (held). A lance or a bow swings until [Q46](https://github.com/luismlorenzana/uma-quest/issues/74) draws the thrust and shot poses. **Motion is code on the keys:** a breath at rest, a slower one seated `weary`, **a melee lunge** to just short of her target by her weapon's reach and back, a step into a spell and a Limit, a recoil when hit; reduced motion keeps her home. **Her face** on a locked head (ready, weary, windup, cast-charge, guard, victory) takes the standard expressions: `focus` as she winds up or charges (`shout` if fiery or proud), `weary` seated, `smile` at victory, and blinks on her default face at her personality's rate; her ears are baked per pose (her personality's at rest, `droop` weary, `flat` on guard, `perk` at victory). The keys come from uma-quest's private pack (below); a traveler without keys, or a pack that doesn't answer in 8 s, fights on her sprite set |
| **The key pack** | `tools/traveler-keys/pack.mjs` builds it from uma-platform's private authoring folder, **only the owner-approved sets** (each by its approval record): each pose trimmed onto one WebP page a traveler (about 600 KB), the locked heads' nine other expressions as patches, the finger layers over the handle, the shared review weapons (greatsword, katana, tome) at their physical scale, and each traveler's **baseline stills** (her approved ready key with no weapon as `stand` 1024 px tall, `head` 384 px and `face` 192 px, each its own hash-named WebP under `stills/`, for menus; shown in [Character Art](album.md)). `qa.mjs` puts each pose back together as the game draws it and compares the first approved set with its own sword renders; `publish.mjs` uploads it to the private `gs://uma-quest-content/traveler-keys/` (hash-named files never overwritten, then the index, read back). quest-api serves only the index and the hash-named files, to the signed-in owner, at `/api/content/traveler-keys/…`; uma-kit's pack loader checks each file's length and SHA-256 and keeps it on the device. Nothing of it is in git |
| **The party's stats** | Growth's build ([game.md](../game.md#growth)): uma-rpg's formulas at tier 1, her class's leans, Extra Stats folded into level growth on uma-rpg's opening levels, one armor suit a grade (uma-rpg's five pieces and its preset's three accessories), her weapons' might by grade and her class's own Limit Break from Lv 5. **In a run each Uma stands as her traveler:** her own outfit's base stats at her starting stars and growth rates from master data (the average outfit only until they load), her own level, class, Class Rank and equipped skills, her weapons' and armor's grades from the smith and the shop, carrying her HP and MP. New travelers at Lv 1 and G0 win every forest fight on Auto with all five standing: random fights in 2–4 rounds, the mini-boss in 6, the boss in 12–13 (9 by Lv 3); at G1 the boss takes 7–8. The balance member stands **on curve** (the average outfit, all JP into her class, weapons and armor at the band's grade), exactly the old frozen table at Lv 1–10, Class Rank aside (tested); the test room's fights use it, at Lv 1 or the floor's number in the dungeon scene |
| **The foes** | The forest's bestiary, built at the level by the copied foe builder: a beetle (a guard), a wolf (a skirmisher) and a sprout (a caster), each with its element and weaknesses; the boar (the mini-boss, with a wolf) and the guardian (the boss, with two sprouts). A random fight is two or three regulars from its seed. Every dungeon fields them until [Q25](https://github.com/luismlorenzana/uma-quest/issues/74), on stand-in bodies drawn in code until [Q16](https://github.com/luismlorenzana/uma-quest/issues/74)'s art lands |
| **Playing an action** | Its cues are grouped into acts: the actor plays her action (a blade swings, the lance thrusts, the bow shoots, a tome casts; a foe attacks or casts by its move's channel), each hit landing on the action's `impact` or `release` frame and the action repeating for extra hits; the target plays `hurt`, a fallen one `down` (held), a revived one `down` backwards; Breaks, waves, phases and the result show between acts. Numbers pop where they land |
| **Held items** | **Adult travelers** hold the pack's review weapons by kind (a greatsword or an axe the greatsword, a katana the katana, any tome the tome; a lance or a bow none until [Q61](https://github.com/luismlorenzana/uma-quest/issues/74)), at each key's grip and angle, behind or before her, her authored fingers over the handle, dropped beside her when she's down. **Sprites** hold uma-art's `held/` family: her first weapon at each frame's grip and angle, before or behind her by the frame's `hold`, her fist drawn again over the handle (format.md §4, §9), in full-colour cells with their grips and scales (tomes at 0.55); **the bow shows drawn while she shoots, a tome open while she casts**. A kind the atlas lacks falls back to a code-drawn placeholder |
| **Weary** | An Uma under a quarter of her HP stands `weary` between acts (format.md §7.3); an adult traveler sits, conscious, on her `weary` key |
| **Commands** | For the Uma whose turn it is, **one short strip at the bottom right**, so the party's feet show: her Way and MP, then **Attack**, **Skill** (her loadout with MP, opening above the strip), **Guard** (the most hurt friend), **Limit** (when full and she has one). Tap a foe to aim at it. A Spell Blade's and a Summoner's act is made a pair for them. The party strip's cards are 76 px so both fit a phone's safe area |
| **The test room's review** | The test room's menu has **Party: Wave 1 / Wave 2**: wave 2 (one lead a Way: 108101, 111801, 111601, 111401, 113301) fights on the same classes, so their keys can be reviewed in a fight |
| **Readouts** | The party strip (HP, MP, Limit), and over each foe its HP, shields (or **Broken**) and its intent with its target |
| **Speeds** | **1×, 2×, 4×** scale every action and pause. **Auto** plays each Uma's turn, and in a run stays on from one fight to the next. **Skip** ends the act playing now, or on Auto the whole fight at once |
| **Pause** | The fight's own **II** (top left): **Resume**, or **Flee** a random fight, leaving with the HP and MP the party has then (the fight counts). A mini-boss or boss can't be fled |
| **The end** | **Victory** (with what it paid) or **Defeat**, the rounds, **Continue**; each Uma's HP and MP are carried out for the run; a defeat sends the run to its last waystone |
| **Reduced motion** | No shakes or flashes are drawn; numbers still show |

## The copy

- **What came from uma-rpg** (paths kept under `packages/domain/src/`): the engine (`rpg/battle/`: engine, types,
  skills, Limit Breaks, Auto, caps), the class and skill-tree rules it reads (`rpg/rules`, `kinds`, `catalog`,
  `class-tree`, `node-identity`, `skill-names`, `heroes`, `hero-id`, `tree-view`), the foe builder
  (`rpg/campaign/enemies`) and Class Ranks (`economy/ranks`), with their tests.
- **Frozen inputs:** five engine tests built fights from uma-rpg's world, balance party and Rift. Those inputs were
  generated once from uma-rpg's own source into `rpg/battle/frozen-world.fixture.json`; the tests are unchanged
  otherwise. The replays of engines v14–v20 come with their JSON, without the code that regenerated them.
- **Left behind:** uma-rpg's world, Rift, economy and save; their tests; `classes-v19.test.ts`, which needs uma-rpg's
  planet and presets.
- **Changed here** (each marked `uma-quest:` in the code): the foe builder's one economy constant copied in place;
  `BattleAlly.hp` and its checks (carried HP); `battleFieldSupport` (healing outside a fight). uma-quest's own code is
  `rpg/battle/field.ts`.
- **Still uma-rpg's numbers:** the engine, the foe builder and the balance are as copied. uma-quest's growth (one climb
  to 50, Job Points, EXP and JP paid after each win) is its own ([game.md](../game.md#growth)).
- **Tests:** 640 in `@quest/domain`, all deterministic, no network.
