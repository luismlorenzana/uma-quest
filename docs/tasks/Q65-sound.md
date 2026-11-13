# Q65 — Sound

**M1 · uma-quest · Claude (code), the owner (picks) · M · Needs: nothing · Unblocks: Q66's volume settings**

## Why

The game is silent. A full game needs a music bed and a few effects, cheap and light, with the phone's mute and battery
respected.

## Decisions made

- **Music:** one loop per place type (title, town, dungeon, fight, victory sting), original or freely licensed (CC0 or
  CC-BY with credit in Settings), each under 1 MB as AAC/Opus, streamed on demand, never in the main bundle.
- **Effects:** steps (soft, every other tile), menu taps, chest, Spring, hit, break, Limit Break, level-up, recruit. Short
  WebAudio buffers, one shared context, unlocked on the first tap (iOS rule).
- **Respect the phone:** silent while the app is hidden; battery saver halves the music's update rate and skips step
  sounds; a mute and two volumes (music, effects) kept on the phone.
- **The owner picks:** Claude proposes two or three candidates a loop on one review page with players; the owner taps the
  ones to keep. Nothing original-game.

## Do

1. A tiny audio module (context, buffers, music crossfade by screen), wired to the screens' events.
2. A review page of candidates for the owner; the picks into the private content bucket or `public/` if CC0.
3. Preview: each screen's loop and the effects; hidden app is silent.
4. Docs: [game.md](../game.md#the-save-and-the-app); [technical/stage.md](../technical/stage.md) for the audio module.
   Delete this packet and remove its row from the roadmap.

## Checks

`pnpm lint`, `pnpm test`, `pnpm build`; main JS under 180 KB; a battery reading in the test room with sound on.
