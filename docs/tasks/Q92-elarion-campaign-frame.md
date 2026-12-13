# Q92 — Elarion campaign frame and conversation

Build the first playable five through a compact four-act district story with invented cast and prose. Expose it from Quest's title on a lazy landscape route, with its own account-keyed device checkpoint. Preserve Concord's story, save and default entry.

- Five individual openings can play in any order. They gate the meeting. Act I gives the road fight and academy entry, Act II a return to the district and a consequential request, Act III the individual reckoning and castle claim, Act IV the defense and offensive.
- Separate authored story from its cursor. Text, speakers and offers are data. Choice replies insert before the common continuation. Existing decisions select conditional callbacks. Adapt Farm's approach at 554b3d8: named speakers, branch splice, tap-to-advance and read-only archival replay. Give choices and options stable IDs. Quest owns this code.
- Save every cursor step and committed choice. Resume at the last applied action. Replay follows the recorded path with no effects. Skip stops at the next choice. Completion happens once at the chapter boundary.
- Reject invalid or stale transitions. Report local storage failures and unsupported save versions. Verify both choices, branch persistence and read-only replay. Preserve the 180 KB entry budget.
