# Uma Quest · chapters

## The short answer

Choose who goes first. The opening and her first chapter play straight through. Her page opens when you meet.
The calendar follows her chapter. From then on, pick up a chapter on her page or under Chapters in the menu.

## Starting a save

The pack's `release/parties` supplies the starting cards. A released five contributes all five cards. The pick follows
the player through `story/first-day` into `heroine/<id>/opening-1` and `opening-2`. The first fight uses the same rules,
retry and Continue as the phone battle. Her page and the calendar use Life's own save.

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
