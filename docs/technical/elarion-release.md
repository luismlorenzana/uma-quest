# Elarion campaign releases and saves

From the installed title, open **Elarion** to select an expedition. **Flintmere · Fixture · v1** opens the built-in campaign and its existing save. The authored card identifies the selected release. Saved authored expeditions and archived checkpoints remain available from this screen if selection changes or the current pointer fails. Concord keeps its **Continue** or **New game** title action and its own account save and story pack.

## Campaign input

`@quest/domain/elarion` exports `CampaignInput`, `parseCampaignInput`, `applyCommand`, `readyChapters`, `currentEncounter`, `sceneOf` and `partyOf`. Read `FLINTMERE_V1` for a full four-act example and the invented Two Trails source in `apps/web/src/elarion/save.test.ts` for a two-district graph.

| Record | Contract |
|---|---|
| `actors`, `speakers`, `seats` | An actor has a stable ID matching its record key, name, HP, weapon, gift and technique. Seats name actors. A district seats one to five distinct actors. Named characters outside the combat roster can use speaker IDs. |
| `districts` | Stable district IDs supply an ordered list of seats, the five district map labels, and completion copy. A shared chapter can depend on chapters in either district, and its declared district supplies its fighters. |
| `chapters` | Every node has a district and a list of required chapter IDs. Scene nodes reference one scene and may identify an opening seat or unlock loadouts. Encounter nodes reference one of the admitted rules and its encounter variants. The validator rejects missing dependencies, cycles and unusable links. |
| `scenes` | A scene is a name and page sequence. Pages are text and an optional speaker ID, a choice with stable option IDs and reply sequences, or a conditional reply on an earlier guaranteed choice. Every scene needs a visible page or choice. |
| `encounters` | Encounter specs provide foes, target IDs, and defeat or hold objectives. Target IDs must belong to the chapter's active seats, or be `objective` in a hold fight. |
| `projects`, `companies` | The three established project IDs and company IDs define their display copy. Project costs may be one through three provisions, and companies cost two. Their effects are game rules. |

A root or newly ready solo scene opens automatically. Opening scenes are selected by seat. Multiple ready chapters can be selected from the itinerary. Scene completion satisfies the chapter's dependencies, and encounter completion does so when the result is accepted. Recorded choices use globally unique IDs. A condition or district outcome requires a guaranteed earlier choice on its dependency path. A nested branch can use its own earlier choices while that branch is playing.

Normal `road` and `expedition` nodes support a directly referenced encounter. `district` maps every option of a choice to the admitted `stores` or `ford` outcome and selects its encounter variant. `claim` settles provisions. `defense` follows the claim, admits hold and escort encounters, and on accepted defeat enables its recovery node immediately. `assault` follows defense, waits for recovery after a defeat, and selects its road or ford encounter. Those effects and prerequisites are implemented in the game. Scripts contain pages and references with no mutation commands.

Campaign schema 2 adds two independent district ledgers, shared departures, and the Crownwheel. Its version 3 save carries those records alongside the existing cursor and pinned battle. See the [sister district runtime and input contract](elarion-sisters.md).

## Wire contract and Q97 readback

The owner-authenticated Quest content module reads these relative paths under `/api/content/`. Production uses the existing Quest content bucket. Local staging uses the ignored `content/` directory or `CONTENT_DIR`.

| Object | JSON contract |
|---|---|
| `elarion/index.json` | Mutable selection with `{ schema: 1, selected: AuthoredRef }`. An absent pointer leaves the authored lane empty. A broken or incomplete selected release shows an error. |
| `elarion/releases/<release>.<sha256>.json` | Immutable manifest with `{ schema: 1, release, campaign: PackFile, adoptFrom? }`. `adoptFrom` names the exact prior authored release with `{ ref: AuthoredRef, mapping: "identity-v1" \| "append-only-v1" }`. |
| `elarion/files/campaign.<sha256>.json` | Immutable compiled `CampaignInput` with `schema: 1` or `schema: 2`. |
| `AuthoredRef` | `{ kind: "authored", release, manifest: PackFile }`. IDs start with a lowercase letter and have up to 64 lowercase letters, digits or hyphens. |
| `PackFile` | `{ path, bytes, sha256 }` with the exact byte count and full lowercase SHA-256 in the filename. The reader limits the pointer and manifest to 16,384 bytes and the campaign to 2,000,000 bytes. |

The Quest client owns the authenticated pointer read, manifest and payload digest checks, schema validation, and opening either the selected release or a saved pin. Q97 owns the deterministic compiler, staged objects, pointer updates and readback evidence. Validate the whole reachable dependency group before staging. Upload the payload and manifest first, without overwriting either. Read both back by their immutable paths through the runtime reader, verify the expected prior selection and retained objects, then update the pointer. Re-read from the normal route and capture the selected and prior pins. Keep each retained manifest and payload readable, along with any immutable assets the release depends on. A cache can help offline resume after a successful read.

Capture the Story acceptance receipt and revision, Ranker pin, game commit, source roots, compiled manifest and campaign hashes and sizes, art hashes and optional fallbacks, prior pointer, adoption outcome, retained profile resume, fresh title entry, and rollback readback. Keep Concord's `story/index.json` on its own publication lane. QS1 promotion belongs to Q97 after the accepted Story and art handbacks and the Q96 playthrough evidence.

## Local staging and readback

Run the Q97 staging command from Quest with separate local content and output directories. The current directory is a read-only snapshot of the observed Elarion selection and its retained objects. For the fixture rehearsal it can be an empty directory.

```sh
pnpm stories:stage-elarion --fixture --release rehearsal-v1 --current content/rehearsal-current --expect none --out content/rehearsal-stage
```

Use `--campaign <file>` for a schema-validated campaign, optionally with `--source-sha256 <digest>` and `--bindings <file>` to record the original source and Story binding pins. For an existing selection, pass its expected pointer JSON file through `--expect`. An explicit `none` requires the snapshot's `elarion/index.json` to be absent. Pass each additional retained profile's pointer file with `--retain`. A declared `--adopt-from` is also read back from the current snapshot. Select its mapping with `--mapping identity-v1` or `--mapping append-only-v1`.

The command canonicalizes JSON object keys and preserves array order. It validates the graph, names each object by the SHA-256 of its UTF-8 bytes, checks the expected current pin and retained releases, and reads the staged manifest and payload back before producing the receipt. Existing hash-named objects can be reused when their bytes match. A missing file, wrong digest, invalid graph or stale selection fails staging. The candidate descriptor is `candidate-selection.json`, and `readback.json` records the candidate, verified prior and retained pins. The live Elarion and Concord indexes are read or published by their own workflows. Recheck the observed selection and retention at promotion against an authenticated current snapshot.

The fixture tests feed the export's exact bytes through the authenticated game reader, switch the pointer in memory and reopen the retained predecessor. Story acceptance and standard Art approvals are separate inputs to the Q97 cutover gate.

## Profile ownership and resume

The Elarion Dexie database `uma-quest-elarion` owns its device saves. Version 2 and 3 campaigns live in `profiles` under `[account, id]`. The ID is stable through adoption and separate from the immutable content reference. The reserved Flintmere profile lazily imports the old v1 row from `expeditions[account]` into v2 against `{ kind: "fixture", fixture: "flintmere-v1" }`. It preserves the old revision, choices, cursor, and any frozen battle. The original row is retained.

An authored profile opens against its exact saved manifest even if a different release is selected. The cursor and choice IDs replay against that pin. The battle input captures allies, loadouts, objective, opening resources and foes at launch. Retry restarts from the frozen input. The journal renders completed scene branches without dispatching commands. Missing saved content stops that expedition at entry and leaves its save available for a later retry.

The app is the only writer. Each command supplies the expected profile pin and revision. The Dexie transaction applies the pure reducer and commits the campaign, cursor, costs and any choice, cost or battle receipt in one write. A stale revision on the same release returns current progress. A stale release requires reopening the expedition.

**Update expedition** verifies the declared predecessor and an idle checkpoint with no open scene, battle or Crownwheel booking. `identity-v1` requires identical rules and chapter topology. `append-only-v1` also permits new actors, speakers, seats, districts, chapters and encounters while keeping all existing definitions and ledger rules. Schema-2 releases can append Crownwheel dates and venues while carrying forward prior bindings. Every previously read scene must match, including choice IDs, options and pages. Unread scene copy and the campaign display name can change. A completed campaign exposes its newly available itinerary, and a prepared encounter retains its selection. Adoption archives the old profile and moves the pin, itinerary and revision in one transaction. Incompatible releases can start a separate expedition. **Resume archive** opens a separate playable profile from the stored checkpoint and its original pin.

## Invented release verification

| Case | Automated receipt |
|---|---|
| `trails-v1` | Fresh authenticated selection in the test content source. Two independent opening seats gate the shared scene. A paused choice and tactical input reopen against v1 after successor selection. |
| `trails-v2` | Verified predecessor and compatible idle mapping. The profile ID carries forward, and the prior v1 checkpoint opens through its archive. An open choice blocks adoption. |
| `trails-v3` | Changed foe HP requires a separate profile. The v2 checkpoint stays playable. Changing an already-read scene also blocks identity adoption. |
| Append-only successor | A completed expedition keeps its choices, receipts and resources, opens the next chapter in the same profile, and restores the original checkpoint separately. Changes to existing chapter dependencies are refused. |
| Rejected inputs | Missing pointer recognized, partial payload refused, altered manifest refused, and missing chapter, cycle, unknown speaker, seat and encounter links rejected. |
| Atomic saves | Two attempts at the same reward and the same project cost settle once. The battle action log replays exactly. Concord's stored row and title destinations are independently exercised. |
| Flintmere v1 | Full route through both defenses and recovery, plus existing castle, paused choice and battle save shapes. |

Run `pnpm test:ci` for the acceptance tests and `pnpm build` for the delivery build. The test source stages invented releases in memory.
