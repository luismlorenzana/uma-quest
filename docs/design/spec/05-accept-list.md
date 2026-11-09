# The design spec, part 5: the accept list for `uma-post`

> **Status: 2026-11-08, Q17, final (D26).** The items uma-quest takes from uma-farm's parcels and their daily caps
> (uma-farm FS22–FS27, uma-platform P89, P107, PO1). This confirms D19's interim list and sets each item's effect, which
> is uma-quest's to set. It is final now: nothing in it waits on Q13. Calls SP57–SP61. Visual page:
> [previews/05-accept-list.html](previews/05-accept-list.html).

## The short answer

- **Three items, each its own cap group, the same caps as D19:** tonic 10 a day, party meal 5 a day, revive 3 a day.
- **Their effects are uma-quest's field items** ([part 4](04-economy.md)): +50% one Uma, +30% everyone standing, up at
  50%. uma-farm's spec proposed weaker ones (+30%, +15%, 25%); this replaces them.
- **Nothing else comes from the farm:** no weapon materials (they gate weapons, and only dungeons drop them), no gold, no
  gear.
- **The list ships as uma-quest's list version 1, final,** in `uma-post` 0.1.0 whenever PO1 is built (parked with uma-farm's
  parcels, D22). It's on uma-farm's handoff.

<!-- figure: parcel-path -->

## 1. The list (SP57–SP58)

| Id | Name | Effect (uma-quest's) | Cap group | Cap a day |
|---|---|---|---|---|
| `tonic` | Tonic | One standing Uma: +50% of her max HP | `tonic` | **10** |
| `party-meal` | Party meal | Everyone standing: +30% of max HP | `party-meal` | **5** |
| `revive` | Revive | One fallen Uma: back up at 50% of her max HP | `revive` | **3** |

**Why these caps hold:** a day's parcel is about one dungeon run's top-ups (two rounds of tonics for the party, a meal
every floor, three rescues), worth 30 × 10 + 80 × 5 + 120 × 3 = **1,060 gold** at shop prices. That's under one band-1
first run's pay (1,233, part 4) and a sixth of a band-5 run's, so the farm helps a new player most and never replaces
the shop or the play.

| Id | Call |
|---|---|
| SP57 | **The accept list is final:** `tonic` 10 a day, `party-meal` 5 a day, `revive` 3 a day, each its own cap group, the ids uma-quest's save already uses (D23). It confirms D19's interim list unchanged |
| SP58 | **The effects are uma-quest's** (FS23: each game sets its own): the field items' strengths in part 4 (SP54). uma-farm's FS24 proposed +30%, +15% and 25%; its spec's §5.2 takes these instead |

## 2. What never comes (SP59)

| Not accepted | Why |
|---|---|
| Weapon materials | They gate weapons by band (DN20, SP51); farm-made ones would skip the dungeons |
| Gold | One purse, earned by play (SP46) |
| Armor or weapons | Bought or raised in uma-quest (SP49) |
| An MP item | DN14 has none |

| Id | Call |
|---|---|
| SP59 | **Only the three field items:** materials, gold, gear and MP items are never on the list |

## 3. How it ships (SP60–SP61)

| Id | Call |
|---|---|
| SP60 | **Version:** `uma-post` 0.1.0 carries this as uma-quest's list **version 1, final** (PO1 wrote it as interim version 1, and nothing has shipped). If PO1 is built after a change here, the version goes up |
| SP61 | **The receiver** comes after uma-farm's sender (F10, parked by uma-farm D22): quest-api fetches its parcels, the app checks each with `checkParcel`, adds the items to the bag up to its 999, records the parcel id and claims it. No server writes into a save (P89). It isn't in Phase 5's queue while parcels are parked; it's a packet the day uma-farm asks |

## 4. Where it's written

- **uma-farm's handoff** has this list under "Across the repos" (the owner's brief), so the session finishing uma-farm's
  F7 replaces its spec's §5.2 with it.
- **uma-platform's PO1** takes it whenever it's built: its first step re-reads uma-farm's §5.
- **D19** is confirmed by D26.
