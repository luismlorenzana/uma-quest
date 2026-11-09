# Q26 — Pay, drops, claims and Sweeps

**uma-quest · Claude · M · Phase 5, B2 · Needs: Q24 (band 1's dungeons), Q25 (their foes) · Unblocks: Q29 (the smith spends
materials), Q22's pennants and Q23's register board (they read what this sets), Q36's numbers**

## Why

The slice pays stand-ins: chests give 20–60 gold times the floor and now and then a tonic, and fights pay nothing but EXP.
The spec's economy (part 4) pays gold by foe level, drops weapon materials from bosses and chests, pays a party's first
clear of a dungeon, and lets the first party to beat a boss claim the dungeon. Out-levelled fights in a cleared dungeon
sweep themselves. This packet builds all of it on save v4's `gold`, `materials`, `parties[].cleared`,
`dungeons[].claimedBy` and `register`, and each traveler's `path`.

## Context (read first)

- The spec's [part 4](../../design/spec/04-economy.md) §1 and §3 (SP46–SP48, SP52: gold coming in, materials and drops),
  §2.1 (a band's budget), and [part 3](../../design/spec/03-dungeons.md) §2 and §3 (SP35, SP39–SP41: wipes keep what was
  earned, claims and registers, pay, Sweeps); [part 1](../../design/spec/01-campaign.md)'s SP8 (each dungeon's kind);
  their pages.
- The game as built: [dungeons.md](../../game/dungeons.md) (a run, chests, growth after each win),
  [architecture.md](../../game/architecture.md#the-save) (save v4).
- The code: `packages/domain/src/slice/run.ts` (`chestReward`, `openChest`, `runFound`, `afterFight`), `growth/earn.ts`
  (`earnFight`), `save/party.ts`, `dungeon/dungeons.ts`; `apps/web/src/dungeon/director.ts` (`fightDone`, `won`, chests)
  and `DungeonScreen.tsx`; `fight/FightScreen.tsx` (the result).

## Decisions made

- **Requirements covered:** SP35, SP39–SP41, SP46–SP48, SP52; SP40's pay.
- **Gold (SP47, SP48)**, *g* = 8 + 2 × the foes' level (`economy/pay.ts`, main entry):

  | Source | Pays |
  |---|---|
  | A random fight won (or swept) | *g* |
  | The mini-boss | 5*g* |
  | The boss (resident or chapter) | 10*g* |
  | A chest | 2.5*g* at its floor's foe level, rounded |
  | A party's first clear | +10*g* at the boss |

  Paid into the save's one purse the moment the fight ends or the chest opens; a wipe keeps it (SP35). No level gap on
  gold (SP47). Fled and lost fights pay nothing.
- **Materials (SP52)**, ids `<kind>.<grade>` with the dungeon's kind (Q24's data) and band *b*'s grades:
  - the mini-boss drops 3 at grade 2*b* − 1 (band 1: grade 1), the boss 3 at 2*b* (grade 2);
  - **doubled while the party hasn't cleared that dungeon yet**, so a first run's mini-boss and boss both pay double;
  - **half the chests** (picked by the dungeon's seed and the chest's id) also hold one material: a kind from the band's ten
    by the same seed, grade 2*b* − 1 on floors 1–3 and 2*b* on floors 4–5;
  - counts cap at 999 (the save's bound); shown on the result and in the toast, and in the menu from Q29.
- **Chests replace the stand-in:** gold and, in half of them, a material; **no tonics** (items come from the shop and,
  later, the farm). A run migrated from v3 pays by the same rule on its own seed.
- **First clears and claims (SP39, SP40):** beating a dungeon's boss on any run:
  - adds the dungeon to the party's `cleared` (its first clear pays the bonus once);
  - claims the dungeon for the party if nobody has (`claimedBy`), and its pennant flies on the map (Q22);
  - adds every member of the run's party to the dungeon's `register` (once each), and the dungeon to each one's `path`
    (once, in order), standing or down: a clearing party clears together.
- **Sweeps (SP41):** in a dungeon its party has cleared, a random fight whose foes' level is at most the party's average
  level − 5 runs headless on Auto from the same seed and input the screen would use (`sweepFight`, fight subpath, the
  engine's `autoAction` for every Uma). A win applies exactly as the screen's would (HP and MP carried, EXP, JP, gold) and
  the field shows one line, **Swept: 3 foes · +18 EXP · +24 gold** (EXP the party's average gain). A sweep that would lose
  opens the fight screen at the fight's start instead. Mini-bosses and bosses never sweep. **Sweeps** is a setting in the
  pause menu, on by default, kept on the phone like Encounters.
- **The screens:** the fight's Victory shows the gold and any materials; the cleared dialog adds the first clear's bonus
  and the claim; the Party sheet's footer reads the purse; the run's summary counts what this run's chests gave.
- **The budget check:** a test plays SP49's band-1 first run on paper (16 random fights, the mini-boss, the boss, eleven
  chests, the first clear) at Lv 5 and compares it with part 4's 68.5*g*; a gap means part 4's table is updated, not the
  formula.

## Do

1. Domain: `economy/pay.ts` (gold, drops, chest finds), the clear and claim (`clearDungeon`), `sweepFight`; the run's chest
   reward rewritten; tests (every source's gold at Lv 1, 5 and 10, drops by band and the double, half the chests a
   material and the same ones every time, a first clear once, a claim only by the first party, register and path once
   each, a sweep's result equal to the screen's Auto fight on the same seed, a losing sweep refused, the budget check).
2. Web: pay and drops after each fight and chest; the clear and claim on the boss; Sweeps in the director with its line
   and the pause menu's setting; the result and the cleared dialog.
3. Check in the preview: a forest run pays fight gold and a chest's material; the boss's first clear pays double and
   claims the forest (the map's pennant, the Hub's board); a high-level party's fight sweeps; a reload keeps it all.
4. The manual: a new [economy.md](../../game/economy.md) with its page (gold in, materials, what's spent arriving with
   Q29), and [dungeons.md](../../game/dungeons.md) (chests, clears, claims, Sweeps).

## Done when

- `pnpm lint`, `pnpm test` and `pnpm build` pass; main JS under 180 KB.
- In the preview a run pays and drops by the spec's numbers, the forest is claimed on its first clear, and a sweep runs.

## Deliver

Commit to `main` (`feat(economy): …`), watch the deploy, then delete this packet, add a Done row in
[the handoff](../README.md), and log the packet's D-decision (fetch `main` first).
