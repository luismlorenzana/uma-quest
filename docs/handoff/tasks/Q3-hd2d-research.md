# Q3 — The HD-2D research moves here

**uma-quest · Claude · S · Needs: uma-rpg's H168 closed ✓ (its D310) · Unblocks: nothing directly; Q4 and Q5 cite it**

## Why

uma-rpg's HD-2D research (HD1–HD10) is the reasoning behind uma-quest's engine: the turned stage, the tilted
orthographic camera, whole-pixel sprites and the one-biome prototype. It was written for "HD-2D fights in uma-rpg" and
for 64-px pixel-art sprites. uma-quest is now the whole HD-2D game, and its sprites are 256-texel full-colour sets
(uma-platform's format.md). The research belongs beside the engine it explains, revised for what changed, so Q4 and Q5
cite one current doc (D2, D5, SL7).

## Context (read first)

- uma-rpg's `docs/design/sprites/hd2d.md` (HD1–HD10, 176 lines) and its page, if any, in `docs/design/sprites/previews/`.
  Find every link to it in uma-rpg: `grep -rn hd2d` over `docs/`, `CLAUDE.md` and `README.md` (today: its handoff README
  and the sprite spec's page).
- uma-platform's [format.md](https://github.com/luismlorenzana/uma-platform/blob/main/docs/sprites/format.md): §2 the
  cell (CR2, CR3), §3 facings (CR4, CR10), §10 style.
- [first-slice.md](../../design/first-slice.md): SL7 (kits authored in full colour) and R2, R3, R6.
- [plan.md](../../design/plan.md): NG5 (three.js draws everything, no Phaser), NG6 (the turned stage), Phase 2.

## Decisions made

- **Covers SL7.** The brief's requirement: `docs/design/hd2d.md` and its page, with HD1–HD10 kept or revised against
  format.md (CR2, CR3, CR10); uma-rpg's copy marked as moved, with a link.
- **Each call keeps its id and says what became of it**, as a "Here" column beside the original, the way format.md §14
  treats uma-rpg's SA calls:

  | Call | Here |
  |---|---|
  | HD1 (fights become HD-2D; Hub and menus stay) | **Revised:** uma-quest is HD-2D throughout: towns, dungeons and fights (NG5). Menus are React over the canvas |
  | HD2 (three.js for the fight, Phaser keeps the Hub) | **Revised:** three.js draws everything, no Phaser (NG5, uma-platform P90) |
  | HD3 (the turned stage) | **Kept** (NG6), built in Q4 |
  | HD4 (orthographic camera tilted down; 4 device px a sprite pixel; depth of field) | **Revised by CR3:** one texel per device pixel at DPR 3, a 256 cell drawn at 85⅓ pt; never a fractional scale |
  | HD5 (prototype one biome; gate on look, fps, battery, effort) | **Kept:** M2's test room and Q13's slice are the gate (N2) |
  | HD6 (no native engine) | **Kept** |
  | HD7 (a full HD-2D game waits for a design pass) | **Done:** uma-quest is that game (the plan and the campaign) |
  | HD8 (uma-rpg's portrait side-view rebuild dropped) | **Moot here:** uma-rpg history |
  | HD9 (twelve sets from generator scripts) | **Revised by SL7:** kits are authored in full colour with masters and a deterministic export (uma-platform P97, NA4); the kit count is Phase 4's (Q17) |
  | HD10 (light tint first; normal maps only if needed) | **Kept,** with format.md §10's "no normal maps in v1" |

- **The doc's other sections** (how HD-2D is made, what carries over from the phone game, the turned stage's
  reasoning) move as they are, with a status line saying they were written for uma-rpg and revised here. Section 3's
  "what it would take for uma-rpg" becomes "what it takes here", pointing at Q4, Q5 and Q6 instead of uma-rpg packets.
- **uma-rpg keeps a pointer:** its `hd2d.md` becomes a short stub ("Moved to uma-quest", the link, and the date), and
  every uma-rpg link to it still resolves. **This is a change to uma-rpg beyond Q4's freeze notes, so it needs the
  owner's one-line go** (the owner, 2026-11-08). If the go hasn't come when the uma-quest side lands, ship the uma-quest
  side, ask, and make the stub with the go (or with Q4's freeze notes if both are approved by then).
- **The page:** `docs/design/previews/hd2d.html`, on the model of the other preview pages here (`plan.html`).

## Do

1. Copy uma-rpg's `hd2d.md` to `docs/design/hd2d.md`, with the status line, the revised calls table and the updated
   section 3. Keep its sources list.
2. Write `docs/design/previews/hd2d.html`.
3. Link it from [plan.md](../../design/plan.md)'s Phase 2 and [first-slice.md](../../design/first-slice.md)'s Q3.
4. With the owner's go: replace uma-rpg's copy with the stub, and fix any uma-rpg link that would break. Commit in uma-rpg
   following its CLAUDE.md (`docs: hd2d research moved to uma-quest`).

## Done when

- `docs/design/hd2d.md` and its page exist, every HD call has its "Here".
- Both repos link to the moved doc; nothing in uma-rpg points at a missing file (`grep -rn hd2d` in uma-rpg).

## Deliver

Commit to `main` (`docs(design): …`), delete this packet, add a Done row in [the handoff](../README.md), and log the
packet's D-decision (fetch `main` first). Docs-only pushes don't run the deploy workflow.
