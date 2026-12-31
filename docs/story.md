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

## The four acts

Every chapter after the opening plays when its requirements are met, **never on a date** (the canon's `games/quest/index.md`, "The
story"). A chapter is the pack's: released from the book where the story lane has accepted one, golden everywhere else, and the game
reads both the same way ([#88](https://github.com/luismlorenzana/uma-quest/issues/88)).

| Act | Chapters, in the order they open | Whose |
|---|---|---|
| **Before the road** | The party chat, once its gathering is played | Each five |
| **I · The spring roads** | The road to the academy, then the five's Lieutenant on it | Each five |
| **II · The academy** | Training, the board's first job and its second, then graduation | Each five, then its home: graduation waits for every five of the home |
| **III · The castle** | The pair's Herald, then each five's crowning | The pair, then each five |
| **IV · The seals** | Each home's two Queens, then the breach, then the finale | Each home, once all its fives are crowned; then the game, once every home is done |
| **The ending** | The ending, then the true ending | The game |

| Rule | |
|---|---|
| **What opens it** | Everything its `after` names is done: a scene that ended, or a chapter whose last scene has. Nothing else, and no day |
| **Where it's played** | **The story**, at the top of Chapters: every chapter open now, a begun one first, then by act, each five's before its pair's, home's and the game's |
| **One after another** | A chapter plays its scenes in order, by itself, from the one you start to its last. It never runs on into the next chapter |
| **Left halfway** | It resumes at its next scene, and comes first on the list |
| **Chats** | Free, as the story opens them: Life's chats, which open as a five finishes each chapter |
| **The ending** | `story/ending` plays like any chapter, once the finale's done: the Veil sealed by the forty new fives |
| **The true ending** | Never on the list. The shell offers it, after the ending, once every side of the shared record is lit in all three games ("The two sides", below) |

## What each chapter fights

Every chapter with a fight has two: `road`, an ordinary fight on the way, and `objective`, the one that matters. Which they are comes
from the chapter's own foe slots and its five's kingdom (`packages/rules/battle/story.ts`); where the pack names no slot, the game
deals the one the register would.

| Chapter | Its road fight | Its objective |
|---|---|---|
| **The road** (I) | The kingdom's outer power, as its road fight | The kingdom's bridge |
| **The Lieutenant** (I) | Her power's road fight | The five's own Lieutenant, by her slot |
| **The board's first job** (II) | The inner power's road fight | The outer power's, caught on the way |
| **The board's second** (II) | The outer power's road fight | The inner power's, caught: it isn't what it said |
| **Graduation** (II, the home's) | The inner power's road fight | The capital's Herald, alone against the five ([the Heralds](foes.md#the-capitals-heralds)) |
| **The pair's Herald** (III) | The outer power's road fight | Ten side by side: the pair's Herald and both fives' Lieutenants, the sister five in the second row |
| **The crowning** (III) | The kingdom's bridge | The castle held while the five swear: its defence |
| **The node** (IV, the home's) | The inner power's road fight | The home's two Queens together, as ten ([two Queens](foes.md#two-queens)) |
| **The finale** (IV, the game's) | The Dimmed | The game's last foe, by her slot; with none, the Dimmed with one at their head |

Quiet chapters (training, the breach, the ending) have no fight. The five who fight a chapter's battle is its own cast; a pair's or a
home's is its first five, and a ten-fight's second row is that five's sister five. The game's own chapters are fought by the five of
whoever's scene it is. Each fight pays and costs as any fight of its weight does, and its address counts once toward Deed.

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
- **Deed** is battles, dungeons and crownings (the canon's `pages/soul.md`), a third each:
  - **Battles:** three different battles won. Each distinct battle address counts once, a ninth each. A loss, a retreat and another win at the same address add nothing.
  - **A dungeon:** any five's dungeon cleared, its boss beaten.
  - **A crowning:** any castle crowned.

  The quest log keeps the addresses when a fight concludes, and the roads keep their dungeons and crownings, so an older save counts
  what it has already done.

The shared shell keeps the best progress for the signed-in account. It waits for a free moment at home to offer a side scene. The true ending requires the ordinary ending here and both sides from all three games.
