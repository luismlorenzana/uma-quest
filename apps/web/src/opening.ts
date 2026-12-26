// The invented scene, with the first fight in it. It plays until a pack is released, and on the live site for as long as there's no
// API, so nobody's story is in it: the scene is uma-engine's sample, and the fight's words are the battle's own.
import { buildPack, memoryFiles, type Piece, type Scene } from '@luismlorenzana/uma-engine'
import { samplePieces } from '@luismlorenzana/uma-engine/sample'
import { GAME } from './settings'

/** After the choice, and before she says who she is: the fight ends on "you two should probably be introduced". */
const STILL_TO_COME = 3

/** Her first scene as it's played here, and everything else as the sample has it. */
export const openingPieces = (): Piece[] => samplePieces(GAME).map((piece) => {
  if (piece.kind !== 'scene' || !piece.id.endsWith('/met')) return piece
  const scene = piece.data as Scene, { steps } = scene
  return { ...piece, data: { ...scene, steps: [...steps.slice(0, -STILL_TO_COME), { battle: 'opening' }, ...steps.slice(-STILL_TO_COME)] } }
})

/** The same as `samplePack`: a pack that's all in memory. */
export async function openingPack() {
  const { ref, files } = await buildPack({ game: GAME, source: 'stand-in', release: 'opening-1', pieces: openingPieces() })
  return { ref, files, read: memoryFiles(files) }
}
