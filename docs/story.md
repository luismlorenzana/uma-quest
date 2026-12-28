# Uma Quest · chapters

## The short answer

Choose who goes first. The opening and her first chapter play straight through. Her page opens when you meet.
The calendar follows her chapter. From then on, pick up a chapter on her page or under Chapters in the menu.

## Starting a save

The pack's `release/parties` supplies the starting cards. A released five contributes all five cards. The pick follows
the player through `story/first-day` into `heroine/<id>/opening-1` and `opening-2`. The first fight uses the same rules,
retry and Continue as the phone battle. Her page and the calendar use Life's own save.

## The first minutes

On a fresh save, the first scene answers a choice by minute two. In the sample the answer picks which voice you hear
first. The stand-in comes from the engine. A released pack supplies the whole scene. The first fight can be won by
minute five. Find the weak hit to remove a shield point. At zero the foe misses a turn and takes double damage.
The first fight keeps these lessons at the buttons until you act. Focus adds hits. During the first fight, if a heavy hit is
coming, the button offers enough to remove the remaining shield with the right move. Once the foe is down, it offers
all you can spend. Tap to arm the number shown, then choose a move. Tap again to cancel. Sliding a command still sets
an exact amount. Repeating the first button loses. A hold explains a command.
On that first win, the result card gives the verdict and her chapter takes over the telling immediately.
The loss keeps the lesson, retry and exit.

Her page comes up by minute eight. The day opens after her chapter. The phone must find the week, make a plan and
find something to do with her today by minute twenty. By minute ten each new term should have made sense where it
appeared. The word check reads the local labels. The phone follows the teaching through the fight.

Build a fresh pack with `pnpm pack:build quest --out <folder>` in uma-platform. Use an ignored local folder.
Run `pnpm --filter web play --three --packs <folder>` for three consecutive fresh saves. Check the saved pack hash
Use the golden pack built outside every repo. Each save, both completed scenes and the active opening must match
the supplied digest at the first fight. Keep the three verified digests and the four times per run.
against the built release on every run. Offline runs check the controls only.
At 200 words a minute, the clock counts new words plus each press and decision or the actual wait for a screen,
whichever takes longer. The full build also plays a loss, closes the game and checks the save again.

## Completing a five

Chapters lists the fives by number and then each member by name. Each of the other four can go next.
Their chapters are also available through Everyone. An introduction or a visit can bring someone new onto her page.
Her Chapter tab and the menu use the same scene ids. A finished chapter stays available to read again.

The saved scene receipts decide which part comes next. A chapter left open resumes before the day.
All five complete opens the gathering and then the shared chat. After the chat the ordinary day continues.
Going through a chapter leaves the relationship ladder to the rewards in the pack.

## Together

The Week page shows a wedding when Life says it is ready. Walk together to open her own scene. The choice to wait
leaves Dating in place. Only the agreed answer in her scene can earn the last tier. The game reads her vows from
`heroine/<id>/true-love` and opens `heroine/<id>/ending` immediately on that tier. It needs no further dates.

The home list on Week shows every marriage together. Her ending is her own Journal entry. Read it there with the
original answers, without spending a visit or earning another reward. A later marriage changes none of the others.
Ordinary meetings can play `heroine/<id>/after/<n>` after the ending. Visits and dates keep their ordinary cost.

Sources in uma-canon are `pages/bonds.md`, `pages/index.md` and `games/quest/player.md`.
The pack slots are in uma-platform's `packages/stand-in-story/docs/pieces.md`.

## Reading the pack

The game follows each chapter's ordered scene references. Accepted pieces take precedence over borrowed ones through
the engine library. The offline sample exercises the same routes with invented fixtures. A missing piece can be tried
again without recording a completion.

Sources in uma-canon are `pages/bonds.md`, `games/quest/index.md` and `games/quest/player.md`.
Discovery follows uma-platform's `docs/life/definition.md`.

## The two sides of the shared record

See the canon, `pages/soul.md` (the six sides), and the Platform contract for the shared record. In the first release:

- **Heart** follows the closest bond. Each earned tier adds one fifth. True Love with any one companion fills it. The player can choose whom to get close to.
- **Deed** takes three different battle wins. Each distinct battle address reported by the story counts once, for a third. A loss, a retreat and another win at the same address add nothing. The quest log keeps the addresses when a fight concludes. Saves from before it started counting keep their bonds and begin counting victories with the next win.

The shared shell keeps the best progress for the signed-in account. It waits for a free moment at home to offer a side scene. The true ending requires the ordinary ending here and both sides from all three games.
