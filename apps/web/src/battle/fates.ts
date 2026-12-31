// What a pack says about a foe, and what becomes of her (docs/foes.md, "What a pack says about a foe" and "Fates and threads"). The
// pack's `foe-sheet/<slot>` pieces give her weaknesses, fate and threads; only until she has one is one dealt. Her fate holds once
// the chapter that beat her has ended, as its last scene in the receipts says; beaten anywhere else, at once.
import type { Library, StoryState } from '@luismlorenzana/uma-engine'
import { useEffect, useState } from 'react'
import { chapterBattle, foeSheetOf, foeSheetProblems, kingdomOfSlot, type FoeSheet, type Kingdom, type RpgState } from '@quest/rules/battle'
import { chaptersOf, doneIn } from '../chapters/routes'

export type FoeSheets = Readonly<Record<string, FoeSheet>>
const read = new WeakMap<Library, Promise<FoeSheets>>()
/** Every foe sheet the pack has that reads right, by slot: read once a library. */
export function foeSheetsOf(library: Library): Promise<FoeSheets> {
  let found = read.get(library)
  if (!found) {
    found = (async () => {
      const rows = (await library.list('foe-sheet').catch(() => [])).filter((row) => /^foe-sheet\/[a-z.-]+\d*$/.test(row.id))
      const sheets = await Promise.all(rows.map(async (row) => {
        const slot = row.id.slice('foe-sheet/'.length), data = (await library.find(row.id, 'foe-sheet').catch(() => undefined))?.data
        return data && !foeSheetProblems(slot, data).length ? [[slot, data] as const] : []
      }))
      return Object.fromEntries(sheets.flat())
    })()
    read.set(library, found)
  }
  return found
}

/** Whether her fate holds: the chapter that freed her has ended, or she was beaten somewhere that isn't a chapter. */
export const fateHolds = (rpg: RpgState | undefined, slot: string, done: (id: string) => boolean): boolean => {
  if (!rpg?.freed?.includes(slot)) return false
  const word = rpg.freedIn?.[slot], at = word ? chapterBattle(word) : undefined
  return !at || done(at.chapter)
}
/** The beaten foes who'd come to an Act IV fight if called: freed, her fate `ally`, and her story done. */
export function alliesToCall(rpg: RpgState | undefined, sheets: FoeSheets, done: (id: string) => boolean): string[] {
  return (rpg?.freed ?? []).filter((slot) => foeSheetOf(slot, sheets).fate === 'ally' && fateHolds(rpg, slot, done))
}
/** A won-over foe who'd come to a crowned castle's home in this kingdom as the next road's guest: once, and her story done. */
export function kitchenGuest(rpg: RpgState | undefined, sheets: FoeSheets, kingdom: Kingdom, done: (id: string) => boolean): string | undefined {
  return (rpg?.freed ?? []).find((slot) => foeSheetOf(slot, sheets).fate === 'won-over' && kingdomOfSlot(slot) === kingdom && !rpg?.guested?.includes(slot) && fateHolds(rpg, slot, done))
}
/** Who's joined her Queen's court: freed, her fate `court`, and her story done. Listed, with no rule. */
export function joinedCourts(rpg: RpgState | undefined, sheets: FoeSheets, done: (id: string) => boolean): string[] {
  return (rpg?.freed ?? []).filter((slot) => foeSheetOf(slot, sheets).fate === 'court' && fateHolds(rpg, slot, done))
}
/** What's behind you in the story, from the pack's chapters and the receipts. */
export async function storyDone(library: Library, story: StoryState | undefined): Promise<(id: string) => boolean> {
  return doneIn(await chaptersOf(library).catch(() => []), story)
}
/** The pack's foe sheets, for a screen: none until they've been read. */
export function useFoeSheets(library: Library): FoeSheets {
  const [sheets, setSheets] = useState<FoeSheets>({})
  useEffect(() => { let live = true; void foeSheetsOf(library).then((s) => { if (live) setSheets(s) }); return () => { live = false } }, [library])
  return sheets
}
