// Her real name in a fight a story opens: the fight asks its host, and the packs have it.
import { useGame, type Extension, type StoryBattleProps } from '@luismlorenzana/uma-engine/react'
import { useMemo, type ComponentType } from 'react'
import type { Host } from './contracts'

type Load = () => Promise<{ default: ComponentType<StoryBattleProps> }>
/** Read only when a fight opens. */
const named = (load: Load): Load => async () => {
  const [{ default: Fight }, { HostProvider }] = await Promise.all([load(), import('./contracts')])
  return { default: function Named(props) {
    const { person } = useGame(), host = useMemo<Host>(() => ({ name: (id) => person(id)?.name ?? 'She', report: () => {} }), [person])
    return <HostProvider value={host}><Fight {...props} /></HostProvider>
  } }
}

export const withNames = (rpg: Extension): Extension => (rpg.battle ? { ...rpg, battle: { ...rpg.battle, load: named(rpg.battle.load) } } : rpg)
