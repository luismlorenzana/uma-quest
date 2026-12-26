// How the road plugs into the shared shell, copied from uma-engine's `Extension` so these screens could be built before that package
// was here. In the new game `Extension` comes from uma-engine, and `Host` is filled from the shell (harvest/next/street.tsx).
import { createContext, useContext, type ComponentType } from 'react'
import type { BattleReport, HeroineId } from '@quest/rules/battle'

type Load<P = object> = () => Promise<{ default: ComponentType<P> }>
export interface NextScreen { path: string; title: string; load: Load; menu?: boolean; home?: true; ownFrame?: true }
export interface Extension {
  id: string
  screens?: NextScreen[]
  heroineTabs?: { id: string; title: string; load: Load<{ heroine: HeroineId }> }[]
  /** Plays a scene's `battle` step. `fights` says which of this game's fights a story's word means (from uma-engine 0.3.1). */
  battle?: { load: Load<StoryBattleProps>; fights?: Readonly<Record<string, string>> }
}
export interface StoryBattleProps { encounter: string; heroine?: HeroineId; onDone: (report: BattleReport) => void }

/** What the RPG's screens ask of whoever is showing them. */
export interface Host {
  /** Her name, from the packs: never in this repo. */
  name(id: HeroineId): string
  report(report: BattleReport): void
  /** The dev entry can open further in: straight on the road, at the fire's far side with all five, in the town, down the cellar, or at the eel with everything the town can give you. */
  start?: 'road' | 'gate' | 'town' | 'cellar' | 'eel'
}
const STAND_IN_NAMES: Readonly<Record<string, string>> = {
  'stand-in-warrior': 'The Warrior', 'stand-in-spellblade': 'The Spellblade', 'stand-in-mage': 'The Mage', 'stand-in-summoner': 'The Summoner', 'stand-in-healer': 'The Healer',
}
const HostContext = createContext<Host>({ name: (id) => STAND_IN_NAMES[id] ?? 'She', report: () => {} })
export const HostProvider = HostContext.Provider
export const useHost = (): Host => useContext(HostContext)
