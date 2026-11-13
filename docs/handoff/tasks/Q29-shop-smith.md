# Q29 — The shop and the smith

**uma-quest · Claude · M · Phase 5, B3 · Needs: Q21 (the kit's sheets) ✓, Q26 (gold and materials) ✓, Q27 (names in the
menus) · Unblocks: Q36's play (gear bought), Phase 6's prices from Q13's numbers**

## Why

Q26 pays gold and drops weapon materials, but the shop sells only the three field items and the materials go nowhere.
The spec's shop (SP49–SP53) adds armor by grade, the smith's weapon raises and the exchange, so a band's gold and drops
turn into the gear the balance bar assumes.

## Context (read first)

- The spec: [part 4](../../design/spec/04-economy.md) (SP49–SP53, the price table, the band budget), [part 2](../../design/spec/02-growth.md)
  (SP28, SP29: weapon might and the armor suit by grade; SP23: weapon grades are hers by kind).
- The code: `packages/domain/src/economy/pay.ts` (`materialId`, `BAND_KINDS`, `addMaterials`, `MATERIAL_MAX`, `dropWords`),
  `slice/items.ts` (`buyItem`), `growth/build.ts` (grades in the build), `world/places.ts` (a place's band), the town's
  shop sheet.

## Decisions made

- **Requirements covered:** SP49, SP51 (the smith's half), SP53, SP6's "materials shown in the menu".
- **The rules, pure, in the domain** (`economy/smith.ts`), each returning the new save or why not:
  - **Armor:** her suit one grade up, from *g* − 1 to *g*, for **150 × *g*** gold, at a shop in band ⌈*g* ÷ 2⌉ or beyond:
    a band-*b* town sells to G2*b*, **the Hub G1–G2**. Refused past what this shop sells, at G10, or short of gold.
  - **Weapon raise:** one kind one grade, for **100 × *g*** gold and **one material of grade *g* of that kind**, at any
    shop. Any of the ten kinds, since her grades are hers by kind and serve every class (SP23). Refused at G10, short of
    gold or of the material.
  - **Exchange:** three of one kind for one of another kind at the same grade, free. Refused for the same kind, too few,
    or the other kind already at 999.
- **Who buys:** the active party's members, picked by name at the counter; a raise is one tap a grade, as the spec
  prices it, so the purse always shows what's left.
- **The shop's tabs:** **Buy** (the three items, then each member's armor and its next grade's price), **Smith** (pick a
  member, then each kind's grade and its raise's price and material, her class's three first) and **Exchange** (the
  materials held, by grade, and three-for-one). The purse and the bag on every tab.
- **Materials shown in the menu:** the town's pause menu gets **Bag** (items and materials), and the dungeon's Party
  sheet lists the materials under the items.
- **Prices are SP49's stand-ins** until Q13's numbers; they live in one table.
- **No save change:** v4's `weapons`, `armor`, `materials` and `gold` hold all of it.

## Do

1. Domain: the smith's rules; tests (each price G1–G10, the Hub and band gates, the material check, the exchange and its
   cap, a band's gear for five at SP49's 6,750, the build's might and armor after a raise).
2. Web: the shop's three tabs, the Bag in the town's pause menu, the materials on the dungeon's Party sheet.
3. Preview: buy armor at the Hub (G2 refused at G3), raise a weapon with a dropped material, exchange three for one;
   reload keeps it.
4. Docs: [docs/game/economy.md](../../game/economy.md)'s spending half, the economy page, the README index, the Done row,
   D70.

## Checks

- `pnpm lint`, `pnpm test`, `pnpm build` and the privacy check pass; main JS stays under its budget.
