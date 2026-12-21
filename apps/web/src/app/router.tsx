// The routes: the title (Q64) and New game, the account page (Home), the town (Q12), the world map (Q12), the forest dungeon (Q11) and the test room (Q4), each loading the
// stage on demand (N1); `/album` opens Quest's approved wardrobe gallery.
import { lazy, Suspense, useEffect } from 'react'
import { createBrowserRouter, Navigate, useSearchParams, type RouteObject } from 'react-router'
import { Home } from '../home/Home'
import { Title } from '../start/Title'
import { markStageRequested } from '@luismlorenzana/uma-stage'
import { characterArtUrl } from './characterArt'
import { Root } from './Root'

const TestRoom = lazy(() => {
  markStageRequested()
  return import('../stage/TestRoom')
})

const DungeonScreen = lazy(() => {
  markStageRequested()
  return import('../dungeon/DungeonScreen')
})

const TownScreen = lazy(() => {
  markStageRequested()
  return import('../town/TownScreen')
})
const WorldMap = lazy(() => import('../map/WorldMap'))
const Elarion = lazy(() => import('../elarion/Elarion'))
const Wardrobes = lazy(() => import('../wardrobe/Wardrobes'))
/** A new game (Q64): the opening and Choose five, loaded on demand. */
const NewGame = lazy(() => import('../start/NewGame'))

function CharacterArt() {
  const [params] = useSearchParams()
  const legacy = params.has('o') ? characterArtUrl(params.toString()) : undefined
  useEffect(() => { if (legacy) window.location.replace(legacy) }, [legacy])
  return legacy ? <StageLoading /> : <Suspense fallback={<StageLoading />}><Wardrobes /></Suspense>
}

function StageLoading() {
  return <div className="fixed inset-0 flex items-center justify-center bg-page text-ink-soft">Loading</div>
}

export const routes: RouteObject[] = [
  {
    element: <Root />,
    children: [
      { index: true, element: <Title /> },
      // Home's account, sync and build details, until Settings (Q66).
      { path: 'account', element: <Home /> },
      { path: 'elarion', element: <Suspense fallback={<StageLoading />}><Elarion /></Suspense> },
      { path: 'new', element: <Suspense fallback={<StageLoading />}><NewGame /></Suspense> },
      { path: 'test-room', element: <Suspense fallback={<StageLoading />}><TestRoom /></Suspense> },
      { path: 'town/:id', element: <Suspense fallback={<StageLoading />}><TownScreen /></Suspense> },
      // The slice's paths (Q22): an installed app's history still lands, on the Warrior town and its forest.
      { path: 'town', element: <Navigate to="/town/warrior-1" replace /> },
      { path: 'map', element: <Suspense fallback={<StageLoading />}><WorldMap /></Suspense> },
      { path: 'dungeon/:id', element: <Suspense fallback={<StageLoading />}><DungeonScreen /></Suspense> },
      { path: 'dungeon', element: <Navigate to="/dungeon/warrior-1a" replace /> },
      { path: 'album', element: <CharacterArt /> },
      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
]

export const router = createBrowserRouter(routes)
