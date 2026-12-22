// The RPG inside the new game: her fight asks its host for names, and the packs have them. The rules and the screens stay in `rpg/`.
import { useNext, type Extension, type StoryBattleProps } from '@luismlorenzana/uma-engine/react'
import { useMemo, type ComponentType } from 'react'
import type { Host } from '../rpg/contracts'

type Load = () => Promise<{ default: ComponentType<StoryBattleProps> }>
/** Read only when a fight opens, never with the live game. */
const named = (load: Load): Load => async () => {
  const [{ default: Fight }, { HostProvider }] = await Promise.all([load(), import('../rpg/contracts')])
  return { default: function Named(props) {
    const { person } = useNext(), host = useMemo<Host>(() => ({ name: (id) => person(id)?.name ?? 'She', report: () => {} }), [person])
    return <HostProvider value={host}><Fight {...props} /></HostProvider>
  } }
}

export const withStreet = (rpg: Extension): Extension => (rpg.battle ? { ...rpg, battle: { ...rpg.battle, load: named(rpg.battle.load) } } : rpg)
