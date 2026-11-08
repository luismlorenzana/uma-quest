# HD-2D: research and recommendation

> **Status: 2026-11-08, moved here from uma-rpg (Q3, D12).** Written in uma-rpg on 2026-11-06 as research for "HD-2D
> fights in uma-rpg" (its `docs/design/sprites/hd2d.md`, which now points here). The owner then chose a new game for
> HD-2D, uma-quest, with explorable towns and dungeons and landscape throughout. This copy keeps the research and every
> call's id, and says what became of each call here ([§5](#5-calls)): the sprites are now uma-platform's 256-texel
> full-colour sets ([format.md](https://github.com/luismlorenzana/uma-platform/blob/main/docs/sprites/format.md), CR2,
> CR3, CR10), and kits are authored in full colour (SL7). Visual page: [previews/hd2d.html](previews/hd2d.html).
>
> Where this differs from [plan.md](plan.md) or [first-slice.md](first-slice.md), those are current.

## The short answer

- **Octopath's phone game is a native Unreal Engine 4 app.** Octopath Traveler: Champions of the Continent (Acquire)
  launched in Japan on 2020-10-28 and worldwide on 2022-07-27. It plays in landscape, with side-view fights of up to
  eight (four front, four back). Its console version, Octopath Traveler 0, came out on 2025-12-04 without the gacha.
  Nothing about it is a web game.
- **HD-2D is 2D sprites standing as flat cards in a real 3D scene.** The scene and its light sell the look: point lights
  that cast the characters' shadows, depth of field (tilt-shift), bloom, light shafts and fog, particles, and parallax.
- **uma-quest builds it in its own web app** with **three.js** (3D in the browser, works in the iPhone's Home Screen
  app), for towns, dungeons and fights alike (NG5). No native engine: the game stays one web app on the iPhone.
- **Landscape throughout, on the turned stage** (NG6). iOS doesn't let a Home Screen web app lock itself to landscape, so
  the stage turns itself: hold the phone sideways and it draws sideways, whether the rotation lock is on or off.
- **The cost is the sets, not the code.** The renderer is a few packets; every biome and town then needs its kit. Square
  Enix's HD-2D producer Tomoya Asano has said HD-2D costs more than people think. So the engine is measured on the
  owner's iPhone with stand-in art first (M2), and the kits are flat 2D art that code turns into 3D (DN28).

## 1. How HD-2D is made

Square Enix's Team Asano and Acquire made HD-2D for Octopath Traveler (2018) in Unreal Engine 4. Acquire's lead
programmer credits UE4 for letting a small team build it, and Asano says the look took about a month and a half to find.
Its parts, and what each is for uma-quest:

| Part | What it does | In three.js | Cost |
|---|---|---|---|
| A 3D set (the diorama) | The ground, walls and props the party stands in | Geometry built by code from a kit's 2D tiles, nearest-neighbour filtering (Q5, DN28) | **High:** one kit per biome and town |
| Sprites as cards | The characters stay flat 2D art, always facing the camera | Quads with cutout transparency, so depth of field treats them as solid (Q6) | Low |
| A fixed camera | A high three-quarter view of the diorama | An orthographic camera tilted down, so every sprite stays the same size (below, Q4) | Low |
| Point lights and shadows | Characters cast shadows on the set; spells flash light | A few live point lights near the party; each sprite casts a soft blob (Q5, Q6) | Medium (GPU) |
| Depth of field | The near and far bands of the scene blur | A tilt-shift pass (a two-pass blur), off under battery saver | Medium (GPU) |
| Bloom | Bright lights and spells glow | The bloom pass, off under battery saver | Medium (GPU) |
| Light shafts and fog | Haze and beams | Fog is built in; shafts are additive cards | Low |
| Particles | Spell sparks, dust | Instanced quads | Medium (art) |
| Parallax | Far layers drift slower | Layered planes behind the set (the fight's battle set, Q9) | Low |

What we couldn't confirm: how Octopath shades the sprites themselves. The sources describe the scene's light and the
characters' shadows, not sprite normal maps. So the engine starts by tinting sprites with the light at their feet, and
normal maps stay a later option (HD10; format.md §10 has none in v1).

**Whole-pixel sprites:** a perspective camera scales a sprite by fractions as it moves away, and its texels shimmer. An
orthographic camera tilted down keeps every sprite at one size. **Revised here by CR3:** a sprite frame is a 256 × 256
texture (64 logical units), and on the iPhone (DPR 3) one texel is one device pixel, so a cell draws at 85⅓ pt and a
standing Uma at about 69 pt. The game never scales a sprite by a fraction; depth of field gives the sense of depth
instead (HD4).

## 2. Octopath's phone game: what carries over

| Octopath: Champions of the Continent | For uma-quest |
|---|---|
| Native UE4 app on iOS and Android | No: one web app (HD6) |
| Landscape | Yes, throughout (HD3, NG6) |
| Side view in fights: the party on the right facing left, foes on the left | Yes. The battle facing is three-quarter left (format.md §3) |
| Up to eight in a fight, four front and four back, swapped during the fight | No: the party is five (CM), in two staggered columns |
| Explorable towns and fields | Yes: towns, the world map and generated dungeons (the campaign, DN6) |
| Touch controls (tap and swipe) | A floating stick, Interact and Dash (DN26); commands over the canvas |
| Became a console game (Octopath Traveler 0, 2025) without the gacha | uma-quest has no gacha either (NG2, CM) |

## 3. What it takes here

### 3.1 The renderer: three.js everywhere

- **three.js draws towns, dungeons and fights** (NG5, uma-platform P90). Menus are React over the canvas (SL10).
- **The contract, kept from uma-rpg:**
  - the rules produce events, and the scene only plays them back (the fight engine, Q8; the screen, Q9);
  - lasting numbers and controls stay in the DOM over the canvas;
  - animations run on elapsed time and follow 1×/2×/4× and Skip.
- **Download size:** three.js and every scene load on demand, so the 180 KB main-bundle budget isn't affected (NG17,
  N1). Q4 records the chunk sizes.
- **Performance budget (N2):**
  - 60 fps target, 30 fps floor, on the owner's iPhone in the Home Screen app;
  - battery saver on by default on a phone: 30 fps, no blur or glow (DN27, Q4);
  - paused when the app is hidden;
  - ten-minute measured plays for heat and battery (Q4, Q6, Q13). iOS hides the battery from web apps, so the owner types
    the percentage at the start and end (SL12).

### 3.2 Landscape: the turned stage

What iOS allows a Home Screen web app (firt.dev's iOS PWA notes, updated 2026-10-13, cover iOS 26):
- the manifest's `orientation` is **not supported**;
- the Screen Orientation API is **partial** (since 16.4), so we can't count on locking;
- `fullscreen` display isn't supported; `standalone` is.

| Option | How | Problems |
|---|---|---|
| A. Ask iOS to rotate | The app asks you to turn the phone and iOS rotates it | Needs the rotation lock off |
| **B. The turned stage** | The stage draws itself turned 90° while iOS still thinks the phone is upright. If iOS has rotated (lock off), it draws upright instead | The status bar and home bar sit on the short edges. Touches need our own mapping through the turn |

**The call: B, for the whole game (HD3, NG6).** It works with the rotation lock on or off. uma-rpg chose it for fights
only, because its Hub stayed portrait; uma-quest is landscape throughout, so every screen sits on the stage. Q4 builds it
(turned 90° clockwise on an upright phone, D10), maps touches and turns the safe areas with it. uma-kit's landscape
layout (KL1) is requested from Q4 for Phase 5; the slice draws its own few menus.

The landscape stage, 844 × 390 pt on the owner's iPhone:
- in a fight, the foes take the left ~55 % and the party the right ~45 %, the party in two staggered columns (three at
  the back, two in front);
- at one texel per device pixel, each cell is 85⅓ pt square and a standing Uma about 69 pt tall, so three staggered rows
  take about 255 pt;
- HP, MP and the Limit gauge sit in a compact party strip, with commands along the bottom-right edge, in thumb reach.

### 3.3 The art the sets need

- **Kits, not dioramas:** a biome kit is flat 2D art (floors, walls, edges, stairs, props and a battle set), and code
  builds the 3D shapes from its tiles (DN28, Q5). The same builder makes towns from a town kit.
- **Authored in full colour** to match the sprites, lit from the top front-left, with masters and a deterministic export
  (SL7, uma-platform P97 and NA4). This revises HD9's "from generator scripts".
- **The slice's art:** the forest kit (Q7), the Warrior region's town kit (Q15) and the slice's foes (Q16), ChatGPT's
  uma-art packets. Code-drawn stand-ins run until each lands. The full count of kits is the design spec's (Q17).
- **Effects:** impacts and spells become cards, with a short point-light flash (Q9).

### 3.4 HD-2D fights, or a full HD-2D game

uma-rpg's research recommended HD-2D fights only and left exploration to a design pass (HD7). **That design pass is
uma-quest:** the [plan](plan.md) and the [campaign](campaign.md) make it a travelers RPG with walkable towns, a world map
and generated dungeons, and every fighting Uma walks and runs in four drawn facings (DN25, format.md §7.2).

## 4. The plan

| Step | What | Packet | Gate |
|---|---|---|---|
| 1 | The sprite sample: batch 1's five travelers, drawn and approved on 2026-11-08 (uma-rpg D310, uma-platform P91) | Done | The owner's approval |
| 2 | **The engine on stand-in art:** three.js, the turned stage, the camera, the stick, battery saver, the measurement recorder; then the world builder and the kit spec; then the sprites | Q4, Q5, Q6 | Look, fps, battery and load, measured on the owner's iPhone (M2) |
| 3 | **The slice:** the fight engine and its 3D screen, the dungeon generator and screen, the town, the story runner and a stand-in chapter, on the forest kit | Q8–Q12, Q7, Q15, Q16 | Played and measured (M4, Q13) |
| 4 | The design spec and band 1 | Q17, Phase 5 | The owner's read |

## 5. Calls

Each call keeps its uma-rpg id. "Here" says what became of it in uma-quest.

| Id | Call (uma-rpg, 2026-11-06) | Here |
|---|---|---|
| HD1 | Fights become HD-2D; the Hub, menus and lists stay as they are | **Revised:** uma-quest is HD-2D throughout, towns, dungeons and fights (NG5); menus are React over the canvas (SL10) |
| HD2 | three.js draws the fight; Phaser 4 keeps the Hub; uma-platform logs the change to P14 | **Revised:** three.js draws everything and there's no Phaser (NG5); uma-platform logged it as P90 |
| HD3 | Landscape through the turned stage: the fight draws itself sideways while iOS stays portrait, and upright if iOS has rotated | **Kept,** for the whole game (NG6); built in Q4 |
| HD4 | An orthographic camera tilted down; every sprite at a whole number of device pixels (4 on the iPhone); depth of field gives the depth | **Revised by CR3:** one texel per device pixel at DPR 3 on a 256 texture, a cell at 85⅓ pt; never a fractional scale. The camera's tilt is 35° (D10) |
| HD5 | Prototype one biome first; the gate is look, fps (60 target, 30 floor), battery over ten minutes, and effort | **Kept:** M2's test room and Q13's slice are the gate (N2) |
| HD6 | No native engine (Unity, Unreal, Godot): the game stays one web app on the iPhone | **Kept** |
| HD7 | A full HD-2D game with exploration waits for a design pass | **Done:** uma-quest is that game (the plan and the campaign) |
| HD8 | The portrait side-view rebuild (SP2) is dropped; the stage is rebuilt once, as the prototype | **Moot here:** uma-rpg history |
| HD9 | Twelve sets (eleven biomes and Ancient Ruins), uma-art packets for ChatGPT from generator scripts | **Revised by SL7:** kits are authored in full colour with masters and a deterministic export (uma-platform P97, NA4); code builds the 3D from them (DN28); the kit count is the design spec's (Q17) |
| HD10 | Sprites are tinted by the scene's light first; normal maps only if the prototype shows they're needed | **Kept,** with format.md §10's "no normal maps in v1" (Q6) |

## Sources

- [HD-2D](https://en.wikipedia.org/wiki/HD-2D) (Wikipedia): the technique, Team Asano and Acquire, the month and a half,
  the cost remark, the trademarks.
- [Octopath Traveler: Champions of the Continent](https://en.wikipedia.org/wiki/Octopath_Traveler:_Champions_of_the_Continent)
  (Wikipedia): developer, UE4, dates, eight in a fight, Octopath Traveler 0.
- [Octopath Traveler's HD-2D art style](https://www.unrealengine.com/en-US/spotlights/octopath-traveler-s-hd-2d-art-style-and-story-make-for-a-jrpg-dream-come-true)
  (Unreal Engine spotlight, 2019): UE4 and the small team; point lights that cast shadows with the effects (read
  through search excerpts; the page refused a direct read).
- [Octopath Traveler 0: how to attack from the back row](https://www.rpgsite.net/guide/19082-octopath-traveler-0-how-to-attack-from-back-row)
  (RPG Site) and [Champions of the Continent review](https://bossrush.net/2023/07/30/game-review-octopath-traveler-champions-of-the-continent/)
  (Boss Rush): front and back rows.
- [iOS PWA Compatibility](https://firt.dev/notes/pwa-ios/) (firt.dev, updated 2026-10-13, iOS 26): orientation, display
  modes.
- [three.js tilt-shift shaders](https://threejs.org/docs/pages/module-VerticalTiltShiftShader.html): the blur pass.
- [Top-down character sprites](https://www.slynyrd.com/blog/2019/10/21/pixelblog-22-top-down-character-sprites)
  (Slynyrd): four directions serving eight-way movement.
- Not from a source: the landscape claim about Champions of the Continent comes from its gameplay, not from the pages above.
