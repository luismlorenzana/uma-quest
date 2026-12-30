# Uma Quest · the week

## The shared calendar

The Week reads the shared road for each partner separately. Her town's defence can hold her ending only if the accepted scene requires it. Her page and ordinary visits stay open. Shared Life checks the actual invitation separately from the activity. See `apps/web/src/relationship.test.ts` and the shared contracts in Platform.

## The short answer

Pick a destination and company in the morning. Visit people on the way and in the streets. Keep the evening free for
a meal or a date. The sixth day brings everybody back for a tourney. A festival can take a whole day.

## The wheel

Life owns the clock. A year is four seasons of thirty days, a week runs straight through the seasons and the last of
six weekdays is free. Two visits before noon, two after, then the evening. A battle never turns the day.

Read the names and festivals from `calendar/year`. Four major days and four smaller ones are eight whole days. The
season counts from zero, the day from one. On a missing pack the fixture uses the same dates with neutral labels.
Life reads both counts from the pack's calendar. The Week and Plan headers share one label. Keep the first count
until both the forty distinct party completions and the last shared victory are in the save. Take the later day as
day one of the second count. A replay cannot move it. Older saves keep their party progress. A calendar without
counts uses Life's ordinary year. The second condition follows `games/quest/hub.md` and `games/quest/index.md`
because the summary in `pages/duality.md` only gives the first.

## The road

The morning board offers the women who can walk. A call on the way costs one visit. Pick her next scene or talk.
A wager stays on screen until you continue into town. Life tracks supper until the evening pays it.
Going alone costs nothing. The map follows the same lock through the second bell. The five come from the pack's
party membership and the save. Only the people Life offers can start visits. A stop at home and the day's destination
share the list with those walking beside you.

## The sixth day and the fairs

A rest day offers a short tourney of five marks. It spends no time, gives no bond and doesn't start a battle.
A festival replaces ordinary visits when you choose to attend. Pick company, make up to four stops, then answer
at dusk together. Life keeps the stalls, the party and the dusk in the save. A major festival can play her own scene.

## Evenings

Call at the house or her local inn. Supper seats four. A date takes the evening. Her card chooses the activity and
her invitation gives both answers. The little game never settles her answer. Stop at the door and pick up her morning
on the next day. A festival takes precedence when it has been accepted. Another plan stays possible tomorrow.

The relationship pane groups eligible cards by their reviewed `dateLook`. Each card keeps its own activity kind,
number, availability and answer keys. Two cards can share a picture. An older save can recover a choice only from
the matching reviewed card. If that binding is missing or ambiguous, use her seasonal portrait. The shared Life
pane owns the preview and the confirmed choice. Quest keeps the numbered scene paths through the next morning.

Opening the first eligible afternoon visit offers the same Life picker as the Date tab and the evening.
An ordinary visit remains a separate choice. Opening the panel or leaving it spends nothing. If confirmation
fails, keep the player in the panel with the refusal and let them choose again. The early visit can begin in the second part
of the day before any visit is spent. Life checks tonight's promises, her invitation and the activity's conditions
again when the player confirms. Only a successful choice returns to the day screen to play the numbered date.
This keeps the normal invitation, both answers and the next morning on the same path after a reload.

The offline pack uses invented cards with the two outings in reverse order. Run `pnpm --filter web play --dates`
to check all three entries at two landscape widths and one portrait size. It rejects a stale selection and checks the ordinary visit exit.
It compares the preview, participant, numbered activity and restored picture,
then plays each answer through the next morning. It also closes one activity and a whole group, and opens a fresh
library without the matching splash. Signed packs need reviewed bindings and verified base and splash pairs before activation.

Sources are `pages/duality.md`, `pages/bonds.md` and `games/quest/hub.md` in uma-canon, plus
`docs/life/definition.md` and `packages/stand-in-story/docs/pieces.md` in uma-platform.
