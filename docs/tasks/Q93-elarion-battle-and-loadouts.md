# Q93 — Elarion battle and loadouts

Build a deterministic rules module and a landscape battle view. Preserve the legacy engine and its replays. Each Uma has one gift, one weapon kit and one learnable technique. Guard can cover an ally or a defended objective.

- Each standing Uma acts once per round in player order. Show each enemy and its target before the player acts. Weakness hits remove a shield point and earn one shared Focus on the first weakness hit per round. Start at 1, cap at 3. Techniques cost 1. Break cancels that round's intent and leaves an opening for the remainder of that round.
- The rules cover road ambush, keep capture, defense, recovery and the assault. Each scenario declares its win and loss conditions. Surviving while the convoy clears is distinct from defeating every enemy.
- Persist the frozen battle input, current state and commands. Reject invalid, repeated or stale commands. Gameplay effects apply once when the campaign accepts the outcome.
- Check Focus, guard, intent, break, objectives, loadout variants, deterministic replay and real phone battle flow.
