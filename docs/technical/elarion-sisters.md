# Elarion sister districts and Crownwheel

The installed title opens **Elarion → The Two Banks · Fixture · v1**. The same picker loads selected authored campaigns through the [authenticated release reader](elarion-release.md). The Two Banks uses invented characters, places and battles. Flintmere has its original fixture and v1 migration. Concord has its own title actions and save.

## Sister input and save

Use campaign schema 2 with two districts, distinct seated actors, and `startDistrict`. Each district's choice, adventure and castle chain uses its own chapter IDs. The phase, cursor, read chapter IDs and choice IDs keep their original save meanings. A version 3 campaign adds the selected district, a ledger per district, Crownwheel bookings and outcomes, and a Vow record per Heroine. Schema-1 campaigns keep their version 2 saves and rules. Both save shapes use the same revision and release checks.

| Binding | Rule |
| --- | --- |
| District plan | A scene's stable options map to the local `district` encounter outcomes. A successful local claim pays 9 provisions for stores or 7 for the ford. |
| Castle | Projects cost up to 3 and each company costs 2. Project, companies, orders, resources, defense and assault are scoped to the current district. Loss, recovery and retry follow the existing castle rules. |
| Shared chapter | An encounter with `rule: "shared"` has requirements that include both district claims. The compiler can add local front, fight or resolution requirements. The runtime shows readiness in both itineraries and starts the shared chapter with the selected district's departure. |
| Shared departure | `departures[districtId]` supplies `seats`, `encounter` and `returnChapter`. Seats are an ordered subset of that district's party. All tactical targets must resolve against that formation or its objective. Each return points to a local scene whose requirements are covered by the shared result. |
| Shared settlement | Victory marks the shared ID complete, grants its declared `provisions` to each district once, and writes both return checkpoints. The active party stays selected. Both return scenes open from their own local itineraries. |

The only campaign write path is the expedition transaction. It commits the revision, costs, chapter result and receipts together. Shared launch records the deployed formation, loadouts, starting Vow, project and company. Retrying resets combat from that input and retains the original departure receipt. The Journal replays recorded choices against the profile's release without writing. A compatible append-only update preserves the original chapter, preparation and date bindings and can append new chapters, venues and dates. An open booking blocks adoption until resolved.

## Crownwheel and Vow

Crownwheel dates can start at any bell or day from the Dates catalogue. The exact date and venue require their authored chapter access and affirmative consent. A saved weekly booking keeps its earlier rules. The expedition, fight and replay leave date history and social time as they were. An immediate visit advances one social day at settlement.

The `crownwheel.venues` table declares Hub and inn locations. An inn is local to its district and may require a completed chapter. Each `dates` entry supplies the Heroine's seat, permitted venues, required chapters and an affirmative `consent` choice and option from those chapters. It also supplies the `visit` pages, her `invitation` page, the `night` pages and four `perks` lines. The player books and attends, then can stay or decline her invitation. Declining records an outcome and leaves Vow and rank as they were. Finishing the night grants the Heroine one rank up to four and fills her Vow to 100. Booking itself grants neither.

Vow at departure lights one earned perk per 25 Vow, up to the Heroine's rank. Full Vow adds one starting HP per rank. An eligible deployed fighter spends up to 25 Vow at departure. A benched Heroine keeps her Vow. The first perk adds 1 cover on a guard or cover technique. The second adds 1 damage against a Broken foe. The third adds 1 to hits. The fourth adds 2 to hitting techniques. Break timing, weakness and Focus rules stay those of Quest's fight reducer. Shared deployments receive 1 additional starting Focus from a scout post or Wardens, each. Watch provides 5 cover to the leading fighter, or 2 when tired. Riders provide 4 cover on shared hold objectives. These are the Q96 balance values.

Schema-2 campaigns can also earn a date through recruitment, Friendship and an explicit courtship agreement. Authored encounter slots can admit the recruited actor while keeping the declared story roles. [Contact and formation contract](elarion-contacts.md)

## Installed fixture path and automated receipt

1. From **Elarion → The Two Banks**, play Alder Ford's plan. Move supplies and accept Fern's courtship. Clear the road and claim. Build the Scout post, muster Watch and Wardens, hold with Watch and send Wardens to the outpost.
2. Switch to Stonebank. Survey the ford, finish its road and claim, build Crossing works, escort with Riders and clear its outpost. The shared lock now shows ready.
3. At Alder Ford select **Alder Inn → Dates**, then choose Fern's available route and finish the date. The Party view shows Vow 100 and Rank 1.
4. Select **West Lock Gate → The Two Banks Lock** from Alder Ford. Its formation lists Fern, Mica and Opal. Guarding with Fern applies her rank perk. Use **District map** to locate the saved fight at West Lock Gate or **Resume battle** from the expedition picker to return to the fight. After victory read the return scenes at Mill Green and Quarry Green and replay a recorded choice in Journal.

The test stages the same fixture through the authenticated authored reader in memory. Alder Ford's ledger goes from 9 to 2 before the shared reward, and Stonebank's from 7 to 0. The shared result adds 2 to each. The test completes Fern's day-6 inn date and Lark's day-12 Hub date, then declines Mica's day-18 invitation. Fern deploys with 21 HP and 100 captured Vow, spends 25 once, and applies 5 cover to the objective. Lark stays at 100 on the bench, and Mica and Opal have no grant. The shared battle is paused after a turn, the selected release changes, and the saved battle reopens with its original input. Defeat, retry, concurrent victory acceptance, both returns, and archived choice replay preserve the recorded results and the Crownwheel state. The map assertions check the inn binding, locked and ready departure, the pinned fight at West Lock Gate, and both return checkpoints. The rendering tests exercise district switches, shield and Break, the resume control, and the Platform and Quest atlas readers with invented data. See `apps/web/src/elarion/sister.test.ts` and `apps/web/src/elarion/presentation.test.tsx`.

## Q97 cutover handoff

Compile one accepted QS1 closure. The Story front's `quest/BOOK.json` points at `quest/book/`. Resolve `kit/accepted.json` and the QS1 handback with the accepted Story snapshot and matching Ranker revision. Use the accepted registers for sister parties, Heroines, roster, kingdoms and Crownwheel. Resolve the exact text and register dependencies for both opening and local outcome paths, the shared front, encounter, result and two returns, and one dated Heroine's affirmation, venue, visit, invitation, night and perk lines. Include stable district, chapter, choice, option, seat, actor, foe, encounter and venue IDs in the compiler's private receipt.

| Approved standard Art consumer | Required binding and readback |
| --- | --- |
| Both district parties | Each participating seat → accepted Ranker actor → approved Quest outfit/slot → field sprites and combat actor art. Record Platform release, field index or traveler-key set/page keys, exact selected approval versions and hashes. |
| Dialogue and dating | Each visible speaker or date Heroine → the same accepted actor and outfit → approved dialogue portrait/expression key. Bind optional date or result splash art by scene ID and record its standard fallback if absent. |
| Districts and social venues | Each starting area, district route and return checkpoint, Hub and inn used in the playthrough → approved location key or supported location kit, with the consuming node and versioned hash. |
| Foes and shared fight | Each accepted encounter foe → approved standard enemy key, and each field or battle backdrop/objective presentation → its location or encounter consumer. Account for both selectable departures. |

Use the Quest character Art Authoring workflow by stable Ranker actor ID and the existing Platform sprite and Quest traveler-key readers where their formats fit. Keep approved standard asset references distinct from owner-private variants. Keep actual art, actor assignments, story text and private approval receipts in their authorized content sources. Record exact bindings and unresolved images before moving the Q97 pointer.

At Q96 verification the local Story front contained QS1's packet and draft registers. Its `kit/accepted.json` and `packets/QS1/handback/report.md` were absent. The standard Quest Art workflow was present, with no QS1-specific standard approval handoff identified. The accepted sister-pair and matched Art keys therefore await those two handbacks. Q97 uses the schema-2 fixture shape to prepare its compiler and immutable readback while those inputs are pending.


## Kingdom volumes

For an authored kingdom, schema 2 can declare one to four ordered `waves`. A wave has exactly two `districts` and an `after` array. The first wave contains `startDistrict` and has an empty `after`. Each later wave names the two return chapters from the preceding pair’s shared encounter. Assign each district to exactly one wave. A shared encounter deploys only from its own pair. Earlier chapters cannot require chapters from later waves. A schema-2 release without `waves` keeps the existing single-pair rules.

Keep the first pair and its stable IDs when appending a wave. Release adoption initializes only the new district ledgers. Previously settled chapters, branches, recruitment and courtship decisions, original formation choices, and the calendar carry forward. A contact may add a `homeSeat` for the same actor in a later wave. At that wave’s unlock she moves from the host map and reserve list to her fixed party. Her old decisions and formation receipts remain in the profile. An added fixed seat can declare `battle` with its authored base `maxHp`, `weapon`, `gift` and `technique`. Keep the original actor and guest seat definitions when that happens. Deployments take the selected seat’s defaults before applying any saved player loadout and Vow. Retry still uses its frozen values. An earlier refusal still records a refusal and grants neither recruitment perks nor courtship. Dates and Vow use the actor’s existing identity.

Ship Aldenmark in incremental authored groups with exact predecessor pins. Use each actor’s own scene choice or contact decision as the Crownwheel consent reference. Keep the 2,000,000-byte compiled campaign cap and measure the exact packed bytes before committing an authored volume. Large Art files stay separately content-addressed.

Cloud recovery must carry the whole expedition on its recorded manifest, including any suspended encounter input and action log. Use an owner-scoped Elarion namespace and separate compare-and-set revision per profile. Archive checkpoints separately so account history does not accumulate in one document. Preserve both progress branches when devices diverge and reopen the exact manifest before offering a restore. Existing device saves are the migration source. The shipped Elarion account uses device storage until that sync and recovery path passes separate compatibility and rollback checks. Concord retains its own save endpoint and document.
