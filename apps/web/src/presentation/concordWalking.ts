import { CONCORD_ART_INDEX, parseConcordArt, type ConcordArt } from '@quest/domain/quest-art'
import { CONTENT } from '../content/client'
import { walkingReader } from './walking'

let current: Promise<ConcordArt | null> | undefined
const load = walkingReader(file => CONTENT.pack(file.path, file))

export function concordTownLook(index: ConcordArt, scene: string, outfit: number) {
  const row = index.actors.find(actor => actor.outfitIds.includes(outfit))?.walking
  const selected = row?.scenes[scene]
  const look = selected ? row?.looks[selected] : undefined
  return look?.outfit === outfit ? look : undefined
}

export async function loadTownLook(scene: string, outfit: number) {
  const index = await (current ??= CONTENT.pack(CONCORD_ART_INDEX).then(data =>
    parseConcordArt(JSON.parse(new TextDecoder().decode(data)))).catch(() => { current = undefined; return null }))
  const binding = index && concordTownLook(index, scene, outfit)
  return binding ? load(binding) : null
}
