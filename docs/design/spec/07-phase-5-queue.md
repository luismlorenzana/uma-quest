# The design spec, part 7: Phase 5's queue

> **Status: 2026-11-08, Q17, drafted (D26).** Every packet band 1 needs (Phase 5: the Hub and the five inner towns, band
> 1's ten dungeons and their bosses, parties, growth, the shop and the smith, the quest log, wave 1's five chapter 1s),
> with its needs, size and owner, in four milestones. Packets are written ahead from this list before each milestone,
> keeping these ids. Calls SP74–SP79. Visual page: [previews/07-phase-5-queue.html](previews/07-phase-5-queue.html).

## The short answer

- **Eighteen packets, Q19–Q36:** fifteen Claude's and three ChatGPT's art, with your play at the end.
- **Four milestones:** B1 growth and the save, B2 band 1's world, B3 the party's screens, B4 wave 1's chapter 1s.
- **First:** Q19 (growth's rules) and Q21 (menus onto uma-kit's landscape layout), side by side; then Q20 (save v4).
- **Your steps:** reading the five bibles before Q35 writes the chapters; art looks when ChatGPT asks; a play of the
  chapter 1s at the end (Q36).
- **Phase 5's exit:** wave 1's five chapter 1s played end to end on your phone, through the Hub, the five inner towns and
  band 1's ten dungeons, the party growing to about Lv 10, measured.

<!-- figure: queue -->

## 1. The packets (SP74–SP75)

| Id | Milestone | What | Owner | Size | Needs | Covers |
|---|---|---|---|---|---|---|
| Q19 | B1 | **Growth's rules:** EXP, JP, Class Ranks, opening classes, the trees' depths by Class Rank, stats from master data with the folded build, weapon might and armor; the frozen table retired; the balance bar's tests at bands 1, 3 and 5 | Claude | L | Q17 | SP17–SP30 |
| Q20 | B1 | **Save v4:** the shape, strict parsing, the v3 migration, the server's v3 backup, the web's store over parties | Claude | M | Q19 | SP62–SP68 |
| Q21 | B1 | **Menus onto `KitStage`:** pin uma-kit 0.18; the pause, the Party sheet, the inn and the shop move onto the kit's landscape layout | Claude | M | uma-kit 0.18 (P103) | SP69 |
| Q22 | B2 | **The world map's 25 zones:** the disc, links and travel, claimed pennants, the party picker | Claude | M | Q20 | SP1–SP3, SP71 |
| Q23 | B2 | **The Hub and band 1's other four towns** as designs, with townsfolk, chapter markers, the lodge and the register board; stand-in kits until Q32 | Claude | M | Q22 | SP5, SP6, SP39 |
| Q24 | B2 | **Band 1's ten dungeons:** meadow, ruins, marsh and coast room designs (16–18 each), each dungeon's level, seed and kind, foe levels by floor, the forest's fixed seed | Claude | L | Q19, Q20 | SP7, SP8, SP31, SP32, SP38, SP42 |
| Q25 | B2 | **Band 1's encounters** (*revised by D34*): every dungeon's slots, weaknesses v2 dealt per dungeon, pools filled by Q34; stand-ins until then | Claude | M | Q24, Q16 | SP10, SP31, SP43 |
| Q26 | B2 | **Pay, drops, claims and Sweeps:** fight gold, chest finds, first clears, materials, registers, headless Sweeps | Claude | M | Q24, Q25 | SP35, SP39–SP41, SP46–SP48, SP52 |
| Q27 | B3 | **The party menu** at the inn: up to 20 parties, Way tabs, the one-character and one-healer rules | Claude | M | Q20, Q21 | SP23, SP70 |
| Q28 | B3 | **The traveler sheet and classes:** JP spending, opening classes, equipped skills, class change at the inn, the level-up toast | Claude | M | Q19, Q21 | SP20–SP24, SP72 |
| Q29 | B3 | **The shop and the smith:** armor grades, raises, the exchange, materials shown | Claude | M | Q21, Q26 | SP49–SP53 |
| Q30 | B4 | **Chapters as private content:** the chapter files' layout in `content/` and `gs://uma-quest-content`, quest-api serving them to the signed-in owner (its account already reads the bucket), per-lead flags; SL16's empty bucket ends | Claude | M | Q20 | SP11, SP65 |
| Q31 | B4 | **The quest log** | Claude | S | Q30 | SP66, SP73 |
| Q32 | Art | **Four town kits:** the Spellblade, Mage, Summoner and Healer regions' styles, to the kit spec's town format | ChatGPT | L | Q15's look approved | SP5 |
| Q33 | Art | **Four biome kits:** meadow, ruins, marsh, coast | ChatGPT | L | Q7's look approved | SP4, SP42 |
| Q34 | Art | **Band 1's enemies** (*revised by D34*): 9 Bosses, 18 Keys and 36 Regulars for the other nine dungeons, in eight batches through Q39's pipeline (Q16 casts the forest; Q39 is the pipeline, an id after the queue) | ChatGPT | L | Q39, Q24 | SP10, SP43 |
| Q35 | B4 | **Wave 1's five chapter 1s:** the private scripts from the bibles, each opening and closing in its inner town, its dungeon, its boss (*D34:* a Boss-tier character) and boss scene | Claude | L | Q23, Q24, Q25, Q30, your read of the bibles | SP12–SP14 |
| Q36 | B4 | **Band 1 measured:** your play of the chapter 1s, the numbers written up, and band 1's balance set from them | Claude | M | All of the above; your play | SP16, SP30 |

| Id | Call |
|---|---|
| SP74 | **Phase 5 is the eighteen packets above** in four milestones: B1 growth and the save (Q19–Q21), B2 band 1's world (Q22–Q26), B3 the party's screens (Q27–Q29), B4 wave 1's chapter 1s (Q30, Q31, Q35, Q36), with the art (Q32–Q34) beside B2 |
| SP75 | **Ids Q19–Q36 are taken by this queue.** Packets are written ahead before each milestone (SL2's rule). Packets Q13 opens for missed targets take the next free numbers after Q36, which revises D24 (6)'s "from Q19" |

## 2. The order

1. **Q19 and Q21** side by side (domain rules; menus on the kit). Then **Q20**.
2. **B2:** Q22 and Q24 side by side, then Q23 and Q25, then Q26. The art (Q32–Q34) goes to ChatGPT as B1 ends, so it can
   land during B2 and B3; stand-ins until then.
3. **B3:** Q27, Q28 and Q29 in any order once their needs land.
4. **B4:** Q30 with B2; Q31 after it; **Q35** once you've read the bibles; **Q36** last, with your play.

## 3. Across the repos and your steps (SP76–SP78)

| Id | Call |
|---|---|
| SP76 | **uma-platform:** band 1's towns need about 20 townsfolk (the Hub and five inner towns at 3–6 each; UA10 drew three). Q23 asks uma-platform for a townsfolk batch through its sprite pipeline. No rival add-ons in Phase 5 (SP14); uma-kit 0.18 is already released (P103) |
| SP77 | **uma-farm:** the accept list (part 5) is on its handoff from Q17. The receiver isn't in this queue while parcels are parked (uma-farm D22, SP61) |
| SP78 | **Your steps in Phase 5:** read wave 1's five bibles (before Q35); approve the art when ChatGPT asks (Q32–Q34); play the chapter 1s (Q36). Nothing else needs your hands |

## 4. Phase 6, in brief (SP79)

| Id | Call |
|---|---|
| SP79 | **Phase 6 (bands 2–5, wave 1's chapters 2–5)** is planned the same way before it starts, from parts 1–6: twenty towns and forty dungeons on seven more biome kits and band 2–5 bestiaries, the branches, skills, capstones and masteries (SP25), the five hand-made dungeons (SP45), the first rival bosses with their add-ons (SP15), and the climb's balance to Lv 50 |
