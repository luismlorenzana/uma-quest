# A new game: the opening, Choose five, and recruiting the cast

> **Design, 2026-11-13. The opening and Choose five are built ([game.md](../game.md#starting-out)); recruiting waits for
> Q85.** How a new save starts and how the roster grows: a lean opening, a screen to
> choose the first five travelers, and the other ninety-five recruited by hand from the world map
> ([Q85](../tasks/Q85-recruitment.md)), all on the story pack. Visual page with every screen drawn: [previews/new-game.html](previews/new-game.html).

## The short answer

- **New game is four beats:** the title, a few lines of opening, **Choose five**, and the party standing in the Hub.
  Under a minute before you walk.
- **Choose five** shows the whole cast (100 travelers when the cast pack is in), each with her bust, name, Way and
  starting class. You pick exactly five; the first leads. One healer class a party, as always; no healer only warns.
  **Suggest** fills the empty places with one of each Way.
- **The other ninety-five wait in the world.** Each stands in a place on the map (her Way's band-1 town unless the cast
  pack puts her elsewhere). The map's **Recruit** lists them all; recruiting is free and instant once her place is open,
  and she joins the roster at the Hub's lodge. Parties change at any inn, as now.
- **Everything works before any story lands:** the opening, the cast's intros and every recruit's line have plain
  placeholders, and the cast falls back to the ten travelers the game already knows.

## 1. The flow

```
Title ──► New game ──► Opening (3–6 lines) ──► Choose five ──► Set out ──► The Hub, three hints
  │                                                                      │
  └──► Continue (a save with a party) ────────────────────────────────────┘──► where the active party stands
```

| Beat | What the player sees | Where it comes from |
|---|---|---|
| **Title** | The game's name over the Hub at dusk; **Continue** (a save with a party), **New game** (a save with none), **Settings** | The app |
| **Opening** | The text box over the Hub's square, camera parked on the fountain, no party yet: a few lines, tap to go on, **Skip** top right | The story pack's opening, else the placeholder |
| **Choose five** | The cast grid, her detail, the five places, **Suggest**, **Set out** | The cast pack, else the known ten |
| **Set out** | One line to confirm, then the Hub with the five in single file | — |
| **Three hints** | One at a time, once each, on the Hub's field: "The gate opens the world map", "Recruit more travelers from the map", "Rest and change parties at any inn" | The app |

- **New game is offered only to a save with no party.** A save that already has one never loses it: there is no reset
  from the player's side (the production-save rules). A fresh account starts with an empty save (no travelers, no
  parties) and goes straight to the opening.
- **The opening plays once.** Its flag `opening.done` is set when it ends or is skipped; a save that has a party but not
  the flag (every save before this ships) never sees it.
- **The placeholder opening** is three narrated lines, plain and generic: travelers gather at the Hub, five will set
  out together, choose them. The story pack replaces it whole.

## 2. Choose five

### Layout (the landscape stage, 844 × 390 inside the safe areas)

```
┌───────────────────────────────────────────────────────────────────────────────────┐
│ Choose five   [All 100][Warrior 20][Spellblade 26][Mage 15][Summoner 6][Healer 33]  Sort: Way ▾ │ 44
├──────────────────────────────────────────────────────┬────────────────────────────┤
│  ┌────┐ ┌────┐ ┌────┐ ┌────┐ ┌────┐                    │  ┌──────┐  Her name         │
│  │bust│ │bust│ │bust│ │bust│ │bust│   5 a row,        │  │ bust │  Warrior · Brawler │
│  │ ✓  │ │    │ │    │ │ 🔒 │ │    │   scrolls         │  └──────┘  greatsword · axe ·│
│  name   name   name   name   name     down            │            lance           │
│  ▬War   ▬Hea   ▬Mag   ▬Hea   ▬Sum                     │  HP 222  MP 58  ATK 19 ... │
│  ...                                                  │  "Her intro line"          │
│                                                       │  [ Add to party ]          │
├──────────────────────────────────────────────────────┴────────────────────────────┤
│ ★[slot 1] [slot 2] [slot 3] [ + ] [ + ]    ⚠ No healer        [Suggest] [Set out ›] │ 64
└───────────────────────────────────────────────────────────────────────────────────┘
```

| Part | Holds |
|---|---|
| **Header** | The title; Way tabs with counts (All first); the sort (by Way, then name; or by name) |
| **The grid** | Every cast traveler as a card, 5 a row (88 × 112 pt), scrolling: her bust (master data's `outfit-busts`, lazy as it scrolls into view; a Way-coloured silhouette with her initial until it loads or if it's missing), her name (one line, master data), a bar in her Way's colour with the Way's initial. A picked card shows ✓; a card that can't join now is dimmed with a lock and says why on focus |
| **Her detail** (right, 280 pt) | The focused traveler: bust at 96 pt, name, Way and starting class, the class's three weapon kinds, her Lv 1 numbers on her own outfit (HP, MP, ATK, M.ATK, DEF, M.DEF), her intro line (the cast pack's, else none), and one button: **Add to party**, **Remove**, **Make leader** (picked, not first), or the reason she can't join with **Swap** when it's the healer rule |
| **The five places** (footer) | Five slots left to right in field order, the first marked ★ (she leads). A picked slot shows her small bust and name; tap to focus her, × to remove. Empty slots show + |
| **The line** | The rule that applies now, one line: "One healer a party: swap her for (name)?", or the warning "No healer: no heals in fights or on the field" (never blocks) |
| **Suggest** | Fills every empty slot with a traveler of a Way the five lack, Warrior, Healer, Mage, Summoner, Spellblade order, picked at random among those who can join; tapping again re-rolls only the slots it filled |
| **Set out ›** | Enabled at exactly five. Opens a one-line confirm: "Set out with these five? The other 95 wait on the world map." **Set out** / **Back** |

### Rules

| Rule | How it shows |
|---|---|
| **Exactly five** | **Set out** waits until five are picked; with five, every unpicked card shows "Party full" on focus and **Add** becomes **Swap for…** (pick the slot to replace) |
| **One healer class a party** | A second traveler whose starting class heals (Cleric or Paladin) is dimmed with a lock; focusing her offers **Swap** with the healer already picked |
| **One Uma, one place** | The cast decides who is the same person: by default every cast traveler is her own Uma (sisters included), so this never blocks unless the cast pack groups two outfits as one |
| **No healer** | A warning in the line, never a block |
| **Order** | Picks fill left to right; **Make leader** moves her to the first slot; removing one closes the gap |

### Setting out

- The five get their save entries (Lv 1, their starting class at Rank 10, G0 gear) and party `p1`, led by the first
  slot, standing at the Hub, which becomes the active party.
- Their starting class is the cast pack's for each (one of her Way's classes), else her Way's first class.
- The Hub opens with the five in single file; the hints follow.

### Every state drawn on the page

Empty (nothing picked), three picked with no healer, the healer lock on a second Cleric with Swap, five picked and
Set out live, the confirm, the known-ten fallback ("More travelers arrive as the cast loads"), and a bust still loading.

## 3. Recruiting the cast

### Where each one waits

Every cast traveler not on the roster **waits at a place**: the cast pack's `waitsAt` for her (any town or the Hub),
else **her Way's band-1 town** (Warrior town for a Warrior, and so on). So at the start about twenty wait in each of
the five towns, all reachable from the Hub.

### On the world map

| Part | What |
|---|---|
| **Recruit** (top right, under the party picker) | Opens the Recruit panel: everyone waiting, in Way tabs with counts, each row her bust, name, Way and class, and where she waits ("Mage town") |
| **Town badges** | A town where someone waits shows a small count on its dot ("12") |
| **Zone sheets** | A town's row lists who waits there as a strip of busts; tap one for her card |
| **Her card** | Bust, name, Way, starting class, her intro line, Lv 1 numbers, where she waits, and **Recruit** |

- **Recruit** is free and instant **when her place is open** (built and one tap from a reached place). At the start every
  band-1 town is one tap from the Hub, so **all of them can be recruited from minute one**. One the cast pack places in a
  closed zone shows "Waits in (place): not open yet".
- Recruiting gives her save entry (Lv 1, her starting class) and puts her **on the roster, resting at the Hub's lodge**.
  Her recruit line plays in the text box if the cast pack has one; otherwise one line: "(Name) joins the roster. She
  rests at the Hub's lodge."
- **The roster is the save's travelers:** the party menu, the lodge and the register board show only recruited
  travelers; nobody is ever un-recruited.
- Recruits start at Lv 1; the existing catch-up (double EXP below the party's average level) brings them up.

## 4. What it needs from the content packs

| Pack file | Needed | Optional | Placeholder when absent |
|---|---|---|---|
| `cast.json` | Each traveler's outfit id and Way | Her starting class (one of her Way's), an intro line, where she waits, a recruit line or short scene, groups of outfits that are one Uma | The ten known travelers (batch 1 and wave 2), their Ways from the owner's board |
| `opening.json` | — | The opening's scenes, in the script format | Three narrated lines |

The story session decides every value; the game only reads them ([Q88](../tasks/Q88-story-cast-file.md),
[Q87](../tasks/Q87-story-opening.md)). The cast may also give a traveler her own `name` (a sister), which the game shows over master data's.

## 5. What changes in the game

| Today | After |
|---|---|
| A new account starts with batch 1 as `p1` in the Warrior town | A new account starts empty: the opening, Choose five, the Hub |
| The roster is batch 1, wave 2, the key pack and the save's travelers | The roster is the save's travelers: the five chosen and everyone recruited |
| A traveler's Way: the owner's board, else her running style | The cast pack's Way, else the owner's board, else her running style |
| One character per party, by master data's character | One Uma per party, by the cast's own grouping (sisters are their own Umas) |
| Home opens straight on its sync details | The title opens; sync details move to Settings |

The owner's save keeps everything: its ten travelers become its roster, its parties stay, and the other ninety wait on
the map.
