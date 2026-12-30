import type { RunningGame } from '@luismlorenzana/uma-engine/react'
import type { LifeState } from '@luismlorenzana/uma-life'
import { lifeExtension } from '@luismlorenzana/uma-life/react'

// A street marker is a canvas texture, so it can't mount the scene's Picture.
type StreetArt = {
  art: Pick<RunningGame['art'], 'resolve'>
  files: Pick<RunningGame['files'], 'picture'>
}

export async function streetPortrait({ art, files }: StreetArt, day: LifeState, subject: string): Promise<HTMLImageElement | null> {
  const look = lifeExtension.wardrobe?.(day, subject)
  const photo = art.resolve({ kind: 'portrait', subject, ...(look && { look }) })
  if (photo.hold) return null
  for (const url of new Set([photo.small?.url, photo.url])) {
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
