# Q46 (batch 3) — Adult keys: wave 3's five, and the thrust and shot poses

**Content lane (traveler art; it also feeds Q61) · uma-platform's private authoring
(`content/authoring/traveler-keys/`) · ChatGPT (character art only) · L · Needs: nothing open (the key pack exists and
fights play it; batches 1 and 2 are done) · Unblocks: wave 3 in fights, and lances and bows played on their own poses
(Q61's part B)**

> Written from the adult pilot's findings, how the game plays a set, and your own Q46 notes. Character art only: the
> weapons a pose holds are Q61's (drawn in code by a Claude session), so this packet draws no weapon, only the grip and
> hold that carry one.

## Why

Ten travelers fight as their adult selves: wave 1's five and wave 2's five (the pilot and this packet's batches 1 and
2). The story's wave 3 is next, and two families of poses are still missing: a lance's thrust and a bow's shot. Today a
lance or a bow swings like a sword.

## Context (read first)

- Your own Q46 notes in `content/authoring/traveler-keys/` (`README-Q46.md`, `README-Q46-BATCH2.md`,
  `PUBLICATION-Q46-BATCH2.md`) and the pilot's README: the body standard, the twelve poses, the faces and ears, the
  gates, the checks and the publication.
- How the game plays a set: [fights.md](../technical/fights.md) (the key pack, the actions and their timings) and
  [album.md](../technical/album.md) (where the pack and the source-art archives live).
- **A new input:** master data's `outfit-renders` (uma-platform P137, uma-data 1.5.0), each outfit's full-body 3D render,
  head to toe and shoes included, beside the portrait and chibis you already pin from the release.

## Decisions made

- **Batch 3 is the story's wave 3,** one a Way, each on her **base outfit** (the real Uma's; an alternate outfit is a
  sister): `111701`, `114101`, `113701`, `110601`, `108601` (characters 1117, 1141, 1137, 1106, 1086). Each one's Way is
  the Playable Umas board's, as batch 2's were; if the board names a different lead for a Way, say so at the key review
  and follow the owner.
- **Each set is batch 2's:** twelve poses (`ready`, `weary`, `windup`, `strike`, `follow`, `cast-charge`, `cast-release`,
  `guard`, `limit`, `hurt`, `down`, `victory`), ten standard expressions, four ear states, the shared body standard and
  display scale, drawn facing left and never mirrored, with grips and holds and no baked weapon. Personalities are proposed
  at the key review and stay private.
- **The thrust and shot families,** two free-head poses each, with their grips and holds:
  - **thrust** (a lance), for every Healer: `thrust-ready` (the lance couched, weight back) and `thrust` (fully extended);
  - **shot** (a bow), for every Summoner: `shot-draw` (the string drawn to the cheek, an arrow nocked) and `shot-release`
    (the string loose, the arm following through).
  - Who: the Healers 106701 and 111801 and the Summoners 111501 and 111401 already drawn, and batch 3's Healer and Summoner
    (a sibling revision of each finished set, so its approved poses stay byte for byte).
- **The gates don't change:** the five ready keys and personalities first; then each full set, the new family poses with
  it. Approvals bind manifests by SHA-256, as before.
- **Persisted like batch 2:** a source-art release under `gs://uma-platform-master-data/source-art/adult-travelers/batch-3/`
  of the approved sets only (uma-quest's `tools/traveler-keys/archive.py` makes one for a list of outfits).

## Do

1. Pin each outfit's portrait, chibis and full-body render from the release; draw and approve the five ready keys.
2. Draw the five full sets; draw the thrust family for the four Healers and the shot family for the four Summoners.
3. Checks as batch 2's (exact rest recomposition, clear alpha, ground alignment, swap boards); the owner's set review.
4. Publish the approved sets privately; name the release in uma-quest (the pull request below).

## Done when

- The owner approved the five ready keys, the five sets and the eight family revisions.
- The source-art release is verified on read-back. No character art, name or personality assignment is in git.

## Deliver

Private authoring and the source-art release; in uma-quest, one pull request that deletes this packet, names the
release, and updates the [roadmap](../roadmap.md#content-landing-all-along)'s lines for it (the traveler-art lane's current batch, Q61's Needs).
A Claude session then rebuilds the key pack (`tools/traveler-keys/pack.mjs`, `publish.mjs`) as Q61's part B.
