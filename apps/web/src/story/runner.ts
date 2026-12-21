// The scene runner (Q12, R14, CM17): plays a scene's steps on the stage, one after another. A line waits for the player's
// tap; an emote turns her to the camera, shows its bubble and plays; a walk, a camera beat or a wait waits for itself; a
// flag goes to the save at once. Skipping plays the rest at once (walks land, beats cut, lines pass) but keeps every
// flag. No three.js and no React: the stage and the screen come in as small interfaces, so it's tested headless.
import { EMOTE_BUBBLE, type Bubble, type Scene, type SceneFacing, type Tile } from '@quest/domain'

/** What a scene needs of the field (the stage engine). */
export interface SceneStage {
  beginScene(): void
  endScene(): void
  placeActor(outfitId: number, at: Tile, facing?: SceneFacing): void
  faceActor(outfitId: number, facing: SceneFacing): void
  walkActor(outfitId: number, to: Tile): Promise<void>
  emoteActor(outfitId: number, emote: string): Promise<boolean>
  cameraTo(to: Tile | null, ms: number): Promise<void>
}

/** What a scene needs of the screen. */
export interface SceneUi {
  /** Shows a line by the speaker's portrait and name; resolves when the player taps on. */
  line(speaker: number, text: string, expression?: string, preload?: { speaker: number; expression?: string }): Promise<void>
  bubble(actor: number, bubble: Bubble): void
  flag(flag: string, set: boolean): void
  wait(ms: number): Promise<void>
}

/** The speaker of narration: the text box shows no portrait and no name. */
export const NARRATOR = 0

/** How long a bubble shows when no emote plays with it. */
export const BUBBLE_MS = 900

export async function playScene(scene: Scene, stage: SceneStage, ui: SceneUi, options: { reducedMotion: boolean; skipping: () => boolean }): Promise<void> {
  stage.beginScene()
  try {
    for (const c of scene.cast) {
      if (c.at) stage.placeActor(c.outfitId, c.at, c.facing)
      else if (c.facing) stage.faceActor(c.outfitId, c.facing)
    }
    for (const [i, step] of scene.steps.entries()) {
      const skip = options.skipping()
      switch (step.kind) {
        case 'line':
          if (!skip) {
            const upcoming = scene.steps[i + 1]
            await ui.line(step.speaker, step.text, step.expression, upcoming?.kind === 'line' ? upcoming : undefined)
          }
          break
        case 'narrate':
          if (!skip) await ui.line(NARRATOR, step.text)
          break
        case 'emote': {
          if (skip) break
          const bubble = step.bubble ?? (step.emote ? EMOTE_BUBBLE[step.emote] : null)
          stage.faceActor(step.actor, 'front')
          if (bubble) ui.bubble(step.actor, bubble)
          const played = step.emote ? await stage.emoteActor(step.actor, step.emote) : false
          if (!played) await ui.wait(BUBBLE_MS)
          break
        }
        case 'walk':
          if (skip) stage.placeActor(step.actor, step.to)
          else await stage.walkActor(step.actor, step.to)
          break
        case 'face':
          stage.faceActor(step.actor, step.facing)
          break
        case 'camera':
          await stage.cameraTo(step.to, skip || options.reducedMotion ? 0 : step.ms)
          break
        case 'wait':
          if (!skip) await ui.wait(step.ms)
          break
        case 'flag':
          ui.flag(step.flag, step.set)
          break
      }
    }
  } finally {
    stage.endScene()
  }
}
