// The routes: Home, the town (Q12), the world map (Q12), the forest dungeon (Q11) and the test room (Q4), each loading the
// stage on demand (N1); and the Album (Q52), every character's pictures.
import { lazy, Suspense } from 'react'
import { createBrowserRouter, Navigate, type RouteObject } from 'react-router'
import { Home } from '../home/Home'
import { markStageRequested } from '@luismlorenzana/uma-stage'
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
const AlbumScreen = lazy(() => import('../album/AlbumScreen'))

function StageLoading() {
  return <div className="fixed inset-0 flex items-center justify-center bg-page text-ink-soft">Loading</div>
}

export const routes: RouteObject[] = [
  {
    element: <Root />,
    children: [
      { index: true, element: <Home /> },
      { path: 'test-room', element: <Suspense fallback={<StageLoading />}><TestRoom /></Suspense> },
      { path: 'town', element: <Suspense fallback={<StageLoading />}><TownScreen /></Suspense> },
      { path: 'map', element: <Suspense fallback={<StageLoading />}><WorldMap /></Suspense> },
      { path: 'dungeon', element: <Suspense fallback={<StageLoading />}><DungeonScreen /></Suspense> },
      { path: 'album', element: <Suspense fallback={<StageLoading />}><AlbumScreen /></Suspense> },
      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
]

export const router = createBrowserRouter(routes)
