# Elarion recruitment and courtship

Open **Title → Elarion → Juniper of Alder Ford · Fixture · v1**. The fixture has its own release pin and expedition save. Its dialogue and contact are invented. Flintmere, The Two Banks, older authored campaigns, and Concord keep their existing entries.

## Installed route

1. Select **Mill Green → Meet Juniper**. Ask about the ford or the watchtower. The Journal preserves the answer and reply. Finish Alder Ford's plan and win **The district road**, then return to Juniper and select **Hear invitation → Accept invitation**. Declining records that result and leaves Juniper off the roster.
2. Win **Claim the watchtower** and return to **Trade trail notes**. Prepare and win **Defend the district**, then return to **Mend the bell rope**. Each conversation earns one Friendship visit. The contact card names the next required chapter and counts the visits still needed. **Stop to chat** stays available between milestones.
3. Select **Talk about courtship → Agree to court**. You can decline and continue to deploy Juniper. After you both agree, open **Crownwheel · Alder Inn** from her card, advance to a rest day, and book and meet Juniper. Decline her invitation to end that visit without a grant, or stay and finish the next-morning page to earn Rank 1 and Vow 100. A declined visit can be booked on a later rest day.
4. Clear both districts’ outposts to open **West Lock Gate → The Two Banks Lock**. At **Formation**, select Juniper for **Opal’s slot**. Start the fight and guard the objective with Juniper to use Vow. Her starting Vow and party are frozen when she departs. The return opens at **Mill Green** for Alder Ford and **Quarry Green** for Stonebank. Each settlement is recorded once.

Use **‹ Campaigns** during a conversation or fight and reopen the same expedition to resume. The Journal replays the recorded conversation branch and final decision. Replay and routine visits grant no additional progress.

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

A date can declare `consent: { "contact": "<contact-id>" }` with that contact’s seat. The contact needs a courtship conversation. A date uses its own chapter and venue requirements alongside accepted courtship. A contact’s inn must be in her district. The Hub is valid when authored. Crownwheel keeps the existing weekly cycle and visit, invitation, night, and next-morning pages. Older dates use their recorded chapter choice and option.

## Save and resources

A version 3 expedition can carry optional `sister.contacts` data. Older rows acquire it on the first contact operation. Its active interaction stores the contact, conversation, cursor, reply choices and any pending decision. Settled records store one outcome and choice set per contact and conversation. Formation selections are keyed by district, encounter chapter, and slot. All writes use the usual expected profile revision and exact release pin. The contact receipt records a settled conversation or decision in the same transaction.

Contact actions cost no provisions or Crownwheel time. Open contact scenes hold campaign operations and calendar commands. A date in progress holds contact actions. A booked date can remain pending during travel and battle. Only a finished night grants rank and refills Vow. A deployed fighter spends up to 25 Vow once on departure. Retry restores the saved battle input, including the selected formation and its starting perks.

An active contact scene blocks release adoption. At an idle checkpoint, append-only releases can add new contacts and preserve existing definitions, decisions and formations. The archive keeps its old pin and records. The approved Story and matching standard Art receipts are still required for hosted promotion. [Release and publisher contract](elarion-release.md)

The automated fixture exercises both invitation directions, accepted and declined recruitment and courtship, revised selection, idle adoption and archive, two date outcomes, duplicate requests, paused scenes, fixed formation checks, frozen combat retry, and both map returns.
