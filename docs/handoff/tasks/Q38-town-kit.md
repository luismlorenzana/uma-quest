# Q38 — The Warrior town on ChatGPT's town kit

**uma-quest · Claude · S · The first slice, after Q15 · Needs: Q15 ✓ (uma-art 2.24.0, uma-platform P111) · Unblocks: Q13's play on the real town**

## Why

ChatGPT delivered the Warrior region's town kit in **uma-art 2.24.0** (Q15, [platform #83](https://github.com/luismlorenzana/uma-platform/pull/83)),
and the owner approved its look. The town still draws on Q5's stand-in kit. Q37 did the same for the forest (D30); this
packet pins the town kit and builds the town from it, so Q13's play shows both real kits.

## Context (read first)

- Q37's way in: `apps/web/src/stage/world/kits.ts` (`FOREST_KIT`, `loadKit`, `loadedKit`), the engine's `setKit`, the
  precache rule for pages over 3 MB and the `quest-art` runtime cache in `apps/web/vite.config.ts`; D30.
- The town's design: `packages/domain/src/town/warrior-town.ts` (buildings, markers, props by name); the kit spec's town
  frames: [kits.md](../../design/kits.md) §7 and §9.
- Q15's Done row in [the handoff](../README.md): 32 frames, the parser passes with nothing missing, the builder draws 450
  faces and 15 props; **the consumer maps `stall` and `flowers` to the kit's `stall-1` and `flower-box`.**

## Decisions made

- **The pin:** uma-art 2.24.0 in the web and the domain (both kits are in it, so the forest is unchanged). Q23's Hub
  uses the same kit (SP5).
- **`kit-town-warrior` parsed and checked** like the forest's (`parseKitAtlas`, refused if `kitMissing` finds a gap), loaded once,
  nearest filtering; the town builds on the stand-in until its page arrives, then rebuilds on it (`setKit('town', …)`).
- **Prop names:** the Warrior town's two props that differ are renamed to the kit's names (`stall` → `stall-1`,
  `flowers` → `flower-box`), and the stand-in draws the new names, so no lookup table sits between a design and its kit
  (Q23's towns name only the kit's props too). A test fails loudly on any prop a design names that the kit lacks.
- **Size:** a page over 3 MB stays out of the install like the forest's and is cached on first use.

## Do

1. Pin 2.24.0; add the town kit to `kits.ts`; rename the two props; tests (parses, nothing missing, every prop the town names
   has a frame).
2. The town screen and the test room's test town load it; the engine rebuilds on it.
3. Check in the preview: the town drawn from the kit (on a canvas fallback, as the preview can't screenshot WebGL), the
   inn, shop, gate and chapter marker still reached, draw calls noted. The real look is the owner's phone.
4. The manual: [town.md](../../game/town.md), [world.md](../../game/world.md) and their pages; [kits.md](../../design/kits.md) §9.

## Done when

- `pnpm lint`, `pnpm test` and `pnpm build` pass; main JS under 180 KB; the install stays small.
- In the preview the town builds from `kit-town-warrior` with no errors.

## Deliver

Commit to `main` (`feat(world): …`), watch the deploy, then delete this packet, add a Done row in [the handoff](../README.md),
and log the packet's D-decision (fetch `main` first).
