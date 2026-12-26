// Everything at /rpg. The road, the towns and the castles come with their packets. For now it opens any fight there is, by name, for
// whoever's building the game: /rpg/fight/road.five?dev=1 is five against four. A player never comes here.
import { useEffect, useMemo } from 'react'
import { useGame } from '@luismlorenzana/uma-engine/react'
import { STAND_INS } from '@quest/rules/battle'
import { Fought } from './StoryBattle'

export default function RpgScreen() {
  const { path, dev, go, library } = useGame(), encounter = /^rpg\/fight\/([\w.+-]+)$/.exec(path)?.[1]
  // The first party the pack has, or five who between them have every kind of hit.
  const party = useMemo(() => { const met = library.released(), all = met.length >= 5 ? met : STAND_INS.map((h) => h.id); return all.slice(0, !encounter || /^(first|town)\./.test(encounter) ? 1 : encounter === 'road.two' ? 2 : 5) }, [library, encounter])
  const away = !dev || !encounter
  useEffect(() => { if (away) go('home') }, [away, go])
  return away ? null : <Fought key={encounter} word={`look:${encounter}`} encounter={encounter} party={party} onDone={() => { go('home') }} onLater={() => { go('home') }} />
}
