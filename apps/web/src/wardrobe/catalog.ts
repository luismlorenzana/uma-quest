import { concordArtFile, type StandardArt } from '@quest/domain/quest-art'
import { parseWardrobeIndex, QUEST_WARDROBE_INDEX, type WardrobeActor, type WardrobeBoard } from '@quest/domain/quest-wardrobe'
import { CONTENT } from '../content/client'

export type WardrobeReader = Pick<typeof CONTENT, 'pack'>

export async function readWardrobes(content: WardrobeReader = CONTENT) {
  const bytes = await content.pack(QUEST_WARDROBE_INDEX)
  if (bytes.byteLength > 2_000_000) throw new Error('Quest wardrobe catalog is too large')
  return parseWardrobeIndex(JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes)))
}

export function wardrobeFrame(media: StandardArt) {
  return { ...concordArtFile(media), width: media.width, height: media.height }
}

export function visibleWardrobes(actors: WardrobeActor[], board: WardrobeBoard | '', search: string) {
  const query = search.trim().toLocaleLowerCase()
  return actors.filter(actor => (!board || actor.board === board) && actor.name.toLocaleLowerCase().includes(query))
}
