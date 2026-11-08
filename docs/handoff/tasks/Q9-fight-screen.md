# Q9 — The fight screen

**uma-quest · Claude · L · Needs: Q6 ✓, Q8 ✓, Q7 (the forest kit's battle set), Q16 (the foes; stand-ins until then),
UA8 (weapons and bubbles; placeholders until then) · Unblocks: Q11's random battles**

## Why

A dungeon's battles cut to a 3D fight (the slice's step 5). Q8's engine already decides everything and lists every event
it emits ([fights.md](../../game/fights.md)); this packet draws them: the forest's battle set, the five travelers against
the foes, each event played with the sprite format's actions and timings, weapons in hand, and the commands over the
canvas.

## Context (read first)

- [first-slice.md](../../design/first-slice.md): Q9, R10, N1, N3, SL10.
- [fights.md](../../game/fights.md): the engine, carried HP, and **the event table** this packet implements.
- [sprites.md](../../game/sprites.md): the atlas player and its events (`impact`, `release`, `hold`, `repeat`).
- uma-platform's [format.md](https://github.com/luismlorenzana/uma-platform/blob/main/docs/sprites/format.md) §4 (layers,
  the hand crop), §6 (grip, off, cast, hit), §7.1 (the battle set's actions), §9 (held items).
- [hd2d.md](../../design/hd2d.md) §3.2: the landscape fight's layout. [kits.md](../../design/kits.md) §3: the battle set.
- Q16's foe contract (its packet) for the foes' actions and anchors.

## Decisions made

- **Requirements covered:** **R10** (a 3D fight screen: the biome's battle set, five Umas against the foes, every fight
  event drawn with the format's actions, events and timings, held items in hand); **N1** (loaded on demand); **N3**
  (landscape, 44 pt targets, reduced motion).
- **The scene:** a lazy `fight` chunk on the turned stage, the same camera and pixel rules (Q4). The kit's
  `battle-back` far, `battle-mid` props between, `battle-ground` under the fighters (stand-in battle set until Q7).
  **Foes on the left ~55 %, the party on the right ~45 %** in two staggered columns, three back and two front, all facing
  left (the battle facing); foes face right.
- **The party's fight stats until Q17:** the five fight as the Tier 1 classes of their callings (Warrior → Brawler, Healer
  → Cleric, Mage → Mage, Summoner → Summoner, Spellblade → Spellblade), built by a `sliceParty(level)` helper in
  `@quest/domain` from a small per-level table frozen from uma-rpg's balance member (like Q8's fixture), at the dungeon's
  levels (1–5 in the slice).
- **Event playback:** the cues of each action play in order; each cue maps to sprite actions as fights.md's table says
  (a hit: the attacker's weapon action to its `impact` or `release`, extra hits on `repeat`, the target's `hurt`, the
  number; a ko: `down` held; a revive: `down` backwards; a guard: `guard` held …). The next cue waits for the current
  one's event, so numbers land on impact frames. **1×, 2× and 4×** scale every time; **Skip** jumps to the end state.
- **Held items:** drawn at the frame's `grip` and angle with the hand crop over them (format.md §4, §9), from UA8's `held/`
  once released; until then code-drawn placeholders (a blade, a lance, a bow, a tome) of the same cell and grip.
- **Bubbles** (UA8's `emote/`) over heads for `surprise` and the like; placeholders until then.
- **Foes:** Q16's bodies once released, to its contract; until then code-drawn stand-in foes with the same actions.
- **Commands and readouts** over the canvas, drawn by the slice (SL10): the party strip (HP, MP, Limit), the foes'
  intents and shields, and the commands along the bottom right (Attack, Skill, Guard, Limit, Auto) at 44 pt. Text short
  (N11).
- **Reduced motion:** no shake, flash or zoom; numbers still show.
- **A dev entry:** the test room's pause menu gains **Fight** (forest foes for the party's level) until Q11's encounters.

## Do

1. `sliceParty(level)` and its frozen table, with tests.
2. The fight scene: layout, battle set, actors (Q6's), foes, held items, bubbles.
3. Cue playback with timings, speeds, Skip, Auto, reduced motion; the commands and readouts.
4. Tests: every cue kind maps to a playback; a recorded fight's cues play to the same end state as the engine's.
5. The manual: fights.md gains the screen. Push, watch.

## Done when

- Every event in fights.md's list is drawn by every action that can trigger it.
- A fight against the forest's foes plays to its end in the installed app.
- Main JS unchanged; the fight chunk listed in `LAZY_MODULES`.

## Deliver

Commit to `main` (`feat(fight): …`), delete this packet, add a Done row in [the handoff](../README.md) with the workflow
link, and log the packet's D-decision (fetch `main` first). Pin UA8's and Q16's releases when they land.
