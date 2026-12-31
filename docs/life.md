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

A rest day offers a short tourney. You ride it with one of the women Life offers where you are: at home before you set out, in your
town after. It's an outing with her, the whole morning or afternoon as any outing is in Life, and its five marks are the ride. It gives
no tier and doesn't start a battle, and it's once a rest day ([Vow's own pace](#vow-on-quests-own-pace)).
A festival replaces ordinary visits when you choose to attend. Pick company, make up to four stops, then answer
at dusk together. Life keeps the stalls, the party and the dusk in the save. A major festival can play her own scene.

## Evenings

Call at the house or her local inn. Supper seats four. A date takes the evening. Her card chooses the activity and
her invitation gives both answers. The little game never settles her answer. Stop at the door and pick up her morning
on the next day. A festival takes precedence when it has been accepted. Another plan stays possible tomorrow.

The relationship pane always shows five groups when choosing a date. A group with no eligible card stays disabled.
Selecting a group previews its reviewed `dateLook`. When several cards share a group, select one activity under
the preview before confirming. Each card keeps its own activity kind,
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

## Evenings in the capitals and at a castle's home

> Built in [#177](https://github.com/luismlorenzana/uma-quest/issues/177). The canon's dates are in the capital's inns, the
> academy's bath-house, a town's festival and a riverbank (`pages/bonds.md`, "Dates and nights"), and a crowned castle's home
> brings new places for dates (the definition's "A crowned castle gives").

| | The rule |
|---|---|
| **A meal in a capital** | At its inn's table, Life's meal as at any table in every game: up to **3** with you, one of the day's visits, at Vow's own pace (**10**). The evening's supper for four is Life's, wherever it is |
| **A meal at a castle's home** | Once a castle in that kingdom is crowned, its home has a table too, for Life's meal with up to **3** who are in the capital that day, at Vow's own pace (**10**) |
| **A date there** | Her card says where: the capital, its bath-house or its castle home are venues once they're open. The cards are the story's ([#206](https://github.com/luismlorenzana/uma-quest/issues/206)); until they're written, her date that fits any day plays there as anywhere |
| **Never** | A place you can't reach: a date's venue that isn't open is never offered, and nothing here takes a visit or an evening it didn't before |

Sources are `pages/duality.md`, `pages/bonds.md` and `games/quest/hub.md` in uma-canon, plus
`docs/life/definition.md` and `packages/stand-in-story/docs/pieces.md` in uma-platform.

## Vow, on Quest's own pace

> Built with [#174](https://github.com/luismlorenzana/uma-quest/issues/174), on uma-life 5.5.0's `tuneLife` (uma-platform's
> [#460](https://github.com/luismlorenzana/uma-platform/issues/460)). From the review ([the four pillars](pillars.md)).

Her Vow is the oath she renews with you (`games/quest/power.md`): the road draws it down, a talk, a feast or a tourney restores a
little, and her Ember night fills it. Today it fills from the table all three games share, so a meal or an outing fills it as much as
anywhere. Quest's own numbers, passed through its Life setup:

| Together | Shared | **Quest** |
|---|---|---|
| **A talk** | 10 | **5** |
| **Her hand** | 15 | **5** |
| **A meal** | 20 | **10** |
| **An outing** | 25 | **10** |
| **An introduction** | 10 | **5** |
| **A call on the way** | 10 | **5** |
| **When it lands** | 5 more | **5 more** |
| **Supper, the feast** | 25 | **10** |
| **An evening out** | 25 | **10** |
| **A festival** | 25 | **15** |
| **Her birthday** | 25 | **15** |
| **"Not tonight"** | 10 | **5** |
| **A night together** | Full | **Full** |
| **The rest day's tourney** | Nothing | **10**: an outing |

**The tourney.** On the sixth day the short tourney asks first who rides it with you: one of the women Life offers where you are, at
home before you set out and in your town after. Nobody elsewhere is listed. Riding it is an outing with her, so it's the whole morning or
afternoon and restores what an outing does; with a visit of the part already spent, the tourney says to ride in the afternoon. Its five
marks, low to high, are her ride, and won or not she's had a day out with you: she never keeps score, so nothing more comes of how it
goes. It gives no tier and starts no battle. Once a rest day: the outing names the tourney as its piece, so Life's save notes the day it
was ridden, as it does for any piece, and neither reopening the Week nor the afternoon's fresh visits offers another ride.

**Why these numbers.** A road costs each of the five about 21 to 25 Vow (the definition's "Bonds in battle"), so one night together
lasts about one road, and a week of talks and suppers comes close. What limits a five is going home to see her, never patience.

| | The rule |
|---|---|
| **Older saves** | Keep their bars. Only what comes next fills by the new numbers, and nothing new goes in a save |
| **Where** | `QUEST_BAR` is in `packages/rules/battle/vow.ts` (where the design export reads it too); `apps/web/src/world/vow.ts` passes it to Life's `tuneLife('quest', …)` as the game starts (`settings.ts` imports it first); the tourney is the Week's (`world/Tourney.tsx`, its rules in `world/ride.ts`), sending Life's own `life/visit` as an outing with no destination |
| **Why the tourney is an outing** | Life's bar fills only from time together, and a ride with her is exactly that: no new kind of refill for Life to learn, and the canon's "a tourney restores a little" (`games/quest/power.md`) holds |
| **Never** | The bar named in a scene, or a night as a price: the same lines as every game (`pages/bonds.md`) |
