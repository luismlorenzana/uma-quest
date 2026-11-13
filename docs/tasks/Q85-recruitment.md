# Q85 — Recruiting the cast from the world map

**M1 · uma-quest · Claude · M · Needs: the story pack's cast slot and the empty new save, both built · Unblocks: the roster's growth for
every later milestone**

## Why

After Choose five, the other ninety-five should be in the world, each recruited by hand. All of them are available from
the start; recruiting is how the roster grows. The design is [design/new-game.md §3](../design/new-game.md#3-recruiting-the-cast)
([page](../design/previews/new-game.html#recruit)).

## Context (read first)

- [design/new-game.md](../design/new-game.md) §3 and §5.
- The code: `apps/web/src/map/WorldMap.tsx` (the disc, zone sheets, the party picker), `packages/domain/src/world/places.ts`
  (`canTravelTo`, `isBuilt`), `roster/parties.ts` (`lodgeOf`, `joinBlock`), `apps/web/src/roster/roster.ts` (the roster
  today), `party/PartyMenu.tsx`, the Hub's lodge in `town/TownScreen.tsx`.

## Decisions made

- **The roster is the save's travelers.** A traveler is on it once she has an entry: the five chosen, then each one
  recruited. The party menu, the lodge and the register board show only them. The owner's save keeps its ten.
- **The candidates** are the cast slot's travelers not on the roster. Each **waits at** the cast's `waitsAt` for her (the
  Hub or any town), else her Way's band-1 town.
- **Recruit** is free and instant when her place is open (built and one tap from a reached place); otherwise her card
  says where she waits and that it isn't open yet. It makes her entry (Lv 1, her starting class) and she rests at the
  Hub's lodge. Her recruit line plays if the cast has one (a line or a short scene), else one plain line.
- **On the map:** **Recruit** under the party picker (the panel: Way tabs with counts, rows with where she waits, her
  card with **Recruit**); a count on each town's dot; each zone sheet's town row lists who waits there.
- **One Uma, one place** reads the cast's grouping from now on, not master data's character (each cast traveler,
  sisters included, is her own Uma unless the cast groups two outfits).
- **Never un-recruited;** no cost, no limit beyond the cast.
- **Names:** a cast entry's own `name` (a sister's) shows everywhere a traveler is named (the party menu, the lodge, the
  register board, the sheet, the field's toasts), as Choose five already does; master data's otherwise.
- **The Hub's hints** gain one for recruiting ("More travelers wait in the towns: recruit them from the world map") once
  this lands.
- **No save change:** recruiting is a traveler entry, which v4 already holds (up to 100).

## Do

1. Domain: `candidates(save, cast)`, `waitsAt(entry)`, `recruit(save, cast, outfitId)` with its refusals (not in the
   cast, already on the roster, place not open); the one-Uma rule by the cast's grouping; tests.
2. Web: the roster hook reads the save's travelers; the Recruit panel, town counts, zone-sheet strips, her card, the
   recruit line; the party menu's roster tabs and the lodge follow.
3. Preview: recruit from the panel and from a zone sheet, one placed in a closed zone refused, the lodge and the party
   menu showing her; reload keeps it.
4. Docs: [game.md](../game.md#travelers-and-the-roster) (the roster and recruiting), [game.md#parties](../game.md#parties).
   Delete this packet and remove its row from the roadmap.

## Checks

- `pnpm lint`, `pnpm test`, `pnpm build`; main JS under 180 KB.
- The owner's save: its ten stay on the roster and in their parties.
