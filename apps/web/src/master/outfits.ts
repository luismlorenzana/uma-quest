// Each outfit's stats for fights (Q20, SP26): her base stats at her starting stars (`stats.star<rarity>`) and her growth
// rates (`growthRatePercents` ÷ 100) from master data's `outfits` set, loaded once at run time, never from git. Until they
// arrive, or offline on a device that never loaded them, an outfit stands on the average outfit (the domain's fallback).
import type { OutfitStats } from '@quest/domain/fight'
import { useSyncExternalStore } from 'react'
import { CONTENT } from '../content/client'

let stats: ReadonlyMap<number, OutfitStats> = new Map()
let loading: Promise<void> | null = null
let settled = false
const listeners = new Set<() => void>()

/** Loads every outfit's stats once; resolves (never rejects) when they're in or couldn't be read. */
export function loadOutfitStats(): Promise<void> {
  loading ??= (async () => {
    try {
      const client = await CONTENT.release()
      const outfits = await client.set(await CONTENT.manifest(), 'outfits')
      const next = new Map<number, OutfitStats>()
      for (const o of outfits) {
        const base = o.stats[`star${o.rarity}` as 'star1' | 'star2' | 'star3'] ?? o.stats.star4
        const g = o.growthRatePercents
        next.set(o.id as number, { baseStats: base, growthRates: { speed: g.speed / 100, stamina: g.stamina / 100, power: g.power / 100, guts: g.guts / 100, wit: g.wit / 100 } })
      }
      stats = next
    } catch {
      loading = null // try again next time; the average outfit stands in meanwhile
    } finally {
      settled = true
      for (const l of listeners) l()
    }
  })()
  return loading ?? Promise.resolve()
}

/** An outfit's stats, or undefined while they haven't loaded. */
export const outfitStats = (outfitId: number): OutfitStats | undefined => stats.get(outfitId)

/** Whether the first load has finished, whichever way: a screen that builds the party waits for it. */
export function useOutfitStats(): boolean {
  return useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l) }, () => settled, () => settled)
}
