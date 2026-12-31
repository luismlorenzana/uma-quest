// Everything at /rpg. `/rpg/road` is a five's road (docs/road.md), reached from the hub's square and the menu's map. Whoever's
// building the game can also open any fight there is, by name: /rpg/fight/road.five?dev=1 is five against four. A player never
// comes to that one.
import { lazy, Suspense, useEffect, useMemo } from 'react'
import { useGame } from '@luismlorenzana/uma-engine/react'
import { KINGDOMS, ROADS, STAND_INS } from '@quest/rules/battle'
import { setFor, type FightPlace } from './stage/sets'
import { Fought } from './StoryBattle'

const Road = lazy(() => import('../road/Road'))

export default function RpgScreen() {
  const { path } = useGame()
  if (/^rpg\/road(\/free)?\/?$/.test(path)) return <Suspense fallback={<div className="ue-wait" role="status" aria-label="Nearly there"><i /></div>}><Road /></Suspense>
  return <AnyFight />
}

function AnyFight() {
  const { path, dev, go, library } = useGame(), encounter = /^rpg\/fight\/([\w.+-]+)$/.exec(path)?.[1]
  // The first party the pack has, or five who between them have every kind of hit.
  const party = useMemo(() => { const met = library.released(), all = met.length >= 5 ? met : STAND_INS.map((h) => h.id); return all.slice(0, !encounter || /^(first|town)\./.test(encounter) ? 1 : encounter === 'road.two' ? 2 : 5) }, [library, encounter])
  const away = !dev || !encounter
  useEffect(() => { if (away) go('home') }, [away, go])
  // `&place=dungeon&kingdom=sunreach` looks at it in front of another place's backdrop.
  const ask = (key: string) => new RegExp(`[?&]${key}=([a-z]+)`).exec(location.search)?.[1]
  const place = ask('place') as FightPlace | undefined, kingdom = KINGDOMS.find((k) => k === ask('kingdom')) ?? 'aldenmark'
  const where = place && ['road', 'town', 'dungeon', 'castle'].includes(place) ? setFor(place, kingdom, ROADS[kingdom].trick) : undefined
  // A ten-fight, and a Queen's, has the sister five in the second row: dealt, for whoever's looking. `&allies=` calls Act IV's allies
  // by slot, comma between.
  const partners = encounter?.startsWith('ten.') || /\.queen(\+|$)/.test(encounter ?? '') ? Object.fromEntries(party.map((id, i) => [id, `sister-${i + 1}`])) : undefined
  const allies = /[?&]allies=([\w.,-]+)/.exec(location.search)?.[1]?.split(',')
  return away ? null : <Fought key={encounter} word={`look:${encounter}`} encounter={encounter} party={party} {...(partners && { partners })} {...(allies && { allies })} where={where} onDone={() => { go('home') }} onLater={() => { go('home') }} />
}
