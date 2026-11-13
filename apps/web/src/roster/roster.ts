// The roster at run time (Q85): the save's travelers (the five chosen and everyone recruited), each with her Way, her own
// name and her Uma from the story pack's cast when she's in it. A traveler outside the cast (an older save's) keeps her
// Way from the owner's board or, once master data's outfits load, her running style.
import { buildRoster, rosterFromSave, type Roster, type StrategyGrades } from '@quest/domain'
import { useMemo, useSyncExternalStore } from 'react'
import { CONTENT } from '../content/client'
import { castOf, loadStoryPack, useStoryPack } from '../story/pack'

let outfits: ReadonlyMap<number, { characterId: number; strategy: StrategyGrades }> = new Map()
let loading: Promise<void> | null = null
let version = 0
const listeners = new Set<() => void>()

/** Reads the story pack and master data's outfits once; resolves (never rejects) with whatever came. */
export function loadRoster(): Promise<void> {
  void loadStoryPack()
  loading ??= (async () => {
    try {
      const client = await CONTENT.release()
      const list = await client.set(await CONTENT.manifest(), 'outfits')
      outfits = new Map(list.map((o) => [o.id as number, { characterId: o.characterId as number, strategy: o.aptitudes.strategy }]))
    } catch {
      loading = null // try master data again next time
    }
    version++
    for (const l of listeners) l()
  })()
  return loading
}

/** The roster for these save travelers and this cast, from what has loaded so far. */
export function rosterFor(saveIds: readonly number[], cast: Parameters<typeof rosterFromSave>[1]): Roster {
  const fallback = buildRoster(saveIds, (id) => outfits.get(id))
  return rosterFromSave(saveIds, cast, (id) => fallback.find((e) => e.outfitId === id)?.way ?? null)
}

/** The roster as a hook: re-read when the cast or master data arrives, or the save's travelers change. */
export function useRoster(travelers: Readonly<Record<string, unknown>>): Roster {
  const v = useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l) }, () => version, () => version)
  const pack = useStoryPack()
  const key = Object.keys(travelers).join(',')
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => rosterFor(Object.keys(travelers).map(Number), castOf(pack)), [v, key, pack])
}
