# Elarion canon entry

The app root has one story entry. A fresh profile chooses the Crownbearer’s name and pronouns. `they` is the default alongside `she` and `he`. Dialogue interpolates `{name}`, `{they}`, `{them}` and `{their}` as text. Choices, receipts, and authored assets retain their exact IDs. The Crownbearer is unseen and has no roster seat.

## Story handback

The signed private reader loads the schema 1 selection at `elarion/canon/index.json`. The selection points to an immutable delivery manifest. Its exact authored schema 2 Story payload needs `canon.opening` and `canon.hub` with `district`, `place` and `venue`. The prologue starts with no prerequisites in the unstaffed hub district. Its location and the hub venue both need authored map anchors. The hub has zero fighters and sits outside the sister waves. A `road` on the hub points to the chapter departure. An optional `canon.recommendation` maps a guaranteed opening `choice` to stable `destinations` keyed by option, each with an unlocked `district`, a `place` and optional authored `objective`. It guides the doorway while the chapter book keeps both approaches available.

A new profile is created only after the selected manifest, exact Story and presentation files, hub map references, and any bound hub artwork read back through the normal content client. Changing the selected reference during the read rejects the start. Continue reads the profile’s recorded release. The opening cursor and choices use the native scene machinery. The Hub, Calendar, Heroines and Chapters open against that same release. Moving through hub places retains the calendar return point separately from the chapter position. In Heroines, an opening or first contact reveals her profile. Known heroines keep one entry when they move from guest to fixed seat. The book opens native introductions, eligible relationship chapters and the same Crownwheel picker. The Kingdom itinerary includes ready district introductions and links to the district map.

**Menu** opens in the current session at a saved action boundary. Journal shows settled chapters, contacts, attended dates and encounter results. Replays use the saved release without settlement commands. Profile edits the Crownbearer name and pronouns against the current device revision. Settings groups reduced motion, Wardrobes and Save & Sync. Closing the menu restores the play view. Title is a separate action and Continue reopens the saved checkpoint.

## Timing and durability

Dates use the existing six-day Crownwheel. Open a route now or choose **Book** and **Meet** on an eligible rest day. Both choices require an available slot, the matching route and venue, chapter requirements and recorded courtship. An inn requires the active district. Canceling before arrival leaves the rest day usable. An attended date returns to the recorded district and place on settlement. A completed stay advances time once, raises the bond rank and restores Vow. A decline records its own outcome. Chapters, recruitment decisions and battles leave the Crownwheel clock alone. Native courtship remains a distinct choice after recruitment.

The device database `uma-quest-canon` holds the identity, active checkpoint and native receipts. The authenticated `/api/elarion/save` endpoint stores a versioned envelope in `canonSaves/{uid}` in Quest’s named database. A write checks the last cloud revision and verifies the exact canon release. The active pin remains valid for ongoing saves. Changing pins requires the selected successor and expected predecessor. A second device can recover the exact saved line, location or battle. A conflict preserves both the local checkpoint and the server’s snapshot. An identity edit advances the saved revision while leaving campaign state and receipts intact. Save & Sync retries for the account that owns the profile.

Idle additive adoption retains the earlier device snapshot and scene, date, and encounter release references. Active conversation, date or battle state keeps its original pin. The legacy `/api/save` route rejects uploads in this cutover build. Hosted device evidence and deployment sequencing are tracked in Q99.

### Retired device progress

Ship the device cleanup after the first canon selection is live, hosted Canon save and resume pass, and the deployed API rejects stale Concord writes. An opened Canon session rechecks the current selection, immutable campaign and bound opening media through the normal signed reader before touching retired progress. An offline Continue can still use its saved pin. Cleanup retries on a later verified entry.

| IndexedDB within the app origin | Retired stores |
| --- | --- |
| `uma-quest` | `save`, `safety` |
| `uma-quest-elarion` | `expeditions`, `profiles`, `archives` |

Each known schema upgrades atomically to IndexedDB version 30. It drops only the listed stores and leaves a higher-version database in place so retired clients cannot recreate them. The Concord `measurements` outbox stays intact when present. Unknown versions or store layouts are left for inspection. A blocked upgrade aborts when the old tab releases its connection. Close the old Quest tabs and use **Retry cleanup** to recheck the current selection. Each device and app origin runs independently. Reports return only per-store counts and status.

Canon profiles and archives stay in `uma-quest-canon`. They keep their immutable chapter, date and encounter pins. The device cleanup has no access to Firebase Auth, Platform stores, bucket objects or the retired Cloud documents. Cloud retirement is a separate operator step after hosted save and stale-writer readback, limited to the verified Quest database roots `saves`, `saveBackups` and `saveRescues`.

## Release tools

Use the existing Elarion local stage and hosted publisher with `--canon`. The hosted stage reads the expected selector generation, accepts only a canon campaign and verifies every immutable object. Canon’s named NPCs use their authored names and dialogue without a character image. Combat opponents use names, health and shield information. The release report lists these uses under `textOnlySpeakers` and `textOnlyFoes`, and the exact Standard Art receipt lists the same consumers. `portraits` still requires exact playable heroine bindings. Environments keep their own approved artwork. The canon publisher refuses NPC illustrations and legacy silhouette approvals. A successor names the exact previous canon reference. The first release starts a fresh family. Promotion requires independently matching Story and Standard Art receipts and verified retained references. The publisher rereads the selection after a guarded write. Stage and rollback proofs are bound to the canon selector. The legacy selector and its retained objects have their own namespace. Settings opens the official Wardrobes gallery. It reads `wardrobe/index.json` and its exact approved media pins independently of the Concord gameplay and art selectors.

Select a successor after the exact Story and Standard Art approvals have passed the hosted publisher. A storage stage can privately verify the immutable files and supply the presentation audit before either approval is issued.

## Separate Story and Art publication

Compile Story with the regular `stories:stage-elarion --canon --campaign` route. The Story reviewer issues the receipt against the resulting candidate manifest and campaign digest. Retain that directory and its `candidate-selection.json` as an exact input for later Art releases.

Attach a raw Elarion presentation object with the same stage command and these options.

```powershell
pnpm stories:stage-elarion --canon --release mirrorgate-with-art-v1 `
  --story-stage ./stages/story-only --presentation ./review/presentation.json `
  --art-root ./stages/approved-art --out ./stages/with-art `
  --current ./stages/current --expect none
```

For a successor, pass the exact selected pointer to `--expect` and `--adopt-from`. A presentation-only successor can use the default `identity-v1` mapping. Historical combined manifest schemas remain readable by their original saved references.

The stage keeps the already accepted Story manifest and campaign byte for byte. The new immutable manifest references the complete Story and one independent presentation file. Existing Story map places and route links are protected. Standard Art can attach backgrounds, adjust placement, and draw validated district maps against existing Story IDs. The resulting selection still pins both layers so that an older save or Journal entry can read its original release.

The Art receipt uses `schema: 1`, `scope: "standard-art"`, `decision: "approved"`, an exact receipt ID, and `presentationSha256` from the stage readback’s `candidate.presentation.sha256`. Supply the exact asset path and digest table in `assets`, and the consumer proof in `presentation`. Use `publish-elarion.mjs --canon stage` and the normal hosted `promote` with the existing Story receipt and the independently issued Art receipt. Promotion verifies the complete immutable closure before updating the selector. A presentation change asks for a new Art receipt. A change to accepted Story asks for a receipt for that new Story manifest and campaign.
