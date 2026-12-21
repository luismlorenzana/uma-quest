# Elarion recruitment and courtship

Open **Title → Elarion → Juniper of Alder Ford · Fixture · v1**. The fixture has its own release pin and expedition save. Its dialogue and contact are invented. Flintmere, The Two Banks, older authored campaigns, and Concord keep their existing entries.

## Installed route

1. Select **Mill Green → Meet Juniper**. Ask about the ford or the watchtower. The Journal preserves the answer and reply. Finish Alder Ford's plan and win **The district road**, then return to Juniper and select **Hear invitation → Accept invitation**. Declining records that result and leaves Juniper off the roster.
2. Win **Claim the watchtower** and return to **Trade trail notes**. Prepare and win **Defend the district**, then return to **Mend the bell rope**. Each conversation earns one Friendship visit. The contact card names the next required chapter and counts the visits still needed. **Stop to chat** stays available between milestones.
3. Select **Talk about courtship → Agree to court**. You can decline and continue to deploy Juniper. After you both agree, open **Dates** from her card and choose the Alder Inn or commons visit. Leave at the invitation or stay and finish the next-morning page. Finishing the night raises the rank by one up to Rank 4 and refills Vow. Leaving keeps the current rank and Vow.
4. Clear both districts’ outposts to open **West Lock Gate → The Two Banks Lock**. At **Formation**, select Juniper for **Opal’s slot**. Start the fight and guard the objective with Juniper to use Vow. Her starting Vow and party are frozen when she departs. The return opens at **Mill Green** for Alder Ford and **Quarry Green** for Stonebank. Each settlement is recorded once.

Use **‹ Campaigns** during a conversation or fight and reopen the same expedition to resume. The Journal replays the recorded conversation branch and final decision. Replay and routine visits grant no additional progress.

## Canon fixed-seat courtship

A finished district chapter can leave a fixed heroine’s invitation open for another visit. The chapter’s final choice carries the authored Later reply and the consent option used by her date route. After choosing Later, return to her district and open **Heroines → Revisit courtship**. The reader starts at that choice and plays the selected reply. The original chapter stays complete. Earlier choices and the district checkpoint stay as recorded. An adopted save with an exact settled Later retains the original retry and displays Trusted. First offers still require their authored trust milestone. The old invitation reads on its original Journal pin.

A return visit leaves party and contact records, battle results, rank, Vow and Crownwheel unchanged. The native date requirements still apply after an affirmative reply. The Journal preserves the branch recorded at the original chapter completion.

## Campaign input

Schema 2 can include a `contacts` table keyed by stable contact ID. Omit it in releases without recruitment. Dialogue uses the existing page, choice, reply and condition format. Within a contact conversation, conditions reference earlier guaranteed choices in that conversation. Chapter prerequisites reference existing chapter IDs and check the completed and read sets.

| Field | Contract |
|---|---|
| `district`, `place`, `seat` | Locate the contact on the district’s exact map place ID. The seat identifies a distinct actor outside both fixed parties and all other contacts. That actor can speak and bind field, combat, and portrait art through the normal release. |
| `introduction` | A conversation with `name`, `steps`, and `requires`. Finish once before progressing to recruitment. |
| `recruitment` | The same conversation fields and `invitedBy` set to `contact` or `player`. Author the spoken offer or the contact’s willingness to join. The final explicit decision records acceptance or decline once. |
| `followups` | An ordered list of conversations with stable `id` values. After recruitment, the next follow-up becomes available when its chapter prerequisites are complete. Each earns one Friendship visit. |
| `courtship` | An optional conversation with a `friendship` threshold from one through the number of follow-ups. Author the contact’s willingness to court. Completion presents a distinct player decision. A decline leaves the recruitment result and formation options available. |
| `revisit` | An optional repeatable conversation after the introduction. It can have chapter prerequisites. Its paused cursor resumes, and finishing it creates no journal award or permanent choice. |
| `formations` | A table mapping encounter chapter IDs to the original seat this recruit may replace. A shared chapter targets this district’s departure. The validator checks the substituted lineup against every encounter variant and keeps the named assault Watch seat and foe targets fixed. |

Each conversation has separate choice storage. Use stable follow-up IDs other than `introduction`, `recruitment`, `courtship`, and `revisit`. Keep the roster actor’s ID, seat, contact ID, and permitted slots stable for a compatible update. Several recruits can compete for one authored slot, and the player can restore the original occupant. Story roles and opening scenes still use the fixed district seats.

A date can declare `consent: { "contact": "<contact-id>" }` with that contact’s seat. The contact needs a courtship conversation. A date uses its own chapter and venue requirements alongside accepted courtship. A contact’s inn must be in her district. The Hub is valid when authored. A new date can start today. Earlier weekly bookings resume against their original pages. The optional `farewell` plays after leaving at the invitation, and the final page of `night` completes a stay. An append-only update keeps published date rows intact and gives follow-on episodes their own IDs.

## Rank scenes and personal endings

A schema 2 scene chapter can declare a `relationship` binding with the stable `actor` ID and `kind: "rank"`, `"ending"`, `"friendship"`, or `"followup"`. Rank and ending scenes require a minimum `rank` from 1 through 4. A follow-up can be an Act IV visit or an epilogue after the ending chapter. Bind each scene in that actor’s fixed-seat or contact district. Its usual chapter `requires` list can name a rank scene or a story checkpoint. To require a finished night, add `afterDate: { date, venue? }` or a list of eligible dates for that actor. A completed visit matching any one entry qualifies. Declined dates cannot satisfy this gate.

Use `anyOf` to offer alternatives such as `{ contact, outcome: "courting" }` or `{ choice, option, chapter? }`. Without `chapter`, the choice must be guaranteed by a chapter dependency. With it, Quest checks the named scene owns that choice and the player has read that scene. An independent guest branch can qualify before the fixed-seat courtship scene has been read. Contact conditions also admit `"recruitment-declined"` and `"courtship-declined"`. A friendship scene requires an explicit branch and can open for the named contact at her host even after recruitment is declined. Guest and fixed-seat paths share the actor’s bond record.

Give follow-on dates their own IDs and let their `requires` list refer to an earlier rank scene where the story calls for it. The validator checks actor, venue, and choice references, and rejects cycles between a scene and the date it needs. The district map labels relationship episodes. Completing an ending or friendship closure closes other episodes of that kind for the same actor in that expedition.

Relationship scenes can open after the campaign is complete. They keep the district’s campaign checkpoint and do not serve as campaign milestones, shared returns, or prerequisites for ordinary chapters. The First Hall and the shared Prism ending retain their existing gates. Completing a rank scene or personal ending records its chapter, actor, and exact release in the same save transaction. The Journal replays the recorded episode with its original release and makes no progress changes. Open scenes still block adoption and resume on their original pin.

## Save and resources

A version 3 expedition can carry optional `sister.contacts` data. Older rows acquire it on the first contact operation. Its active interaction stores the contact, conversation, cursor, reply choices and any pending decision. Settled records store one outcome and choice set per contact and conversation. Formation selections are keyed by district, encounter chapter, and slot. All writes use the usual expected profile revision and exact release pin. The contact receipt records a settled conversation or decision in the same transaction.

Contact actions cost no provisions or Crownwheel time. Open contact scenes hold campaign operations and calendar commands. A date in progress holds contact actions. A booked date can remain pending during travel and battle. Only a finished night grants rank and refills Vow. A deployed fighter spends up to 25 Vow once on departure. Retry restores the saved battle input, including the selected formation and its starting perks.

An active contact scene blocks release adoption. At an idle checkpoint, append-only releases can add new contacts and preserve existing definitions, decisions and formations. The archive keeps its old pin and records. The approved Story and matching standard Art receipts are still required for hosted promotion. [Release and publisher contract](elarion-release.md)

The automated fixture exercises both invitation directions, accepted and declined recruitment and courtship, revised selection, idle adoption and archive, two date outcomes, duplicate requests, paused scenes, fixed formation checks, frozen combat retry, and both map returns.

## Fixed-party heroine routes

A canon schema-2 campaign may add `heroineRoutes`. Key it by **native fixed seat ID**. The seat has one district and one exact actor. Releases without the table use their prior calendar and chapter behavior.

| Field | Native reference |
| --- | --- |
| `opening` | Chapter in the same district with dialogue from the exact actor. Use the existing seat opening or bind a separate additive start beside it. Bind its location in the district map. Use ordinary chapter and encounter requirements for the call to action, the town defense and the party return. |
| `friend`, `trusted`, `commitment` | Each names a local scene with `{ "chapter": "…" }`. If the scene has a specific affirmative reply, add its exact `choice` and `option`. Each milestone has its own scene. |
| `courtship` | `{ "chapter": "…", "choice": "…", "option": "…" }` for the heroine’s affirmative answer. The bound invitation opens after Trusted. Put its new choice in an independent scene when an earlier chapter also carries a shared party decision. An authored terminal `later` can reopen under the normal fixed-seat retry. |
| `priorCourtship` | Optional exact, earlier affirmative receipt with the same shape. Use it when an append-only successor adds a new invitation while retaining an existing settled agreement. The earlier chapter, option and Journal stay pinned. The previous consent must belong to the same seat’s existing date route. |
| `dailyDates` | Crownwheel date IDs for this seat and its exact primary courtship. Each route requires the primary invitation chapter. Include a Hub option whose remaining chapter requirements are guaranteed by the invitation. If there is an earlier agreement, its source must also guarantee those remaining requirements. |
| `progressDate` | Optional `{ "date": "…", "venue": "…", "chapters": ["…"] }` for an explicitly authored successor date on this seat. A completed Stay at that exact venue can satisfy the named ranks and ending’s old date history and equivalent earlier consent. Other chapter and choice requirements still apply. |
| `ending` | The exact local native `relationship.kind: "ending"` chapter. True Love opens this action when its existing rank, date, choice and plot requirements are ready. An already settled personal ending remains settled. |

The current save supplies the evidence through completed, release-pinned chapters, saved choices and Crownwheel history. Meeting is **Met**, a settled affirmative social scene is **Friend**, and the trust scene is **Trusted**. An affirmative courtship is **Dating**. The earned commitment or previously completed bound ending is **True Love**. A combat bond rank, Vow or party membership cannot substitute for one of these receipts. Story can reuse any exact prior scene with the corresponding authored meaning. Name character-specific prerequisites and their locations in native chapters rather than introducing a second quest ledger.

The date picker and booking command resolve the same day, venue and preconditions. **Next day** moves only Crownwheel by one dawn when idle. The scheduled date, phase, option, origin and result keep the existing save shape. Cancellation before a meeting frees the slot. An attended Stay or Goodnight settles the slot once and advances Crownwheel one day. Only a completed Stay grants the existing bond rank and Vow effects. History, action revisions and archived content reads continue to identify each exact instance. Only explicitly listed routes use daily scheduling. Other current dates retain their rules.
