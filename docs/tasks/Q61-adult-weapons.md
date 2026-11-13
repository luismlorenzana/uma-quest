# Q61 — Adult weapons for every kind, and lances and bows on their own poses

**Content lane (traveler art) · Part A: uma-platform `scripts/pixel-art` · a uma-platform Claude session (code-drawn art) · M · Part B: uma-quest ·
Claude · S · Needs: A: nothing; B: A, and Q46 batch 3's family poses · Unblocks: every class and weapon change shown in
fights**

> ChatGPT draws only characters, so the weapons the adult keys hold are drawn in code.

## Why

The adult travelers hold three review props that ChatGPT drew with the pilot and batch 1: a greatsword, a katana and a
tome. The game has ten weapon kinds (`greatsword`, `axe`, `katana`, `lance`, `bow`, and five tomes), and a class
change can change a traveler's weapon. Today an axe is drawn as the greatsword, a lance or a bow isn't drawn at all, and
every tome is the same book (`keyWeaponKind` in `apps/web/src/sprites/keys.ts`).

## Decisions made

- **Part A, the art (code-drawn):** `adult-weapons`, one cell a kind at the review props' physical scale (the greatsword's
  0.4846, the tome's 0.3, the katana's 0.78, master texels), each with its grip and its tip:
  - `axe` and `lance`, drawn image-left like the greatsword;
  - `bow` in two cells, `bow` (relaxed) and `bow-drawn` (the string pulled, for `shot-draw`);
  - five tomes, `tome-fire`, `tome-ice`, `tome-lightning`, `tome-dark`, `tome-light`, each closed and open (open while she
    casts), coloured as uma-art's held tomes (UA8) so a kind reads the same at both scales.
  - Full colour in the travelers' light, matched to the three review props beside them on one review sheet, which the owner
    approves. A uma-art minor, published by the session (P126 (2)).
- **Part B, the game:**
  - the key pack takes `adult-weapons` beside the three review props and `keyWeaponKind` maps every kind to its own;
  - **`thrust`** plays `thrust-ready` → `thrust` (the hit) → `ready`, and **`shoot`** plays `shot-draw` → `shot-release`
    (the hit) with the bow drawn, each falling back to the swing on a set without them;
  - the pack is rebuilt with Q46's batch 3, and the test room's Party adds **Wave 3**.

## Done when

- A: the owner approved the weapons' look; the uma-art minor is published.
- B: in the preview, a Healer thrusts and a Summoner shoots on their own poses, each kind holds its own weapon, and wave 3
  fights in the test room; `pnpm lint`, `pnpm test` and `pnpm build` pass and the deploy is green.

## Deliver

A: commits to uma-platform's `main` with a P-decision. B: commit to uma-quest's `main` (`feat(fights): …`) and watch the
deploy; in the same commit delete this packet, remove its row from [the roadmap](../roadmap.md#content-landing-all-along),
and update [fights.md](../technical/fights.md) where it says a lance or a bow swings.
