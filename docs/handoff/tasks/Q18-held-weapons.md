# Q18 — UA8's held weapons in fights

**uma-quest · Claude · S · Needs: Q9 ✓, uma-platform UA8 ✓ (uma-art 2.22.0, pinned by Q12) · Unblocks: Q13's look**

## Why

Q9 draws each Uma's weapon in her hand from code-drawn placeholders (`apps/web/src/fight/held.ts`) "until uma-art's
`held/` family lands". UA8 has landed: uma-art **2.22.0** holds sixteen full-colour held textures with grip and nock
metadata, and Q12 already pins 2.22.0 for its bubbles. The slice should fight with the real ones before the owner plays
it (Q13).

## Context (read first)

- [fights.md](../../game/fights.md#the-screen-q9) (held items), [sprites.md](../../game/sprites.md).
- uma-platform's [format.md](https://github.com/luismlorenzana/uma-platform/blob/main/docs/sprites/format.md) §4 and §9
  (grips, angles, `hold`, the hand crop).
- `@luismlorenzana/uma-art/held/atlas.json` and `atlas.png`: frames `held/greatsword`, `axe`, `katana`, `lance`, `bow`,
  `bow-drawn`, and `tome-<element>` with `tome-<element>-open`; each with `grip`, `angle0` (`image-left`) and `scale`.

## Decisions made

- **Swap the texture, keep the rules:** `heldArt(weapon)` returns UA8's frame for the weapon's kind, at its `grip`,
  `angle0` and `scale`; the actor's placement, `hold` (before or behind) and the hand crop stay as Q9 built them.
- **Bows and tomes change with the action:** `bow-drawn` while a `shoot` holds or releases, a tome's `-open` frame while
  a `cast` holds or releases; the closed frames otherwise.
- **Fallback:** the code-drawn placeholder for any kind the atlas lacks, so a later weapon kind never breaks a fight.

## Do

1. `held.ts` from uma-art's `held/` atlas (one texture, nearest filtering), with the bow and tome swaps.
2. Tests: every slice weapon finds its frame with a grip; the swaps by action.
3. The manual: fights.md's held items. Push, watch.

## Done when

- Every Uma fights with UA8's weapon in her hand at its grip, the bow drawn and the tome open as she shoots or casts.

## Deliver

Commit to `main` (`feat(fight): …`), delete this packet, add a Done row in [the handoff](../README.md) with the workflow
link, and log the packet's D-decision (fetch `main` first).
