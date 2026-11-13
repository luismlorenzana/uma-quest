# Q64 — A new game: the title, the opening, Choose five

**M1 · uma-quest · Claude · L · Needs: Q62 (the cast and opening slots) · Unblocks: Q85 (recruiting), Q66 (settings)**

## Why

Today a new account starts with batch 1 already in a party in the Warrior town, on Home's sync screen. The game should
open on a title, play a few lines, let the player choose their first five from the whole cast, and set out. The full
design, with every screen drawn, is [design/new-game.md](../design/new-game.md)
([page](../design/previews/new-game.html)); build it as drawn.

## Context (read first)

- [design/new-game.md](../design/new-game.md): the flow, Choose five's layout, rules and states, setting out.
- The code: `apps/web/src/home/` (Home today), `apps/web/src/app/router.tsx`, `packages/domain/src/save/save.ts`
  (`newSave`, `newTraveler`, `travelerOf`), `roster/parties.ts` (the healer rule, `classOf`), `roster/roster.ts`,
  `apps/web/src/roster/` (names, busts), `apps/web/src/story/useScenes.tsx` and `runner.ts` (the text box), `town/TownScreen.tsx`.

## Decisions made

- **A fresh account's save is empty:** no travelers, no parties, `active: null`. Every existing save is unchanged (it has
  a party, so it never sees New game). No save version change: v4 already allows an empty save.
- **The title** replaces Home as `/`: Continue (a save with a party) or New game (none), Settings. Home's sync details
  move to Settings (Q66); until Q66 lands they sit behind the title's small account button.
- **The opening** plays the story pack's `opening` slot (or its three-line placeholder) over the Hub with no party:
  the text box, `narrate` and `line` steps at least (Q62's forward-compatible rule covers the rest), **Skip**. It sets
  `opening.done` when it ends or is skipped. If the stage can't hide the party, the opening plays over a dimmed still of
  the Hub instead.
- **Choose five** exactly as designed: the cast slot's travelers (100 with the cast pack, the known ten without), Way
  tabs with counts, the sort, cards with lazy busts and a silhouette fallback, her detail with Lv 1 numbers on her own
  outfit, the five places, Suggest, Set out at exactly five with its confirm. The rules are the domain's: one healer
  class a party (a second Cleric or Paladin start is locked, with Swap), one Uma a place by the cast's grouping (none by
  default), no healer warns.
- **A traveler's starting class** is the cast's for her (one of her Way's classes), else her Way's first. `newTraveler`
  takes it.
- **Setting out** makes the five's entries and party `p1` at the Hub, active, led by the first place; the Hub opens with
  three hints shown once each (kept on the phone, not in the save).
- **Choose five is its own route** (`/new`), loaded on demand; the main bundle stays within its budget.

## Do

1. Domain: the empty new save; `newTraveler` with a starting class; a `startParty(save, picks, cast)` rule (exactly
   five, the healer and same-Uma rules, entries, `p1` at the Hub, active); tests.
2. Web: the title, the opening player (text-box mode over the Hub), Choose five, the confirm, the hints.
3. Preview: a fresh local account through title → opening → Choose five (the healer lock and Swap, Suggest, the
   confirm) → the Hub; the owner's save still opens on Continue.
4. Docs: [game.md](../game.md) (a new "Starting out" section; the roster's paragraph), the design doc marked built.
   Delete this packet and remove its row from the roadmap.

## Checks

- `pnpm lint`, `pnpm test`, `pnpm build`; main JS under 180 KB.
- An existing save opens exactly as before; a fresh one can't skip Choose five.
