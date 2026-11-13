# The world map

> **Status: 2026-11-12, Q22 (D61).** The world's 76 places and the map that travels between them, as running: Home →
> **World map**, the town's south gate, or leaving a dungeon. The places are the spec's [part 1](../design/spec/01-campaign.md)
> (SP1–SP4, SP7, SP8) in `packages/domain/src/world/places.ts`; the screen is `apps/web/src/map/`. Visual page:
> [previews/map.html](previews/map.html).

## The short answer

- **The disc:** the Hub in the middle, the five regions as wedges **clockwise from the top** (Warrior, Spellblade, Mage,
  Summoner, Healer), each region's five zones as rings outward, zone *b* for band *b*. Each zone is tinted by its biome
  and marks its town (a dot) and its two dungeons (two pips); a claimed dungeon flies a pennant; the active party's marker
  stands where it is.
- **Tap a zone** for its sheet: its town and two dungeons with each one's level, biome and weapon kind, what's waiting
  there (the party's open run and floor, the chapter, who claimed it), and **Travel**, **Enter**, **Continue** or
  **Continue it**. **‹ Zone** and **Zone ›** step through the region's rings. The Hub has its own sheet.
- **Travel (SP3):** a place is one tap away when it's reached, or linked to a reached place; **the Hub counts as reached in
  every save**. Links: the Hub to the five zone-1 towns, a town to its two dungeons, a town to the next town out.
- **Built places only:** a place opens once the game has built it. **All of band 1 is built** (Q23, Q24): the Hub, the five
  zone-1 towns and their ten dungeons; bands 2–5 are on the map, dimmed, with **Not open yet**. A zone-1 town is one tap
  from the Hub, and its dungeons one tap from it once reached.
- **The party picker (SP71):** top right, each party and where it stands (a town, or floor *n* of its run). Tapping one
  makes it the active party and opens its screen. Only the active party travels.

## The places

| | Id | How many | What each has |
|---|---|---|---|
| The Hub | `hub` | 1 | The lodge and the register board (Q23) |
| Towns | `<region>-<band>` | 25 | Its region, band and zone biome |
| Dungeons | `<town>a` (easier), `<town>b` (harder) | 50 | Its level (SP7), biome and weapon kind (SP8) |

**Levels (SP7):** region *r* (Warrior 0 … Healer 4) in band *b* stands at place (*r* − (*b* − 1)) mod 5; its easier dungeon
is Lv 10(*b* − 1) + place + 1 and its harder one five more. Every level from 1 to 50 is one dungeon's (tested against
part 1's table). **Weapon kinds (SP8):** Warrior greatsword and axe, Spellblade katana and lightning tome, Mage fire and
ice tome, Summoner bow and dark tome, Healer lance and light tome, the same in every band.

**Band 1's working names** (original and generic): the Hub; the Warrior, Spellblade, Mage, Summoner and Healer towns; the
forest (Lv 1), the meadow (2), the old school (3), the bog (4), the tide shore (5), the thicket (6), the storm fields (7),
the cold cloister (8), the gloom fen (9), the pearl strand (10). Bands 2–5 show their region, zone and level ("Mage 3,
Lv 21") until Phase 6 names them.

## Travel and where a party is

| Action | What changes |
|---|---|
| **Travel** to a town | The party stands there (`parties[].at`, `withPartyAt`) and the save reaches it (`story.places`); with a run open, the party stays in its run and the town is only reached (SP36) |
| **Travel** to a dungeon | Its screen opens; starting a run there sets `at` to it, as Q20 does |
| A dungeon while a run is open elsewhere | Its card says where the run is and offers **Continue it** (one run a party, SP36) |
| **Home's Play** | Continue the run (**Continue the forest · floor 3**), or the town the party stands in |

**Routes:** `/town/:id` and `/dungeon/:id`. `/town` and `/dungeon` redirect to `warrior-1` and `warrior-1a`, so an installed
app's history still lands; an id the game hasn't built goes to the map.

## The disc's size

On the 844 × 390 stage the disc fills the height against the left edge. The Hub is 80 px across and **band 1's ring is
48 px deep with a 50 px inner arc**, so the Hub and every zone-1 sector are tap targets of at least 44 px. Bands 2–5 are
closed in Phase 5 and share the rest of the radius, about 25 px a ring (their arcs are 110 px and more); a mis-tap there is
fixed with the sheet's **Zone ›**. Phase 6 opens them and may zoom the disc.
