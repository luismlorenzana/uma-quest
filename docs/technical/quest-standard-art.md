# Quest standard Base Art

## Native slots

The authoring order names a shared family. Quest binds the published canon soul ID and exact outfit key.

| Family | Shared slot | Quest look | Key |
|---|---|---|---|
| Seasonal | 01–04 | Spring, Summer, Fall, Winter | `spring`, `summer`, `fall`, `winter` |
| Date | 01 | Pajamas | `sleepwear` |
| Date | 02 | Swimwear | `swimwear` |
| Date | 03 | Mining Work | `work-outfit` |
| Date | 04 | Night Ball | `night-ball` |
| Combat | 01 | Knight Armor | `knight-armor` |
| Combat | 02 | Knight Awakened | `knight-armor-arcane-wings` |

Regular Date 01 belongs to Base Art. Each wardrobe belongs to one canon soul and one of its five roster groups.

## Installed Wardrobes

**Settings → Character Art** opens the Wardrobes gallery. The authenticated `wardrobe/canon-index.json` identifies each wardrobe by its canon soul ID, display name and group. The ten outfit slots each point to an approved file by full digest and dimensions. Cloud and local Quest read the same catalog and the same digest-named copies under `concord-art/files/`.

The gallery and the Elarion campaign have separate selections. Elarion reads its own verified campaign presentation. The Platform release operations verify the wardrobe assets before installing the index.
