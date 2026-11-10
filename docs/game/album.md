# The Album and where the art lives

> **Status: 2026-11-10 (Q52, D46; baseline stills Q53, D47).** Home → **Album** (`/album`), behind the owner's sign-in. Visual page:
> [previews/album.html](previews/album.html). The fight's use of the adult keys is in [fights.md](fights.md) (Q45).

## The Album

One page to see every character's pictures on the phone, from the private releases the game already reads. Nothing in
it is in git: names, titles and art all come from master data and the key pack at run time.

| Tab | What it shows |
|---|---|
| **Adult travelers** | Every traveler with an owner-approved adult battle set (ten: wave 1's five and wave 2's five SS leads, Q44 and Q46), each as her plain standing baseline (Q53), her name and her outfit's title |
| **Every Uma** | Every outfit in master data with a portrait (272), by name, each as her face crop; the adult ones badged **Adult**; a search by name, outfit title or id |

**A traveler's page** (tap any tile; the link is `/album?o=<outfitId>`):

| Section | What |
|---|---|
| **Baseline** (adult travelers, Q53) | Her approved ready key exactly as the owner approved it, no weapon, her default face and ears, as three stills for menus and other places outside fights: **Standing** (her whole figure, 1024 px tall), **Head** (384 px square, from her ears to below her chin) and **Face** (192 px square, as master data's `outfit-faces`) |
| **Battle keys** (adult travelers) | All twelve keys (`ready`, `weary`, `windup`, `strike`, `follow`, `cast-charge`, `cast-release`, `guard`, `limit`, `hurt`, `down`, `victory`) put together exactly as the fight draws them: her weapon behind or before her at the key's grip, her fingers over the handle, dropped when she's down; her set's revision and personality |
| **Faces** (adult travelers) | The ten standard expressions (`default`, `blink-half`, `blink-closed`, `focus`, `shout`, `hurt`, `weary`, `smile`, `surprise`, `worried`) on her `ready` key, cropped to her face |
| **Master data** | Every picture master data has for her: portrait (512), bust (256), face (192), glass window (512), chibis A and B, and her character's face and four dresses (gym, summer, winter, casual), each with its size |

Pictures load as they scroll into view; each file is hash-checked and kept on the device, so a second visit is offline.

## Where the art lives: the global art pack

There's no new store: **uma-platform's master data release is the global Uma art pack**, private, versioned and shared by
every game, and the adult art sits beside it. What's kept where, and what's safe if this Mac is lost:

| What | Where (all private) | Safe off this Mac |
|---|---|---|
| Every outfit's portrait, bust, face, glass window and chibis (272); every character's face (135) and dresses (540); the chibi sprite sets | Master data, `gs://uma-platform-master-data/` (`files/`, `manifests/`, `channels/`) | Yes |
| **Wave 1's adult sets** (Q44's pilot and Q46's batch 1) and **the owner's reference renders** | `gs://uma-platform-master-data/source-art/adult-travelers/batch-1/` (Q52, D46) | **Yes, since 2026-11-10** |
| **Wave 2's adult sets** (Q46's batch 2) | `gs://uma-platform-master-data/source-art/adult-travelers/batch-2/` (ChatGPT, release `q46-batch2-88bc4ed68bc19745`) | Yes |
| The adult key pack the game plays, with each traveler's baseline stills | `gs://uma-quest-content/traveler-keys/` (Q45, Q53), rebuilt from the sets above | Yes |
| ChatGPT's authoring history (prompts, generation receipts, QA scratch) | uma-platform's ignored `content/authoring/traveler-keys/` on this Mac | No, by choice: working files, not art |
| The owner's own studio images | The owner's character-art studio on this Mac (its rules keep Claude out of it) | The owner's call |

Each source-art release is one archive of the approved sets with an inventory of every member's SHA-256, a manifest and a
`latest` channel, ChatGPT's format (`uma-adult-traveler-source-art-release/1`). `tools/traveler-keys/archive.py` makes one
for a list of outfits: it refuses an unapproved set, never overwrites a release, and reads every member back after upload.
