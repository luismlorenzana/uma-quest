// Travelers' names and busts from master data at run time (never from git), for the menus: the party menu, the traveler
// sheet, the inn, the lodge and the register board. A missing name falls back to her Way, then her id.
import type { PortraitUse } from '@quest/domain/quest-art'
import { WAY_NAME, type Roster } from '@quest/domain'
import { useEffect, useState } from 'react'
import { castName, castPortrait } from '../story/cast'

/** Names by outfit id, filled in as master data answers. */
export function useNames(ids: readonly number[]): Record<number, string> {
  const [names, setNames] = useState<Record<number, string>>({})
  const key = [...new Set(ids)].sort().join(',')
  useEffect(() => {
    let live = true
    void Promise.all([...new Set(ids)].map(async (id) => [id, await castName(id)] as const)).then((pairs) => {
      if (live) setNames(Object.fromEntries(pairs.filter(([, n]) => n).map(([id, n]) => [id, n!])))
    })
    return () => { live = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])
  return names
}

/** Busts by outfit id (object URLs), filled in as master data answers. */
export function usePortraits(ids: readonly number[], use: PortraitUse = 'roster'): Record<number, string> {
  const [pics, setPics] = useState<Record<number, string>>({})
  const key = [...new Set(ids)].sort().join(',')
  useEffect(() => {
    let live = true
    void Promise.all([...new Set(ids)].map(async (id) => [id, await castPortrait(id, use)] as const)).then((pairs) => {
      if (live) setPics(Object.fromEntries(pairs.filter(([, p]) => p).map(([id, p]) => [id, p!])))
    })
    return () => { live = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, use])
  return pics
}

/** Her own name from the cast (a sister's), else master data's, else her Way's ("Warrior"), else "Traveler 106801". */
export function nameOr(names: Readonly<Record<number, string>>, roster: Roster, outfitId: number): string {
  const e = roster.find((x) => x.outfitId === outfitId)
  return e?.name ?? names[outfitId] ?? (e ? WAY_NAME[e.way] : `Traveler ${outfitId}`)
}
