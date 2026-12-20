# Elarion kingdom itineraries and the First Hall

The Elarion title entry offers a start for each selected kingdom. The [release catalog](elarion-release.md#selection-catalog) admits kingdoms independently. Each kingdom uses immutable manifests and the same district and battle saves. Its ordered pairs still open after both preceding returns. The kingdom itinerary shows a route's authored location and the district whose party owns it. The capital academy issues one board visit for each district. The authored graph joins all board visits before the capital contest and graduation. Graduation opens the paired Herald contests and their local crowning scenes. Crownings are recorded from completed scenes. Queen verdicts use the recorded choice from their own stronghold scene.

## Kingdom bindings

The launch map names the owner of each chapter. The intake compiler checks each campaign, its bindings and pinned native traversal, uses only its owned chapters and associated scenes and encounters, and keeps the exact approved predecessor's rules and attached media. A later pair may use a reserve's original stable actor ID with separate fixed-seat battle defaults. Standalone preview speakers that are exact matches for seated actors resolve to those actors.

Each route can add an act, a physical location and local prerequisite chapters. Use extra prerequisites for cross-group joins, such as graduation before the Heralds. An existing plan can gain new personal-opening prerequisites during append-only adoption. Settled scenes, player decisions, sealed battles and old archives retain their exact content pins.

A proof-backed restoration binds five canonical Queen keys to the exact bound encounter and subsequent completion scene. The completion scene and a recorded victory are both required. A stronghold verdict and its crown can advance the itinerary while the former five at that stone still await their own rescue. Story supplements may be attached through the restoration ledger. The compiler checks their exact campaign, bindings and traversal digests, ensures every chapter is additive, and requires their town-held scenes before the approach.

## Realm and ending

The First Hall rite checks all kingdom approaches, crowned stones, stronghold crowns and individual Queen keys declared by the release's restoration ledger. The normal game reads progress from this signed-in account's profiles and archives after loading each exact saved manifest. Keys form a set within their canonical kingdom. A reopened archive cannot count the same stone or Queen again. A missing or damaged manifest contributes no progress until its exact bytes can be read.

The profile opening the shared rite claims it atomically. Other expeditions in that account can still contribute kingdom progress. The originating profile retains the rite through resume and compatible adoption. The true ending checks all six account Prism sides separately after the authored Veil sequence. The runtime accepts evidence through its typed gate. Production Prism evidence awaits the shared Platform account contract.

## Private intake

Build the domain before invoking the compiler. Supply the Story book root, its exact launch map and a local integration plan. The plan pins the launch map and restoration ledger by SHA-256. It carries only the game-side district overrides and kingdom milestone bindings. Optional restoration supplements are named by their book-relative directories. The compiler accepts only the proof-backed additive groups enumerated by the pinned ledger.

```sh
pnpm --filter @quest/domain build
node tools/story-delivery/assemble-kingdom.mjs \
  --book <storybook-root> --launch <book-relative-launch-json> --plan <integration-plan> \
  --base <exact-predecessor-campaign> --base-sha256 <predecessor-campaign-digest> --out <private-source-directory>
```

Keep the assembled source and receipt beside an ignored staging snapshot. Pass `campaign.json` as the source and `intake.json` as its bindings to [Q97 staging](elarion-release.md#local-staging-and-readback). Retain each required predecessor and its media. The intake receipt records the original Story inputs, the optional supplements, the exact restoration ledger and the keys admitted into this scope. A draft receipt is a local validation artifact. The hosted publisher still needs the exact scoped Story and standard Art approvals before changing the live selection.
