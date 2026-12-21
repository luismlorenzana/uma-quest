# Quest standard Base Art

## Native slots

The authoring order names a shared family. Quest binds the published stable actor ID and exact outfit key.

| Family | Shared slot | Quest look | Key |
|---|---|---|---|
| Seasonal | 01–04 | Spring, Summer, Fall, Winter | `spring`, `summer`, `fall`, `winter` |
| Date | 01 | Pajamas | `sleepwear` |
| Date | 02 | Swimwear | `swimwear` |
| Date | 03 | Mining Work | `work-outfit` |
| Date | 04 | Night Ball | `night-ball` |
| Combat | 01 | Knight Armor | `knight-armor` |
| Combat | 02 | Knight Awakened | `knight-armor-arcane-wings` |

Quest has no standard Wedding or Pilot Suit slot. Regular Date 01 belongs to Base Art. Standalone pajama and anniversary categories stay outside this reader. Display titles and array order are for galleries. The board defines franchise membership and the role catalog supplies the asset. The role named `uma` can also hold a projected non-UMA franchise actor, so the role alone cannot establish a Concord actor's identity.

## Installed Wardrobes

**Settings → Character Art** opens the read-only Wardrobes gallery. Quest serves `wardrobe/index.json` through its existing owner-authenticated content path. The index pins the standard role and franchise selection by stable actor, explicit Quest slot and exact full digest. Images reuse the verified copies under `concord-art/files/`. The Concord pointer still holds its own native outfit bindings, and Elarion uses its pinned campaign presentation.

Stage the catalog using the normal signed standard-media handoff, including Quest copy generations and the mirrored Platform role and board index bytes. Read the exact signed generations before supplying the metadata to the stager.

```sh
pnpm --filter @quest/domain build
node tools/story-delivery/stage-quest-wardrobe.mjs --proof content/wardrobe-media-readback.json --platform-root content/platform --out content/wardrobe-stage
```

Verify the current Quest copies by their signed generation and digest, then publish `wardrobe/index.json` with the observed generation precondition and read it back. Keep the stage receipt with the selected index. This gallery requires no Story selection.

## Concord

The authenticated Quest content store can serve `concord-art/index.json` independently of `story/index.json` and Elarion. Its `quest-standard-base-art` schema 1 index records the Ranker revision and one row per stable actor ID. Bind each exact native master-data outfit ID in `outfitIds`. The `looks` dictionary maps native Quest keys to a published Base Art source and optional exact expression outputs. Each source has its canonical `path`, full `sha256`, byte count and dimensions. `slots` names the chosen key per consumer.

| Slot | Current consumer |
|---|---|
| `roster` | Party, roster, field recruit marker and traveler sheet |
| `introduction` | Opening speaker, Choose Five and its traveler cards |
| `recruitment` | Recruit cards and recruitment conversation |
| `dialogue` | Concord field-story speakers |
| `battle` | Party HUD portrait from an explicitly selected Knight look |

The portrait reader prefers the published expression for the exact look. If that file is unavailable, it tries the same pinned Base Art before the official outfit bust. An interrupted index read can retry on the next portrait request. Menu and dialogue consumers fall back to the official bust for the saved master-data outfit ID. The battle party strip adds a portrait when its Knight binding resolves. The field sprite and traveler-key renderers keep using their native atlas and pose formats. Concord currently has no date or night presentation lane.

### Concord stage and readback

Use the current standard-only Platform publication handoff. Mirror the exact selected metadata and bytes under an ignored input root with the published keys under `character-art/` and the matching `ranker/plan.json`. The stager checks the native outfit's exact Ranker owner, canonical Quest role and franchise board indexes, and bytes and dimensions for each selected image. Retain the publisher's resolved expression PNG when an expression is assigned.

```sh
pnpm --filter @quest/domain build
node tools/story-delivery/stage-concord-art.mjs --bindings content/quest-standard-art/bindings.json --platform-root content/quest-standard-art/platform --out content/quest-standard-art/stage
```

The stage contains content-addressed files in `concord-art/files/`, a separate candidate `concord-art/index.json`, and a readback with the Ranker, catalogs, bindings and index hashes and counts by native slot. A superseded archive object or direct legacy URL cannot qualify through this contract. For hosted delivery, use the existing Quest content store, stage immutable image objects first, verify the hosted authenticated readback and check the observed selection generation before installing the Concord art index. Keep prior immutable art files available for rollback. This candidate can be selected after the approved standard handoff and readback. It has no dependency on Story approval.

## Elarion

In the pinned campaign presentation, `wardrobe[campaignActor]` carries the published `actorId`, optional default `roster` outfit, and approved `looks`. Each look points to a `base` image and optional exact `expressions`, `field` or qualified Knight `combat` binding. Every referenced image or atlas file is a hashed entry in `presentation.files`. The party and district figures can use the Crownwheel season if that exact look is present. Their authored roster default or legacy media fields supply the usual fallback.

Assign a dialogue look and optional splash by stable scene ID in `presentation.scenes`, by contact and conversation in `presentation.contacts`, or by Crownwheel date and phase in `presentation.dates`. The visit can use Swimwear, Mining Work or Night Ball when its occasion calls for it. The night can use the pinned Pajamas base. Contacts, legacy story text, Journal branches, dating choices and the calendar retain their existing behavior.

Encounter `allies` selects a wardrobe look for each eligible actor by encounter variant. Knight Armor supplies the standard battle portrait when present. The alternate uses an explicit authored binding. A traveler-key atlas remains a sprite source. A studio Base Art image is used as a portrait. The fight, retry and return continue to use the saved formation and encounter ID.

An archived expedition loads the exact original release. If a portrait file is unavailable, a fallback can use another approved image already pinned by that release. A silhouette and the encounter labels cover an older release without usable art. No wardrobe fallback reads a newer selected campaign, Concord, or the retired Platform archive. A new published Elarion binding requires the separate Story and matching standard Art approvals for that exact campaign and media closure.

## Retirement

Quest's current consumers read Platform master data, the Quest traveler-key pack, and the artwork explicitly pinned by Concord or Elarion. The retired High Fantasy archive index and its old image keys are outside the Quest reader. An official `art/outfit-busts` pin in the current master release remains eligible for its exact Concord outfit. A portrait from another Ranker form needs an authoritative native outfit binding. The standalone NPC expression and shared Master outfit-sprite withdrawals are checked by exact digest. Concord skips a withdrawn plate, retains its approved same-look base or exact official outfit fallback, and uses the existing field stand-in when a shared sprite is withdrawn. Elarion keeps the named speaker, dialogue, and saved combat on their original release and uses the pinned outfit Neutral or base when available. The map and battle board supply native scenery and silhouettes when no asset qualifies. A new staged release must omit withdrawn media. Retained or rollback releases still verify their Story and every other media pin. Platform cleanup is coordinated separately. Follow the [retirement packet](../tasks/Q98-quest-standard-art-retirement.md) and the ignored metadata inventory before retiring any standard object.

A campaign presentation can pin an image to an individual district map place in `maps[district].places[place].image`. The selected place displays that image. Scene, venue and battle assets still use their own consumer bindings. Traveler-key bindings may also pin `weapons: { set, pages }` from the same approved pack. The Elarion battle renderer uses the exact pose, expression patch and weapon grip from those pins. Bind weapon pages only when the approved pose set and authored loadout fit the encounter. See the [release staging contract](elarion-release.md#local-staging-and-readback) for source-bound overlays.
