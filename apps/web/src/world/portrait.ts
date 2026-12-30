import type { RunningGame } from '@luismlorenzana/uma-engine/react'
import type { Art } from '@luismlorenzana/uma-engine'
import { exactArt, seasonalLook, seasonalSprite, type LifeState } from '@luismlorenzana/uma-life'
import { sheetFigure, type PlaceFigure } from '@luismlorenzana/uma-stage/place'

// A street marker is a canvas texture, so it can't mount the scene's Picture.
export type StreetArt = {
  art: RunningGame['art']
  files: Pick<RunningGame['files'], 'picture'>
}

export async function decoded(files: StreetArt['files'], photo: Art, thumbnail = false): Promise<HTMLImageElement | null> {
  if (photo.hold) return null
  for (const url of new Set([thumbnail && photo.small?.url, photo.url])) {
    if (!url) continue
    try {
      const image = new Image()
      image.src = photo.signed ? await files.picture(url) : url
      await image.decode()
      return image
    } catch {
      // An older cache may have just the full picture. Keep the visit usable either way.
    }
  }
  return null
}

export async function streetPortrait({ art, files }: StreetArt, day: LifeState, subject: string) {
  const look = seasonalLook(day, subject)
  return decoded(files, art.resolve({ kind: 'portrait', subject, ...(look && { look }) }), true)
}

/** The place renderer needs the complete walking sheet, including the stationary rows. */
export async function walkingFigure({ art, files }: StreetArt, day: LifeState, subject: string): Promise<PlaceFigure | null> {
  const sprite = exactArt(art, seasonalSprite(day, subject, 'walk'))
  if (!sprite?.sheet) return null
  const sheet = sprite.sheet
  if (!['front', 'back', 'left', 'right'].every(side => sheet.rows.includes('stand-' + side) && sheet.rows.includes('walk-' + side))) return null
  if (sheet.frames < 1 || sheet.frames > sheet.columns || !(sheet.fps > 0)) return null
  const image = await decoded(files, sprite)
  return image ? sheetFigure(image, sheet) : null
}
