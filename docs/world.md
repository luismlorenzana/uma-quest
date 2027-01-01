# Uma Quest · the map and the walk

## The short answer

Pick a stop at the start of the day. Tap the ground to walk, or drag the stick under your left thumb; tap a door to go through it
or a woman to call on her, or the one button on the right for whoever or whichever door is within reach.
Open Map to see the whole coast. The ribbon folds the day's news out of the way.

## A day on foot

Life owns the trip, including the choice of company. The menu map also lets you set out alone. Once you pick a stop,
the map marks it for the rest of the day. A new morning opens the roads again. A doorway costs neither time nor a visit.
The calendar and the battle road have separate clocks.

The first stop has a public square between the seat and the lodging, with stalls on the way down to the water.
Look across the water from the landing. Every other stop has its own trade, landmark and room to come indoors.
The day's people take the spots Life gives them. Tap a mark to walk up and open the same visit as the day's page.
Each street marker asks Life what that person wears today. The engine resolves her portrait and reads signed
files through its cache. On the street and the road an exact seasonal walk sheet takes precedence when it has
all four directions. If the sheet is unavailable the street uses a portrait and the road uses the shared stand-in.
A missing portrait leaves a plain marker and the visit stays open.
A phone without 3D lists the same doors and visits.

## Reading the map

Five courts each have a school and ten separate districts. The first eight district slots take fives in pairs.
The last two are strongholds, one at the border and one at court. The court itself takes no district slot.
Only the stops on today's roads are travel buttons. A pack supplies the names. Until then, the map numbers its seats.
Under the roads the map shows the realm as the hall's table does: each seat's five, its road, its Law ([the realm](realm.md)).

## The capitals and their academies

> Built in [#177](https://github.com/luismlorenzana/uma-quest/issues/177), on Life's own areas (uma-life 5.10,
> [uma-platform#491](https://github.com/luismlorenzana/uma-platform/issues/491)). The bonds pillar is Mirrorgate, the towns and the
> academies (`games/quest/index.md`); each kingdom's academy is in its capital (`games/quest/homes.md`), and each five's road runs to
> its own (`games/quest/index.md`, "The fives").

| | The rule |
|---|---|
| **Five more stops** | One a kingdom: its **capital**, with its academy, a road away from Mirrorgate like the towns. One stop a day, as every trip is |
| **When it opens** | When one of that kingdom's fives sets out on its road, since the road runs to its academy. Until then the map shows it closed: *a road away, once a five sets out for it* |
| **Its places** | Four: **the academy's yard**, where the trainees work; **the bath-house**; **the capital's inn**, with a table; and **the castle home**, the crowned castles' inn, with a table, which opens once a castle in that kingdom is crowned |
| **Who's there** | The Heroines of that kingdom's fives, **2** days a week each once it's open, at its places; the rest of the week where Life always has them. Never on a day she's at home or kept elsewhere, or off |
| **A visit there** | As anywhere: one of the day's visits, by Life's own rules and Vow's own pace ([the week](life.md)) |
| **Names** | The pack's places (`place/capital-<kingdom>`, its four spots); the map's plain words until then |

**Where it's built:** the areas are passed to Life once as the game starts (`placeLife`, `packages/rules/battle/capitals.ts`), each
closed. What's open is read from the roads (`placesOpen`): a capital for every kingdom one of whose fives has set out, and a castle home
for every kingdom with a crowned castle. The walk, the map and the week tell Life whatever it hasn't opened yet (`life/open`), so an
older save catches up the first time it's looked at. The map lists a shut capital with its note, the week lists only what's open, and
the walk draws each capital like a town, with its own rooms; a castle home's door isn't there until its crowning. Life's morning board
offers only open areas, and starts on an open one (uma-life 5.13,
[uma-platform#537](https://github.com/luismlorenzana/uma-platform/issues/537)). Tested in `apps/web/src/world/capitals.test.ts` (with
[#233](https://github.com/luismlorenzana/uma-quest/issues/233)): what the roads open, the week's list, the castle home's door, the
places, the two days a week, and a meal there costing a visit as anywhere; and on a phone-sized week (`apps/web/scripts/week.mjs`),
the morning board without a shut capital and the map with each one shut. The names are the
story's ([#206](https://github.com/luismlorenzana/uma-quest/issues/206)).

Sources in uma-canon are `games/quest/hub.md`, `games/quest/homes.md` and `games/quest/index.md`.
The day's rules are in uma-platform's `docs/life/definition.md`.
