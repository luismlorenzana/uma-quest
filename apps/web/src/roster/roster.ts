// The roster at run time (Q27; DN1: a traveler joins as soon as her art is done): batch 1 and wave 2 (the owner's board),
// every outfit with an approved adult key set in the private pack (only travelers get one; townsfolk have field sprites
// too, so those don't count), and every traveler the save holds. Each outfit's Way and character come from the domain's
// rules over master data's `outfits` set, loaded once; until then the board's Ways stand and the one-character rule waits.
import { buildRoster, KNOWN_ROSTER, type Roster, type StrategyGrades } from '@quest/domain'
import { useMemo, useSyncExternalStore } from 'react'
import { CONTENT } from '../content/client'
import { keySetIds } from '../sprites/keys'

interface Loaded { ids: readonly number[]; outfits: ReadonlyMap<number, { characterId: number; strategy: StrategyGrades }> }

let loaded: Loaded = { ids: [], outfits: new Map() }
let loading: Promise<void> | null = null
let version = 0
const listeners = new Set<() => void>()

/** Reads the key pack's index and master data's outfits once; resolves (never rejects) with whatever came. */
export function loadRoster(): Promise<void> {
  loading ??= (async () => {
    const [ids, outfits] = await Promise.all([
      keySetIds(CONTENT).catch(() => [] as number[]),
      (async () => { const client = await CONTENT.release(); return client.set(await CONTENT.manifest(), 'outfits') })().catch(() => []),
    ])
    loaded = { ids, outfits: new Map(outfits.map((o) => [o.id as number, { characterId: o.characterId as number, strategy: o.aptitudes.strategy }])) }
    if (!outfits.length) loading = null // try master data again next time
    version++
    for (const l of listeners) l()
  })()
  return loading
}

/** The roster for a save's travelers, from what has loaded so far. */
export function rosterFor(saveIds: readonly number[]): Roster {
  return buildRoster([...KNOWN_ROSTER.map((e) => e.outfitId), ...loaded.ids, ...saveIds], (id) => loaded.outfits.get(id))
}

/** The roster as a hook: re-read when the pack's index or master data arrives, or the save's travelers change. */
export function useRoster(travelers: Readonly<Record<string, unknown>>): Roster {
  const v = useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l) }, () => version, () => version)
  const key = Object.keys(travelers).join(',')
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => rosterFor(Object.keys(travelers).map(Number)), [v, key])
}
