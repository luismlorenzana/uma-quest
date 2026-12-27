// docs/story.md. The offline fixture uses the engine's invented material only. A signed-in pack supplies its own scenes.
import { buildPack, memoryFiles, type Piece, type Scene } from '@luismlorenzana/uma-engine'
import { samplePieces } from '@luismlorenzana/uma-engine/sample'
import { GAME } from './settings'

export const FIRST = 'story/first-day/scene'

export function openingPieces(): Piece[] {
  const sample = samplePieces(GAME)
  const original = sample.find(p => p.id.endsWith('/met'))!
  const scene = original.data as Scene
  const lead = original.heroine!
  const actor = sample.find(p => p.id === `person/${lead}`)!.data as { name: string }
  const pieces: Piece[] = sample.filter(p => p.kind !== 'scene' && p.id !== `person/${lead}`)
  const add = (id: string, steps: Scene['steps'], cast: string[], heroine?: string) => {
    pieces.push({ id, kind: 'scene', source: 'stand-in', ...(heroine && { heroine }), data: { ...scene, cast, steps } })
  }
  const { steps } = scene
  const choice = steps.findIndex(s => 'choice' in s)
  add(FIRST, steps.slice(0, 3), scene.cast)
  pieces.push({ id: 'release/parties', kind: 'release', source: 'stand-in', data: { parties: [1, 2] } })
  for (const number of [1, 2, 3]) {
    const members = Array.from({ length: 5 }, (_, i) => number === 1 && i === 0 ? lead : `visitor-${number}-${i + 1}`)
    pieces.push({ id: `party/${number}`, kind: 'party', source: 'stand-in', data: { number, members } })
    for (const [i, id] of members.entries()) {
      const name = id === lead ? actor.name : `Guest ${(number - 1) * 5 + i + 1}`
      pieces.push({ id: `person/${id}`, kind: 'person', source: 'stand-in', data: { ...actor, name, short: name, party: number } })
      const cast = scene.cast.map(who => who === lead ? id : who)
      const own = (key: string, data: Scene) => add(`heroine/${id}/${key}`, data.steps, data.cast.map(who => who === lead ? id : who), id)
      for (const piece of sample) if (piece.kind === 'scene') own(piece.id.split('/').at(-1)!, piece.data as Scene)
      add(`heroine/${id}/opening-1`, steps.slice(3, choice + 1), cast, id)
      add(`heroine/${id}/opening-2`, [{ battle: 'opening' }, ...steps.slice(-3)], cast, id)
    }
    add(`heroine/${members[0]}/gathering`, steps.slice(0, 1), members, members[0])
    add(`party/${number}/chat/scene`, steps.slice(2, 3), members)
  }
  return pieces
}

export async function openingPack() {
  const { ref, files } = await buildPack({ game: GAME, source: 'stand-in', release: 'opening-2', pieces: openingPieces() })
  return { ref, files, read: memoryFiles(files) }
}
