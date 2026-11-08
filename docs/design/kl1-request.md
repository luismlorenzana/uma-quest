# Both apps: uma-kit's landscape layout (KL1)

> **A "Both apps" request from uma-quest's Q4 (2026-11-08, D14)** to uma-platform, under the
> [change protocol](https://github.com/luismlorenzana/uma-platform/blob/main/docs/change-protocol.md). uma-platform's
> brief has it as **KL1** ([new-apps](https://github.com/luismlorenzana/uma-platform/blob/main/docs/new-apps/README.md#kl1),
> NA6): an opt-in uma-kit minor, needed by uma-quest's Phase 5 (band 1's menus), **not by the first slice**, which draws
> its few menus itself (SL10). uma-rpg's and uma-racer's portrait screens must not change.

## What uma-quest has

- **The turned stage** (NG6, HD3; [stage.md](../game/stage.md)): a fixed landscape box, `max(w, h) × min(w, h)` CSS px.
  On an upright phone it is turned 90° clockwise (`translate(<viewport width>px, 0) rotate(90deg)`, origin top left), so
  the phone turned to its left shows it upright. When iOS rotates the page itself, it isn't turned.
- **Its safe areas** are turned with it and set as CSS variables on the box, on its own edges: `--inset-top`,
  `--inset-right`, `--inset-bottom`, `--inset-left` (the notch's inset becomes the stage's left).
- **Touches** are mapped through the turn by uma-quest's own function; the DOM handles clicks on elements by itself.
- React overlays render inside the box, so they turn with it. A `position: fixed` child is fine too: a transformed box is
  the containing block for fixed descendants, so `fixed inset-0` covers the stage, not the viewport.

## What broke, found building Q4's overlay

| # | Kit piece | What happens on a turned stage |
|---|---|---|
| 1 | `Sheet` (and anything else that portals to `document.body`) | It renders outside the stage, so it draws **unturned**, sideways to everything else |
| 2 | `BottomSheet` | Sized `max-h-[92dvh]`: `dvh` is the viewport's height (852 pt upright), not the stage's (393 pt), so a tall sheet overflows the stage |
| 3 | `pt-safe`, `pb-safe`, `pb-bar-safe`, `mb-bar-safe` | They read `env(safe-area-inset-*)`, the viewport's edges: on a turned stage the home bar's inset lands on the stage's left instead of its right, and the notch's on its top instead of its left |
| 4 | `BottomSheet`'s drag to close (`drag: "y"`) | motion reads pointer movement in viewport coordinates: a downward swipe on the turned stage is a sideways one to the viewport, so the sheet doesn't follow the thumb |
| 5 | `AppFrame` | A portrait column (top bar, page, bottom bar in the thumb zone). In landscape the thumbs sit at the left and right edges, so the bars want to be side rails |
| 6 | `AccountBar`, `BottomBar`, `PlaceMenu`, `PeekPanel` | Laid out for a tall screen: five bottom slots and a raised centre tab, a top row of chips. Landscape needs the same pieces arranged along the short edges |

## What we ask for

An **opt-in** landscape layout in a uma-kit minor, so portrait games change nothing:

1. **A stage container the kit knows about:** a provider (for example `<KitStage container={el} insets={…}>`, or
   `configureKit({ layout: 'landscape' })` with a container) that every piece reads.
2. **Portals into that container** instead of `document.body` (`Sheet`, menus, panels, toasts).
3. **Safe areas from the container:** the `*-safe` utilities read `var(--inset-*, env(safe-area-inset-*))`, so a game
   that sets the variables gets its stage's edges and every other game keeps `env()`.
4. **Heights from the container,** not the viewport: container query units (`cqh`) or the container's measured size
   instead of `dvh`.
5. **Drags in stage coordinates:** the sheet's drag-to-close follows the thumb on a turned stage (map pointer deltas
   through the turn, or let the game pass a mapping function).
6. **A landscape frame:** `AppFrame` with side rails (the account and the menu on the left, actions on the right) and a
   landscape sheet (from the right edge, or centred, at most the stage's height), in the same theme, 44 pt targets kept.
7. **Its review page,** and a check in uma-rpg and uma-racer that nothing changed for them.

## Not asked

- The Hub map, the album, the work and roster pieces: uma-quest doesn't use them.
- The turn itself: uma-quest owns its stage and its touch map; the kit only needs to live inside it.

## When

Phase 5 (band 1's menus: party, quest log, shop, inn), after the first slice. uma-quest's next packet after the kit
minor pins it and adopts it.
