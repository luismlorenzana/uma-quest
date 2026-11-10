// The adult travelers' key sets (Q45), shared by every fight and kept a minute after one closes, like the sprite sets
// (N5): a run's fights load each traveler's keys once.
import { CONTENT } from '../content/client'
import { SetCache } from './cache'
import { loadKeySet, type LoadedKeys } from './keys'
import { decodeImage } from './loader'

export const KEY_SETS = new SetCache<LoadedKeys<HTMLImageElement> | null>((id) => loadKeySet(CONTENT, id, decodeImage), () => undefined)
