# The travelers on the stage

> As built, 2026-11-13. How a traveler is drawn in the field: her set loaded from master data, played by uma-stage's
> atlas player with her face layer and blinks, the party walking in single file, lit by the scene with a soft shadow. In
> the towns, the dungeons and the test room. In fights the travelers are their adult keys instead
> ([fights.md](fights.md#the-screen)). Visual page: [previews/sprites.html](previews/sprites.html). The sprite format is
> uma-platform's [format.md](https://github.com/luismlorenzana/uma-platform/blob/main/docs/sprites/format.md).

## The short answer

- **Batch 1 is the default party:** the Warrior leads and the other travelers follow. The field can load an exact current Master outfit set. The retired descriptor and atlas digests use the native stand-ins in town, in a dungeon, and when a battle starts without dedicated traveler keys.
- **Each set is one WebP page** (about 1.3–1.7 MB, about 14 MB of GPU memory while she's on screen), checked by its hash,
  cached by the phone after the first download.
- **She plays her own actions** for every facing (nothing is mirrored), **blinks** in the battle facing, and the others
  **walk in her steps**.
- Until a set arrives, or offline, a **stand-in** walks in her place: a plain drawn figure, no art.

## Loading

| | |
|---|---|
| Where from | Master data's `outfit-sprites` family by outfit id, through uma-data's client (each file hash-checked) and quest-api's `/api/master` proxy |
| A set | Its atlas (27 actions and 118 frames, or 29 and 130 with the left walks; 7 face patches for a traveler) and one page, decoded into a texture with nearest filtering |
| Cached | The service worker keeps hash-named files (CacheFirst), so a set downloads once; in memory a set is kept a minute after the room closes, so coming back doesn't decode it again |
| Measured | A measured play records the sets' load time (`sprites`) and each page's bytes |

## Playing her frames

- **Times:** each frame shows for its `ms` (1×; a fight runs 2× or 4×). A looping action loops; a once action ends on its
  last frame.
- **Events:** `impact` (her hit lands), `release` (her spell or arrow leaves), `hold` (frames looped until released: a spell
  charging, a guard, lying down) and `repeat` (frames replayed once for each extra hit). The fight screen drives them for
  a party still on sprites.
- **Trimmed frames:** each frame is drawn at its offset inside the 256 cell, so her foot stays at (128, 240).
- **One texel, one device pixel:** she stands upright, stretched by 1 / cos 35°, her foot snapped to the pixel grid.

## Faces and blinks

- On a **locked** frame (her face matching her key frame), a face patch can show over it, at the frame's head offset.
- **Blinks:** every 2.4–5 s at random, half-closed 60 ms, closed 100 ms, half 60 ms, one blink in seven doubled; only on
  locked frames with no other patch, **in the battle facing** (walking or standing facing left).
- Other patches (`focus`, `pain`, `joy`, `shout`, `weary`) are set by fights.

## Facings

| Moving | Plays |
|---|---|
| Left | `walk-left`, or `run-left` when dashing; a set without them, the battle set's `walk` (or `run`) |
| Right, toward the camera, away | `walk-right`, `walk-front`, `walk-back` (or `run-*`) |
| Standing, facing left | The left turnaround still; a set without the left walks, the battle `idle`, blinking |
| Standing, another way | The turnaround still for that facing |

Her facing follows the larger part of her move, and stays when she stops. Batch 1's earliest published revisions have no
`walk-left` or `run-left` (12 frames a traveler); the player picks them up as soon as a set has them.

## Single file

The followers walk the leader's path, each **0.8 tile** further back, facing their own way, and stop when she stops.
They start in a line behind her, toward the camera.

## Light and shadow

- **Tint:** her colour is the scene's base light plus each live light within reach, fading with distance, so a
  lantern warms whoever walks by.
- **Shadow:** a soft round shadow under her foot, as wide as her frame's opaque width.
- **Order:** nearer travelers draw over farther ones.

## In the test room

The room shows the same field stand-ins and current outfit sets as Concord. `/test-room?debug` shows the party's outfit IDs and the leader's action. Dedicated traveler keys and their weapons keep their separate pack.
