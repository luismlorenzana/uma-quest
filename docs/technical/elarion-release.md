# Elarion campaign releases and saves

From the installed title, open **Elarion** to select an expedition. **Flintmere · Fixture · v1** opens the built-in campaign and its existing save. Each admitted kingdom has a start card for its current release. An approved standalone campaign can appear alongside those cards. Saved authored expeditions and archived checkpoints remain available from this screen if selection changes or the current pointer fails. Concord keeps its **Continue** or **New game** title action and its own account save and story pack.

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

Campaign schema 2 adds two independent district ledgers, shared departures, and the Crownwheel. Its version 3 save carries those records alongside the existing cursor and pinned battle. Optional contact records store paused conversations, settled decisions and encounter formations. [Contact authoring and save contract](elarion-contacts.md) See the [sister district runtime and input contract](elarion-sisters.md).

## Maps and presentation

An optional `presentation` in either campaign schema binds art by stable ID. Schema-2 districts use their authored map when present. Older releases use a connected itinerary from their district labels. Flintmere keeps its original campaign screen. The campaign derives its location from the active chapter, captured encounter variant or saved district checkpoint. Both departures of a shared chapter have a local map route and a local return. The map's route and venue controls dispatch the same campaign and Crownwheel commands as the other views.

| Binding | Contract |
|---|---|
| `maps[district]` | A starting place, connected roads between named places, and an optional map backdrop. Coordinates are whole percentages, with x from 10 to 90 and y from 14 to 86. Bind each local chapter and shared departure in `chapters`, each local venue and Hub in `venues`, and any variant-specific combat locations in `encounters`. |
| `actors[actor]` | Optional `field`, `combat`, and `portrait` bindings. Named speakers outside the party can bind a portrait. A sprite can use `{ kind: "image", image }` or an ordered atlas binding with `{ kind, set, outfit, pages }`. |
| `encounters[encounter]`, `venues[venue]` | An encounter can bind a backdrop and an image per foe ID within that encounter. A venue can bind a location image. |
| `files[asset]` | An exact `PackFile` in `elarion/art/<id>.<sha256>.<json\|png\|webp>`. Every rendered asset resolves through the campaign in the expedition's pin. |

The `field` atlas kind uses Platform's sprite set and the `traveler-keys` kind uses Quest's combat key set. Mirror the approved set JSON and the selected pages into Elarion's immutable asset namespace. The page IDs follow the set's page indices. The reader checks the outfit, page pin, and decoded page dimensions. Optional missing or unreadable visuals fall back to the standard silhouettes, map styling and battle labels. Shield counts, Broken state and victory or defeat come from the saved battle. Retry keeps the same encounter and formation. Older active saves derive their encounter from the pinned chapter and recorded preparation and choices.

Approved seasonal, date and Knight wardrobe pins can target the party, dialogue, Crownwheel and specific encounter variants. The [Quest standard art contract](quest-standard-art.md#elarion) lists the scene and archived fallback bindings.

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

Use `--campaign <file>` for a schema-validated campaign, optionally with `--source-sha256 <digest>` and `--bindings <file>` to record the original source and Story binding pins. For an existing selection, pass its expected pointer JSON file through `--expect`. An explicit `none` requires the snapshot's `elarion/index.json` to be absent. A schema-2 snapshot includes the whole catalog. Pass each additional retained profile's single-release pointer file with `--retain`. A declared `--adopt-from` is also read back from the current snapshot. Select its mapping with `--mapping identity-v1` or `--mapping append-only-v1`.

Use `--presentation <file>` to bind Art to an authored campaign while retaining the original Story bytes. The overlay has exactly four keys, `schema: 1`, `release`, `sourceSha256` (the raw campaign SHA-256), and `presentation` (the normal Elarion presentation object). The release and raw source must match, and the campaign must have no embedded presentation. The staging receipt records the overlay SHA-256 and byte count separately from the Story source and bindings. The compiled release still pins the graph and all presentation together.

When the compiled campaign declares art, pass `--art-root` with the files under the exact `elarion/art/` paths. The current snapshot includes any media named by its retained releases.

The command canonicalizes JSON object keys and preserves array order. It validates the graph, names each object by the SHA-256 of its UTF-8 bytes, checks the expected current pin and retained releases, and reads the staged manifest and payload back before producing the receipt. Existing hash-named objects can be reused when their bytes match. A missing file, wrong digest, invalid graph or stale selection fails staging. The candidate descriptor is `candidate-selection.json`, and `readback.json` records the candidate, verified prior and retained pins. The live Elarion and Concord indexes are read or published by their own workflows. Recheck the observed selection and retention at promotion against an authenticated current snapshot.

The fixture tests feed the export's exact bytes through the authenticated game reader, switch the pointer in memory and reopen the retained predecessor. Story acceptance and standard Art approvals are separate inputs to the Q97 cutover gate.

## Selection catalog

`elarion/index.json` admits new expeditions. Schema 1 remains `{ "schema": 1, "selected": AuthoredRef }`. Schema 2 is `{ "schema": 2, "kingdoms": [{ "kingdom": "stable-id", "ref": AuthoredRef }], "legacy"?: AuthoredRef }`. A kingdom ID must match its verified campaign. Each ID has one current release. The optional legacy slot holds an approved campaign without a kingdom. When migrating schema 1, the publisher places the already-selected release in its authored kingdom or the legacy slot. Missing or invalid catalog entries can be retried independently of other valid starts and saved expeditions.

The candidate descriptor `candidate-selection.json` stays schema 1 and names exactly one immutable release. Manifests, saved profile pins, and archive records keep their existing format. Each kingdom can be admitted as soon as its own exact Story and standard Art approvals qualify.

## Hosted publication

Use the publisher with Quest content storage credentials. Its default bucket is `uma-quest-content`. Pass `--bucket` explicitly for an authorized review bucket. Keep the candidate and receipts in private local storage. Build the publisher and inspect the existing pointer before staging.

```sh
pnpm --filter @quest/domain build
pnpm --filter @quest/api build
node tools/story-delivery/publish-elarion.mjs inspect > content/expected.json
node tools/story-delivery/publish-elarion.mjs stage --directory content/candidate --expect content/expected.json > content/staged.json
```

The expected selection includes the exact generation string and the complete selected value from `inspect`. Stage verifies the local payload and media, reads back the current and retained releases, and uploads immutable objects conditionally with generation zero. A replay reuses existing objects whose bytes match. Stage checks the selection again and returns a receipt containing the candidate, predecessor, and any additional `--retain <pointer.json>` pins. Use the authenticated runtime reader to record candidate and predecessor readback before promotion. [Cloud Storage request preconditions](https://docs.cloud.google.com/storage/docs/request-preconditions)

Promotion requires two separate private approval records from their authorized handbacks. Both carry `schema: 1`, `decision: "approved"`, an authority's `receipt` ID, the exact staged `candidate` AuthoredRef, and the compiled `campaignSha256`. The Story record has `scope: "story"`. The Art record has `scope: "standard-art"` and an `assets` object mapping each candidate media path to its full SHA-256. Approvals describe the exact compiled pack after binding. Stage receipts report storage verification. Keep the source receipt and any approved fallback decisions alongside the approval records.

Inspect `presentation-review.json` from local staging. It lists active-cast portrait consumers, including speakers in an authored date farewell, and the `noImage` scenery and `silhouettes` field and combat fallbacks. The `standard-art` receipt includes `presentation: { schema: 1, portraits, noImage, silhouettes }`. Each `portraits[actor]` row binds the exact published `actorId` and portrait `sha256` from the selected release. An approved native portrait or pinned Neutral qualifies. A missing portrait or an unreviewed outfit plate does not satisfy active-cast coverage. A date phase and venue enter `noImage` when at least one authored page has no applicable beat, phase or venue image. The fallback lists must match the reviewed release. A missing backdrop uses the board or map styling without an asset request. Map places, links, returns and battle rules still pass the normal campaign validator. The publisher verifies every declared media file by size and SHA-256.

`tools/story-delivery/lib/quest-neutral.mjs` can prepare a literal Neutral from an exact owner-approved Quest Spring PNG. Resolve the stable actor and slot against the selected standard catalog first. The receipt records the source approval pin, dimensions, crop rectangle, output bytes and decoded pixel hash. Attach it to the scoped Art review. The crop leaves expression variants and their approvals separate.

An exact standard Art receipt can authorize a labelled silhouette for a named scene speaker who has no playable actor record. Record each authorization under `presentation.labelledSpeakers[actor]` with the exact `actorId`, `fallback: "labelled-silhouette"`, and complete list of approved `scene/<id>` consumers. Keep the authority's scoped decision with the private receipt. The approved rows replace the corresponding portrait entries for this candidate. Any other missing portrait, added consumer or mismatched release still stops promotion. The scene uses its native silhouette and speaker label.

```sh
node tools/story-delivery/publish-elarion.mjs promote --receipt content/staged.json --story-approval content/story-approved.json --art-approval content/art-approved.json > content/promoted.json
node tools/story-delivery/publish-elarion.mjs rollback --receipt content/promoted.json > content/rollback.json
```

Promotion rechecks the candidate and retained files, verifies both approvals and writes `elarion/index.json` against the expected generation. The publisher derives the target slot from the verified campaign and preserves all other entries. The receipt records both approval IDs, the prior and new full selections, and their generations.

Rollback of a catalog promotion changes that entry alone. Use `rollback --receipt <promotion.json>` at the promotion's generation, or add `--expect <current-inspect.json>` after an unrelated update. The current target must still be the exact promoted manifest. The rollback verifies the manifests, campaigns, and media that will remain selected. Removing the last entry restores the absent pointer. Schema-1 rollback still uses the exact promotion generation. Immutable objects remain available for pinned saves and Concord keeps its separate content pointer. Reopen the selected and retained pins through the authenticated normal entry to complete the live cutover receipt.

## Profile ownership and resume

The Elarion Dexie database `uma-quest-elarion` owns its device saves. Version 2 and 3 campaigns live in `profiles` under `[account, id]`. The ID is stable through adoption and separate from the immutable content reference. The reserved Flintmere profile lazily imports the old v1 row from `expeditions[account]` into v2 against `{ kind: "fixture", fixture: "flintmere-v1" }`. It preserves the old revision, choices, cursor, and any frozen battle. The original row is retained.

An authored profile opens against its exact saved manifest even if a different release is selected. The cursor and choice IDs replay against that pin. The battle input captures allies, loadouts, objective, opening resources and foes at launch. Retry restarts from the frozen input. The journal renders completed scene branches without dispatching commands. Missing saved content stops that expedition at entry and leaves its save available for a later retry.

The app is the only writer. Each command supplies the expected profile pin and revision. The Dexie transaction applies the pure reducer and commits the campaign, cursor, costs and any choice, cost or battle receipt in one write. A stale revision on the same release returns current progress. A stale release requires reopening the expedition.

**Update expedition** verifies the declared predecessor and an idle checkpoint with no open scene, contact conversation, battle or Crownwheel booking. `identity-v1` requires identical rules and chapter topology. `append-only-v1` also permits new actors, speakers, seats, districts, chapters and encounters while keeping all existing definitions and ledger rules. Schema-2 releases can append Crownwheel dates, venues and contacts while carrying forward prior bindings. Every previously read scene must match, including choice IDs, options and pages. Unread scene copy and the campaign display name can change. A completed campaign exposes its newly available itinerary, and a prepared encounter retains its selection. Adoption archives the old profile and moves the pin, itinerary and revision in one transaction. Incompatible releases can start a separate expedition. **Resume archive** opens a separate playable profile from the stored checkpoint and its original pin.

## Invented release verification

| Case | Automated receipt |
|---|---|
| `trails-v1` | Fresh authenticated selection in the test content source. Two independent opening seats gate the shared scene. A paused choice and tactical input reopen against v1 after successor selection. |
| `trails-v2` | Verified predecessor and compatible idle mapping. The profile ID carries forward, and the prior v1 checkpoint opens through its archive. An open choice blocks adoption. |
| `trails-v3` | Changed foe HP requires a separate profile. The v2 checkpoint stays playable. Changing an already-read scene also blocks identity adoption. |
| Append-only successor | A completed expedition keeps its choices, receipts and resources, opens the next chapter in the same profile, and restores the original checkpoint separately. Changes to existing chapter dependencies are refused. |
| Rejected inputs | Missing pointer recognized, partial payload refused, altered manifest refused, and missing chapter, cycle, unknown speaker, seat and encounter links rejected. |
| Kingdom catalog | Five independently approved starts, schema-1 migration, peer-preserving rollback, exact archived resume and one First Hall claim. |
| Atomic saves | Two attempts at the same reward and the same project cost settle once. The battle action log replays exactly. Concord's stored row and title destinations are independently exercised. |
| Flintmere v1 | Full route through both defenses and recovery, plus existing castle, paused choice and battle save shapes. |

Run `pnpm test:ci` for the acceptance tests and `pnpm build` for the delivery build. The test source stages invented releases in memory.
