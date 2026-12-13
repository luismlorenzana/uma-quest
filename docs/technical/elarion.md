# Elarion · Flintmere implementation

This edition has its own route, save and rules. Its single district uses five invented adults and a fixture script. The title's **Elarion** option loads the edition on demand. The normal Quest title actions still use the Concord save.

## Campaign packet · Q92

The domain owns the whole progression graph. Five selectable opening scenes gate the meeting. The road encounter leads to the academy. The choice there determines which district encounter the party plays and whether it brings extra provisions or knowledge of the ford to the castle. The party resolves its five personal beats, takes Flintmere, is crowned, and learns of the incursion. The return scene is available once the source is quiet.

The initial save namespace is the account's key in the separate Elarion IndexedDB database. Each UI action is a command with an expected revision. A read/write transaction reads the latest state, applies a transition if valid and writes the resulting revision. A stale tab receives the current state. Costs, chapter completion and battle resolution are part of those transitions so reissuing a stale action cannot pay twice. Battle inputs, current results and the action log live with the campaign. Anything that crosses the chapter boundary commits in one write. This edition has device-local progress in this slice.

### Conversation contract

Quest's existing linear world-scene runner still plays Concord. The new HUD player borrows behavior from Farm's dialogue player and pair-conversation diary at commit 554b3d88b0acb8f4b9f4720115c272ee92f47b55. Farm inserts the selected reply before the original continuation and treats diary replays as readings. Elarion implements that locally using a pure resolver and a persistent cursor. It uses a union of named dialogue or narration, a choice with stable option IDs and reply steps, and a conditional block keyed to an earlier choice. It reads no Farm data or save. In Elarion the selected ID is itself the authored consequence. Campaign rules consume it at named boundaries.

Tap Next to advance. Skip goes up to the first unresolved choice. The journal follows the recorded branch and does not dispatch campaign commands. An unresolved nested choice stops the parent sequence. Text is fully visible by default. Portrait preloading, animated text, multi-scene events and Farm's bond and scheduling systems are outside the first slice. When authored packs arrive, add reference validation at the importer rather than writing arbitrary game mutations into scripts.

## Battle and academy packet · Q93

The battle rules are pure and versioned. The same frozen input and commands must replay to the same state, including enemy intents and outcome. The enemy phase begins after all living Umas have acted. Intents show their damage and target. An enemy with a broken shield skips that action. Later hits in the same round deal two more damage, and the shield resets on recovery. A weakness hit earns one shared Focus at most once per round. Focus begins at one and caps at three. A technique spends one. A gift or a guard spends only the actor's turn. Guard is a consumable protection amount and can protect a mission objective. Repeated guarding of the same target takes the largest protection rather than adding them.

An actor can choose a weapon and technique after the academy, outside an encounter. The weapon determines the basic attack's damage type. Every Uma keeps her fixed gift. Defeat-all encounters, and encounters won by surviving a number of rounds with a defended objective intact, are implemented in the same reducer. The road, district, keep, recovery and attack all use that runner. The castle uses the objective mode. Elarion has its own battle screen with readable targets and intents. It does not use the legacy arena renderer yet.

## Castle and offensive packet · Q94

After crowning, seven provisions are available by default and nine if the five moved the stores. A project costs three and a company costs two, so all story outcomes can fund one project and two companies. Projects are one-time choices. The crossing improves the convoy, the infirmary helps the castle gate, and the scout post opens the ford route for the assault.

The player must raise two distinct companies and appoint one to hold the gate or escort the convoy. The second remains in reserve. Holding the gate is a three-round defense and escorting the convoy takes two rounds. The objective, opposing force, health and opening aid depend on the plan and lock when the mission begins. Gate Watch grants opening cover, River Riders grant it on a convoy and Lantern Wardens add Focus.

Each loss can retry with the same mission inputs. For the defense, accepting defeat instead closes the crossing. Win a short fight at the ford to recover the approach. A successful defense records either a held crossing or a safe convoy. For the assault, choose one company and leave the other home. The active defense company is tired and brings less Watch or Warden support when sent on to the attack. Recovering the ford also readies the company. A recovered or scouted ford skips a sentry. River Riders may also use it if you surveyed it or protected the convoy. Wardens and Watch affect opening resources or protection. Defeat the camp's force to close the threat. The district and final conversation reflect that result.

## Verification and extension

Run the Quest type check, tests and web build. The first route tests play all four acts and verify recorded choices, both defense plans, a setback and recovery, assault and replay equality. The save test covers atomic duplicate rejection and separate profiles.

Before the second district, add an authored-data importer, chapter prerequisite validation and encounter fixture checks. Validate a shared chapter and independent saves for both fives before introducing kingdom-level orders. The present scene backdrops, route map and actors are lightweight placeholders. A walked field and staged actor art can extend this route when the district assets are available.
