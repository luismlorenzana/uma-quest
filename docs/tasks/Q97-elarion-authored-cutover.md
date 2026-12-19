# Q97 · Elarion QS1 Story and presentation cutover

Prepare the first versioned authored Elarion delivery with a finishable sister-pair dependency group. Use Q95’s reader and schema and Q96’s district, date and battle outcomes. [Coordination plan](../three-game-rollout.md) · [Q95 release and save contract](../technical/elarion-release.md) · [Q96 runtime and binding handoff](../technical/elarion-sisters.md)

## Build and stage

- Resolve QS1 only from its accepted Story handoff, front-level `BOOK.json`, and Ranker pin. Map the selected actor seats, district and world IDs, dialogue, obligations, choices, enemy and encounter references, and shared chapter dependencies. Verify all front/result/return links. Keep a fixture-built candidate available to prove the exporter before approved text lands.
- Bind approved field and battle art, dialogue portraits, locations and optional scenes to explicit actor, chapter or venue consumers. Use Quest’s existing Platform sprite and traveler-key readers where a matching approved format exists. Keep coherent fallbacks for optional presentation. Record exact hashes, coverage and the dependency that holds any required image back.
- Use Quest’s existing scoped story publication boundary with an Elarion-specific compiled release and pointer. Stage immutable payloads, read them back by manifest, verify the previous selection precondition and retained archives, and keep the Concord story index compatible. Use deterministic compiled inputs and the Q95 validator for rechecks.
- Use the [guarded hosted publisher](../technical/elarion-release.md#hosted-publication) for generation-checked staging, separate scoped Story and standard Art approvals, promotion and rollback.
- While waiting on accepted QS1, prepare source, tooling, fixtures, approval inventory and readback. Live selection requires the actual accepted receipt and the passed Q95/Q96 contract checks.
- The [local staging command](../technical/elarion-release.md#local-staging-and-readback) prepares deterministic candidates, checks the previous pointer and reads each retained release back by its immutable pin. Use the private Story handback to resolve the exact approved scope and approved standard Art receipt before the hosted cutover.

## Acceptance and rollout

- Produce the candidate receipt covering Story revision, roster pin, compiled graph, stage/selection inputs, required art and fallback coverage, expected prior pointer and rollback archive.
- Exercise a playable authored chain for both districts including their shared closure, one valid calendar and Vow path, a frozen retry, and old Flintmere and Concord save access. Verify the hosted app on its normal authenticated Elarion route through the existing deployment and content readback flow.
- Publish under the repo’s normal protected delivery path only when the accepted candidate qualifies. Leave pre-existing Concord readers at their current pointers unless their own delivery separately changes them. Record any deferred dependencies precisely.

[Concord publishing baseline](../technical/story.md#the-story-pack) · [Traveler art delivery](../technical/album.md) · [Elarion implementation](../technical/elarion.md)
