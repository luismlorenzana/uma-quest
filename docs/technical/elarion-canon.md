# Elarion canon entry

The app root has one story entry. A fresh profile chooses the Crownbearer’s name and pronouns. `they` is the default alongside `she` and `he`. Dialogue interpolates `{name}`, `{they}`, `{them}` and `{their}` as text. Choices, receipts, and authored assets retain their exact IDs. The Crownbearer is unseen and has no roster seat.

## Story handback

The signed private reader loads the schema 1 reference at `elarion/canon/index.json`. Its exact authored schema 2 payload needs `canon.opening` and `canon.hub` with `district`, `place` and `venue`. The prologue starts with no prerequisites in the unstaffed hub district. Its location and the hub venue both need authored map anchors. The hub has zero fighters and sits outside the sister waves. A `road` on the hub points to the chapter departure. An optional `canon.recommendation` maps a guaranteed opening `choice` to stable `destinations` keyed by option, each with an unlocked `district`, a `place` and optional authored `objective`. It guides the doorway while the chapter book keeps both approaches available.

A new profile is created only after the selected manifest, campaign, hub map references, and any bound hub artwork read back through the normal content client. Changing the selected reference during the read rejects the start. Continue reads the profile’s recorded release. The opening cursor and choices use the native scene machinery. The Hub, Calendar, Heroines and Chapters open against that same release. Moving through hub places retains the calendar return point separately from the chapter position.

## Timing and durability

Dates use the existing six-day Crownwheel. Direct and scheduled starts require a rest day, an available slot, the matching route and venue, chapter requirements and recorded courtship. An inn requires the active district. Canceling a booking before arrival leaves that rest day usable. A completed stay advances time once, raises the bond rank and restores Vow. A decline records its own outcome. Chapters, recruitment decisions and battles leave the Crownwheel clock alone. Native courtship remains a distinct choice after recruitment.

The device database `uma-quest-canon` holds the identity, active checkpoint and native receipts. The authenticated `/api/elarion/save` endpoint stores a versioned envelope in `canonSaves/{uid}` in Quest’s named database. A write checks the last cloud revision and verifies the exact canon release. The active pin remains valid for ongoing saves. Changing pins requires the selected successor and expected predecessor. A second device can recover the exact saved line, location or battle. A conflict preserves both the local checkpoint and the server’s snapshot. Profile and Settings can retry pending sync.

Idle additive adoption retains the earlier device snapshot and scene, date, and encounter release references. Active conversation, date or battle state keeps its original pin. The legacy `/api/save` route rejects uploads in this cutover build. Hosted device evidence and deployment sequencing are tracked in Q99.

## Release tools

Use the existing Elarion local stage and hosted publisher with `--canon`. The hosted stage reads the expected selector generation, accepts only a canon campaign and verifies every immutable object. Canon’s named NPCs use their authored names and dialogue without a character image. Combat opponents use names, health and shield information. The release report lists these uses under `textOnlySpeakers` and `textOnlyFoes`, and the exact Standard Art receipt lists the same consumers. `portraits` still requires exact playable heroine bindings. Environments keep their own approved artwork. The canon publisher refuses NPC illustrations and legacy silhouette approvals. A successor names the exact previous canon reference. The first release starts a fresh family. Promotion requires matching Story and Standard Art receipts and verified retained references. The publisher rereads the selection after a guarded write. Stage and rollback proofs are bound to the canon selector. The legacy selector and its retained objects have their own namespace. Profile and Settings links to the official Wardrobes gallery. It reads `wardrobe/index.json` and its exact approved media pins independently of the Concord gameplay and art selectors.

Keep canon selection empty until the accepted opening, native route and required Standard Art join the same verified campaign. A local compiler proof or a draft map master can be reviewed privately.
